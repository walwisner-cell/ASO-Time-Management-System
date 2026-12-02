# v132 — Management Report made more accurate

I went through the report again against ASO's confirmed timesheets (09/27 – 11/21/2026), line by line. Hours, overtime, house totals and every person's totals already matched the PDFs exactly. These three things were approximate, and are now right:

1. **Days in a row are counted across pay periods.** They used to be counted inside each pay period, so a 10-day run that crossed from one period into the next showed as 6 + 4 and was not flagged. Now the whole report is counted together.
2. **The 8 and 80 estimate uses calendar days.** An overnight shift is split at midnight (10 PM to 8 AM is 2 hours on the first day and 8 hours on the next), as a workday is normally counted. It used to count the whole shift on the day it started. The over-24-hours check still uses the start date, which is the system's own approval rule.
3. **Possible planned partial shifts are marked on the Lateness page.** A start 2 hours or more late, on a shift that is not a standard 1st / 2nd / 3rd / double shift, is marked "check — may be a planned partial shift". This only happens when other staff already on duty covered the house at the time (nobody stayed over and the house was never empty). It is still counted, as the rule says; the mark is there so that nobody is disciplined for a planned shift without a check. On the real timesheets, 4 of the 108 late starts are marked. They are all extra staff who arrived mid-shift while the house was fully staffed. Late starts with a stay-over or with nobody at the house are never marked, because those were real late arrivals. The CSV has a "Check" column.

## Checked
- `test-management-report.js`: 104 checks (new: a 10-day run across the pay period change; a partial shift marked; a real gap not marked; the check mark on the page; 8 and 80 splitting at midnight; the start-date rule unchanged).
- `test-staff-history.js` 42, test.js 119, test-staff-report.js 121, test-entry-scope.js 31, test-problem-helper.js 28, test-payroll-inactive-interaction.js 9, test-adp-match.js 108, test-shift-checks.js 20: all pass.
- Real timesheets: hours and overtime still match the confirmed PDFs (DSP 10,582.27 hours, 695.22 overtime). There are still 108 late starts; 4 are marked "check".
- Browser: the report prints as 7 pages, with no errors.

## Files
ASO_OT_SYSTEM_SQL.html, test-management-report.js, test-staff-history.js, MANAGEMENT_REPORT.md, CHANGES_v130.md, CHANGES_v131.md, CHANGES_v132.md.
This update includes v130 and v131, so it works whether your last push was v129, v130 or v131.
