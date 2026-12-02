// Standalone test for the Problem Helper: every error or warning message
// must be explained with a title, a reason and steps to fix it, and plain
// notices must stay a short toast. Rules are read from the live HTML file.
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'ASO_OT_SYSTEM_SQL.html'), 'utf8');
const a = html.indexOf('const HELP_RULES = ['), b = html.indexOf('\n];', a) + 3;
eval(html.slice(a, b).replace('const HELP_RULES', 'global.HELP_RULES'));
let passed = 0, failed = 0;
const check = (name, ok) => { if (ok) { passed++; console.log('  ✓ ' + name); } else { failed++; console.log('  ✗ ' + name); } };
const title = m => { const r = HELP_RULES.find(x => x.test.test(m)); return r ? r.title : null; };

console.log('\nProblem Helper:\n');
check('every rule has a title, a reason and at least one fix', HELP_RULES.every(r => r.title && r.why && r.fixes && r.fixes.length));
const cases = [
  ['⚠️ Could not reach the server — your changes were NOT saved. Check your connection.', 'Can’t reach the server'],
  ['Session timed out from inactivity — please log in again', 'You have been signed out'],
  ['Not authorized to reject shifts', 'Your account doesn’t have permission for this'],
  ['🔒 Oct 24 – Nov 6 has been confirmed for payroll and is locked.', 'This pay period is locked'],
  ['⚠ Date 2025-10-26 is outside selected period (2026-10-24 → 2026-11-06). Please fix the date.', 'That date is in a different pay period'],
  ['Grace Clerk already has a 2:00 PM – 10:00 PM shift at Usene House that this would overlap.', 'This would overlap a shift already entered'],
  ['Usene House is at its staffing limit (3/3)', 'This location is at its staffing limit'],
  ['A reason is required (at least 3 characters)', 'A reason is needed'],
  ['Pay rate must be 0 to 500', 'A number is outside the allowed range'],
  ['Staff per shift must be 0 to 20 (whole numbers)', 'A number is outside the allowed range'],
  ['Meal break threshold must be 0 or greater', 'A number is outside the allowed range'],
  ['Nothing to print yet — pick a pay period that has hours', 'Nothing to work with yet'],
  ['Invalid backup file', 'The file could not be used'],
  ['Please allow pop-ups to print pay stubs', 'The browser blocked this'],
  ['Location access is required to clock in/out.', 'Location could not be read'],
  ['Location is required', 'Something is missing on the form'],
  ['Something went wrong on the server. Please try again.', 'The server ran into an error'],
  ['Shift not found', 'That record isn’t there any more'],
  ['A location or pay rate change must take effect after 11/21/2026: pay periods up to that date are confirmed for payroll and can\'t change. Choose 11/22/2026 or later.', 'Pick a different date for this change'],
  ['Joseph Kollie already has a change taking effect 11/25/2026. A new change must take effect on or after that date.', 'Pick a different date for this change']
];
cases.forEach(([m, t]) => check(`"${m.slice(0, 50)}" → ${t}`, title(m) === t));
['Staff removed', 'User removed', 'Role deleted', 'Location removed', 'Shift deleted (logged in Data Manager)', 'Shift submitted for supervisor approval'].forEach(m =>
  check(`plain notice stays a toast: "${m}"`, title(m) === null));
check('the panel is opened from showToast for errors and warnings', /if \(\(type === 'danger' \|\| type === 'warn'\) && showProblem\(msg, type\)\) return;/.test(html));
check('unexpected script errors are caught and explained', html.includes("window.addEventListener('error'") && html.includes("window.addEventListener('unhandledrejection'"));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
