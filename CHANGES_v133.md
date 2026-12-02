# v133 — Staffing against allocation

## What it does
- **Locations page:** a new "Staff per shift" setting for each house (1st 6 AM – 2 PM / 2nd 2 PM – 10 PM / 3rd 10 PM – 6 AM). The table shows the hours a day and per pay period. The Edit form shows the same total as you type.
  - Usene, Serah and Atima: 2 / 2 / 1 = 40 hours a day, 560 per pay period (as the owner set out).
  - Benjamin, Gabriella and William: 1 / 1 / 1 = 24 hours a day, 336 per pay period. I set these from the 09/27 – 11/21/2026 timesheets, where those houses had one staff member on almost every shift.
  - The Office and Lead Staff are not allocated.
  - A house with nothing saved uses its standard pattern, marked "(standard)".
- **Management Report, DSP staff:** a new "Staffing against allocation" page. For each house it shows allocated hours, hours worked, the difference, staff-hours short of and over the allocation, and how many shifts were short, for the whole report and for each pay period. It also lists the 25 shifts most short of staff (date, house, shift, staff needed, fewest on duty, how short, who was on duty) and the whole shifts with no one recorded. The summary has a "Staffing" finding, and the Charts page has two staffing charts. The CSV has the full staffing tables and every short shift. A "Staffing against allocation" box turns the page off.

## How it works (for whoever maintains this)
- `locShiftStaff(l)` returns `l.shiftStaff` (`[1st, 2nd, 3rd]`) when it is saved. Otherwise it returns `locShiftStaffDefault(name)`: Usene / Serah / Atima → `[2, 2, 1]`; Benjamin / Gabriella / William → `[1, 1, 1]`; anything else → `[0, 0, 0]`.
- `mrStaffing(periods, allComputed, locations)` builds a minute-by-minute count of staff at each house from 6 AM on each period's first day to 6 AM after its last day. It uses every non-rejected shift by any staff member. For each 8-hour slot of each day it adds up the allocated staff-minutes, the staff-minutes worked, the shortfall (Σ max(0, needed − present)) and the excess.
- Server: a new column, `locations.shift_staff` (JSON, `''` = standard), added with ALTER on start. It is loaded as `shiftStaff` (or `null`), saved with the location, and checked in `validateLocations`: three whole numbers from 0 to 20.
- The Problem Helper's "number outside the allowed range" rule now also covers "staff per shift".

## Checked
- `test-management-report.js`: 119 checks. The 15 new ones cover the standard patterns, a saved value taking priority, 560 / 336 allocated, a 2-hour and a 4-hour shortfall, a day with no one at William (24 hours short over 3 shifts), who was on duty, the page, the finding, the box, and the Office report having no staffing page.
- `test-problem-helper.js` 29, `test-staff-history.js` 42. All other suites still pass.
- Real timesheets (09/27 – 11/21/2026): the hours worked for each house and pay period agree with the House Time Reports (for example Usene 561.5 / 555.1 / 559.4 / 560.0 against 560). Staff-hours short of the allocation: Atima 74.15, Benjamin 52.00, Gabriella 23.88, Serah 37.95, Usene 31.15, William 18.27. There are 11 whole shifts with no one recorded.
- Browser: on the Locations page the column shows the right patterns. An edit to 2 / 2 / 2 is kept after a reload. A negative number is refused with the help panel. The report's staffing page renders with no errors.

## Limits
- A change to the staff per shift applies to all dates; there is no history for it yet.
- Times come from the time log sheets. A whole shift with no one recorded is more often a missing sheet than an empty house.

## Files
ASO_OT_SYSTEM_SQL.html, server.js, test-management-report.js, test-staff-history.js, test-problem-helper.js, MANAGEMENT_REPORT.md, CHANGES_v130.md to CHANGES_v133.md.
This update includes v130 to v132, so it works whether your last push was v129, v130, v131 or v132.
