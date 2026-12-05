// v141/v142 — Temporary staff: the staff type, the break tick box, and the
// Temporary staff group in the Management Report. Extracts the real functions
// from the live HTML file each run, so it cannot drift from what ships.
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
eval(extractFunctions(['officeBreakMinutes', 'isOfficeLocation', 'isWeekendDate', 'isTempStaff', 'staffById', 'shiftBreakMin', 'breakLabel', 'calcHours', 'paidShiftHours', 'srIsOffice', 'mrGroupOf']));

let passed = 0, failed = 0;
function check(name, condition) {
  if (condition) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}`); }
}

console.log('Temporary staff — the break:\n');
global.PAY_CONFIG = { mealBreakThresholdHours: 5, officeBreakMin: 30 };
global.STAFF = [
  { id: 'T1', first: 'Tia', last: 'Temp', title: 'DSP', type: 'Temporary', loc: 'Usene House', tempBreak: true },
  { id: 'T2', first: 'Tom', last: 'Temp', title: 'DSP', type: 'Temporary', loc: 'Office', tempBreak: false },
  { id: 'T3', first: 'Ted', last: 'Temp', title: 'DSP', type: 'Temporary', loc: 'Atima House' },
  { id: 'F1', first: 'Fay', last: 'Full', title: 'DSP', type: 'Full-Time', loc: 'Usene House' },
  { id: 'O1', first: 'Ola', last: 'Office', title: 'Manager', type: 'Full-Time', loc: 'Office' }
];
const MON = '2026-11-16', SAT = '2026-11-21';
check('temp with the box ticked: 30 min off a Monday 8-hour shift at the Office', shiftBreakMin('Office', MON, 8, 'T1') === 30);
check('…but never at a house (the break is for the Office only)', shiftBreakMin('Usene House', MON, 8, 'T1') === 0);
check('…not on a Saturday', shiftBreakMin('Office', SAT, 8, 'T1') === 0);
check('…and not on a 4-hour shift (under the 5-hour threshold)', shiftBreakMin('Office', MON, 4, 'T1') === 0);
check('temp with the box unticked: no break, even at the Office', shiftBreakMin('Office', MON, 8, 'T2') === 0);
check('temp never set (older record): no break, even at the Office', shiftBreakMin('Office', MON, 8, 'T3') === 0);
check('full-time staff at a house: no break (unchanged)', shiftBreakMin('Usene House', MON, 8, 'F1') === 0);
check('full-time staff at the Office: the Office break (unchanged)', shiftBreakMin('Office', MON, 8, 'O1') === 30);
check('no staff given (older callers): the Office rule as before', shiftBreakMin('Office', MON, 8) === 30 && shiftBreakMin('Usene House', MON, 8) === 0);
const p = paidShiftHours('Office', MON, '09:00', '17:00', 'T1');
check('paid hours for the ticked temp at the Office: 8.00 − 0.5 = 7.50, break 30', p.raw === 8 && p.hours === 7.5 && p.breakMin === 30);
check('paid hours for the ticked temp at a house: 8.00, no break', paidShiftHours('Usene House', MON, '06:00', '14:00', 'T1').hours === 8);
check('paid hours for full-time staff at the house: 8.00, no break', paidShiftHours('Usene House', MON, '06:00', '14:00', 'F1').hours === 8);
check('the break is called the "Office break" for everyone', breakLabel('T1') === 'Office break' && breakLabel('O1') === 'Office break');
global.PAY_CONFIG = { mealBreakThresholdHours: 5, officeBreakMin: 0 };
check('break set to 0 in Pay Settings: no break for anyone', shiftBreakMin('Office', MON, 8, 'T1') === 0 && shiftBreakMin('Office', MON, 8, 'O1') === 0);

console.log('\nThe tick box on the shift form (v143):\n');
global.PAY_CONFIG = { mealBreakThresholdHours: 5, officeBreakMin: 30 };
check('ticked by choice on a Saturday Office shift: 30 min off', paidShiftHours('Office', SAT, '09:00', '17:00', 'O1', true).breakMin === 30);
check('unticked by choice on a weekday Office shift: no break, 8.00', (r => r.breakMin === 0 && r.hours === 8)(paidShiftHours('Office', MON, '09:00', '17:00', 'O1', false)));
check('ticked at a house: no break (the Office only)', paidShiftHours('Usene House', MON, '06:00', '14:00', 'F1', true).breakMin === 0);
check('no choice given: the rule decides (weekday Office 8 h = 30 min)', paidShiftHours('Office', MON, '09:00', '17:00', 'O1').breakMin === 30);
check('ticked on a 20-minute shift: no break (shorter than the break)', paidShiftHours('Office', MON, '09:00', '09:20', 'O1', true).breakMin === 0);
check('both forms have the tick box', html.includes('id="sf-break"') && html.includes('id="edit-sf-break"'));
console.log('\nTemporary staff — the report group:\n');
check('a temp at a house is in the Temporary staff group, not DSP', mrGroupOf(STAFF[0]) === 'temp');
check('a temp at the Office is in the Temporary staff group, not Office', mrGroupOf(STAFF[1]) === 'temp');
check('full-time DSP stays DSP; Office staff stay Office', mrGroupOf(STAFF[3]) === 'dsp' && mrGroupOf(STAFF[4]) === 'office');
check('the Staff Type "Temporary" is offered in Add Staff and Edit Staff', (html.match(/<option value="Temporary">Temporary \(temp staff\)<\/option>/g) || []).length === 2);
check('the break tick box is on both forms', html.includes('id="st-tempbreak"') && html.includes('id="staff-edit-tempbreak"'));
check('the Management Report has a Temporary staff group', html.includes('<option value="temp">Temporary staff</option>'));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
