# v124 — Office break shows on shifts already entered

## The problem
v123 takes the 30-minute Office break off new weekday entries. Shifts entered before that still carried the full time, so the Staff Timesheet Report (for example Namiento Brown, 77.78 hrs for Nov 8 – Nov 21) did not show the break.

## The fix
I added a one-click fix on the Timesheet Log:
- A yellow box at the top of the shift list says how many Office weekday shifts in the current pay period still have no break taken off.
- Clicking **Take the break off these shifts** lists them first (staff, date, times, old hours → new hours) and asks to confirm.
- It then takes 30 minutes off each one, marks the break on the shift, and records it in the audit log.
- The box goes away once there is nothing left to fix.

It only touches shifts that are:
- at the Office, Monday to Friday, at least 5 hours long;
- in the current pay period or later (not older periods that may already be paid in ADP);
- not in a period locked for payroll, not rejected, and not ADP time;
- still at the hours from their start and end times (a shift whose hours were changed by hand is left alone).

Only users who can edit shifts see the box. Timesheet-entry users only see their own assigned staff.

## In the report
The Meal column shows "30m" for those shifts, and the totals include the break. The note under the table now reads: "Meal = unpaid break already taken out of Hours (a clocked meal break, or the Office weekday break)."

## Checked
I used Namiento's 10 shifts from Nov 8 – Nov 17. The box found the 7 weekday shifts and left the 3 weekend shifts. After the click, her total went from 77.78 hrs to 74.28 hrs, which is 7 × 30 minutes less. The Staff Report showed the same total with "30m" on each weekday. All tests pass: 119, 121, 30 and 26.

## Files
ASO_OT_SYSTEM_SQL.html, CHANGES_v124.md. This update also carries v121 to v123 (server.js, STAFF_TIMESHEET_REPORT.md, CHANGES_v121.md, CHANGES_v122.md, CHANGES_v123.md).
