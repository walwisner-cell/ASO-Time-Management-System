# v123 — 30-minute break for Office shifts on weekdays

## The rule
I added the rule that staff working at the Office have a 30-minute unpaid break taken off each shift, except on weekends.
- It applies to shifts at the **Office** location, Monday to Friday.
- **Saturday and Sunday** shifts have no break taken off.
- It applies only when the shift is at least the meal break threshold in Pay Settings (5 hours). A short 4-hour shift has no break taken off.
- Shifts at the houses are not affected.

Example: Office, Wednesday, 9:00 AM to 5:00 PM = 7.5 hrs. The same times on a Saturday = 8 hrs.

## Where you see it
- When entering a shift, the hours line shows "= 7.5 hrs (8 hrs − 30 min Office break)" before you click Add Shift.
- The "Shift added" message says the break was taken off.
- In the Timesheet Log, the HRS column shows "−30m break" under the hours.
- In the Staff Timesheet Report, the Meal column shows "30m" for those shifts.
- The audit log records the break with the shift.
- Editing a shift works out the break again. Moving an Office shift to a Saturday removes the break, and moving it to a weekday adds it.

## Setting
Pay Settings has a new box, "Office Break, Weekdays (minutes)". It is 30 to start. Set 0 to turn the rule off.

## What it does not change
Shifts entered before this update keep the hours they were saved with. Office weekday shifts already entered for the open pay period still count the break as paid time. To fix one, open it with Edit and click Save, and the break is taken off.
ADP-imported time is not changed, because ADP already has the real hours.

## Checked
I tested it in a browser as an Office Staff user: a weekday Office shift from 9 to 5 saved as 7.5 hrs with a 30-minute break, a Saturday shift saved as 8 hrs, and a 4-hour weekday shift saved as 4 hrs. All tests pass: 119, 121, 30 and 26.

## Files
ASO_OT_SYSTEM_SQL.html, server.js, CHANGES_v123.md. This update also carries v121 and v122 (STAFF_TIMESHEET_REPORT.md, CHANGES_v121.md, CHANGES_v122.md).
