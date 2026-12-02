# v136 — Lateness: times with no one recorded, counted once

## What I changed

**1. A list of the times with no one recorded at the house.** The Lateness page has a new table, "Times with no one recorded at the house". For each time it shows:
- the date and the house
- the exact times, for example 6:00 AM – 7:00 AM
- how long
- the last person out and when they left
- the next person in

If two staff were late for the same shift, the time is listed once and the second late person is named too. The CSV has the same list.

**2. Each minute is counted once.** Before, when two staff were late for the same shift, the empty time was added once for each of them. On 10/08 at Atima, Kollie Moyallah and Marvin Davis were both late, and the house had no one from 6:00 to 7:00 AM. That hour was counted twice, so 09/27 – 10/10 showed 6 h 20 min with no one recorded instead of 5 h 20 min. The same fix applies to "Covered by staff staying over" and to the time in the "Who covered" table. For 09/27 – 10/10, covered time is now 15 h 50 min, not 16 h 50 min.

"Time late" does not change. It is each late person's minutes added up, because each person was late.

**3. Clearer wording.**
- The "No one recorded at the house" tile now says how many times there were, and that they are listed below.
- The "Covered by staff staying over" tile compares the covered time with the clock time the house was waiting for late staff.
- Each late start in the daily list shows the exact times with no one recorded, not just the length.

Nothing changed in server.js or the database.

## The figures

| Dates | Times with no one recorded | Total |
|---|---|---|
| 09/27 – 10/10/2026 | 5 | 5 h 20 min |
| 09/27 – 11/21/2026 (4 pay periods) | 20 | 14 h 04 min |

For 09/27 – 10/10:

| Date | House | No one recorded | Last out | Next in |
|---|---|---|---|---|
| Sun 09/27 | Gabriella | 6:00 – 8:00 AM | No shift in the 24 hours before (the first day in the system) | Jestina Chea |
| Fri 10/02 | William | 2:00 – 2:20 PM | Sonnie Akoi, 2:00 PM | Jestina Chea |
| Sat 10/03 | Usene | 10:00 – 11:00 PM | Nancy Gbollie, 10:00 PM | David Wuokolo |
| Thu 10/08 | Atima | 6:00 – 7:00 AM | Yemah Price, 6:00 AM | Kollie Moyallah (Marvin Davis also late) |
| Sat 10/10 | Gabriella | 6:00 – 7:00 AM | Samuel Baz, 6:00 AM | Kollie Moyallah |

## Tests

`node test-management-report.js`: 133 passed. The new checks cover:
- two late staff sharing one gap, counted once
- the list's times, last person out and next person in
- a last person out from the day before
- a person who stayed over for two late staff, counted once
