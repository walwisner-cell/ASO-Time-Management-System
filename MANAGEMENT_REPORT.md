# Management Report

I added a Management Report to the ASO Time System so management can see, in one document, how hours and overtime are going over several pay periods, and what needs a decision.

## Where to find it

Left menu → Reports → **Management Report**.

Admin, Supervisor and Viewer accounts can open it. A custom role needs "View reports". "Timesheet entry only" accounts cannot open it.

## The two reports

I made one report with two staff groups. You pick the group at the top of the page.

- **DSP staff — houses.** Staff whose job title is DSP and whose home location is a house (or Lead Staff). Office staff are left out, even if their title is DSP.
- **Office staff.** Everyone whose home location is the Office, whatever their position (DSP, Manager, Administrator, Building Manager).

Anyone else, for example a Program Manager whose home location is a house, is in neither report. Each person is counted in one group only, so the two reports never count the same hours twice.

Since v127, a person's group is decided by the home location they had on the report's last date. Someone who moved from the Office to a house is in the Office report for dates before the move and in the DSP report after it.

## Choosing the dates

- **Last pay period in the report.** This is the newest pay period in the report. It starts on the most recent pay period that has already ended.
- **How many pay periods.** 1, 2, 3, 4, 6, 13 (about six months) or 26 (about a year), counting back from the last one. It starts at 4, which is eight weeks.

## What is in it

The report has six pages. They print on letter paper in landscape.

1. **Summary.** Who is included, the totals (staff, shifts, hours, overtime), "What management needs to know" in plain sentences, and one line per pay period, with the payroll status of each period.
2. **Hours and overtime.** Hours and overtime at each location, period by period, and who was paid overtime.
3. **Overtime rule check.** The rule the system uses now, and what federal and Pennsylvania law allow. It also shows how many hours were worked above 40 in a workweek but not paid as overtime, what overtime would be if every location counted, and an estimate under the "8 and 80" method.
4. **Locations and fatigue.** Staff who worked at other locations, shifts of 16 hours or more, shifts longer than 16 hours, days with more than 24 hours on duty, 7 or more days in a row, and workweeks of 60 hours or more.
5. **Issues and actions.** Problems found in the records, with what to do about each and what kind of fix it is. Then a list of recommended actions, with who decides and by when.
6. **Each person.** Each person's totals. You can turn this page off.

## Where the numbers come from

The report reads the same timesheets as the Staff Timesheet Report. Hours, regular hours and overtime come from the same calculation payroll uses, so the two reports always agree. The report only reads; it changes no hours and no pay. Rejected shifts are listed in the issues but left out of every total.

ADP is still the official payroll. The report says so on the first page.

## The overtime rule check

The system pays overtime the way it is set up in Pay Period Setup: right now, 80 hours per 14-day period at the home location first, then any location. The rule check shows, side by side, what that rule pays and what a 40-hour workweek would give.

**This is a business and legal question, not a software setting.** If the report shows hours above 40 in a workweek that were not paid as overtime, the first recommended action is a review with employment counsel. Once management chooses a lawful method, I can change the overtime calculation in the system to match it.

The rule check leaves out anyone the Staff Register marks as paid a salary or through external payroll, and names them.

## Overtime pay amounts

"Include overtime pay amounts" adds overtime pay, worked out from the pay rates in the system. Only accounts that can see pay rates get this box. It is off unless you tick it.

## Print, PDF and CSV

- **Print / PDF** prints the six pages. To get a PDF, choose "Save as PDF" in the print window.
- **CSV** downloads everything in the report in one file, including every pay period's figures, each person and the fatigue details.

When the report covers more than six pay periods, the tables show totals only, so they still fit on the page. The CSV still has every pay period.

## What it does not do

- It does not compare with ADP. Use ADP Timecard Match for that.
- Runs of days in a row are counted within each pay period, so a run that crosses from one period into the next is counted as two shorter runs.
- The 8 and 80 figure is an estimate. It counts each shift on the day it started.
- The OLTL Community Program and the Day Program appear only if their time is entered in the Time System.

## Tests

`node test-management-report.js` runs 63 checks. Among other things, they check that each report includes the right people, that the totals match the pay calculation and add up across periods, locations and people, the overtime rule figures, the issues and actions, and that the printed pages show no blank values.
