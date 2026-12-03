# v138 — SWOT analysis in the Management Report

## What I added

The Management Report has a new **SWOT analysis** page. It comes right after House hours against allocation.

- **Four boxes:** Strengths, Weaknesses, Opportunities and Threats. Each item states its figures, taken from the same numbers as the rest of the report.
- **Fixed rules.** An item only appears when its rule is met, so the same timesheets always give the same SWOT. The rules are printed at the bottom of the page, and MANAGEMENT_REPORT.md lists them. Example: "Overtime is rising" appears only when the last pay period's overtime is more than 10% above the first.
- **SWOT figures:** five charts.
  - overtime by pay period
  - hours over 40 a week not paid as overtime
  - house hours as a % of allocation
  - late starts by house
  - overtime by person (top 8)
- **SWOT analysis checkbox.** A new box above the report, ticked by default. Untick it to leave the page out. With "Charts" unticked, the page has no charts.
- **Office report.** The page works there too. Items about houses and lateness simply do not appear.

The page follows the v137 layout: landscape pages, "Page x of y", and the PDF download.

Nothing changed in how hours, overtime or lateness are counted, or in server.js or the database.

## With the 09/27 – 11/21/2026 timesheets

- **Strengths:**
  - 5 of 6 houses within 3% of their allocated hours
  - overtime 6.6% of hours
  - someone recorded at the house for 87.0% of the time shifts waited for late staff
  - 12 of 36 staff never late
- **Weaknesses:**
  - Benjamin and Atima short of staff during shifts (3.9% and 3.3% of allocation)
  - 11 whole shifts with no one recorded
  - 4 people with 63.2% of overtime
  - overtime up 23.3%
  - 108 late starts, 57 at Serah
  - 106 shifts of 16 hours or more
  - two wrong home locations
- **Opportunities:**
  - decide on Gabriella (+141.97 hours)
  - 20 staff under 80 hours a period (368.16 hours of room a period)
  - the 13 repeat-late staff (92 of 108 late starts)
  - quick record fixes
- **Threats:**
  - the top 4 earners work 17.1% of all hours
  - 466.12 hours over 40 a week not paid as overtime (176.51 in the last period)
  - 20 times with no one recorded at a house (55 Pa. Code § 6400.45)
  - double shifts up 32.6%

## Tests

`node test-management-report.js`: 155 passed. There are 22 new checks:
- every rule, using a made-up report where every number is known
- a quiet period that should produce no threats
- the Charts and SWOT checkboxes

I also checked the page in a browser with the real timesheets. It runs to 3 pages, nothing is cut off, and the PDF download works.
