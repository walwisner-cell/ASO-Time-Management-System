# v140 — Staff report inside the Management Report

## What I added

The Management Report has a new **Report** choice at the top:
- **Management report (whole team)**: as before.
- **Staff report — one person**: pick the person under **Person**.
- **Staff report — every person**: one section for each person, each starting on a new page.

It is for management only. It sits inside the Management Report, which only managers can open, and staff cannot see it from their own login.

Each person's section shows:
- position, home location and how many pay periods they worked in
- tiles: total hours, overtime, late starts, shifts of 16+ hours, most days in a row, and hours above 40 a week not paid as overtime, each beside the average for all staff
- **Points to note**: facts by fixed rules, in neutral words, with no judgments
- by pay period, with charts of hours, overtime and late starts
- every late start, with who covered
- shifts of 16+ hours
- workweeks (Sunday – Saturday)
- where the hours were worked
- times they stayed on to cover a late start

The PDF and CSV follow the choice. The PDF file is named after the person, and the CSV holds the staff figures. A PDF of 30 or more pages is saved a little lighter, so it stays a manageable size.

Nothing changed in how anything is counted, in server.js or in the database.

## With the 09/27 – 11/21/2026 timesheets

- **Nancy Gbollie**: 3 pages, saved as ASO_Staff_Report_Nancy_Gbollie_2026-09-27_to_2026-11-21.pdf.
  - 540.67 hours and 149.00 overtime (21.4% of all overtime).
  - 2 late starts.
  - 10 shifts of 16 hours.
  - 11 days in a row (11/11 – 11/21).
  - 6 workweeks of 60+ hours (the highest 88.00).
  - 71.67 hours above 40 not paid as overtime.
- **Ekram Boukhiar**: 18 late starts (10 h 15 min), the most of any staff, and no overtime.
- **Every person**: 36 sections, 107 pages.

## Tests

`node test-management-report.js`: 183 passed. There are 11 new checks:
- runs of days in a row
- one person's long shifts, late start and who covered
- that the people's late starts add up to the team's
- the points to note
- one section per person
- the Charts box

I also checked it in a browser with the real timesheets. One person comes to 3 pages and every person to 107. Every page fits, and the PDF downloads.
