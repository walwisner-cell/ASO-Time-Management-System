// v146 — Holiday pay. Standalone test. Like the other standalone tests, it pulls the
// real functions straight out of the live HTML file on every run, so it can
// never drift from what actually ships.
//
// Pinned to Pennsylvania time on purpose: the pay-period bug this guards
// against only shows up in a timezone that changes its clocks.
process.env.TZ = 'America/New_York';
const fs = require('fs');
const path = require('path');

function extractFunctions(names) {
  const html = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');
  const chunks = [];
  for (const name of names) {
    const m = html.match(new RegExp(`function ${name.replace('$', '\\$')}\\([^)]*\\)\\s*\\{`));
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
// The shift-type table (SHIFT_TYPES / SHIFT_OTHER), also taken from the live file.
function extractShiftTypeConsts() {
  const html = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');
  const a = html.indexOf('const SHIFT_TYPES = ['), b = html.indexOf('\n', html.indexOf('const SHIFT_OTHER ='));
  if (a < 0 || b < 0) throw new Error('SHIFT_TYPES not found in the live HTML file');
  return html.slice(a, b).replace('const SHIFT_TYPES', 'global.SHIFT_TYPES').replace('const SHIFT_OTHER', 'global.SHIFT_OTHER');
}
eval(extractShiftTypeConsts());
{ const html = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8'); const a = html.indexOf('const HOLIDAY_LIST = ['), b = html.indexOf('\n];', a) + 3; eval(html.slice(a, b).replace('const HOLIDAY_LIST', 'global.HOLIDAY_LIST')); }

eval(extractFunctions([
  'srLeaveOn',
  'calendarDayDiff', 'periodIndexForDate', 'periodBoundsByIndex', 'getPeriodForDate', 'fmtPeriod', 'getPeriodLabel',
  'calcClockHours', 'clockEntryMissingMealBreak', 'shiftMissingMealBreak', 'getLocRate', 'getLocOTMult', 'shiftPayRate',
  'otByLocationOn', 'otRuleText', 'staffHistoryValue', 'staffLocOn', 'staffRateOn', 'computeShiftsWithOT', 'formatDateDisplay', 'formatTimeDisplay', 'srOtherHousesText', 'srHoursTile', 'srMainHouse', 'srRegOtTiles', 'stMin', 'shiftTypeOf', 'shiftTypeMap', 'shiftTypeText',
  'srAddDays', 'srDayName', 'srShortDate', 'srTime', 'srHrs', 'srWeekStart', 'srBuildStaffReport', 'srLeaveLabel', 'todayLocalISO', 'holNthDow', 'holLastDow', 'holidayKeysOn', 'holidayName', 'srWeekLines', 'srSourceLabel', 'srHouseCrossover', 'srBuildHouseDays', 'holidayPayConfig', 'holidayPayFor', 'holidayPayReason', 'holidayPremiumRate', 'srGrossSub', 'srHolLocRows', 'srOffRowHtml', 'srPaidHoursText', 'buildPayrollDetailRows', 'excludeInactiveUnapproved', '$fmt', 'esc'
]));

// v146 — holiday pay code (used by srBuildStaffReport and buildPayrollDetailRows)
{ const _h = require('fs').readFileSync(require('path').join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');
  const take = (start, endMark) => { const a = _h.indexOf(start); return _h.slice(a, _h.indexOf(endMark, a) + endMark.length); };
  if (typeof HOLIDAY_LIST === 'undefined') eval(take('const HOLIDAY_LIST = [', '\n];').replace('const HOLIDAY_LIST', 'global.HOLIDAY_LIST'));
  eval(take('const HOLIDAY_PAY_TYPES', ';').replace('const ', 'global.'));
  eval(take('const HOLIDAY_PAY_DEFAULT', ';').replace('const ', 'global.'));
}
eval(extractFunctions(['holNthDow', 'holLastDow', 'holidayKeysOn', 'holidayName', 'holidayPayConfig', 'holidayPayFor', 'holidayPayReason',
  'srAddDays', 'srDayName', 'srShortDate', 'shiftPayRate', 'staffLocOn', 'staffRateOn', 'staffHistoryValue', 'getLocRate',
  'calendarDayDiff', 'periodIndexForDate', 'periodBoundsByIndex']));
if (typeof todayLocalISO === 'undefined') eval(extractFunctions(['todayLocalISO']));



let passed = 0, failed = 0;
function check(name, condition) {
  if (condition) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}`); }
}
const near = (a, b) => Math.abs(a - b) < 0.005;
let TODAY = '2026-12-07';
todayLocalISO = () => TODAY;   // the extracted one reads the real clock

// Pay period 11/21 – 12/04/2026 (two weeks), Thanksgiving Thu 11/26.
global.PAY_CONFIG = { anchorDate: '2026-11-21', periodDays: 14, otThreshold: 80, mealBreakThresholdHours: 5 };
global.LOCATIONS = [{ name: 'Usene House', rate: 12, mult: 1.5 }, { name: 'Office', rate: 15, mult: 1.5 }];
global.APPROVED_EXCEPTIONS = []; global.CLOCK_ENTRIES = []; global.CLOCK_BREAKS = []; global.LEAVE_REQUESTS = [];
global.EXTERNAL_PAYROLL_ENTRIES = []; global.window = { _inactiveFlagsCache: [] };
const mk = (id, type, extra) => Object.assign({ id, first: id, last: 'Test', title: 'DSP', type, loc: 'Usene House', rate: 12, status: 'Active', payType: 'hourly', start: '2025-01-01' }, extra || {});
const before = mk('B', 'Full-Time');                 // works the day before (Wed 11/25)
const after = mk('A', 'Part-Time');                  // works the day after (Fri 11/27)
const onDay = mk('H', 'Full-Time');                  // works only on Thanksgiving itself
const neither = mk('N', 'Full-Time');                // works neither day
const prn = mk('P', 'PRN');                          // PRN, works the day before
const temp = mk('T', 'Temporary');                   // temp staff, works the day before
const salary = mk('S', 'Full-Time', { payType: 'salary', salaryAmount: 2000 });
const rejected = mk('R', 'Full-Time');               // only a rejected shift the day before
const newHire = mk('NH', 'Full-Time', { start: '2026-11-30' });
const ownRate = mk('O', 'Full-Time', { rate: 0 });   // no own rate: the house rate is used
const inactive = mk('I', 'Full-Time', { status: 'Inactive' });
global.STAFF = [before, after, onDay, neither, prn, temp, salary, rejected, newHire, ownRate, inactive];
let n = 0;
const sh = (staff, date, start, end, extra) => { const [a, b] = [start, end].map(t => t.split(':').map(Number)); let s = a[0] * 60 + a[1], e = b[0] * 60 + b[1]; if (e <= s) e += 1440;
  return Object.assign({ id: 'X' + (++n), staff, date, location: 'Usene House', start, end, hours: (e - s) / 60, source: 'manual', shiftStatus: 'active' }, extra || {}); };
global.SHIFTS = [
  sh('B', '2026-11-23', '06:00', '14:00'), sh('B', '2026-11-25', '06:00', '14:00'), sh('B', '2026-11-30', '14:00', '22:00'), sh('B', '2026-12-03', '06:00', '14:00'),
  sh('A', '2026-11-27', '06:00', '14:00'),
  sh('H', '2026-11-26', '06:00', '18:00'),
  sh('N', '2026-11-23', '06:00', '14:00'),
  sh('P', '2026-11-25', '06:00', '14:00'),
  sh('T', '2026-11-25', '06:00', '14:00'),
  sh('R', '2026-11-25', '06:00', '14:00', { shiftStatus: 'rejected' }),
  sh('NH', '2026-12-01', '06:00', '14:00'),
  sh('O', '2026-11-27', '22:00', '06:00'),
  sh('I', '2026-11-25', '06:00', '14:00')
];
const all = computeShiftsWithOT();
const one = (st, from, to) => holidayPayFor(st, from || '2026-11-21', to || '2026-12-04', all);

console.log('Who is paid holiday pay for Thanksgiving (Thu 11/26):\n');
const b = one(before)[0];
check('off on the holiday, worked the day before (Wed): 8 hrs × $12 = $96, reason names Wed 11/25', b.status === 'paid' && b.hours === 8 && near(b.pay, 96) && b.side === 'before' && holidayPayReason(b) === 'Worked the day before (Wed 11/25)');
const a = one(after)[0];
check('worked the day after (Fri), Part-Time: paid, reason names Fri 11/27', a.status === 'paid' && near(a.pay, 96) && holidayPayReason(a) === 'Worked the day after (Fri 11/27)');
const h = one(onDay)[0];
check('worked ON the holiday (12 hrs): holiday pay is the hours worked, 12 hrs = $144, reason "Worked on the holiday …"', h.status === 'paid' && h.side === 'on' && near(h.hours, 12) && near(h.pay, 144) && holidayPayReason(h) === 'Worked on the holiday — hours worked paid at time and a half');
{ const hs = all.filter(s => s.staff === 'H' && s.date === '2026-11-26')[0];
  check('…but their 12-hour holiday shift is paid at time and a half: 12 × $12 × 1.5 = $216 ($72 extra)', near(hs.shiftPay, 216) && near(hs.holPrem, 72) && near(hs.holPremHrs, 12)); }
check('a shift on an ordinary day has no time and a half', all.filter(s => s.staff === 'B' && s.date === '2026-11-25')[0].holPrem === 0 && near(all.filter(s => s.staff === 'B' && s.date === '2026-11-25')[0].shiftPay, 96));
check('worked neither the day before nor the day after: not paid, and says so', one(neither)[0].status === 'not_qualified' && holidayPayReason(one(neither)[0]) === 'No holiday pay — did not work the day before or the day after');
check('every staff type is eligible by default: PRN paid', one(prn)[0].status === 'paid' && near(one(prn)[0].pay, 96));
check('…Temporary (temp staff) paid', one(temp)[0].status === 'paid');
{ const extra = computeShiftsWithOT().concat([{ id: 'XX', staff: 'B', date: '2026-11-26', location: 'Usene House', start: '06:00', end: '14:00', hours: 8, shiftStatus: 'active', locRate: 12 }]);
  const both = holidayPayFor(before, '2026-11-21', '2026-12-04', extra);
  check('worked the day before AND the holiday: holiday pay once (8 hrs), not twice', both.length === 1 && both[0].status === 'paid' && both[0].hours === 8 && both[0].side === 'on'); }
global.PAY_CONFIG = { ...PAY_CONFIG, holidayPay: { types: ['Full-Time', 'Part-Time'] } };
check('PRN unticked in Pay Settings: not eligible, and the sheet says so', one(prn)[0].status === 'not_eligible' && holidayPayReason(one(prn)[0]) === 'No holiday pay — PRN staff are not eligible');
global.PAY_CONFIG = { ...PAY_CONFIG, holidayPay: { types: ['Full-Time'] } };
check('…a Part-Time person who worked the day after, with Part-Time unticked: not eligible', one(after)[0].status === 'not_eligible');
global.PAY_CONFIG = { ...PAY_CONFIG, holidayPay: undefined };
check('salary staff: the holiday is listed, with no pay added to the salary', one(salary).length === 1 && one(salary)[0].pay === 0);
{ const sw = holidayPayFor(salary, '2026-11-21', '2026-12-04', all.concat([{ id: 'SW', staff: 'S', date: '2026-11-25', hours: 8, shiftStatus: 'active', locRate: 12 }]));
  check('salary staff who worked the day before: 8.00 holiday hours shown, $0 extra (paid in the salary)', sw[0].status === 'paid' && sw[0].hours === 8 && sw[0].pay === 0 && sw[0].salaried === true); }
check('hours never show as "-0.00"', srHrs(-1e-12) === '0.00' && srHrs(-0.004) === '0.00' && srHrs(7.5) === '7.50');
check('a rejected shift the day before does not count as worked', one(rejected)[0].status === 'not_qualified');
check('a staff member hired after the holiday gets nothing for it', one(newHire).length === 0);
check('no own rate: the house rate is used ($12 at Usene House)', one(ownRate)[0].status === 'paid' && near(one(ownRate)[0].rate, 12));
check('an Inactive staff member is not paid holiday pay', one(inactive)[0].status === 'not_eligible');
global.LEAVE_REQUESTS = [{ staffId: 'N', type: 'vacation', startDate: '2026-11-25', endDate: '2026-11-25', hours: 8, status: 'approved' }];
check('approved time off the day before does not count as worked', one(neither)[0].status === 'not_qualified');
global.LEAVE_REQUESTS = [];

console.log('\nWaiting for the day after:\n');
TODAY = '2026-11-26';
check('on the holiday itself, with nothing worked the day before: pending until Fri 11/27', one(neither)[0].status === 'pending' && /paid if Fri 11\/27 is worked/.test(holidayPayReason(one(neither)[0])));
check('…a shift already entered for the day after counts', one(after)[0].status === 'paid');
check('…but the day before already worked: paid straight away', one(before)[0].status === 'paid');
TODAY = '2026-11-28';
check('once the day after has passed without work: not paid', one(neither)[0].status === 'not_qualified');
TODAY = '2026-12-07';

console.log('\nPay Settings:\n');
global.PAY_CONFIG = { ...PAY_CONFIG, holidayPay: { on: true, hours: 10, types: ['Full-Time', 'Part-Time', 'PRN'] } };
check('holiday pay hours can be changed (10 hrs → $120)', near(one(before)[0].pay, 120));
check('PRN ticked: PRN is paid', one(prn)[0].status === 'paid');
global.PAY_CONFIG = { ...PAY_CONFIG, holidayPay: { premium: false } };
check('time and a half turned off: the holiday shift is paid at the normal rate ($144)', near(computeShiftsWithOT().find(s => s.staff === 'H' && s.date === '2026-11-26').shiftPay, 144));
global.PAY_CONFIG = { ...PAY_CONFIG, holidayPay: { types: ['PRN', 'Temporary'] } };
check('Full-Time unticked: a Full-Time person working the holiday gets the normal rate, no time and a half', (x => x.holPrem === 0 && near(x.shiftPay, 144))(computeShiftsWithOT().find(s => s.staff === 'H' && s.date === '2026-11-26')));
global.PAY_CONFIG = { ...PAY_CONFIG, holidayPay: { on: false, hours: 8, types: ['Full-Time'] } };
check('holiday pay turned off: no time and a half either', near(computeShiftsWithOT().find(s => s.staff === 'H' && s.date === '2026-11-26').shiftPay, 144));
check('holiday pay turned off: no entries', one(before).length === 0);
global.PAY_CONFIG = { ...PAY_CONFIG, holidayPay: undefined, holidays: ['christmas'] };
check('Thanksgiving unticked in the holiday list: no holiday pay for it', one(before).length === 0);
global.PAY_CONFIG = { ...PAY_CONFIG, holidays: undefined, holidayPay: { hours: 99, types: ['Nobody'] } };
check('bad saved values fall back safely (8 hrs, no unknown types)', holidayPayConfig().hours === 8 && holidayPayConfig().types.length === 0);
global.PAY_CONFIG = { anchorDate: '2026-11-21', periodDays: 14, otThreshold: 80, mealBreakThresholdHours: 5 };

console.log('\nOn the Staff Timesheet Report:\n');
const r = srBuildStaffReport(before, '2026-11-21', '2026-12-04', all);
check('hours worked stay 32 (holiday pay is not hours worked)', near(r.totals.hours, 32) && near(r.totals.reg, 32) && near(r.totals.ot, 0));
check('holiday pay hours 8, holiday pay $96', near(r.totals.holHours, 8) && near(r.totals.holPay, 96));
check('gross pay $480 = $384 worked + $96 holiday', near(r.totals.regPay, 384) && near(r.totals.gross, 480));
check('week 1 pay $288 includes the holiday; week 2 unchanged at $192', near(r.weeks[0].pay, 288) && near(r.weeks[0].holHours, 8) && near(r.weeks[1].pay, 192) && r.weeks[1].holHours === 0);
const lines = srWeekLines(r, r.weeks[0], false);
const hl = lines.find(l => l.date === '2026-11-26');
check('the holiday pay line shows even without "List every day"', hl && hl.kind === 'holiday' && hl.hol.status === 'paid' && hl.text === 'Holiday pay — Thanksgiving Day · Worked the day before (Wed 11/25)');
const span = h => (h.match(/<td[^>]*>/g) || []).reduce((t, td) => t + Number((td.match(/colspan="(\d+)"/) || [0, 1])[1]), 0);
const row = srOffRowHtml(hl, 11, 'full', true);
check('full sheet row: 8.00 hrs, $96.00, "8.00 hrs × $12.00"', /<b>8\.00<\/b>/.test(row) && row.includes('$96.00') && row.includes('8.00 hrs × $12.00') && span(row) === 11 && span(srOffRowHtml(hl, 10, 'full', false)) === 10);
check('signature copy row fills its columns (7 with pay, 6 without)', span(srOffRowHtml(hl, 7, 'sign', true)) === 7 && span(srOffRowHtml(hl, 6, 'sign', false)) === 6);
check('the totals line reads "32.00 hrs worked + 8.00 holiday = 40.00 paid hrs"', srPaidHoursText(r.totals) === '32.00 hrs worked + 8.00 holiday = 40.00 paid hrs');
check('a note explains holiday pay is not hours worked and not overtime', r.notes.some(x => /Holiday pay: Thanksgiving Day \(11\/26\/2026\), 8\.00 hrs.*does not count toward overtime/.test(x.text)));
check('year to date gross includes the holiday pay', near(r.ytd.gross, 480));
console.log('\nHoliday hours in the totals (v149):\n');
{ const ht = srHoursTile(r);
  check('top box: "Total hours" 40.00, "32.00 worked + 8.00 holiday"', ht.label === 'Total hours' && ht.value === '40.00' && ht.sub === '32.00 worked + 8.00 holiday');
  const rn0 = srBuildStaffReport(neither, '2026-11-21', '2026-12-04', all);
  check('no holiday pay: the box stays "Total hours worked"', srHoursTile(rn0).label === 'Total hours worked');
  const loc = srHolLocRows(r, true);
  check('Hours by location: a "Holiday pay 11/26" row, 8.00 hrs, $12.00, $96.00', /Holiday pay <span[^>]*>11\/26<\/span>/.test(loc) && loc.includes('>8.00<') && loc.includes('$96.00') && loc.includes('$12.00'));
  check('…and a Total row matching the timesheet: 40.00 hrs, 32.00 regular, $480.00', /<td>Total<\/td><td class="sr-num">4<\/td><td class="sr-num">40\.00<\/td><td class="sr-num">32\.00<\/td>/.test(loc) && loc.includes('$480.00'));
  check('…no rows added when there is no holiday pay', srHolLocRows(rn0, true) === '');
  const html2 = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');
  check('week and period totals add the holiday hours (screen, signature copy and PDF)', (html2.match(/srHrs\(w\.hours \+ \(w\.holHours \|\| 0\)\)/g) || []).length === 3 && (html2.match(/srHrs\(T\.hours \+ \(T\.holHours \|\| 0\)\)/g) || []).length === 3);
  check('the holiday line above the total says "Included above:"', (html2.match(/Included above: holiday pay/g) || []).length === 3);
}
const rn = srBuildStaffReport(neither, '2026-11-21', '2026-12-04', all);
const nl = srWeekLines(rn, rn.weeks[0], true).find(l => l.date === '2026-11-26');
check('not qualified, every day listed: "Holiday — Thanksgiving Day · No hours recorded · No holiday pay — …"', nl.text === 'Holiday — Thanksgiving Day · No hours recorded · No holiday pay — did not work the day before or the day after' && rn.totals.holPay === 0);
check('not qualified, short list: the holiday is left out like any day off', !srWeekLines(rn, rn.weeks[0], false).some(l => l.date === '2026-11-26'));
TODAY = '2026-11-26';
const rp = srBuildStaffReport(neither, '2026-11-21', '2026-12-04', computeShiftsWithOT());
check('pending holiday pay: listed even on a short list, and flagged to settle first', srWeekLines(rp, rp.weeks[0], false).some(l => l.date === '2026-11-26' && /pending/.test(l.text)) && rp.notes.some(x => x.level === 'action' && /holiday pay is not decided yet/.test(x.text)));
TODAY = '2026-12-07';
const rh = srBuildStaffReport(onDay, '2026-11-21', '2026-12-04', all);
const rhl = srWeekLines(rh, rh.weeks[0], false).filter(l => l.date === '2026-11-26' || (l.x && l.x.date === '2026-11-26'));
check('worked the holiday: a "Holiday pay — Thanksgiving Day · Worked on the holiday …" line (8 hrs), then the shift', rhl.length === 2 && rhl[0].hol && rhl[0].hol.side === 'on' && rhl[0].text === 'Holiday pay — Thanksgiving Day · Worked on the holiday — hours worked paid at time and a half' && rhl[1].kind === 'shift');
check('…12 hrs at time and a half ($216) + 12 hrs holiday pay ($144): gross $360, hours worked 12, overtime 0', near(rh.totals.hours, 12) && near(rh.totals.holHours, 12) && near(rh.totals.holPrem, 72) && near(rh.totals.gross, 360) && near(rh.totals.ot, 0));
check('…Gross pay reads "$144.00 reg + $72.00 holiday ½-time + $144.00 holiday + $0.00 OT"', srGrossSub(rh.totals) === '$144.00 reg + $72.00 holiday ½-time + $144.00 holiday + $0.00 OT');
{ const extra = computeShiftsWithOT().concat([]); global.SHIFTS.push(sh('H', '2026-11-25', '06:00', '14:00'));
  const rb = srBuildStaffReport(onDay, '2026-11-21', '2026-12-04', computeShiftsWithOT());
  const lb = srWeekLines(rb, rb.weeks[0], false).filter(l => l.date === '2026-11-26' || (l.x && l.x.date === '2026-11-26'));
  check('worked the day before AND the holiday: one holiday pay line (the 12 hrs worked that day), then the shift at time and a half', lb.length === 2 && lb[0].hol && lb[0].hol.status === 'paid' && lb[1].x.holPrem > 0 && near(rb.totals.holHours, 12));
  check('…gross = $96 (Wed) + $216 (12-hour holiday shift × $18) + $144 holiday pay = $456', near(rb.totals.gross, 456));
  global.SHIFTS.pop(); }
const rs = srBuildStaffReport(salary, '2026-11-21', '2026-12-04', all);
check('salary sheet: the holiday is listed (not qualified here), no holiday hours or pay', (rs.holidays || []).length === 1 && !rs.totals.holHours && !rs.totals.holPay);
const rOther = srBuildStaffReport(before, '2026-11-21', '2026-12-04', all, 'Office');
check('a sheet for another house only does not show the home house holiday pay', rOther.totals.holHours === 0);

console.log('\nOvertime is not affected:\n');
global.SHIFTS.push(...['2026-11-21', '2026-11-22', '2026-11-24', '2026-11-28', '2026-11-29', '2026-12-01', '2026-12-02', '2026-12-04'].map(d => sh('B', d, '06:00', '14:00')));
const all2 = computeShiftsWithOT();
const r2 = srBuildStaffReport(before, '2026-11-21', '2026-12-04', all2);
check('96 hrs worked → 16 OT hrs, exactly as without the holiday (8 holiday hrs do not push it up)', near(r2.totals.hours, 96) && near(r2.totals.ot, 16) && near(r2.totals.holHours, 8));
check('gross = worked pay + $96 holiday', near(r2.totals.gross, r2.totals.regPay + r2.totals.otPay + 96));
{ global.SHIFTS.push(sh('B', '2026-12-03', '14:00', '22:00'), sh('B', '2026-11-26', '06:00', '14:00'));
  const r3 = srBuildStaffReport(before, '2026-11-21', '2026-12-04', computeShiftsWithOT());
  const hs = r3.rows.find(x => x.date === '2026-11-26');
  check('holiday hours count toward overtime like any hours worked (112 hrs → 32 OT)', near(r3.totals.hours, 112) && near(r3.totals.ot, 32));
  check('holiday hours are still regular here (OT came later), paid ×1.5 = $144', near(hs.reg, 8) && near(hs.pay, 144));
  global.SHIFTS.splice(-2, 2); }
global.SHIFTS = global.SHIFTS.slice(0, -8);

console.log('\nPayroll and pay stubs:\n');
const rows = buildPayrollDetailRows(computeShiftsWithOT()[0].period, '2026-11-21');
const hb = rows.find(x => x.staffId === 'B' && x.isHoliday);
check('payroll has a holiday pay row for the qualifying staff member: 8 hrs, $96', hb && near(hb.holHrs, 8) && near(hb.gross, 96) && hb.holNames === 'Thanksgiving Day' && hb.wk1OT === 0 && hb.wk2OT === 0);
check('holiday pay rows for the holiday itself, the day before, day after, PRN and Temporary', ['H', 'B', 'A', 'P', 'T', 'O'].every(id => rows.some(x => x.isHoliday && x.staffId === id)));
check('no holiday pay row for neither, salary, Inactive, rejected-only or new-hire staff', !rows.some(x => x.isHoliday && ['N', 'S', 'I', 'R', 'NH'].includes(x.staffId)));
check('worked the holiday: $216 shift (extra $72 kept for the pay stub) + $144 holiday pay = $360 on payroll', (g => near(g.gross, 216) && near(g.holPrem, 72) && near(g.holPremHrs, 12))(rows.find(x => x.staffId === 'H' && !x.isHoliday)) && near(rows.filter(x => x.staffId === 'H').reduce((t, x) => t + x.gross, 0), 360));
const gB = rows.filter(x => x.staffId === 'B').reduce((s, x) => s + x.gross, 0);
check('the staff member\'s gross on payroll is $480 (same as the timesheet)', near(gB, 480));
const html = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');
check('pay stubs list the time and a half on its own line (screen and PDF)', (html.match(/Holiday time and a half \(extra/g) || []).length === 2);
check('pay stubs (screen and PDF) list "Holiday pay — <name>"', (html.match(/Holiday pay \\u2014 \$\{(esc\()?r\.holNames/g) || []).length === 2);
check('Pay Settings has the holiday pay switch, hours and who gets it', html.includes('id="cfg-holpay-on"') && html.includes('id="cfg-holpay-hours"') && html.includes('id="cfg-holpay-types"'));

console.log('\nSaved on the server:\n');
const srv = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
{ const a = srv.indexOf('const ISO_DATE'), b = srv.indexOf('function validateStaffHistory'); eval(srv.slice(a, b).replace(/^const (\w+)/gm, 'global.$1')); }
check('holidayPay is kept with the pay settings', PAY_CONFIG_EXTRA_KEYS.includes('holidayPay') && JSON.parse(payConfigExtraTo({ holidayPay: { on: true, hours: 8, types: ['Full-Time'] } })).holidayPay.hours === 8);
check('good settings pass', validatePayConfigExtra({ holidayPay: { on: true, hours: 8, types: ['Full-Time', 'Part-Time'] } }) === null);
check('hours 0 or 25 are refused', /more than 0 and no more than 24/.test(validatePayConfigExtra({ holidayPay: { hours: 0 } })) && /no more than 24/.test(validatePayConfigExtra({ holidayPay: { hours: 25 } })));
check('an unknown staff type is refused', /can only be given to/.test(validatePayConfigExtra({ holidayPay: { types: ['Volunteer'] } })));
check('on must be true or false', /turned on or off/.test(validatePayConfigExtra({ holidayPay: { on: 'yes' } })));
check('time and a half must be true or false', /Time and a half on holidays must be turned on or off/.test(validatePayConfigExtra({ holidayPay: { premium: 1 } })) && validatePayConfigExtra({ holidayPay: { premium: false } }) === null);
check('only an admin can change it (it is checked with the pay settings)', /deepChanged\(incomingPC\.holidayPay/.test(srv));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
