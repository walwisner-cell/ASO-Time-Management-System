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

The report has eight pages. They print on letter paper in landscape.

1. **Summary.** Who is included, the totals (staff, shifts, hours, overtime), "What management needs to know" in plain sentences, and one line per pay period, with the payroll status of each period.
2. **House hours against allocation** (DSP report). Each house's allocated hours against the hours worked: Allocated, Worked, Short, Over and Difference, in total and for each pay period. See "House hours against allocation" below.
3. **SWOT analysis** (since v138). Strengths, weaknesses, opportunities and threats worked out from the report's own figures by fixed rules, with charts. See "SWOT analysis" below.
4. **Charts at a glance.** Overtime hours and hours worked per pay period, overtime by location, overtime by person (top 10), and late starts by house and by person. The overtime rule check and the locations and fatigue pages have their own charts too. You can turn the charts off with the "Charts" box.
5. **Hours and overtime.** Hours and overtime at each location, period by period, and who was paid overtime.
6. **Overtime rule check.** The rule the system uses now, and what federal and Pennsylvania law allow. It also shows how many hours were worked above 40 in a workweek but not paid as overtime, what overtime would be if every location counted, and an estimate under the "8 and 80" method.
7. **Locations and fatigue.** Staff who worked at other locations, shifts of 16 hours or more, shifts longer than 16 hours, days with more than 24 hours on duty, 7 or more days in a row, and workweeks of 60 hours or more.
8. **Lateness by house.** Late starts for each house and pay period, the people who were late (marked when it happened 3 times or more), and, for each house, a day-by-day list of names. Each entry shows when the shift should have started, when it did start, and how late it was. See "Lateness" below.
9. **Each person.** Each person's totals. You can turn this page off.

## House hours against allocation

This is the second page of the DSP report, right after the Summary.

Each house has a number of staff on each shift: 1st 6 AM – 2 PM, 2nd 2 PM – 10 PM, 3rd 10 PM – 6 AM, 8 hours each.

| House | 1st | 2nd | 3rd | Hours a day | Hours a pay period (14 days) |
|---|---|---|---|---|---|
| Usene, Serah, Atima | 2 | 2 | 1 | 40 | 560 |
| Benjamin, Gabriella, William | 1 | 1 | 1 | 24 | 336 |

I set the second group from the timesheets for 09/27 – 11/21/2026: Benjamin, Gabriella and William had one staff member on each shift on almost every day. Gabriella sometimes had a second person (17 shifts in 8 weeks), and I count that as over the allocation.

- The numbers are on the **Locations** page, in the "Staff per shift" column. They can be changed with **Edit**, where the form shows the hours a day and per pay period as you type. A house with no number saved uses the standard pattern above, marked "(standard)". The Office, Lead Staff and any other location are not allocated unless a number is entered.
- **Worked** is worked out minute by minute: the time staff were recorded at the house, from 6 AM on the pay period's first day to 6 AM after its last day. Every staff member's shifts count, including Office staff covering at a house. These figures agree with the House Time Reports.
- **Short** = staff-hours below the allocation. One staff instead of two for one hour is 1 hour short; nobody for a whole 1st shift at Usene is 16 hours short. **Over** = staff-hours above it. **Difference** = Worked minus Allocated, which is the same as Over minus Short. A minus means fewer hours were worked than allocated.
- The page has one table with the totals for each house (House, Staff per shift, Allocated, Worked, Short, Over, Difference, and a row for all houses), and one table with each pay period: hours worked of hours allocated, and the difference.
- Since v134 the page shows only the house hours. The shift-by-shift detail (each short shift, who was on duty, and whole shifts with no one recorded) is still in the CSV. With the 09/27 – 11/21 timesheets the CSV lists 11 whole shifts with no one recorded, including all three shifts at Benjamin House on 10/24.
- A change to the staff per shift applies to every date in the report, past ones included. There is no history for it yet.
- The page is in the DSP report only. You can turn it off with the "House hours against allocation" box.

## SWOT analysis

The SWOT page comes right after House hours against allocation. It is worked out from the same figures as the rest of the report, by fixed rules, so the same timesheets always give the same SWOT. Every item states its numbers. Nothing on it is a guess or an opinion.

