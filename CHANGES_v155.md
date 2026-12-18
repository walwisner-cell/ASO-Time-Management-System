# v155 — Taxes and benefits worked out the way ADP does

## Why

The ADP earnings statements show how ASO's taxes and benefits are worked out. I used them as a guide so the system's payroll and pay stubs follow the same formulas. The amounts still come from the ASO Time System (hours, rates and salaries), not from ADP.

## How it works out each paycheck

1. **Pre-tax deductions come off first.**
   - **Pre-tax insurance** (dental, vision, health, Section 125) lowers federal, Social Security, Medicare, state and local wages.
   - **Pre-tax retirement** (401(k)-type, % of gross) lowers federal wages only. Pennsylvania and Social Security still tax it.
2. **Each tax is worked out on its own wages:**

| Line | Formula |
|---|---|
| Federal Income Tax | IRS 2026 brackets on federal wages (gross − insurance − retirement), using the staff member's W-4 |
| Social Security | 6.2% of gross − insurance |
| Medicare | 1.45% of gross − insurance |
| Pennsylvania State Income Tax | 3.07% of gross − insurance |
| Local Income Tax | the staff member's own local rate (or the default, 1%) of gross − insurance |
| Pennsylvania State UI | 0.07% of gross, rounded up to the cent |

Every amount is rounded to the cent.

## Checked against ADP (11/08 – 11/21/2026 statement)

Social Security $405.59, Medicare $94.86, PA State $200.83, Local $65.42, PA UI $4.61 and pre-tax insurance $35.16 all match ADP exactly. The July statement matches the same way.

**Federal is different.** The system uses the standard IRS 2026 table; ADP has this employee on its "Higher W/H Table" and withheld $1,191.88 against the system's $945.40. To withhold more for one person, put the difference in their W-4 Step 4(c) Extra Withholding.

## What changed on screen

- **Taxes & Benefits** (and Step 2 on the Payroll page): new deduction types, and a **"🧾 Use Pennsylvania set"** button that fills in all eight lines. Click **Save as Default** to keep them for every new pay period.
- **Staff Register → Edit**: a new **"Benefits & local tax"** section — pre-tax insurance ($ per pay period), retirement (% of gross) and local income tax rate (%). Leave them blank for staff who don't have them.
- **Pay stubs** show the rate on every percentage line, for example "Social Security (6.2%)".

## What does not change

- Older deduction lists ("% of Gross", "Flat $", "Federal Withholding") work exactly as before.
- Payroll already confirmed keeps its amounts. The new formulas apply when a pay period is run (or unlocked and run again).
- Supervisors who only enter time cannot see the new benefit and tax fields.

## Files

- ASO_OT_SYSTEM_SQL.html
- server.js (keeps and checks the three new staff fields)
- test-tax-engine.js (new, 27 checks)
