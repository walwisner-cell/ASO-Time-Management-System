// Standalone test for v127: dated history of a staff member's home location and
// pay rate. A change takes effect from a date; reports and pay for earlier
// dates must come out exactly as they did before the change. Part 1 uses the
// real functions taken from the live HTML file; part 2 saves through the real
// server and reads back (the W-4 details and the history must be kept).
process.env.TZ = 'America/New_York';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const { spawn } = require('child_process');
const html = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');

function extractFunctions(names) {
  return names.map(name => {
    const m = html.match(new RegExp(`function ${name.replace('$', '\\$')}\\([^)]*\\)\\s*\\{`));
    if (!m) throw new Error(`${name} not found in the live HTML file`);
    let depth = 0, end = -1;
    for (let i = m.index + m[0].length - 1; i < html.length; i++) {
      if (html[i] === '{') depth++;
      else if (html[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
    }
    return html.slice(m.index, end);
  }).join('\n\n');
}
{
  const a = html.indexOf('const SHIFT_TYPES = ['), b = html.indexOf('\n', html.indexOf('const SHIFT_OTHER ='));
  eval(html.slice(a, b).replace('const SHIFT_TYPES', 'global.SHIFT_TYPES').replace('const SHIFT_OTHER', 'global.SHIFT_OTHER'));
  const c = html.indexOf('const MR_GROUPS = {'), d = html.indexOf('\n};', c) + 3;
  eval(html.slice(c, d).replace('const MR_GROUPS', 'global.MR_GROUPS'));
}
{
  const a = html.indexOf('const MR_SHIFT_STARTS'), b = html.indexOf('\n', html.indexOf('const MR_LATE_CONT'));
  eval(html.slice(a, b).replace('const MR_SHIFT_STARTS', 'global.MR_SHIFT_STARTS').replace('const MR_LATE_MIN', 'global.MR_LATE_MIN').replace('const MR_LATE_CONT', 'global.MR_LATE_CONT'));
}
{
  { const a2 = html.indexOf('const MR_CHANGE_RULE'), b2 = html.indexOf('\n', a2); eval(html.slice(a2, b2).replace('const MR_CHANGE_RULE', 'global.MR_CHANGE_RULE')); }
  const a = html.indexOf('const MR_SLOTS'), b = html.indexOf('\n', a);
  eval(html.slice(a, b).replace('const MR_SLOTS', 'global.MR_SLOTS'));
}
{
  const a = html.indexOf('const MR_BLUE'), b = html.indexOf('\n', a);
  eval(html.slice(a, b).replace('const MR_BLUE', 'global.MR_BLUE').replace(', MR_GREY', '; global.MR_GREY').replace(', MR_INK', '; global.MR_INK').replace(', MR_DIM', '; global.MR_DIM'));
}

eval(extractFunctions([
  'srLeaveOn', 'calendarDayDiff', 'periodIndexForDate', 'periodBoundsByIndex', 'getPeriodForDate', 'fmtPeriod',
  'calcClockHours', 'clockEntryMissingMealBreak', 'shiftMissingMealBreak', 'getLocRate', 'getLocOTMult', 'shiftPayRate',
  'staffHistoryValue', 'staffLocOn', 'staffRateOn', 'staffHistoryWith', 'staffIsoLocal', 'lastConfirmedPeriodEnd', 'staffDayAfter',
  'staffChangeDateProblem', 'staffDefaultEffective',
  'otByLocationOn', 'otRuleText', 'computeShiftsWithOT', 'formatDateDisplay', 'formatTimeDisplay', 'stMin', 'shiftTypeOf', 'shiftTypeMap', 'shiftTypeText',
  'srAddDays', 'srDayName', 'srShortDate', 'srTime', 'srHrs', 'srWeekStart', 'srBuildStaffReport', 'srIsOffice', 'srBuildHouseDays',
  'officeBreakMinutes', 'isOfficeLocation', 'isWeekendDate', 'isTempStaff', 'staffById', 'shiftBreakMin', 'esc',
  'mrGroupOf', 'mrH', 'mrPct', 'mrChange', 'mrName', 'mrLocalISO', 'mrMin', 'mrClock', 'mrDur', 'mrLateBy', 'mrMerge', 'mrUnion', 'mrCoverage', 'mrLateness', 'mrCoverText', 'mrCoverPlain', 'mrCut', 'mrChartH', 'mrChartV', 'mrCharts', 'mrShortPeriod', 'locShiftStaffDefault', 'locShiftStaff', 'locShiftStaffOn', 'locShiftStaffHistoryWith', 'locHasAllocation', 'mrObservedStaffing', 'mrDow', 'mrStaffingChanges', 'mrChangeText', 'mrStaffing', 'mrPeriodsEnding', 'mrCompliance', 'mrBuildManagementReport'
]));

// v146 — holiday pay code (used by srBuildStaffReport and buildPayrollDetailRows)
{ const _h = require('fs').readFileSync(require('path').join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');
  const take = (start, endMark) => { const a = _h.indexOf(start); return _h.slice(a, _h.indexOf(endMark, a) + endMark.length); };
  if (typeof HOLIDAY_LIST === 'undefined') eval(take('const HOLIDAY_LIST = [', '\n];').replace('const HOLIDAY_LIST', 'global.HOLIDAY_LIST'));
  eval(take('const HOLIDAY_PAY_TYPES', ';').replace('const ', 'global.'));
  eval(take('const HOLIDAY_PAY_DEFAULT', ';').replace('const ', 'global.'));
}
eval(extractFunctions(['holNthDow', 'holLastDow', 'holidayKeysOn', 'holidayName', 'holidayPayConfig', 'holidayPayFor', 'holidayPayReason', 'holidayPremiumRate',
  'srAddDays', 'srDayName', 'srShortDate', 'shiftPayRate', 'staffLocOn', 'staffRateOn', 'staffHistoryValue', 'getLocRate',
  'calendarDayDiff', 'periodIndexForDate', 'periodBoundsByIndex']));
if (typeof todayLocalISO === 'undefined') eval(extractFunctions(['todayLocalISO']));


let passed = 0, failed = 0;
const check = (name, ok) => { if (ok) { passed++; console.log('  ✓ ' + name); } else { failed++; console.log('  ✗ ' + name); } };
const near = (a, b) => Math.abs(a - b) < 0.005;
let TODAY = '2026-12-02';
global.todayLocalISO = () => TODAY;

console.log('\nReading the history:\n');
const hist = [{ loc: 'Usene House', effectiveFrom: '2000-01-01' }, { loc: 'Gabriella House', effectiveFrom: '2026-11-22' }];
const st0 = { id: 'S1', first: 'Joseph', last: 'Kollie', loc: 'Gabriella House', rate: 13, locHistory: hist, rateHistory: [{ rate: 12, effectiveFrom: '2000-01-01' }, { rate: 13, effectiveFrom: '2026-11-22' }] };
check('no history: the current location on every date', staffLocOn({ loc: 'Atima House' }, '2020-01-01') === 'Atima House');
check('the day before the change: the old location', staffLocOn(st0, '2026-11-21') === 'Usene House');
check('the day of the change: the new location', staffLocOn(st0, '2026-11-22') === 'Gabriella House');
check('a later date: the new location', staffLocOn(st0, '2027-03-01') === 'Gabriella House');
check('pay rate the same way (12 before, 13 from 11/22)', staffRateOn(st0, '2026-11-21') === 12 && staffRateOn(st0, '2026-11-22') === 13);
check('history in any order is read the same', staffLocOn({ loc: 'x', locHistory: hist.slice().reverse() }, '2026-11-21') === 'Usene House');

console.log('\nWriting the history:\n');
const h1 = staffHistoryWith(undefined, 'loc', 'Usene House', 'Gabriella House', '2026-11-22');
check('the first change keeps the old value from the start', h1.length === 2 && h1[0].loc === 'Usene House' && h1[0].effectiveFrom === '2000-01-01' && h1[1].loc === 'Gabriella House');
const h2 = staffHistoryWith(h1, 'loc', 'Gabriella House', 'Serah House', '2026-11-22');
check('a second change on the same date replaces the first', h2.length === 2 && h2[1].loc === 'Serah House');
const h3 = staffHistoryWith(h1, 'loc', 'Gabriella House', 'Usene House', '2026-11-22');
check('changing back on the same date leaves only the original', h3.length === 1 && h3[0].loc === 'Usene House');
check('the original list is not changed', h1.length === 2 && h1[1].loc === 'Gabriella House');

console.log('\nWhen a change may take effect:\n');
global.PAY_CONFIG = { anchorDate: '2026-09-27', periodDays: 14, otThreshold: 80, otByLocation: true, mealBreakThresholdHours: 5, officeBreakMin: 30 };
global.PAYROLL_RECORDS = [{ periodStart: '2026-10-25', confirmed: true }, { periodStart: '2026-11-08', confirmed: true }, { periodStart: '2026-11-22', confirmed: false }];
check('last confirmed period ends 11/21/2026', lastConfirmedPeriodEnd() === '2026-11-21');
check('a change dated inside a confirmed period is refused, and the message names the first allowed date',
  /after 11\/21\/2026.*Choose 11\/22\/2026 or later/.test(staffChangeDateProblem(st0, '2026-11-15', true, false)));
const srAddDaysT = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };   // today + n days, so the check never goes stale
check('a change dated in the future is refused', /future/.test(staffChangeDateProblem(st0, srAddDaysT(todayLocalISO(), 30), true, false)));
check('a change dated before a change already on the record is refused', /already has a change taking effect 11\/25\/2026/.test(staffChangeDateProblem({ ...st0, locHistory: [{ loc: 'a', effectiveFrom: '2000-01-01' }, { loc: 'b', effectiveFrom: '2026-11-25' }] }, '2026-11-23', true, false)));
check('a change on the first open day is accepted', staffChangeDateProblem(st0, '2026-11-22', true, false) === '');
check('no date is refused', /Choose the date/.test(staffChangeDateProblem(st0, '', true, false)));
{ const ps = getPeriodForDate(todayLocalISO()).start, want = `${ps.getFullYear()}-${String(ps.getMonth() + 1).padStart(2, '0')}-${String(ps.getDate()).padStart(2, '0')}`;
  check(`default date: first day of the current pay period (${want})`, staffDefaultEffective() === (want > '2026-11-22' ? want : '2026-11-22')); }
global.PAYROLL_RECORDS = [];
check('with nothing confirmed, an older date is accepted', staffChangeDateProblem({ first: 'A', last: 'B' }, '2026-10-01', false, true) === '');

console.log('\nPast pay periods do not change when someone moves:\n');
global.LOCATIONS = ['Usene House', 'Gabriella House', 'Office'].map(name => ({ name, rate: 15, mult: 1.5 }));
global.APPROVED_EXCEPTIONS = []; global.CLOCK_ENTRIES = []; global.CLOCK_BREAKS = []; global.LEAVE_REQUESTS = [];
let n = 0;
const hrs = (a, b) => { const [sh, sm] = a.split(':').map(Number); const [eh, em] = b.split(':').map(Number); let s = sh * 60 + sm, e = eh * 60 + em; if (e <= s) e += 1440; return (e - s) / 60; };
const sh = (staff, date, location, start, end) => ({ id: 'T' + (++n), staff, date, location, start, end, hours: hrs(start, end), source: 'manual', shiftStatus: 'active' });
const days = (from, count) => Array.from({ length: count }, (_, i) => { const d = new Date(from + 'T12:00:00'); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); });
const shifts = [];
// Period 11/08 – 11/21: 8 x 8 h at Usene (home then) + 4 x 12 h at Gabriella = 112 h
days('2026-11-08', 8).forEach(d => shifts.push(sh('S1', d, 'Usene House', '06:00', '14:00')));
days('2026-11-16', 4).forEach(d => shifts.push(sh('S1', d, 'Gabriella House', '19:00', '07:00')));
// Period 11/22 – 12/05 after the move: 11 x 8 h at Gabriella = 88 h
days('2026-11-22', 11).forEach(d => shifts.push(sh('S1', d, 'Gabriella House', '06:00', '14:00')));
global.SHIFTS = shifts;

// Before the move: Joseph's home is Usene House, rate 12, no history.
global.STAFF = [{ id: 'S1', first: 'Joseph', last: 'Kollie', title: 'DSP', loc: 'Usene House', rate: 12, status: 'Active', payType: 'hourly' }];
const before = computeShiftsWithOT();
const repBefore = srBuildStaffReport(STAFF[0], '2026-11-08', '2026-11-21', before);
// The move, dated 11/22, exactly as the Edit Staff form saves it.
const moved = { ...STAFF[0] };
moved.locHistory = staffHistoryWith(moved.locHistory, 'loc', 'Usene House', 'Gabriella House', '2026-11-22');
moved.rateHistory = staffHistoryWith(moved.rateHistory, 'rate', 12, 13, '2026-11-22');
moved.loc = 'Gabriella House'; moved.rate = 13;
global.STAFF = [moved];
const after = computeShiftsWithOT();
const pastBefore = before.filter(s => s.date <= '2026-11-21'), pastAfter = after.filter(s => s.date <= '2026-11-21');
check('every shift before the move: the same regular and overtime hours', pastBefore.every((s, i) => near(s.regHrs, pastAfter[i].regHrs) && near(s.otHrs, pastAfter[i].otHrs)));
check('every shift before the move: the same pay', pastBefore.every((s, i) => near(s.shiftPay, pastAfter[i].shiftPay)));
const repAfter = srBuildStaffReport(moved, '2026-11-08', '2026-11-21', after);
check('the 11/08 – 11/21 Staff Report: the same hours, regular and overtime', near(repAfter.totals.hours, repBefore.totals.hours) && near(repAfter.totals.reg, repBefore.totals.reg) && near(repAfter.totals.ot, repBefore.totals.ot));
check('…it still shows Usene House as the home location', repAfter.staff.loc === 'Usene House');
check('…and Gabriella House as another house', repAfter.houses.find(x => x.name === 'Gabriella House').home === false && repAfter.houses.find(x => x.name === 'Usene House').home === true);
check('…and the old pay rate', repAfter.staff.rate === 12);
// Without the history (the old behaviour), the same report would have changed:
global.STAFF = [{ ...moved, locHistory: undefined, rateHistory: undefined }];
const noHist = srBuildStaffReport(STAFF[0], '2026-11-08', '2026-11-21', computeShiftsWithOT());
check('(without history the 11/08 report WOULD have changed — this is what v127 prevents)', !near(noHist.totals.ot, repBefore.totals.ot) || noHist.staff.loc !== 'Usene House');
global.STAFF = [moved];
const p2 = after.filter(s => s.date >= '2026-11-22');
check('after the move, Gabriella shifts count toward overtime (88 h → 8 h overtime)', near(p2.reduce((a, s) => a + s.otHrs, 0), 8));
check('after the move, the new rate is paid (13/hr)', p2.every(s => s.locRate === 13 || s.otHrs > 0));
const cross = srBuildStaffReport(moved, '2026-11-15', '2026-11-28', after);
check('a report that spans the move says so', cross.notes.some(x => x.text.startsWith('Home location changed from Usene House to Gabriella House on 11/22/2026')));
check('…and each shift carries the home location of its own date', cross.rows.find(r => r.date === '2026-11-16').home === 'Usene House' && cross.rows.find(r => r.date === '2026-11-23').home === 'Gabriella House');
const hd = srBuildHouseDays([cross]);
const gab = hd.find(x => x.house === 'Gabriella House'), line = d => gab.days.find(x => x.date === d).lines[0];
check('By house view: 11/16 at Gabriella is a visitor, 11/23 at Gabriella is home', line('2026-11-16').home === false && line('2026-11-23').home === true);

console.log('\nManagement Report uses the location in place at the time:\n');
const officeMove = { id: 'S2', first: 'Simeon', last: 'Barwu', title: 'DSP', loc: 'Usene House', rate: 15, status: 'Active', payType: 'hourly',
  locHistory: [{ loc: 'Office', effectiveFrom: '2000-01-01' }, { loc: 'Usene House', effectiveFrom: '2026-11-22' }] };
global.STAFF = [moved, officeMove];
global.SHIFTS = shifts.concat([sh('S2', '2026-11-10', 'Office', '09:00', '17:00'), sh('S2', '2026-11-24', 'Usene House', '06:00', '14:00')]);
const all2 = computeShiftsWithOT();
const per = mrPeriodsEnding('2026-11-08', 1);
check('a report ending 11/21: Simeon (Office then) is in the Office report', mrBuildManagementReport('office', per, all2, STAFF, ['Usene House', 'Gabriella House', 'Office']).persons.some(a => a.staff.id === 'S2'));
check('…and not in the DSP report', !mrBuildManagementReport('dsp', per, all2, STAFF, ['Usene House', 'Gabriella House', 'Office']).persons.some(a => a.staff.id === 'S2'));
const per2 = mrPeriodsEnding('2026-11-22', 1);
check('a report ending 12/05: Simeon (Usene House now) is in the DSP report', mrBuildManagementReport('dsp', per2, all2, STAFF, ['Usene House', 'Gabriella House', 'Office']).persons.some(a => a.staff.id === 'S2'));
const dspOld = mrBuildManagementReport('dsp', per, all2, STAFF, ['Usene House', 'Gabriella House', 'Office']);
check('Joseph in the 11/08 report: 48 hours away from home (Gabriella), 64 at home (Usene)', near(dspOld.persons.find(a => a.staff.id === 'S1').awayHours, 48) && near(dspOld.persons.find(a => a.staff.id === 'S1').homeHours, 64));

// ── Part 2: through the real server ──
const PORT = 8424, DB = fs.mkdtempSync(path.join(os.tmpdir(), 'aso-hist-'));
const request = (method, p, body, cookie) => new Promise((res, rej) => {
  const data = body ? JSON.stringify(body) : null;
  const r = http.request(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}) } }, x => {
    let c = ''; x.on('data', d => c += d); x.on('end', () => { let b = null; try { b = JSON.parse(c); } catch (e) {} res({ status: x.statusCode, body: b, cookie: x.headers['set-cookie'] ? x.headers['set-cookie'][0].split(';')[0] : null }); });
  }); r.on('error', rej); if (data) r.write(data); r.end();
});
const wait = (k = 30) => new Promise((res, rej) => { const t = j => http.get(`http://127.0.0.1:${PORT}/api/health`, () => res()).on('error', () => j <= 0 ? rej(new Error('no server')) : setTimeout(() => t(j - 1), 300)); t(k); });
(async () => {
  console.log('\nSaved on the server:\n');
  const server = spawn('node', [path.join(__dirname, 'server.js')], { env: { ...process.env, DB_DIR: DB, PORT: String(PORT), NODE_ENV: 'test', SEED_ADMIN_PASSWORD: 'admin123' }, stdio: 'pipe' });
  try {
    await wait();
    const ck = (await request('POST', '/api/auth/login', { username: 'admin', password: 'admin123' })).cookie;
    const db = (await request('GET', '/api/db/load', null, ck)).body;
    const s = db.STAFF[0];
    Object.assign(s, { filingStatus: 'hoh', w4Step3: 2000, w4Step4c: 25, locHistory: moved.locHistory, rateHistory: moved.rateHistory, somethingElse: 'not kept' });
    check('a save with history and W-4 details is accepted', (await request('POST', '/api/db/save', db, ck)).status === 200);
    const back = (await request('GET', '/api/db/load', null, ck)).body.STAFF.find(x => x.id === s.id);
    check('the W-4 details come back after a reload (they were lost before v127)', back.filingStatus === 'hoh' && back.w4Step3 === 2000 && back.w4Step4c === 25);
    check('the location and pay rate history come back', JSON.stringify(back.locHistory) === JSON.stringify(moved.locHistory) && JSON.stringify(back.rateHistory) === JSON.stringify(moved.rateHistory));
    check('fields that are not on the list are not stored', back.somethingElse === undefined);
    const bad = JSON.parse(JSON.stringify(db)); bad.STAFF[0].rateHistory = [{ rate: 9999, effectiveFrom: '2026-11-22' }];
    check('a pay rate history entry over 500 is refused', (await request('POST', '/api/db/save', bad, ck)).status === 403);
    const bad2 = JSON.parse(JSON.stringify(db)); bad2.STAFF[0].locHistory = [{ loc: 'Usene House', effectiveFrom: 'yesterday' }];
    check('a location history entry without a real date is refused', (await request('POST', '/api/db/save', bad2, ck)).status === 403);
    const bad3 = JSON.parse(JSON.stringify(db)); bad3.STAFF[0].filingStatus = 'married';
    check('an unknown W-4 filing status is refused', (await request('POST', '/api/db/save', bad3, ck)).status === 403);
    const plain = JSON.parse(JSON.stringify(db)); delete plain.STAFF[0].locHistory; delete plain.STAFF[0].rateHistory;
    check('a staff record without history still saves (older browsers, imports)', (await request('POST', '/api/db/save', plain, ck)).status === 200);
    // v139 — dated staff per shift on a location.
    const withLoc = JSON.parse(JSON.stringify(plain));
    withLoc.LOCATIONS = (withLoc.LOCATIONS || []).filter(l => l.name !== 'Test House').concat([{ id: 'LT1', name: 'Test House', rate: 15, mult: 1.5, maxStaff: 0, rateHistory: [], shiftStaff: [1, 1, 1], shiftStaffHistory: [{ from: '2026-11-08', staff: [2, 2, 1], note: 'From clock-ins' }] }]);
    check('a location with dated staff per shift changes saves', (await request('POST', '/api/db/save', withLoc, ck)).status === 200);
    const lb = (await request('GET', '/api/db/load', null, ck)).body.LOCATIONS.find(l => l.name === 'Test House');
    check('the dated staff per shift change comes back after a reload', lb && JSON.stringify(lb.shiftStaffHistory) === JSON.stringify([{ from: '2026-11-08', staff: [2, 2, 1], note: 'From clock-ins' }]) && JSON.stringify(lb.shiftStaff) === '[1,1,1]');
    const badL = l => { const x = JSON.parse(JSON.stringify(withLoc)); x.LOCATIONS.find(y => y.name === 'Test House').shiftStaffHistory = l; return x; };
    check('a staff per shift change without a real date is refused', (await request('POST', '/api/db/save', badL([{ from: '11/08/2026', staff: [2, 2, 1] }]), ck)).status === 403);
    check('two staff per shift changes on the same date are refused', (await request('POST', '/api/db/save', badL([{ from: '2026-11-08', staff: [2, 2, 1] }, { from: '2026-11-08', staff: [1, 1, 1] }]), ck)).status === 403);
    check('staff per shift over 20 in a dated change is refused', (await request('POST', '/api/db/save', badL([{ from: '2026-11-08', staff: [21, 2, 1] }]), ck)).status === 403);
    // v141 — the break setting for Temporary staff.
    const tmp = JSON.parse(JSON.stringify(withLoc)); Object.assign(tmp.STAFF[0], { type: 'Temporary', tempBreak: true });
    check('a Temporary staff member with the break ticked saves', (await request('POST', '/api/db/save', tmp, ck)).status === 200);
    const tb = (await request('GET', '/api/db/load', null, ck)).body.STAFF.find(x => x.id === tmp.STAFF[0].id);
    check('the type and the break setting come back after a reload', tb.type === 'Temporary' && tb.tempBreak === true);
    const tmp2 = JSON.parse(JSON.stringify(tmp)); tmp2.STAFF[0].tempBreak = false;
    check('unticking it saves and comes back as no', (await request('POST', '/api/db/save', tmp2, ck)).status === 200 && (await request('GET', '/api/db/load', null, ck)).body.STAFF.find(x => x.id === tmp.STAFF[0].id).tempBreak === false);
    const tmp3 = JSON.parse(JSON.stringify(tmp)); tmp3.STAFF[0].tempBreak = 'yes';
    check('a break setting that is not yes/no is refused', (await request('POST', '/api/db/save', tmp3, ck)).status === 403);
    // v144 — Pay Settings that had no column: the Office break, the holidays and ASO's own days.
    const pcs = JSON.parse(JSON.stringify(tmp2)); Object.assign(pcs.PAY_CONFIG, { officeBreakMin: 45, holidays: ['newyear', 'thanksgiving', 'christmas'], customHolidays: [{ date: '2026-12-24', name: 'Christmas Eve' }] });
    check('Pay Settings with the Office break and holidays save', (await request('POST', '/api/db/save', pcs, ck)).status === 200);
    const pcb = (await request('GET', '/api/db/load', null, ck)).body.PAY_CONFIG;
    check('the Office break comes back after a reload (it went back to 30 before v144)', pcb.officeBreakMin === 45);
    check('the holidays and ASO\'s own days come back', JSON.stringify(pcb.holidays) === '["newyear","thanksgiving","christmas"]' && JSON.stringify(pcb.customHolidays) === '[{"date":"2026-12-24","name":"Christmas Eve"}]');
    const pbad = JSON.parse(JSON.stringify(pcs)); pbad.PAY_CONFIG.customHolidays = [{ date: '12/24/2026', name: 'Christmas Eve' }];
    check('an own holiday without a real date is refused', (await request('POST', '/api/db/save', pbad, ck)).status === 403);
    const pbad2 = JSON.parse(JSON.stringify(pcs)); pbad2.PAY_CONFIG.holidays = ['easter'];
    check('a holiday the system does not know is refused', (await request('POST', '/api/db/save', pbad2, ck)).status === 403);
  } catch (e) { failed++; console.log('  ✗ server part failed: ' + e.message); }
  server.kill();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