- **Strengths** and **weaknesses** are how the work was done: staffing against allocation, overtime, lateness, long shifts and records.
- **Opportunities** and **threats** are what those figures make possible or put at risk: spare hours that could take overtime shifts, the repeat-late group, extra staff to approve, the overtime rule, licensing, dependence on a few people, and fatigue.
- An item only appears when its rule is met. For example, "Overtime is rising" only appears when overtime in the last pay period is more than 10% above the first.
- The rules are printed at the bottom of the page. They are: a house within 3% of its allocated hours is on plan; staff-hours short during shifts of 3% or more of a house's allocation is a weakness; a house more than 5% over its allocation needs a decision; overtime at or under 10% of hours is moderate; the top 4 earners with 50% or more of overtime is concentrated; a rise of more than 10% is rising; late starts are covered when someone is recorded at the house for 80% or more of the waiting time; repeat-late = late 3 times or more; dependence = the top 4 earners working 15% or more of all hours; fatigue = double shifts up 20% or more.
- "SWOT figures" has five charts: overtime by pay period, hours over 40 a week not paid as overtime, house hours as a % of allocation, late starts by house, and overtime by person.
- Untick "SWOT analysis" above the report to leave the page out. With "Charts" unticked, the page has no charts.
- The legal points (the overtime rule and Chapter 6400) are for employment counsel and management. The page is not legal advice.

With the 09/27 – 11/21/2026 timesheets the SWOT gives 4 strengths, 8 weaknesses, 4 opportunities and 4 threats. (One of the weaknesses, "pay periods not confirmed", only appears when payroll has not been confirmed.)

## Staff per shift seen from the clock-ins (since v139)

The system works out how many staff each house really runs on each shift from the clock-ins, and tells you when that changes.

- **How it reads a shift.** For each house, day and shift (1st 6 AM – 2 PM, 2nd 2 PM – 10 PM, 3rd 10 PM – 6 AM), it counts the number of staff on duty for most of the 8 hours. If it is an exact tie, it takes the smaller number.
- **What counts as usual.** A shift's usual number is the one seen on 4 or more days of the week (Sunday – Saturday). If no number reaches 4 days, the week shows "varies".
- **When it flags a change.** It compares the last week with the staff per shift in force. If they differ, it flags a change. It then looks back week by week while the new number shows on 3 or more days. "First seen" is the first day with the new number. The suggested start date is the Sunday of the earliest of those weeks. A single unusual day is never a change.
- **On the Locations page.** A "From clock-ins" column shows what the last 4 weeks of clock-ins say. It reads either "matches" or "changed", and a changed house has a **Review** button. Review shows the facts and a start date. **Accept change** adds the new staff per shift from that date. Nothing changes until you click Accept.
- **Dated staff per shift.** A change applies from its date on. Each day of a report is allocated by the pattern in force that day, so earlier reports keep the pattern they had. The Edit Location form has a "Change takes effect from" date and lists the dated changes, each of which you can remove. If you leave the date blank, the change applies from today. The exception is a house with no dated changes yet, where a blank date updates the pattern for all dates, as before.
- **In the Management Report.** The House hours page shows a change in the Staff per shift column, for example "1 / 1 / 1 → 2 / 2 / 1 from 11/08". Under it, a table compares each house's setting with the clock-ins. The SWOT lists a changed house under Opportunities. The CSV has every day's reading.

With the 09/27 – 11/21/2026 timesheets, five houses match their settings. Gabriella House shows a change:

- 1st shift: 1 → 2, first seen Wed 11/11.
- 2nd shift: 1 → 2, first seen Mon 11/16.
- Both are weekdays only. The suggested pattern is 2 / 2 / 1 from Sun 11/08.

## Temporary staff group (since v141)

The **Staff group** choice has a third group, **Temporary staff**. It covers everyone whose Staff Type is "Temporary", at any location. Temporary staff are not counted in the DSP or Office report, so those reports keep comparing like with like.

The Temporary staff report has the same pages as the others: hours, overtime, the overtime rule check, locations and fatigue, the SWOT, and the staff report. Lateness at the houses is checked for them too. The House hours page stays in the DSP report, because it already counts everyone recorded at a house, temporary staff included.

## Staff report: one person, or every person (since v140)

The staff report is part of the Management Report, so only managers can open it. To use it, choose it under **Report** at the top of the page:

- **Management report (whole team)**: the report as before.
- **Staff report — one person**: pick the person under **Person**.
- **Staff report — every person**: one section for each person in the group, each starting on a new page.

Each person's section has:

