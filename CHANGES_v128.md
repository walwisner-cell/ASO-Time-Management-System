# v128 — Lateness by house in the Management Report

## What it does
I added a Lateness page to the Management Report (Reports → Management Report, the "Lateness by house" box, on by default).
- Rule: house shifts start at 6:00 AM, 2:00 PM and 10:00 PM. A start 15 minutes or more after that is late, however late (minutes or hours).
- It shows tiles (late starts, time late, people late), a table of late starts per house and pay period, a "Who was late" table (marked "3+ times"), and, for each house, a day-by-day list: date, name, shift, should start, started, finished, late by.
- The pay periods table on page 1 has a new "Late starts" column. The summary has a Lateness finding. When someone is late 3 times or more, an attendance review is suggested, to be checked against ADP punches first.
- The CSV has a LATENESS section with every late start and a total for each person.

The full description is under "Lateness" in MANAGEMENT_REPORT.md.

## How it works (for whoever maintains this)
- `MR_SHIFT_STARTS = [360, 840, 1320]`, `MR_LATE_MIN = 15`, `MR_LATE_CONT = 30`.
- `mrLateBy(start)`: the start is measured from the most recent 6 AM, 2 PM or 10 PM at or before it. A start from 00:00 to 05:59 belongs to 10 PM the day before.
- `mrLateness(P, allComputed)` uses the same rows as the rest of the report. It skips Office locations (`isOfficeLocation`), rejected shifts, and a shift that starts within 30 minutes of the end of the same person's previous shift (from `allComputed`, so a shift that ends just before the report's first day is seen too).
- Display only. It changes no hours or pay.

## Honest limits
- Times come from the time log sheets. A sheet with the planned start hides real lateness.
- Planned shifts outside the 6/2/10 pattern are listed as late. For example, 7 PM to 7 AM is "5 h late" every time. The Shift column shows "Other" for them. Leaving out planned 12-hour or partial shifts would need a rule from management.
- Lateness and discipline are a matter of attendance policy. The report gives numbers only.

## Checked
- `test-management-report.js`: 80 checks (17 new for lateness: on time, 10 minutes, exactly 15 minutes, 1 hour, after midnight, 5 hours, a shift carried straight on, rejected, Office, totals by house and person, the page and the "off" box).
- `test-staff-history.js`: 42. All other suites pass: test.js 119, test-staff-report.js 121, test-entry-scope.js 31, test-problem-helper.js 28, test-adp-match.js 108, test-shift-checks.js 20, test-payroll-inactive-interaction.js 9.
- In a real browser with demo staff, the Lateness page shows the houses, the names by day and the totals.

## Files
ASO_OT_SYSTEM_SQL.html, test-management-report.js, test-staff-history.js, MANAGEMENT_REPORT.md, CHANGES_v128.md.
This update also carries v121 to v127 unchanged, so it works whether your last push was v120 or anything up to v127.
