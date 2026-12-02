# v127 — Home location and pay rate changes take effect from a date (and W-4 details are saved)

## What it does
- The Edit Staff form has a new box: "A new Primary Location or Pay Rate takes effect from". Shifts before that date keep the old location and rate, so reports and pay for earlier periods do not change.
- The date cannot be inside a pay period confirmed for payroll, in the future, or before a change already on the record.
- The Edit Staff form lists each person's location and pay rate history. The audit log records each change with its date.
- A report covering the date of a move says so.
- Fixed: the W-4 details on the Edit Staff form were never saved on the server. They are saved now and must be entered once again.

The plain-language description is in STAFF_HISTORY.md.

## How it works (for whoever maintains this)
- Data: `st.locHistory = [{loc, effectiveFrom}]`, `st.rateHistory = [{rate, effectiveFrom}]` (dates as YYYY-MM-DD). The first change seeds the old value from 2000-01-01. `st.loc` and `st.rate` still hold the current values, so every screen that shows "current" is unchanged.
- Reading: `staffLocOn(st, date)` and `staffRateOn(st, date)` (through `staffHistoryValue`). With no history they return the current value, so staff who have never had a dated change behave exactly as before v127. All existing tests pass unchanged.
- Used in: `shiftPayRate` and `computeShiftsWithOT` (the home location and own rate in place on each shift's date); `srBuildStaffReport`, which shows `r.staff` as of the report's last date, gives each row `home`, uses that for the houses' home flags, and adds the move note; `srBuildHouseDays`; the full sheet and PDF "away" marks; the house filter in `srGenerate`; the Management Report (group and away hours); payroll labels for salary and external staff; and `adpRate`.
- Writing: `staffHistoryWith` (a change on the same date replaces the earlier one; a value that repeats the one before it is dropped). `staffChangeDateProblem` and `lastConfirmedPeriodEnd` enforce the date rules. The location rate sync in `saveEditLocation` writes rate history with a clamped date.
- Problem Helper: a new first rule, "Pick a different date for this change". It is placed before the "locked" rule, because one of its messages says "confirmed for payroll".
- Server: a new column, `staff.extra_data`, added with ALTER on start (existing databases are fine). Only `STAFF_EXTRA_KEYS` are kept there: the W-4 fields, locHistory and rateHistory. `validateStaffHistory` checks the dates, rates (0 to 500), W-4 amounts and filing status. Timesheet-entry users receive no rateHistory or W-4 fields.
- Not changed: the DATABASE LAYER block (so `patch_html.py` needs no change), and location rate history (the Locations page "retroactive" option works as before).

## Limits
- Moves made before v127 have no date. A history can be built from the audit log as a separate, checked step.
- A change cannot be dated in the future.

## Checked
- `test-staff-history.js`: 42 checks. It moves a staff member and checks that every earlier shift and report is identical (hours, overtime and pay). It also checks the date rules, the "By house" and Management Report views, and the server round trip, including the W-4 details and validation.
- `test-entry-scope.js`: now 31 checks (new: timesheet-entry users get no rate history or W-4 details). `test-problem-helper.js`: now 28 checks.
- All other suites pass: test.js 119, test-staff-report.js 121, test-management-report.js 63, test-adp-match.js 108, test-shift-checks.js 20, test-tax-brackets.js 7, test-meal-breaks.js 8, test-payroll-inactive-interaction.js 9.
- In a real browser with a confirmed 11/08 – 11/21 period, I first tried 11/15 as the date: it was refused, the help panel opened and nothing was saved. Then I moved the staff member from Usene House to Gabriella House and from $12 to $13, from 11/22. The 11/08 – 11/21 report stayed at Usene House, $12/hr, 112 hours, $1,440, both before and after a reload. The history shows on the form, and the audit entry has the date.

## Files
ASO_OT_SYSTEM_SQL.html, server.js, test-staff-history.js, test-staff-report.js, test-management-report.js, test-entry-scope.js, test-problem-helper.js, test-payroll-inactive-interaction.js, STAFF_HISTORY.md, MANAGEMENT_REPORT.md, CHANGES_v127.md.
This update also carries v121 to v126 (STAFF_TIMESHEET_REPORT.md, CHANGES_v121.md to CHANGES_v126.md).