1. **The person**: position, home location, employment type, number of shifts, and how many of the pay periods they worked in.
2. **Tiles**: total hours (and per week), overtime (and its share of all overtime), late starts and time late, shifts of 16 hours or more, the most days in a row, and hours above 40 a week not paid as overtime. Each tile shows the average for all staff in the report beside it.
3. **Points to note**: facts set by fixed rules, in neutral words. They cover:
   - pay periods with no hours
   - late starts, and how many staff had more (or "the most of any staff" when 3 or more and no one had more)
   - overtime and its share
   - hours above 40 not paid as overtime
   - shifts of 16+ hours
   - the longest run of days in a row (7 or more)
   - workweeks of 60+ hours
   - hours away from the home location
   - times they stayed on to cover a late start

   There is no judgment wording.
4. **By pay period**: hours, overtime, late starts and 16+ hour shifts in each period, with charts.
5. **Late starts**: each one with the date, house, shift, when it should have started, when they clocked in, how late, and who covered.
6. **Shifts of 16 hours or more**, **workweeks** (Sunday – Saturday: days worked, hours, above 40, overtime paid that week; 60+ in red), **where the hours were worked**, and **stayed on to cover late starts**.

A person's figures come from the same build as the team pages, so they always add up to the team's.

- **⬇ PDF** saves the file as, for example, ASO_Staff_Report_Nancy_Gbollie_2026-09-27_to_2026-11-21.pdf.
- **CSV** gives each person's totals, points to note, late starts and long shifts.
- For every person at once (about 100 pages for 36 staff), **Print**, then "Save as PDF", is quicker than the PDF button and gives a smaller file.

## Lateness

House shifts start every 8 hours: 6:00 AM, 2:00 PM and 10:00 PM. A shift that starts **15 minutes or more** after the start it belongs to counts as a late start, however late it is. That includes hours late.

- Each start is measured from the **nearest** 6 AM, 2 PM or 10 PM. A 6:20 AM start is 20 minutes late, 9:00 AM is 3 hours late, 11:00 PM is 1 hour late, and 12:30 AM is 2 hours 30 minutes late (the 10 PM shift the day before). Arriving early is never late: a 1:00 PM start is early for the 2 PM shift, not 7 hours late for the 6 AM shift. A start exactly half way between two shift starts (10 AM, 6 PM, 2 AM) counts as late.
- **Not counted:** Office shifts (normal office hours), rejected shifts, and a shift that carries straight on from the same person's previous shift (within 30 minutes, for example the second half of a double).
- A start that is hours after a shift start (for example 9:00 AM or 5:00 PM) is listed with how many hours late it is. The Shift column shows "Other" for these, so a planned partial shift can be told apart from a late arrival when the entry is checked.
- The times are the ones on the signed time log sheets. If a sheet shows the planned start instead of the real arrival, the lateness can't be seen. Before any discipline, check the times against the ADP punches (ADP Timecard Match, Late Relief tab) and ASO's attendance policy. How many late starts lead to a warning is a management decision.
- **Check mark.** A start 2 hours or more late on a shift that is not a standard 1st, 2nd, 3rd or double shift (for example 10:00 AM to 2:00 PM) is still counted. But if other staff already on duty covered the house at that time (nobody had to stay over and the house was never empty), it is marked "check — may be a planned partial shift". On the 09/27 – 11/21 timesheets, 4 of the 108 late starts are marked this way.
- **Who covered.** For each late start, the report shows who covered the time between the shift start and the late arrival:
  - **stayed until**: staff from the previous shift at that house who stayed past the shift start until about when the late staff arrived (up to an hour after), with how long they covered. For example, "Vamuyah Sherif stayed until 8:32 AM (2 h 32 min)".
  - **also on duty**: anyone else working at the house at the time, such as someone on a double shift or the second staff on the shift.
  - **no one recorded at the house**: minutes when the time log sheets show nobody at the house. In a group home this is the most important line to look at.
- **Times with no one recorded at the house** (since v136). A table lists every stretch of time when a shift was waiting for a late start and the time log sheets show nobody at the house: the date, the house, the exact times (for example 6:00 AM – 7:00 AM), how long, the last person out and when they left, and the next person in. If two staff were late for the same shift, the stretch is listed once and the other late person is named too. With the 09/27 – 11/21/2026 timesheets there are 20 of these, 14 h 04 min in all; 09/27 – 10/10 has 5, 5 h 20 min in all. When nobody worked at the house in the 24 hours before, it says so (for 09/27 this is because the 09/26 night is before the first pay period in the system).
- **Counted once.** "Covered by stay-over", "No one recorded" and each person's time in the "Who covered" table are clock time at the house, so a minute is counted once even when two staff were late for the same shift. Before v136 the same minutes were added once for each late person, which overstated them (for example 6 h 20 min instead of 5 h 20 min for 09/27 – 10/10). "Time late" is still each late person's minutes added up, because each person was late.
  The page also shows the time covered by staff staying over and the time with no one recorded, for each house, and a "Who covered" table: who stayed over, for whom, how many times and for how long. Cover is worked out from everyone's shifts, so Office staff covering at a house are included.
