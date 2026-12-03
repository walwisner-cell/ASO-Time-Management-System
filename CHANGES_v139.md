# v139 — Staff per shift from the clock-ins, with dates

## What I changed

**1. The system reads each house's staffing from the clock-ins.**

For every house, day and shift, it counts the staff on duty for most of the shift. The shifts are 1st 6 AM – 2 PM, 2nd 2 PM – 10 PM and 3rd 10 PM – 6 AM. It flags a change when the last week (Sunday – Saturday) had a different number of staff on a shift on 4 or more days than the staff per shift set. It then traces the change back through earlier weeks that had the new number on 3 or more days. A single odd day never counts as a change.

**2. Locations page.**

- A new **From clock-ins** column shows what the last 4 weeks of clock-ins say for each house: "matches", or "changed" with the shifts and dates.
- A changed house has a **Review** button. It shows the facts: the number of staff set, the number seen, the days, when the new number was first seen, and whether it was weekdays only.
- Review suggests a start date, which you can change. **Accept change** saves the new staff per shift from that date.
- The system never changes staff per shift by itself.

**3. Staff per shift now has dates.**

- A change applies from its date on. Reports allocate each day by the pattern in force that day, so September and October keep 1 / 1 / 1 if Gabriella changes from 11/08.
- The Edit Location form has a "Change takes effect from" date and a list of dated changes, each of which can be removed.
- If you leave the date blank, the change applies from today. The exception is a house with no dated changes yet, where a blank date updates the pattern for all dates, as before.
- Every change goes in the audit log.

**4. Reports.**

- **House hours page:** the Staff per shift column shows a change in the period, for example "1 / 1 / 1 → 2 / 2 / 1 from 11/08". The allocation follows the dates.
- **House hours page:** a new table, "Staff per shift seen from the clock-ins", compares each house's setting with what the clock-ins show.
- **SWOT:** a "Staffing pattern changed" item, under Opportunities.
- **CSV:** every day's reading and every change.

**5. Report layout fix.** A table whose first row did not fit at the bottom of a page now starts on the next page. Before, that row could be cut off.

**server.js:** the locations table gets one new column, shift_staff_history, which is added when the server starts. The server checks every dated change: a real date, no two changes on the same date, and three whole numbers from 0 to 20.

## With the 09/27 – 11/21/2026 timesheets

Atima, Benjamin, Serah, Usene and William match their settings every week.

Gabriella changed. The 1st shift went from 1 to 2 staff (first seen Wed 11/11), and the 2nd shift from 1 to 2 (first seen Mon 11/16). Both are weekdays only. The suggested pattern is 2 / 2 / 1 from Sun 11/08.

If you accept that, Gabriella's allocation for 11/08 – 11/21 becomes 560 hours, and the period shows −108.23 against it. That is because the weekends were still staffed with 1 on those shifts. Over the 4 periods, Gabriella shows 1,485.97 worked of 1,568.00 allocated.

## Tests

- `node test-management-report.js`: 172 passed. There are 17 new checks covering dated patterns, how a shift is read (including a tie), the change rule, the first-seen date, weekdays only, and the allocation by date.
- `node test-staff-history.js`: 47 passed. There are 5 new checks that dated changes save on the server and come back, and that bad entries are refused.

I also checked it in a browser with the real timesheets:
- the Locations page flags Gabriella
- Review, Accept and the save all work
- the change comes back after a reload
- the report allocates by date
- all 23 pages fit, with nothing cut off
