// Standalone test for the Management Report (v126). Like the other
// standalone tests, it pulls the real functions straight out of the live HTML
// file on every run, so it can never drift from what actually ships.
process.env.TZ = 'America/New_York';
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');

function extractFunctions(names) {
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
function extractConst(startText, endText) {
  const a = html.indexOf(startText), b = html.indexOf(endText, a);
  if (a < 0 || b < 0) throw new Error(`${startText} not found in the live HTML file`);
  return html.slice(a, b + endText.length);
}
{
  const a = html.indexOf('const SHIFT_TYPES = ['), b = html.indexOf('\n', html.indexOf('const SHIFT_OTHER ='));
  eval(html.slice(a, b).replace('const SHIFT_TYPES', 'global.SHIFT_TYPES').replace('const SHIFT_OTHER', 'global.SHIFT_OTHER'));
}
eval(extractConst('const MR_GROUPS = {', '\n};').replace('const MR_GROUPS', 'global.MR_GROUPS'));
{
  const a = html.indexOf('const MR_SHIFT_STARTS'), b = html.indexOf('\n', html.indexOf('const MR_LATE_CONT'));
  eval(html.slice(a, b).replace('const MR_SHIFT_STARTS', 'global.MR_SHIFT_STARTS').replace('const MR_LATE_MIN', 'global.MR_LATE_MIN').replace('const MR_LATE_CONT', 'global.MR_LATE_CONT'));
}
{
  const a = html.indexOf('const MR_SLOTS'), b = html.indexOf('\n', a);
  eval(html.slice(a, b).replace('const MR_SLOTS', 'global.MR_SLOTS'));
}
{ const a = html.indexOf('const MR_CHANGE_RULE'), b = html.indexOf('\n', a); eval(html.slice(a, b).replace('const MR_CHANGE_RULE', 'global.MR_CHANGE_RULE')); }
{
  const a = html.indexOf('const MR_SWOT_RULES'), b = html.indexOf('};', a) + 2;
  eval(html.slice(a, b).replace('const MR_SWOT_RULES', 'global.MR_SWOT_RULES'));
}
{
  const a = html.indexOf('const MR_BLUE'), b = html.indexOf('\n', a);
  eval(html.slice(a, b).replace('const MR_BLUE', 'global.MR_BLUE').replace(', MR_GREY', '; global.MR_GREY').replace(', MR_INK', '; global.MR_INK').replace(', MR_DIM', '; global.MR_DIM'));
}


eval(extractFunctions([
  'srLeaveOn', 'calendarDayDiff', 'periodIndexForDate', 'periodBoundsByIndex', 'getPeriodForDate', 'fmtPeriod',
  'calcClockHours', 'clockEntryMissingMealBreak', 'shiftMissingMealBreak', 'getLocRate', 'getLocOTMult', 'shiftPayRate',
  'otByLocationOn', 'otRuleText', 'staffHistoryValue', 'staffLocOn', 'staffRateOn', 'computeShiftsWithOT', 'formatDateDisplay', 'formatTimeDisplay', 'stMin', 'shiftTypeOf', 'shiftTypeMap', 'shiftTypeText',
  'srAddDays', 'srDayName', 'srShortDate', 'srTime', 'srHrs', 'srWeekStart', 'srBuildStaffReport', 'srIsOffice',
  'officeBreakMinutes', 'isOfficeLocation', 'isWeekendDate', 'isTempStaff', 'staffById', 'shiftBreakMin', '$fmt', 'esc',
  'mrGroupOf', 'mrH', 'mrPct', 'mrChange', 'mrName', 'mrLocalISO', 'mrMin', 'mrClock', 'mrDur', 'mrLateBy', 'mrMerge', 'mrUnion', 'mrCoverage', 'mrLateness', 'mrCoverText', 'mrCoverPlain', 'mrCut', 'mrChartH', 'mrChartV', 'mrCharts', 'mrShortPeriod', 'locShiftStaffDefault', 'locShiftStaff', 'locShiftStaffOn', 'locShiftStaffHistoryWith', 'locHasAllocation', 'mrObservedStaffing', 'mrDow', 'mrStaffingChanges', 'mrChangeText', 'mrSeenHtml', 'mrStaffing', 'mrPeriodsEnding', 'mrCompliance', 'mrBuildManagementReport', 'mrSwot', 'mrSwotHtml', 'mrRuns', 'mrPersonDetail', 'mrPersonHtml', 'mrStaffReportHtml', 'mrHead', 'mrFoot', 'mrBar',
  'mrHead', 'mrFoot', 'mrBar', 'mrReportHtml'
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

global.ASO_LOGO = 'data:image/png;base64,';

let passed = 0, failed = 0;
function check(name, condition) {
  if (condition) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}`); }
}
const near = (a, b) => Math.abs(a - b) < 0.005;

global.PAY_CONFIG = { anchorDate: '2026-09-27', periodDays: 14, otThreshold: 80, otByLocation: true, mealBreakThresholdHours: 5, officeBreakMin: 30 };
global.LOCATIONS = ['Usene House', 'Gabriella House', 'Benjamin House', 'Atima House', 'Office'].map(name => ({ name, rate: 15, mult: 1.5 }));
global.APPROVED_EXCEPTIONS = []; global.CLOCK_ENTRIES = []; global.CLOCK_BREAKS = []; global.LEAVE_REQUESTS = [];

const S = (id, first, last, title, loc, extra) => Object.assign({ id, first, last, title, type: 'Full-Time', loc, rate: 15, status: 'Active', payType: 'hourly' }, extra || {});
global.STAFF = [
  S('S1', 'Nancy', 'Gbollie', 'DSP', 'Usene House'),
  S('S2', 'Wadiyah', 'Campbell', 'DSP', 'Lead Staff'),           // home location where no shifts are worked
  S('S3', 'Joseph', 'Kollie', 'DSP', 'Usene House'),             // splits his time between two houses
  S('S4', 'Simeon', 'Barwu', 'DSP', 'Office'),                   // Office staff, even though the title is DSP
  S('S5', 'Ribekia', 'Jenkins', 'Manager', 'Office'),
  S('S6', 'Pat', 'Lead', 'Program Manager', 'Atima House'),      // in neither report
  S('S7', 'Nancy', 'Gbollie', 'DSP', 'Usene House', { status: 'Inactive' }), // second record, same name
  S('S8', 'Theo', 'Browne', 'Administrator', 'Office', { payType: 'salary' }),
  S('S9', 'Zula', 'Robinson,', 'DSP', 'Office')
];
let n = 0;
const hrs = (a, b) => { const [sh, sm] = a.split(':').map(Number); const [eh, em] = b.split(':').map(Number); let s = sh * 60 + sm, e = eh * 60 + em; if (e <= s) e += 1440; return (e - s) / 60; };
const sh = (staff, date, location, start, end, extra) => Object.assign({ id: 'T' + (++n), staff, date, location, start, end, hours: hrs(start, end), source: 'manual', shiftStatus: 'active' }, extra || {});
const days = (from, count) => Array.from({ length: count }, (_, i) => { const d = new Date(from + 'T12:00:00'); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); });

const shifts = [];
// Nancy: 12 double shifts (16 h) at home in period 1 = 192 h; 6 in period 2 = 96 h.
days('2026-09-27', 12).forEach(d => shifts.push(sh('S1', d, 'Usene House', '06:00', '22:00')));
days('2026-10-11', 6).forEach(d => shifts.push(sh('S1', d, 'Usene House', '06:00', '22:00')));
// Wadiyah: 8-hour shifts, 13 days in a row, at two houses, never at "Lead Staff" = 104 h in period 1.
days('2026-09-28', 13).forEach((d, i) => shifts.push(sh('S2', d, i % 2 ? 'Benjamin House' : 'Gabriella House', '06:00', '14:00')));
// Joseph: 6 x 8 h at Usene + 4 x 12 h at Gabriella = 96 h; one day of 25.5 h across both houses.
days('2026-10-11', 6).forEach(d => shifts.push(sh('S3', d, 'Usene House', '06:00', '14:00')));
days('2026-10-18', 4).forEach(d => shifts.push(sh('S3', d, 'Gabriella House', '19:00', '07:00')));
shifts.push(sh('S3', '2026-10-17', 'Usene House', '06:00', '14:00'));
shifts.push(sh('S3', '2026-10-17', 'Usene House', '14:00', '22:00'));      // 16 h at Usene …
shifts.push(sh('S3', '2026-10-17', 'Gabriella House', '22:00', '07:30'));  // … plus 9.5 h = 25.5 h on 10/17
// Office: Simeon weekday 9–5 with no break taken off (8 h), and one Saturday.
days('2026-10-12', 5).forEach(d => shifts.push(sh('S4', d, 'Office', '09:00', '17:00')));
shifts.push(sh('S4', '2026-10-17', 'Office', '09:00', '17:00'));
// Simeon covers a house shift.
shifts.push(sh('S4', '2026-10-18', 'Atima House', '06:00', '14:00'));
// Ribekia weekday with the break already taken off.
shifts.push(sh('S5', '2026-10-13', 'Office', '09:00', '17:00', { hours: 7.5, breakMin: 30 }));
// Program manager at a house: in neither report.
shifts.push(sh('S6', '2026-10-13', 'Atima House', '09:00', '17:00'));
// Inactive duplicate record with hours.
shifts.push(sh('S7', '2026-10-14', 'Usene House', '22:00', '06:00'));
// Salaried administrator.
shifts.push(sh('S8', '2026-10-14', 'Office', '08:00', '18:00', { hours: 9.5, breakMin: 30 }));
// A shift at a location that is not on the Locations page, and a rejected one.
shifts.push(sh('S9', '2026-10-15', 'Ofice', '09:00', '13:00'));
shifts.push(sh('S1', '2026-10-24', 'Usene House', '06:00', '14:00', { shiftStatus: 'rejected', rejectedReason: 'Duplicate' }));
// Outside the report dates: must be left out.
shifts.push(sh('S1', '2026-10-25', 'Usene House', '06:00', '14:00'));
global.SHIFTS = shifts;

const all = computeShiftsWithOT();
const locNames = LOCATIONS.map(l => l.name);
const status = { final: true, short: 'FINAL', text: 'Final — payroll confirmed' };
const periods = mrPeriodsEnding('2026-10-11', 2).map((p, i) => ({ ...p, status: i === 0 ? status : { final: false, short: 'DRAFT', text: 'Draft' } }));

console.log('\nWho goes in which report:\n');
check('a DSP at a house is in the DSP report', mrGroupOf(STAFF[0]) === 'dsp');
check('a DSP whose home is "Lead Staff" is in the DSP report', mrGroupOf(STAFF[1]) === 'dsp');
check('a DSP whose home is the Office is in the Office report', mrGroupOf(STAFF[3]) === 'office');
check('a Manager at the Office is in the Office report', mrGroupOf(STAFF[4]) === 'office');
check('a Program Manager based at a house is in neither report', mrGroupOf(STAFF[5]) === 'other');
check('a blank job title counts as DSP (the Staff Register default)', mrGroupOf(S('X', 'A', 'B', '', 'Usene House')) === 'dsp');

console.log('\nPay periods:\n');
check('two periods ending with the one that starts 10/11, oldest first',
  periods.length === 2 && periods[0].start === '2026-09-27' && periods[0].end === '2026-10-10' && periods[1].start === '2026-10-11' && periods[1].end === '2026-10-24');
const one = mrPeriodsEnding('2026-11-08', 1)[0];
check('a period across the November clock change still runs Sunday to Saturday (11/08 – 11/21)', one.start === '2026-11-08' && one.end === '2026-11-21');
check('period label reads MM/DD – MM/DD/YYYY', periods[1].label === '10/11 – 10/24/2026');

const D = mrBuildManagementReport('dsp', periods, all, STAFF, locNames);
const O = mrBuildManagementReport('office', periods, all, STAFF, locNames);

console.log('\nDSP report — totals agree with the timesheets:\n');
const dspIds = new Set(STAFF.filter(s => mrGroupOf(s) === 'dsp').map(s => s.id));
const inRange = all.filter(s => s.date >= '2026-09-27' && s.date <= '2026-10-24' && s.shiftStatus !== 'rejected' && dspIds.has(s.staff));
check('only DSP staff with hours are listed (Nancy, Wadiyah, Joseph, and the second Nancy record)', D.persons.length === 4 && D.persons.every(a => dspIds.has(a.staff.id)));
check('total hours = every DSP shift in the dates, rejected and later shifts left out', near(D.totals.hours, inRange.reduce((a, s) => a + s.hours, 0)));
check('total overtime = the overtime the pay engine gives those shifts', near(D.totals.ot, inRange.reduce((a, s) => a + s.otHrs, 0)));
check('regular + overtime = total hours', near(D.totals.reg + D.totals.ot, D.totals.hours));
check('hours by location add up to the total', near(D.locations.reduce((a, l) => a + l.hours, 0), D.totals.hours));
check('overtime by location adds up to the total', near(D.locations.reduce((a, l) => a + l.ot, 0), D.totals.ot));
check('each person\'s period overtime adds up to their overtime', D.persons.every(a => near(a.per.reduce((s, c) => s + (c ? c.ot : 0), 0), a.ot)));
check('the periods add up to the totals', near(D.periods.reduce((a, p) => a + p.hours, 0), D.totals.hours) && D.periods.reduce((a, p) => a + p.shifts, 0) === D.totals.shifts);
check('the rejected shift is counted as rejected, not as hours', D.totals.rejected === 1);
const nancy = D.persons.find(a => a.staff.id === 'S1');
check('Nancy: 192 + 96 = 288 hours, 112 + 16 = 128 overtime', near(nancy.total, 288) && near(nancy.ot, 128));
check('Nancy: 18 shifts of 16 hours or more', nancy.long16 === 18);
check('Nancy: average per week = 288 / 4 weeks = 72', near(nancy.avgWeek, 72));
check('double shifts are counted per period (12 and 6)', D.periods[0].doubles >= 12 && D.periods[1].doubles >= 6);

console.log('\nThe overtime rule check:\n');
const wad = D.persons.find(a => a.staff.id === 'S2');
check('Wadiyah: 104 hours, all at other houses, no overtime paid (home-location rule)', near(wad.total, 104) && near(wad.awayHours, 104) && near(wad.ot, 0));
check('Wadiyah: hours above 40 in a workweek counted per full week', near(wad.over40, Math.max(0, 48 - 40) + Math.max(0, 56 - 40)));
check('Wadiyah: all of that is "not paid as overtime"', near(wad.gap, wad.over40) && wad.gapPeriods === 1);
check('Wadiyah: overtime if every location counted = 104 − 80 = 24', near(wad.allLoc, 24));
check('Nancy: 8 and 80 estimate takes the larger count in each period (112 over 80, then 48 over 8 a day)', near(nancy.e880, (192 - 80) + 6 * 8));
const jos = D.persons.find(a => a.staff.id === 'S3');
check('Joseph: home hours and hours away are split correctly', near(jos.homeHours, 6 * 8 + 16) && near(jos.awayHours, 4 * 12 + 9.5));
check('the totals of the rule check are the sum of the people', near(D.totals.gap, D.persons.reduce((a, p) => a + p.gap, 0)) && near(D.totals.over40, D.persons.reduce((a, p) => a + p.over40, 0)));
check('the 8 and 80 line is offered for 14-day pay periods', D.is14 === true);
check('a finding states the rule gap in hours', D.findings.some(f => f.title === 'Overtime rule' && f.text.includes(mrH(D.totals.gap))));
check('a legal review is the first action when hours above 40 were not paid as overtime', D.actions[0] && D.actions[0].type === 'Legal');

console.log('\nLocations, fatigue and data issues:\n');
check('Wadiyah is flagged: home location where no shifts are worked', D.homeless.length === 1 && D.homeless[0].staff.id === 'S2');
check('…and that is an action for the HR Manager', D.actions.some(a => a.type === 'HR data' && a.action.includes('Wadiyah Campbell')));
check('more than 24 hours on duty on 10/17 is found for Joseph (25.5 hrs)', D.fatigue.over24.some(x => x.name === 'Joseph Kollie' && x.date === '2026-10-17' && near(x.hours, 25.5)));
check('13 days in a row is found for Wadiyah', D.fatigue.streaks.some(x => x.name === 'Wadiyah Campbell' && x.len === 13));
check('a workweek of 60+ hours is found for Nancy (96 hrs)', D.fatigue.highWeeks.some(x => x.name === 'Nancy Gbollie' && near(x.hours, 96)));
check('shifts longer than 16 hours are listed (none here: Nancy\'s are exactly 16)', D.fatigue.over16.length === 0);
const iss = t => D.issues.find(i => i.what.startsWith(t));
check('issue: inactive record with hours', !!iss('Staff record is Inactive'));
check('issue: two staff records for one name', !!iss('More than one staff record') && iss('More than one staff record').where.includes('S1') && iss('More than one staff record').where.includes('S7'));
check('issue: home location where no shifts are worked', !!iss('Home location where no shifts'));
check('issue: pay period not confirmed for payroll', !!iss('Pay period not confirmed') && iss('Pay period not confirmed').where === '10/11 – 10/24/2026');
check('issue: rejected shifts are noted as information', !!iss('Rejected shifts'));
check('Usene House: no one from another location worked there', D.locations.find(l => l.name === 'Usene House').everVisited === false);
check('Gabriella House: visiting staff are counted per period', D.locations.find(l => l.name === 'Gabriella House').per[0].visitors === 1 && D.locations.find(l => l.name === 'Gabriella House').per[1].visitors === 1);

console.log('\nOffice report:\n');
const offIds = new Set(STAFF.filter(s => mrGroupOf(s) === 'office').map(s => s.id));
check('only Office staff are listed (Simeon, Ribekia, Theo, Zula)', O.persons.length === 4 && O.persons.every(a => offIds.has(a.staff.id)));
check('no house staff hours leak into the Office report', !O.persons.some(a => dspIds.has(a.staff.id)));
check('Simeon\'s house shift shows as hours at another location', near(O.persons.find(a => a.staff.id === 'S4').awayHours, 8));
const oi = t => O.issues.find(i => i.what.startsWith(t));
check('issue: Office weekday shifts with no break taken off (Simeon\'s 5 weekdays, not Saturday, not Ribekia)', !!oi('Office weekday shifts') && oi('Office weekday shifts').where.startsWith('5 shifts') && !oi('Office weekday shifts').where.includes('Ribekia'));
check('issue: salaried staff are named and left out of the rule check', !!oi('Marked as paid a fixed salary') && near(O.persons.find(a => a.staff.id === 'S8').gap, 0));
check('issue: a shift at a location not on the Locations page ("Ofice")', !!oi('Shifts at a location that is not on the Locations page'));
check('issue: name with extra characters ("Robinson,")', !!oi('Name has extra characters'));

check('no staffing advice for a house where an Office person only covered a shift', !O.actions.some(a => a.type === 'Staffing' && a.action.includes('Atima House')));

console.log('\nWith all locations combined (Pay Period Setup switch off):\n');
global.PAY_CONFIG = { ...PAY_CONFIG, otByLocation: false };
const D2 = mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames);
const wad2 = D2.persons.find(a => a.staff.id === 'S2');
check('Wadiyah is then paid 24 overtime hours', near(wad2.ot, 24));
check('the "if every location counted" line is not needed', D2.homeFirst === false);
global.PAY_CONFIG = { ...PAY_CONFIG, otByLocation: true };

console.log('\nOn paper:\n');
const htmlOut = mrReportHtml(D, { showPay: true, appendix: true }, { generatedAt: '12/02/2026, 11:45 AM', generatedBy: 'Admin', rangeText: '09/27/2026 – 10/24/2026' });
check('nine pages: summary, house hours, SWOT, charts, hours, rule check, locations and fatigue, lateness, each person (no issues and actions page)', (htmlOut.match(/<section class="sr-sheet mr-sheet">/g) || []).length === 9 && !htmlOut.includes('Recommended actions') && !htmlOut.includes('Data and system issues'));
check('no "undefined" or "NaN" anywhere in the report', !/undefined|NaN/.test(htmlOut));
check('the group, the dates and the rule are printed', htmlOut.includes('DSP staff — houses') && htmlOut.includes('09/27/2026 – 10/24/2026') && htmlOut.includes(otRuleText()));
check('overtime pay is shown when asked', htmlOut.includes('Overtime pay'));
check('charts are drawn: a charts page (periods, locations, people, lateness), the rule check, and locations and fatigue', (htmlOut.match(/<figure class="mr-chart">/g) || []).length >= 7 && htmlOut.includes('Charts at a glance'));
check('every chart has a title for screen readers and no blank values', (htmlOut.match(/<svg [^>]*aria-label="[^"]+"/g) || []).length === (htmlOut.match(/<figure class="mr-chart">/g) || []).length);
const noCharts = mrReportHtml(D, { showPay: false, appendix: true, charts: false }, { generatedAt: '', generatedBy: '', rangeText: '' });
check('no charts and no charts page when the Charts box is off', !noCharts.includes('mr-chart') && !noCharts.includes('Charts at a glance'));
check('a chart bar is as long as its number (largest = full width, half = half)', (() => { const c = mrChartH('t', [{ label: 'a', value: 10, text: '10' }, { label: 'b', value: 5, text: '5' }]); const w = [...c.matchAll(/<rect x="150" y="\d+" width="([\d.]+)"/g)].map(m => +m[1]); return w.length === 2 && near(w[1] * 2, w[0]); })());
check('a chart with only zeros draws no bars and no NaN', (() => { const c = mrChartH('t', [{ label: 'a', value: 0, text: '0' }]); return !/NaN/.test(c) && /width="0\.0"/.test(c); })());
check('the blue bar is the one the chart is about (overtime paid)', /Paid \(current rule\)[\s\S]*?fill="#0b5fa8"/.test(htmlOut));
const noPay = mrReportHtml(D, { showPay: false, appendix: false }, { generatedAt: '', generatedBy: '', rangeText: '' });
check('no pay amounts and no last page when those boxes are off', !noPay.includes('OT pay') && (noPay.match(/<section class="sr-sheet mr-sheet">/g) || []).length === 8);
const noLate = mrReportHtml(D, { showPay: false, appendix: false, late: false }, { generatedAt: '', generatedBy: '', rangeText: '' });
check('no lateness page when that box is off', !noLate.includes('Lateness by house') && (noLate.match(/<section class="sr-sheet mr-sheet">/g) || []).length === 7);
{
  const evil = S('S10', '<b>x', 'y', 'DSP', 'Office');
  global.SHIFTS = SHIFTS.concat([sh('S10', '2026-10-13', 'Office', '09:00', '13:00')]);
  const out = mrReportHtml(mrBuildManagementReport('office', periods, computeShiftsWithOT(), STAFF.concat([evil]), locNames), { showPay: false, appendix: true }, { generatedAt: '', generatedBy: '', rangeText: '' });
  check('names are escaped on paper', out.includes('&lt;b&gt;x') && !out.includes('<b>x'));
  global.SHIFTS = shifts;
}

{
  const long = mrPeriodsEnding('2026-11-08', 13);
  const L = mrBuildManagementReport('dsp', long, all, STAFF, locNames);
  const out = mrReportHtml(L, { showPay: false, appendix: true }, { generatedAt: '', generatedBy: '', rangeText: '' });
  check('13 pay periods: the tables show totals only (no per-period columns) and nothing is undefined', !out.includes('<th class="sr-num">10/11 – 10/24/2026</th>') && out.includes('the CSV has every period') && !/undefined|NaN/.test(out));
  check('13 pay periods: the 2-period hours plus the one later shift (10/25, 8 hrs)', near(L.totals.hours, D.totals.hours + 8));
}


console.log('\nLateness (6 AM / 2 PM / 10 PM, 15 minutes or more):\n');
check('6:10 AM is not late (under 15 minutes)', mrLateBy('06:10').minutes === 10);
check('2:15 PM is late by 15 minutes', mrLateBy('14:15').sched === 840 && mrLateBy('14:15').minutes === 15);
check('11:00 PM is 1 hour after 10 PM', mrLateBy('23:00').sched === 1320 && mrLateBy('23:00').minutes === 60);
check('12:30 AM belongs to 10 PM the day before (2 h 30 min)', mrLateBy('00:30').dayBefore === true && mrLateBy('00:30').minutes === 150);
check('1:00 PM is early for 2 PM — not 7 hours late for 6 AM', mrLateBy('13:00').minutes === 0 && mrLateBy('13:00').early === true && mrLateBy('13:00').sched === 840);
check('9:00 AM is 3 hours late for 6 AM', mrLateBy('09:00').sched === 360 && mrLateBy('09:00').minutes === 180);
check('10:00 AM, exactly half way, counts as 4 hours late', mrLateBy('10:00').minutes === 240);
check('5:45 AM is early for 6 AM, not 7 h 45 min late for 10 PM', mrLateBy('05:45').minutes === 0 && mrLateBy('05:45').early === true);
check('9:30 PM is early for 10 PM', mrLateBy('21:30').minutes === 0);
check('6:00 AM exactly is on time', mrLateBy('06:00').minutes === 0);
check('durations read plainly', mrDur(25) === '25 min' && mrDur(150) === '2 h 30 min' && mrDur(60) === '1 h 00 min');
{
  const keep = global.SHIFTS;
  global.STAFF = STAFF.concat([S('L1', 'Lea', 'Late', 'DSP', 'Atima House'), S('L2', 'Ola', 'Office', 'Administrator', 'Office')]);
  global.SHIFTS = [
    sh('L1', '2026-10-12', 'Atima House', '06:20', '14:00'),   // 20 min late
    sh('L1', '2026-10-13', 'Atima House', '06:10', '14:00'),   // 10 min: not late
    sh('L1', '2026-10-14', 'Atima House', '14:15', '22:00'),   // 15 min: late
    sh('L1', '2026-10-15', 'Atima House', '23:00', '07:00'),   // 1 h late
    sh('L1', '2026-10-16', 'Atima House', '06:00', '14:00'),   // on time …
    sh('L1', '2026-10-16', 'Usene House', '14:20', '22:00'),   // … carries straight on (20 min after): not counted
    sh('L1', '2026-10-17', 'Usene House', '07:00', '15:00', { shiftStatus: 'rejected' }), // rejected: not counted
    sh('L1', '2026-10-18', 'Usene House', '07:30', '15:00'),   // 1 h 30 min late, at another house
    sh('L2', '2026-10-13', 'Office', '09:30', '17:00')         // Office: not checked
  ];
  const R = mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames);
  const L = R.late;
  // Who covered (v131): run again with other staff at the houses.
  global.STAFF = STAFF.concat([S('C1', 'Cora', 'Cover', 'DSP', 'Atima House'), S('C2', 'Dan', 'Double', 'DSP', 'Atima House'), S('C3', 'Ned', 'Night', 'DSP', 'Usene House')]);
  global.SHIFTS = SHIFTS.concat([
    sh('C1', '2026-10-11', 'Atima House', '22:00', '06:30'),   // stays 30 min past 6 AM on 10/12: covers Lea's 20 minutes
    sh('C2', '2026-10-15', 'Atima House', '14:00', '06:00'),   // double: on duty when Lea is late at 10 PM on 10/15
    sh('C3', '2026-10-17', 'Usene House', '22:00', '07:00')    // stays to 7 AM on 10/18: covers 60 of Lea's 90 minutes
  ]);
  const L2 = mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames).late;
  const it = d => L2.items.find(x => x.date === d);
  check('who covered: Cora Cover stayed until 6:30 AM and covered all 20 minutes; no gap', it('2026-10-12').coveredBy.length === 1 && it('2026-10-12').coveredBy[0].name === 'Cora Cover' && it('2026-10-12').coveredMin === 20 && it('2026-10-12').emptyMin === 0);
  check('who covered: nobody at the house for the 15 minutes on 10/14', it('2026-10-14').coveredBy.length === 0 && it('2026-10-14').onDuty.length === 0 && it('2026-10-14').emptyMin === 15);
  check('who covered: Dan Double on a double shift is "also on duty", not a stay-over; no gap', it('2026-10-15').coveredBy.length === 0 && it('2026-10-15').onDuty[0].name === 'Dan Double' && it('2026-10-15').emptyMin === 0);
  check('who covered: Ned Night stayed until 7:00 AM, 60 of 90 minutes; 30 minutes with no one', it('2026-10-18').coveredBy[0].name === 'Ned Night' && it('2026-10-18').coveredMin === 60 && it('2026-10-18').emptyMin === 30);
  check('totals: 80 minutes covered by staying over, 45 minutes with no one, in 2 late starts', L2.coveredMin === 80 && L2.emptyMin === 45 && L2.noCover === 2);
  check('the "Who covered" table: Ned Night 60 min, Cora Cover 20 min', L2.coverers.map(c => c.name + ' ' + c.minutes).join(',') === 'Ned Night 60,Cora Cover 20');
  check('the line on the page reads plainly', mrCoverPlain(it('2026-10-18')) === 'Ned Night stayed until 7:00 AM (60 min)' && mrCoverText(it('2026-10-14')).includes('no one recorded at the house 2:00 PM – 2:15 PM (15 min)'));
  // v136 — two staff late for the same shift share one gap: it is counted once, and listed with exact times.
  global.STAFF = STAFF.concat([S('M1', 'Max', 'Also', 'DSP', 'Atima House'), S('P1', 'Pat', 'Prev', 'DSP', 'Atima House')]);
  global.SHIFTS = SHIFTS.concat([sh('M1', '2026-10-14', 'Atima House', '14:30', '22:00'), sh('P1', '2026-10-14', 'Atima House', '06:00', '14:00')]);
  const L3 = mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames).late;
  const max = L3.items.find(x => x.name === 'Max Also');
  check('Max is late too; on his own he waited 15 minutes with no one (2:00 – 2:15 PM, Lea arrived 2:15)', max && max.emptyMin === 15);
  check('the shared 2:00 – 2:15 PM gap is counted once: Atima 15 min, all houses still 45 min (not 60)', L3.byHouse.find(b => b.house === 'Atima House').emptyMin === 15 && L3.emptyMin === 45);
  check('two times with no one recorded are listed', L3.gaps.length === 2);
  const g1 = L3.gaps[0], g2 = L3.gaps[1];
  check('Atima 10/14 2:00 PM – 2:15 PM: Pat Prev left 2:00 PM, Lea Late in next, Max Also also late', g1.house === 'Atima House' && g1.date === '2026-10-14' && g1.fromText === '2:00 PM' && g1.toText === '2:15 PM' && g1.minutes === 15 && g1.lastOut.join() === 'Pat Prev' && g1.lastOutAt === '2:00 PM' && g1.nextIn.join() === 'Lea Late' && g1.late.includes('Max Also'));
  check('Usene 10/18 7:00 AM – 7:30 AM: Ned Night left 7:00 AM, Lea Late in next', g2.house === 'Usene House' && g2.fromText === '7:00 AM' && g2.toText === '7:30 AM' && g2.lastOut.join() === 'Ned Night' && g2.nextIn.join() === 'Lea Late');
  check('without Pat, the last person out is Lea Late, who left at 2:00 PM the day before', (() => { const keepSh3 = global.SHIFTS; global.SHIFTS = SHIFTS.filter(x => x.staff !== 'P1'); const g = mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames).late.gaps[0]; global.SHIFTS = keepSh3; return g.lastOut.join() === 'Lea Late' && g.lastOutAt === '2:00 PM (day before)'; })());
  { const out3 = mrReportHtml(mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames), { showPay: false, appendix: false }, { generatedAt: '', generatedBy: '', rangeText: '' });
    check('the page lists the times with no one recorded, with last person out and next person in', out3.includes('Times with no one recorded at the house') && out3.includes('2:00 PM – 2:15 PM') && out3.includes('Pat Prev, left 2:00 PM'));
    check('the tile says how many times, listed below', out3.includes('2 times, listed below')); }
  // A person who stays over for two late staff on the same shift covered the time once.
  global.STAFF = STAFF.concat([S('Z1', 'Zed', 'Late', 'DSP', 'Usene House')]);
  global.SHIFTS = SHIFTS.concat([sh('Z1', '2026-10-18', 'Usene House', '07:30', '15:00')]);
  const L5 = mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames).late;
  check('Ned Night stayed over for two late staff on 10/18: 60 minutes counted once, not 120', L5.coverers.find(c => c.name === 'Ned Night').minutes === 60 && L5.coverers.find(c => c.name === 'Ned Night').times === 2 && L5.byHouse.find(b => b.house === 'Usene House').coveredMin === 60);
  global.STAFF = STAFF.filter(s => !['C1', 'C2', 'C3'].includes(s.id)); global.SHIFTS = SHIFTS.filter(s => !['C1', 'C2', 'C3'].includes(s.staff));
  check('four late starts are found (20 min, 15 min, 1 h, 1 h 30 min)', L.total === 4 && L.items.map(x => x.minutes).sort((a, b) => a - b).join() === '15,20,60,90');
  check('total time late = 3 h 05 min', L.minutes === 185 && mrDur(L.minutes) === '3 h 05 min');
  check('by house: Atima House 3, Usene House 1', L.byHouse.find(b => b.house === 'Atima House').count === 3 && L.byHouse.find(b => b.house === 'Usene House').count === 1);
  check('by person: Lea Late, 4 late starts, latest 1 h 30 min', L.byPerson.length === 1 && L.byPerson[0].count === 4 && L.byPerson[0].worst === 90);
  check('each day lists the name, the start it should have been and the start recorded', L.items.some(x => x.date === '2026-10-15' && x.name === 'Lea Late' && x.sched === 1320 && x.start === '23:00'));
  check('the period columns count late starts (all in the second period)', R.periods[0].late === 0 && R.periods[1].late === 4);
  check('a finding names the repeat person', R.findings.some(f => f.title === 'Lateness' && f.text.includes('Lea Late (4)')));
  check('an attendance review is suggested for 3 or more late starts', R.actions.some(a => a.type === 'HR and policy' && a.action.includes('Lea Late (4 late starts)')));
  const out = mrReportHtml(R, { showPay: false, appendix: false }, { generatedAt: '', generatedBy: '', rangeText: '' });
  check('the lateness page lists each house by day with the names', out.includes('Atima House — late starts by day') && out.includes('Usene House — late starts by day') && out.includes('Lea Late'));
  global.SHIFTS = keep; global.STAFF = STAFF.filter(s => s.id !== 'L1' && s.id !== 'L2');
}


console.log('\nAccuracy details (v132):\n');
{
  const keep = global.SHIFTS, keepS = global.STAFF;
  global.STAFF = keepS.concat([S('A1', 'Ann', 'Across', 'DSP', 'Atima House'), S('A2', 'Pat', 'Part', 'DSP', 'Atima House')]);
  global.SHIFTS = [];
  // Ann works 10/05 to 10/14 every day: 10 days in a row across the 10/11 pay period change.
  days('2026-10-05', 10).forEach(d => SHIFTS.push(sh('A1', d, 'Atima House', '06:00', '14:00')));
  // Pat: a 10 AM – 2 PM partial shift (4 h "late", not a standard shift) and a 1st shift 2 h 30 min late (standard, no check mark).
  SHIFTS.push(sh('A2', '2026-10-06', 'Atima House', '10:00', '14:00'));
  SHIFTS.push(sh('A2', '2026-10-07', 'Usene House', '08:30', '14:00'));   // nobody else at Usene: a real gap, not a planned partial shift
  const R = mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames);
  check('days in a row are counted across pay periods (10 days, 10/05 – 10/14)', R.fatigue.streaks.some(x => x.name === 'Ann Across' && x.len === 10 && x.start === '2026-10-05' && x.end === '2026-10-14'));
  const pp = R.late.items.filter(x => x.name === 'Pat Part');
  check('a 10 AM – 2 PM partial shift while another staff covered the house is counted late and marked "check"', pp.some(x => x.date === '2026-10-06' && x.minutes === 240 && x.check === true));
  check('a late start with no one at the house is NOT marked "check" (it was a real gap)', pp.some(x => x.date === '2026-10-07' && x.check === false && x.emptyMin === 150));
  check('the page shows the check mark', mrReportHtml(R, { showPay: false, appendix: false }, { generatedAt: '', generatedBy: '', rangeText: '' }).includes('check — may be a planned partial shift'));
  global.SHIFTS = keep; global.STAFF = keepS;
}
{
  // 8 and 80: a 10 PM – 8 AM shift is 2 hours on its start day and 8 on the next (calendar days), so no daily overtime.
  const r = { rows: [{ date: '2026-10-12', start: '22:00', hours: 10, rejected: false }], weeks: [], payType: 'hourly', totals: { hours: 10, ot: 0, otCombined: 0 } };
  const c = mrCompliance(r);
  check('8 and 80 splits an overnight shift at midnight (10 PM – 8 AM: 2 h + 8 h, no daily overtime)', c.e880 === 0);
  check('the over-24-hours check still uses the start date (the system\'s own rule)', c.byDay['2026-10-12'] === 10);
  const r2 = { rows: [{ date: '2026-10-12', start: '06:00', hours: 16, rejected: false }], weeks: [], payType: 'hourly', totals: { hours: 16, ot: 0, otCombined: 0 } };
  check('8 and 80: a 6 AM – 10 PM double gives 8 hours over 8 in the day', mrCompliance(r2).e880 === 8);
}


console.log('\nStaffing against allocation (v133):\n');
check('Usene, Serah, Atima: 2 / 2 / 1 = 40 hours a day', ['Usene House', 'Serah House', 'Atima House'].every(n => locShiftStaff({ name: n }).join() === '2,2,1'));
check('Benjamin, Gabriella, William: 1 / 1 / 1 = 24 hours a day', ['Benjamin House', 'Gabriella House', 'William House'].every(n => locShiftStaff({ name: n }).join() === '1,1,1'));
check('the Office and Lead Staff are not allocated', locShiftStaff({ name: 'Office' }).join() === '0,0,0' && locShiftStaff({ name: 'Lead Staff' }).join() === '0,0,0');
check('a value saved on the Locations page wins over the standard', locShiftStaff({ name: 'Usene House', shiftStaff: [3, 2, 1] }).join() === '3,2,1');
{
  const keepS = global.STAFF, keepSh = global.SHIFTS, keepL = global.LOCATIONS;
  global.LOCATIONS = [{ name: 'Usene House', rate: 15, mult: 1.5 }, { name: 'William House', rate: 15, mult: 1.5 }, { name: 'Office', rate: 15, mult: 1.5 }];
  global.STAFF = [S('U1', 'Uma', 'One', 'DSP', 'Usene House'), S('U2', 'Ula', 'Two', 'DSP', 'Usene House'), S('U3', 'Uri', 'Three', 'DSP', 'Usene House'), S('U4', 'Una', 'Four', 'DSP', 'Usene House'), S('U5', 'Ugo', 'Five', 'DSP', 'Usene House'), S('W1', 'Will', 'Solo', 'DSP', 'William House')];
  global.SHIFTS = [];
  const per1 = mrPeriodsEnding('2026-09-27', 1);   // 09/27 – 10/10, 14 days
  days('2026-09-27', 14).forEach(d => {
    SHIFTS.push(sh('U1', d, 'Usene House', '06:00', '14:00'), sh('U2', d, 'Usene House', '06:00', '14:00'), sh('U3', d, 'Usene House', '14:00', '22:00'), sh('U4', d, 'Usene House', '14:00', '22:00'), sh('U5', d, 'Usene House', '22:00', '06:00'));
    if (d !== '2026-10-03') SHIFTS.push(sh('W1', d, 'William House', '06:00', '06:00'));   // 24 h a day (start = end means a full day)
  });
  // Usene on 10/05: the 2nd 1st-shift staff only from 8 AM (2 hours short), and nobody on 10/06 2nd shift after 8 PM (2 staff x 2 h = 4 h short)
  SHIFTS.find(x => x.staff === 'U2' && x.date === '2026-10-05').start = '08:00';
  SHIFTS.filter(x => (x.staff === 'U3' || x.staff === 'U4') && x.date === '2026-10-06').forEach(x => { x.end = '20:00'; });
  const SF = mrStaffing(per1, computeShiftsWithOT(), LOCATIONS);
  const U = SF.find(x => x.house === 'Usene House'), W = SF.find(x => x.house === 'William House');
  check('Usene House: 560 hours allocated in a 14-day pay period', U && near(U.alloc, 560));
  check('William House: 336 hours allocated', W && near(W.alloc, 336));
  check('the Office is not in the staffing table', !SF.some(x => x.house === 'Office'));
  check('Usene: 6 staff-hours short (2 h on 10/05 1st shift, 4 h on 10/06 2nd shift)', near(U.short, 6) && U.shortSlots.length === 2);
  check('Usene: worked = 560 − 6 = 554', near(U.worked, 554));
  check('the short shift lists who was on duty and the fewest on duty', U.shortSlots.some(x => x.date === '2026-10-05' && x.slot === '1st shift' && x.low === 1 && x.who.includes('Uma One')) && U.shortSlots.some(x => x.date === '2026-10-06' && x.slot === '2nd shift' && x.low === 0));
  check('William: a day with no one is 24 staff-hours short (3 shifts)', near(W.short, 24) && W.shortSlots.filter(x => x.date === '2026-10-03').length === 3);
  const R = mrBuildManagementReport('dsp', per1.map(p => ({ ...p, status: null })), computeShiftsWithOT(), STAFF, LOCATIONS.map(l => l.name));
  const out = mrReportHtml(R, { showPay: false, appendix: false }, { generatedAt: '', generatedBy: '', rangeText: '' });
  check('the house hours page is in the DSP report', out.includes('House hours against allocation</div>'));
  check('the page has only house hours: no shift-by-shift list and no empty-shift note', !out.includes('Shifts short of staff') && !out.includes('Whole shifts with no one recorded'));
  check('the table columns are House, Staff per shift, Allocated, Worked, Short, Over, Difference', out.includes('<th>House</th><th class="sr-num">Staff per shift</th><th class="sr-num">Allocated</th><th class="sr-num">Worked</th><th class="sr-num">Short</th><th class="sr-num">Over</th><th class="sr-num">Difference</th>'));
  check('Usene row: 560.00 allocated, 554.00 worked, difference −6.00', /Usene House<\/b><\/td><td class="sr-num">2 \/ 2 \/ 1[^]*?560\.00[^]*?554\.00[^]*?−6\.00/.test(out));
  check('the total row shows the difference for all houses (−30.00)', /ALL HOUSES<\/td><td class="sr-num">896\.00<\/td><td class="sr-num">866\.00<\/td>[^]*?−30\.00/.test(out));
  check('a House hours finding is in the summary', R.findings.some(f => f.title === 'House hours' && f.text.includes('896.00') && f.text.includes('866.00') && f.text.includes('−30.00')));
  { const t = [...out.matchAll(/<section class="sr-sheet mr-sheet">[^]*?Management Report[^]*? · ([^<]+)</g)].map(m => m[1].trim());
    check('the house hours page comes second, right after the Summary', t[0] === 'Summary' && t[1] === 'House hours against allocation'); }
  check('no house hours page when its box is off', !mrReportHtml(R, { showPay: false, appendix: false, staffing: false }, { generatedAt: '', generatedBy: '', rangeText: '' }).includes('House hours against allocation</div>'));
  check('the Office report has no staffing page', mrBuildManagementReport('office', per1, computeShiftsWithOT(), STAFF, LOCATIONS.map(l => l.name)).staffing.length === 0);
  global.STAFF = keepS; global.SHIFTS = keepSh; global.LOCATIONS = keepL;
}


// ── v138: SWOT analysis ──
console.log('\nSWOT analysis');
{
  const st = (id, first, last) => ({ id, first, last, status: 'Active' });
  const per = (h, ot) => ({ total: h, ot });
  const person = (id, first, last, hours, ot, long16, perList) => ({ staff: st(id, first, last), payType: 'hourly', total: hours, ot, long16, per: perList });
  const persons = [
    person('A', 'Amy', 'Able', 400, 100, 6, [per(200, 50), per(200, 50)]),
    person('B', 'Ben', 'Bold', 380, 80, 4, [per(190, 40), per(190, 40)]),
    person('C', 'Cal', 'Cole', 360, 60, 2, [per(180, 30), per(180, 30)]),
    person('D', 'Dee', 'Dorn', 340, 50, 0, [per(170, 25), per(170, 25)]),
    person('E', 'Eve', 'East', 170, 10, 0, [per(85, 5), per(85, 5)]),
    person('F', 'Fay', 'Fox', 120, 0, 0, [per(60, 0), per(60, 0)]),
    person('G', 'Gus', 'Gray', 100, 0, 0, [per(50, 0), per(50, 0)]),
    person('H', 'Hal', 'Hart', 60, 0, 0, [null, per(60, 0)])
  ];
  const hours = persons.reduce((a, x) => a + x.total, 0), ot = persons.reduce((a, x) => a + x.ot, 0);
  const rep = {
    groupInfo: MR_GROUPS.dsp, threshold: 80, homeless: [persons[7]],
    periods: [{ label: 'P1', hours: 935, ot: 140, doubles: 10, gap: 20, status: { final: true } }, { label: 'P2', hours: 995, ot: 160, doubles: 14, gap: 40, status: { final: true } }],
    totals: { hours, ot, long16: 12, over40: 150, gap: 60 },
    persons,
    staffing: [
      { house: 'Usene House', need: [2, 2, 1], alloc: 1120, worked: 1115, short: 10, over: 5, shortSlots: [] },
      { house: 'Atima House', need: [2, 2, 1], alloc: 1120, worked: 1100, short: 40, over: 20, shortSlots: [{ low: 0, need: 2, shortMin: 960 }] },
      { house: 'Gabriella House', need: [1, 1, 1], alloc: 672, worked: 760, short: 2, over: 90, shortSlots: [] }
    ],
    late: { total: 20, minutes: 900, gapMin: 800, emptyMin: 100, coveredMin: 500, gaps: [{}, {}],
      byHouse: [{ house: 'Usene House', count: 4, emptyMin: 0 }, { house: 'Atima House', count: 16, emptyMin: 100 }],
      byPerson: [{ name: 'Amy Able', count: 9 }, { name: 'Ben Bold', count: 6 }, { name: 'Cal Cole', count: 3 }, { name: 'Dee Dorn', count: 2 }] },
    fatigue: { streaks: [{ len: 9 }], highWeeks: [{}, {}] }
  };
  const S = mrSwot(rep), keys = k => S[k].map(x => x.key);
  check('four lists come back', ['strengths', 'weaknesses', 'opportunities', 'threats'].every(k => Array.isArray(S[k])));
  check('Usene and Atima within 3% are on plan; Gabriella (113.1%) is not', S.strengths.find(x => x.key === 'houses-on-plan').text.startsWith('2 of 3 houses') && !S.strengths.find(x => x.key === 'houses-on-plan').text.includes('Gabriella'));
  check('Atima 40 staff-hours short in shifts (3.6% of 1,120) is a weakness; Usene (0.9%) is not', /Atima House was 40\.00 staff-hours short.*3\.6%/.test(S.weaknesses.find(x => x.key === 'houses-short').text) && !S.weaknesses.find(x => x.key === 'houses-short').text.includes('Usene'));
  check('one whole empty shift is listed', S.weaknesses.find(x => x.key === 'empty-shifts').text.startsWith('1 whole shift'));
  check('Gabriella 88 hours over (113.1%) is an opportunity to decide', /Gabriella House worked 88\.00 hours over its allocation \(113\.1%\), at 1 \/ 1 \/ 1/.test(S.opportunities.find(x => x.key === 'houses-over').text));
  check('overtime 300 of 1,930 hours = 15.5% is high, not moderate', keys('weaknesses').includes('ot-high') && !keys('strengths').includes('ot-moderate') && S.weaknesses.find(x => x.key === 'ot-high').text.includes('15.5%'));
  check('top 4 earners have 290 of 300 overtime hours (96.7%): concentrated, names joined with "and"', S.weaknesses.find(x => x.key === 'ot-concentrated').text.includes('Amy Able (100.00 h), Ben Bold (80.00 h), Cal Cole (60.00 h) and Dee Dorn (50.00 h) worked 290.00 of the 300.00') && S.weaknesses.find(x => x.key === 'ot-concentrated').text.includes('96.7%'));
  check('overtime 140 → 160 (+14.3%) is rising', S.weaknesses.find(x => x.key === 'ot-rising').text.includes('14.3%'));
  check('spare hours: only staff in every period under 80 a period (Fay 60, Gus 50; not Hal, who missed P1)', /^2 hourly staff .* together 50\.00 hours a period below 80/.test(S.opportunities.find(x => x.key === 'spare-hours').text));
  check('dependence: the top 4 worked 1,480 of 1,930 hours (76.7%)', S.threats.find(x => x.key === 'dependence').text.includes('76.7%'));
  check('overtime rule threat states 60.00 not paid and 40.00 in the last period', S.threats.find(x => x.key === 'ot-rule').text.includes('60.00 of them were not paid') && S.threats.find(x => x.key === 'ot-rule').text.includes('40.00 in P2'));
  check('late starts: someone recorded for 87.5% of the wait = a strength', S.strengths.find(x => x.key === 'late-covered').text.includes('87.5%'));
  check('4 of 8 staff never late = a strength (at least a third)', S.strengths.find(x => x.key === 'on-time').text.startsWith('4 of 8'));
  check('repeat-late: 3 people, 18 of 20 late starts (90.0%)', S.opportunities.find(x => x.key === 'repeat-late').text.startsWith('3 people late 3 times or more account for 18 of the 20 late starts (90.0%)'));
  check('2 times with no one recorded = a licensing threat', S.threats.find(x => x.key === 'no-one-recorded').text.includes('2 times'));
  check('doubles 10 → 14 (+40.0%) = fatigue threat', S.threats.find(x => x.key === 'fatigue').text.includes('40.0%'));
  check('all periods confirmed = a strength', keys('strengths').includes('records'));
  check('a wrong home location is a weakness and a quick fix', keys('weaknesses').includes('home-setup') && keys('opportunities').includes('record-fixes'));
  // Fewer problems → fewer items, and nothing invented.
  const calm = { ...rep, totals: { hours: 1000, ot: 50, long16: 0, over40: 0, gap: 0 }, late: { total: 0, byHouse: [], byPerson: [], gaps: [] }, homeless: [], staffing: [],
    persons: rep.persons.map(a => ({ ...a, ot: a.staff.id === 'A' ? 50 : 0 })), periods: rep.periods.map(p => ({ ...p, ot: 25, doubles: 10, gap: 0 })) };
  const C = mrSwot(calm);
  check('a calm period: overtime 5.0% is moderate, and no overtime-rule, lateness or fatigue items', C.strengths.some(x => x.key === 'ot-moderate' && x.text.includes('5.0%')) && !C.threats.length && !C.weaknesses.some(x => /lateness|ot-rising|long-shifts/.test(x.key)));
  const page = mrSwotHtml(rep, { generatedAt: '', generatedBy: '', rangeText: '' });
  check('the page has the four boxes, the figures and the rules', ['Strengths', 'Weaknesses', 'Opportunities', 'Threats', 'SWOT figures', 'How the SWOT is worked out'].every(t => page.includes(t)));
  check('with the Charts box off, the SWOT page has no charts', !mrSwotHtml(rep, { generatedAt: '', generatedBy: '', rangeText: '' }, { charts: false }).includes('mr-chart'));
  check('the SWOT box off leaves the page out', !mrReportHtml(mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames), { swot: false }, { generatedAt: '', generatedBy: '', rangeText: '' }).includes('SWOT analysis'));
}


// ── v139: staff per shift with dates, and staffing seen from clock-ins ──
console.log('\nStaffing seen from clock-ins');
{
  const L = { id: 'TH', name: 'Test House', shiftStaff: [1, 1, 1] };
  const LH = { ...L, shiftStaffHistory: [{ from: '2026-11-08', staff: [2, 2, 1], note: 'x' }] };
  check('before a dated change the saved pattern applies', locShiftStaffOn(LH, '2026-11-07').join() === '1,1,1');
  check('from the change date the new pattern applies', locShiftStaffOn(LH, '2026-11-08').join() === '2,2,1' && locShiftStaffOn(LH, '2026-12-25').join() === '2,2,1');
  check('a second change on the same date replaces the first', locShiftStaffHistoryWith(LH.shiftStaffHistory, '2026-11-08', [3, 2, 1]).length === 1 && locShiftStaffHistoryWith(LH.shiftStaffHistory, '2026-11-08', [3, 2, 1])[0].staff.join() === '3,2,1');
  // Three weeks of shifts: one staff on each shift every day; from Wed 11/11 a second
  // 1st-shift staff on weekdays (11/11–11/13, then 11/17–11/20); one extra on Fri 11/06 only.
  const sh2 = [];
  let n = 0;
  const add = (staff, date, start, end) => sh2.push({ id: 'Z' + (++n), staff, date, location: 'Test House', start, end, shiftStatus: 'active' });
  for (let d = 0; d < 21; d++) { const date = srAddDays('2026-11-01', d); add('A', date, '06:00', '14:00'); add('B', date, '14:00', '22:00'); add('C', date, '22:00', '06:00'); }
  ['2026-11-06', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'].forEach(d => add('D', d, '06:00', '14:00'));
  const obs = mrObservedStaffing(sh2, ['Test House'], '2026-11-01', '2026-11-21');
  const day = d => obs['Test House'].find(x => x.date === d).n.join('/');
  check('21 days are read, 3 shifts each', obs['Test House'].length === 21);
  check('Tue 11/10: 1 / 1 / 1; Wed 11/11: 2 / 1 / 1', day('2026-11-10') === '1/1/1' && day('2026-11-11') === '2/1/1');
  const tie = mrObservedStaffing([{ staff: 'A', date: '2026-11-02', location: 'Test House', start: '06:00', end: '14:00' }, { staff: 'B', date: '2026-11-02', location: 'Test House', start: '06:00', end: '10:00' }], ['Test House'], '2026-11-02', '2026-11-02');
  check('4 hours with 2 staff and 4 hours with 1: a tie counts as the smaller number', tie['Test House'][0].n[0] === 1);
  const ch = mrStaffingChanges(obs, [L]);
  check('one change is found, for Test House', ch.length === 1 && ch[0].house === 'Test House');
  const c = ch[0], s1 = c.slots[0];
  check('1st shift 1 → 2, on 4 days of the last week', c.slots.length === 1 && s1.k === 0 && s1.from === 1 && s1.to === 2 && s1.daysInWeek === 4);
  check('first seen Wed 11/11 (the single extra on 11/06 is not a change)', s1.firstSeen === '2026-11-11');
  check('suggested 2 / 1 / 1 from Sunday 11/08, weekdays only', c.suggest.join() === '2,1,1' && c.effective === '2026-11-08' && c.weekdaysOnly);
  check('the change text gives the facts', mrChangeText(c).includes('1st shift 1 → 2 (first seen Wed 11/11/2026, weekdays)'));
  check('once accepted from 11/08, no change is flagged', !mrStaffingChanges(obs, [{ ...L, shiftStaffHistory: [{ from: '2026-11-08', staff: [2, 1, 1] }] }]).length);
  check('only 3 days with 2 staff in the last week is not enough', !mrStaffingChanges(mrObservedStaffing(sh2.filter(x => x.date !== '2026-11-20' || x.staff !== 'D'), ['Test House'], '2026-11-01', '2026-11-21'), [L]).length);
  check('a house with no allocation is not checked', !mrStaffingChanges(obs, [{ id: 'O', name: 'Test House', shiftStaff: [0, 0, 0] }]).length);
  // Allocation by date in the House hours figures.
  const keepL = global.LOCATIONS, keepS = global.STAFF;
  global.STAFF = [{ id: 'A', first: 'A', last: 'A' }, { id: 'B', first: 'B', last: 'B' }, { id: 'C', first: 'C', last: 'C' }, { id: 'D', first: 'D', last: 'D' }];
  const SFH = mrStaffing([{ start: '2026-11-01', end: '2026-11-14', label: 'P' }], sh2, [LH])[0];
  check('allocation follows the date: 7 days at 1/1/1 (168 h) + 7 days at 2/2/1 (280 h) = 448 h', Math.abs(SFH.alloc - 448) < 0.01);
  check('the house shows the pattern at the end and the change in the period', SFH.need.join() === '2,2,1' && SFH.changes.length === 1 && SFH.changes[0].from === '2026-11-08' && SFH.changes[0].before.join() === '1,1,1');
  const SFno = mrStaffing([{ start: '2026-11-01', end: '2026-11-07', label: 'P' }], sh2, [LH])[0];
  check('a report before the change keeps 1/1/1 (168 h) and shows no change', Math.abs(SFno.alloc - 168) < 0.01 && SFno.need.join() === '1,1,1' && !SFno.changes.length);
  global.LOCATIONS = keepL; global.STAFF = keepS;
}

// ── v140: Staff report ──
console.log('\nStaff report (one person, or each person)');
{
  check('7 days in a row is a run; 6 is not; a gap ends a run', mrRuns(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05', '2026-10-06', '2026-10-07']).length === 1 && !mrRuns(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05', '2026-10-06']).length && mrRuns(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08', '2026-10-09', '2026-10-10', '2026-10-11']).map(r => r.len).join() === '7');
  const keepS = global.STAFF, keepSh = global.SHIFTS;
  global.STAFF = [S('P1', 'Pam', 'Long', 'DSP', 'Usene House'), S('P2', 'Pat', 'Night', 'DSP', 'Usene House'), S('P3', 'Peg', 'Early', 'DSP', 'Atima House')];
  const shs = [];
  for (let d = 0; d < 8; d++) shs.push(sh('P1', srAddDays('2026-10-12', d), 'Usene House', d === 2 ? '06:30' : '06:00', '22:00'));
  shs.push(sh('P2', '2026-10-13', 'Usene House', '22:00', '06:40'));
  shs.push(sh('P3', '2026-10-14', 'Atima House', '06:00', '14:00'));
  global.SHIFTS = shs;
  const R2 = mrBuildManagementReport('dsp', periods, computeShiftsWithOT(), STAFF, locNames);
  const pam = R2.persons.find(a => a.staff.id === 'P1'), D = mrPersonDetail(R2, pam);
  check('Pam: 8 shifts, 8 days in a row, every shift 16 hours or more but the late one (15.5 h)', pam.rows.length === 8 && D.runs.length === 1 && D.runs[0].len === 8 && D.long16.length === 7);
  check('Pam: 1 late start (30 min, 10/14), covered by Pat staying to 6:40', D.late.length === 1 && D.late[0].date === '2026-10-14' && D.late[0].minutes === 30 && D.late[0].coveredBy.some(c => c.name === 'Pat Night'));
  check('the person\'s late starts add up to the team\'s', R2.persons.reduce((s, a) => s + mrPersonDetail(R2, a).late.length, 0) === R2.late.total);
  check('Pam\'s points to note state the facts', D.notes.some(t => t.startsWith('1 late start, 30 min in all')) && D.notes.some(t => t.startsWith('Worked 8 days in a row, 10/12/2026 – 10/19/2026')) && D.notes.some(t => t.startsWith('7 shifts of 16 hours or more')));
  check('Pat stayed on to cover once (30 min)', mrPersonDetail(R2, R2.persons.find(a => a.staff.id === 'P2')).notes.some(t => t === 'Stayed on to cover a late start 1 time (30 min).'));
  check('Peg: no late starts and no overtime, said plainly', (() => { const n = mrPersonDetail(R2, R2.persons.find(a => a.staff.id === 'P3')).notes; return n.includes('No late starts in these pay periods.') && n.includes('No overtime.'); })());
  check('workweeks are full Sunday–Saturday weeks with hours and above 40', D.weeks.length >= 1 && D.weeks.every(w => Math.abs(w.over40 - Math.max(0, w.hours - 40)) < 0.001));
  const one = mrStaffReportHtml(R2, [pam], { charts: true }, { generatedAt: '', generatedBy: '', rangeText: '' });
  check('one person = one section, titled with the name, with points to note, late starts, long shifts, workweeks and where they worked', (one.match(/<section/g) || []).length === 1 && ['Staff report · Pam Long', 'Points to note', 'Late starts (15+', 'Shifts of 16 hours or more', 'Workweeks (Sunday', 'Where the hours were worked', 'For management only'].every(t => one.includes(t)));
  check('every person = one section each', (mrStaffReportHtml(R2, R2.persons, { charts: false }, { generatedAt: '', generatedBy: '', rangeText: '' }).match(/<section/g) || []).length === R2.persons.length);
  check('with Charts off, no charts', !mrStaffReportHtml(R2, [pam], { charts: false }, { generatedAt: '', generatedBy: '', rangeText: '' }).includes('mr-chart'));
  global.STAFF = keepS; global.SHIFTS = keepSh;
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