- You can switch this page off with "Lateness by house". The CSV has every late start, with the house, date, name, the start it should have been, the start recorded, the minutes late, who covered, the minutes covered by staff staying over, and the minutes with no one recorded. It also has the "Who covered" table.

## Where the numbers come from

The report reads the same timesheets as the Staff Timesheet Report. Hours, regular hours and overtime come from the same calculation payroll uses, so the two reports always agree. The report only reads; it changes no hours and no pay. Rejected shifts are listed in the issues but left out of every total.

ADP is still the official payroll. The report says so on the first page.

## The overtime rule check

The system pays overtime the way it is set up in Pay Period Setup: right now, 80 hours per 14-day period at the home location first, then any location. The rule check shows, side by side, what that rule pays and what a 40-hour workweek would give.

**This is a business and legal question, not a software setting.** If the report shows hours above 40 in a workweek that were not paid as overtime, the next step is a review with employment counsel. Once management chooses a lawful method, I can change the overtime calculation in the system to match it.

The rule check leaves out anyone the Staff Register marks as paid a salary or through external payroll, and names them.

## Overtime pay amounts

"Include overtime pay amounts" adds overtime pay, worked out from the pay rates in the system. Only accounts that can see pay rates get this box. It is off unless you tick it.

## Print, PDF and CSV

- The report is laid out as real pages (since v137). Each page is exactly one sheet of letter paper in landscape (11 × 8.5 inches). Every page has the report heading at the top, and the footer with **Page x of y** at the bottom. A table that runs past the bottom of a page carries on on the next page, with its column headings repeated and "(continued)" after its title. A row is never cut in half, and a title is never left at the bottom of a page without what follows it. In the daily lateness lists, a row that starts a new page shows its date.
- **⬇ PDF** downloads the report as a PDF file, straight to your Downloads folder, with the pages exactly as they show on screen. The file is named, for example, ASO_Management_Report_DSP_2026-09-27_to_2026-11-21.pdf. Making it takes a few seconds; the button counts the pages as it goes. It needs the internet (the PDF tools load from the same place as the rest of the system's tools). If they can't load, the system says so, and Print can be used instead.
- **🖨️ Print** prints the same pages. Choose landscape and letter paper, and leave the scale at 100% (Default). "Save as PDF" in the print window also works.
- **CSV** downloads everything in the report in one file, including every pay period's figures, each person and the fatigue details.

When the report covers more than six pay periods, the tables show totals only, so they still fit on the page. The CSV still has every pay period.

## What it does not do

- It does not compare with ADP. Use ADP Timecard Match for that.
- The 8 and 80 figure is an estimate. Workdays are calendar days, and an overnight shift is split at midnight.
- The OLTL Community Program and the Day Program appear only if their time is entered in the Time System.

## Removed in v130

At my request, the "Issues and actions" page (data issues found in the records and recommended actions) is no longer printed, and its sections are no longer in the CSV. The summary's "What management needs to know" still states the main findings.

## How I checked the figures are right

I loaded the four confirmed pay periods from 09/27/2026 to 11/21/2026 (all 1,325 shifts, from the PDF timesheet exports) into the system's own pay calculation and ran this report on them. Then I compared every figure with the confirmed PDFs:
- every one of the 1,325 shifts got the same regular and overtime hours as on the PDFs;
- every person's total hours and overtime in every pay period matched;
- the DSP report and the Office report matched the PDF totals for every pay period;
- every house total matched the House Time Reports;
- the hours above 40 in a workweek not paid as overtime matched the "Overtime cross-check" notes printed on the timesheets;
- I went through all 108 late starts one by one: the shift start each one was measured from, who stayed over, who else was on duty, and any time with no one recorded at the house.

That check used ASO's real staff data, so it is not part of the files in this update. The automated tests below use made-up staff.

## Tests

`node test-management-report.js` runs 183 checks. Among other things, they check that each report includes the right people, that the totals match the pay calculation and add up across periods, locations and people, the overtime rule figures, the issues and actions, the lateness rule (15 minutes, the three shift starts, a start after midnight, a shift carried straight on, Office and rejected shifts), and that the printed pages show no blank values.
