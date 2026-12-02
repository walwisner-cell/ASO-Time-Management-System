# v134 — House hours against allocation

## What I changed

The staffing page in the Management Report is now called **House hours against allocation**. It shows only each house's hours against its allocation.

- **One totals table.** For each house: Staff per shift, Allocated, Worked, Short, Over and Difference, plus a row for all houses. Difference = Worked minus Allocated. A minus is shown in red.
- **One table for each pay period.** For each house: hours worked of hours allocated, with the difference under it, and a row for all houses.
- **Removed from the page:** the list of the 25 shifts shortest of staff, and the note listing whole shifts with no one recorded. Both are still in the CSV, shift by shift, with who was on duty.
- **Charts at a glance:** the "Staff-hours short of allocation" chart is now "House hours worked". The "Hours worked as a share of allocation" chart stays.
- **Summary:** the finding is now "House hours": hours allocated, hours worked, the difference, and the two houses furthest from their allocation.
- The box on the report page is now "House hours against allocation".

Nothing changed in how the hours are counted, in server.js or in the database.

## The 09/27 – 11/21/2026 figures (4 pay periods)

| House | Staff per shift | Allocated | Worked | Short | Over | Difference |
|---|---|---|---|---|---|---|
| Atima House | 2 / 2 / 1 | 2,240.00 | 2,218.47 | 74.15 | 52.62 | −21.53 |
| Benjamin House | 1 / 1 / 1 | 1,344.00 | 1,309.52 | 52.00 | 17.52 | −34.48 |
| Gabriella House | 1 / 1 / 1 | 1,344.00 | 1,485.97 | 23.88 | 165.85 | +141.97 |
| Serah House | 2 / 2 / 1 | 2,240.00 | 2,237.78 | 37.95 | 35.73 | −2.22 |
| Usene House | 2 / 2 / 1 | 2,240.00 | 2,235.95 | 31.15 | 27.10 | −4.05 |
| William House | 1 / 1 / 1 | 1,344.00 | 1,325.92 | 18.27 | 0.18 | −18.08 |
| All houses | | 10,752.00 | 10,813.60 | 237.40 | 299.00 | +61.60 |

## Tests

`node test-management-report.js`: 123 passed. The new checks confirm the page title, the column order, a house row and the total row, that the shift list and the empty-shift note are gone, and the summary finding.
