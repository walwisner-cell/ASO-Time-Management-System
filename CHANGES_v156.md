# v156 — Taxes made as accurate as possible, and a professional pay stub

## What I added

1. **W-4 Step 2 box ("Higher W/H Table" in ADP).** Staff Register → Edit has a new tick box next to Filing Status: "Step 2 box ticked". When it is ticked, federal tax uses the IRS 2026 "Form W-4, Step 2, Checkbox" withholding schedules, with no $8,600 / $12,900 offset, exactly as IRS Publication 15-T says. I checked the Head of Household and Single tables against the published 2026 figures, and the tests check that every row's base amount follows from the row before it.
2. **Social Security wage base.** Social Security stops once a person's wages for the year reach **$184,500** (the 2026 limit). The system adds up their FICA wages from finalized payroll earlier in the same calendar year.
3. **Additional Medicare.** An extra **0.9%** is taken on the part of a person's wages for the year over **$200,000**, as the law requires.
4. **Retirement rounding.** Retirement is now rounded down to the cent, as ADP does ($197.30 on the November statement, not $197.31).

## How close it is to ADP now (November statement)

Social Security, Medicare, PA State, Local, PA UI, pre-tax insurance and retirement all match ADP to the cent.

Federal still depends on the W-4 that ADP holds. With Head of Household and the Step 2 box ticked, the IRS formula gives $1,422.65; ADP withheld $1,191.88. The difference means ADP's W-4 for this person has other entries (for example Step 3 or Step 4) or an older 2019 W-4. Copy each person's W-4 exactly from ADP into their staff profile, and federal will follow the same IRS rules.

## Known small differences

- **Medicare can differ by $0.01** on some paychecks, because ADP rounds on its year-to-date totals. Its own year-to-date figures were not consistent on the two statements, so I did not copy that rounding.
- **Bonuses** taxed by ADP at the 22% supplemental rate are not handled; all pay is taxed as regular wages.

## The pay stub, redesigned

The pay stub (on screen, printed and as a PDF) is now laid out like a standard payroll earnings statement:

- **Header:** ASO logo, company name and address on the left; "Earnings Statement" with pay period, pay date, pay frequency and employee ID on the right.
- **Employee block:** name, position, location, basis of pay (Hourly / Salaried) and federal filing status.
- **Earnings:** rate, hours, this period and **year to date** for every line — regular, overtime, holiday premium, holiday pay. Salaried staff now get a "Salary" line (before, their stub had no earnings line).
- **Taxes** and **Deductions** in two separate tables, each with this period, year to date and a total.
- **Summary:** gross pay, taxes, deductions and net pay, for this period and year to date.
- Plain black and grey with one navy accent, no rounded boxes or coloured banners. The footer has a statement number (employee ID and period start).

Year-to-date figures add up the finalized payroll of the same calendar year (by pay date) up to and including this one.

## Files

- ASO_OT_SYSTEM_SQL.html
- server.js (keeps and checks the new Step 2 box)
- test-tax-engine.js (47 checks)
- test-holiday-pay.js (the two pay stub checks now look at the shared earnings list)
- test-tax-brackets.js (now reads the standard table by its exact name)
