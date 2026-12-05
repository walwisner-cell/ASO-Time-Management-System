// v144 — Holidays on the timesheets. Extracts the real functions from the live
// HTML file each run, so it cannot drift from what ships.
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');
function extractFunctions(names) {
  const chunks = [];
  for (const name of names) {
    const m = html.match(new RegExp(`function ${name}\\([^)]*\\)\\s*\\{`));
    if (!m) throw new Error(`${name} not found in the live HTML file`);
    let depth = 0, end = -1;
    for (let i = m.index + m[0].length - 1; i < html.length; i++) {
      if (html[i] === '{') depth++;
      else if (html[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
    }
    chunks.push(html.slice(m.index, end));
  }
  return chunks.join('\n\n');
}
{ const a = html.indexOf('const HOLIDAY_LIST = ['), b = html.indexOf('\n];', a) + 3; eval(html.slice(a, b).replace('const HOLIDAY_LIST', 'global.HOLIDAY_LIST')); }
eval(extractFunctions(['holNthDow', 'holLastDow', 'holidayKeysOn', 'holidayName', 'srAddDays', 'srDayName', 'srLeaveLabel', 'srWeekLines']));
let TODAY = '2026-12-05';
global.todayLocalISO = () => TODAY;

let passed = 0, failed = 0;
function check(name, condition) {
  if (condition) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}`); }
}
const on = (k, y) => HOLIDAY_LIST.find(h => h.key === k).on(y);

console.log('The dates (checked against the 2026 and 2027 calendars):\n');
check('2026: MLK 01/19, Presidents 02/16, Memorial 05/25, Labor 09/07, Columbus 10/12, Thanksgiving 11/26',
  on('mlk', 2026) === '2026-01-19' && on('presidents', 2026) === '2026-02-16' && on('memorial', 2026) === '2026-05-25' && on('labor', 2026) === '2026-09-07' && on('columbus', 2026) === '2026-10-12' && on('thanksgiving', 2026) === '2026-11-26');
check('2027: Memorial 05/31, Labor 09/06, Thanksgiving 11/25', on('memorial', 2027) === '2027-05-31' && on('labor', 2027) === '2027-09-06' && on('thanksgiving', 2027) === '2027-11-25');
check('fixed dates stay on the day itself (July 4, 2026 is a Saturday)', on('independence', 2026) === '2026-07-04' && on('christmas', 2027) === '2027-12-25');

console.log('\nWhich holidays show:\n');
global.PAY_CONFIG = {};
check('by default the major six show: Thanksgiving and Christmas yes', holidayName('2026-11-26') === 'Thanksgiving Day' && holidayName('2026-12-25') === 'Christmas Day');
check('…MLK Day and Veterans Day do not', holidayName('2026-01-19') === '' && holidayName('2026-11-11') === '');
check('an ordinary day has no holiday', holidayName('2026-11-27') === '');
global.PAY_CONFIG = { holidays: ['veterans', 'christmas'], customHolidays: [{ date: '2026-12-24', name: 'Christmas Eve' }] };
check('Pay Settings choices are followed: Veterans Day on, Thanksgiving off', holidayName('2026-11-11') === 'Veterans Day' && holidayName('2026-11-26') === '');
check('ASO\'s own day shows with its name', holidayName('2026-12-24') === 'Christmas Eve');
global.PAY_CONFIG = { holidays: [] };
check('all unticked: no holidays', holidayName('2026-12-25') === '');

console.log('\nOn the timesheet lines:\n');
global.PAY_CONFIG = {};
const row = (date, hours) => ({ date, day: srDayName(date), hours });
const w = { start: '2026-11-22', end: '2026-11-28', rows: [row('2026-11-23', 8), row('2026-11-26', 8)] };
const r = { from: '2026-11-22', to: '2026-12-05', leave: [{ status: 'approved', startDate: '2026-11-27', endDate: '2026-11-27', type: 'pto' }] };
const every = srWeekLines(r, w, true);
const t = d => every.filter(l => l.date === d || (l.x && l.x.date === d));
check('all 7 days are listed, plus one holiday line', every.length === 8);
check('a past day with no shift says "No hours recorded" (a fact, not a reason)', t('2026-11-24').length === 1 && t('2026-11-24')[0].text === 'No hours recorded');
check('Thanksgiving worked: "Holiday — Thanksgiving Day · Worked", then the shift', t('2026-11-26').length === 2 && t('2026-11-26')[0].kind === 'holiday' && t('2026-11-26')[0].text === 'Holiday — Thanksgiving Day · Worked' && t('2026-11-26')[1].kind === 'shift');
check('approved time off says "Approved time off — …"', /^Approved time off — /.test(t('2026-11-27')[0].text));
const w2 = { start: '2026-11-22', end: '2026-11-28', rows: [row('2026-11-23', 8)] };
const off = srWeekLines(r, w2, true).find(l => l.date === '2026-11-26');
check('Thanksgiving not worked: "Holiday — Thanksgiving Day · No hours recorded"', off.kind === 'holiday' && off.text === 'Holiday — Thanksgiving Day · No hours recorded');
TODAY = '2026-11-25';
check('today and later dates say "Not yet worked", not "No hours recorded"', (l => l.find(x => x.date === '2026-11-25').text === 'Not yet worked' && l.find(x => x.date === '2026-11-27').text.startsWith('Approved time off') && l.find(x => x.date === '2026-11-28').text === 'Not yet worked' && l.find(x => x.date === '2026-11-24').text === 'No hours recorded')(srWeekLines(r, w2, true)));
check('a holiday still ahead says "Holiday — Thanksgiving Day · Not yet worked"', srWeekLines(r, w2, true).find(x => x.date === '2026-11-26').text === 'Holiday — Thanksgiving Day · Not yet worked');
TODAY = '2026-12-05';
check('the words "Off day", "Absent" and "Day off" are not used on the timesheet', !/'Off day'|Absent|'Day off'/.test(html.slice(html.indexOf('function srWeekLines'), html.indexOf('function srWeekLines') + 2500)));
const short = srWeekLines(r, w, false);
check('without "List every day": the shifts, and the worked holiday still marked', short.length === 3 && short.filter(l => l.kind === 'holiday').length === 1);
const stray = { start: '2026-11-22', end: '2026-11-28', rows: [row('2026-11-21', 8)] };
check('a shift outside the dates is never dropped', srWeekLines(r, stray, false).some(l => l.kind === 'shift'));

console.log('\nOn the pages:\n');
check('"List every day" is on by default', html.includes('id="sr-opt-days" checked'));
check('Pay Settings has the holiday list and ASO\'s own days', html.includes('id="cfg-holidays"') && html.includes('id="cfg-hol-custom"'));
check('the Timesheet Log marks holidays', html.includes('class="hol-tag"'));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
