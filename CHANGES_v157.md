# v157 — Pay stub fixes

## What I changed

1. **Shielded from the app's own styles.** On the Pay Stubs page, the statement was picking up the system's dark-screen table styles (pale grey text, code-style headings, extra lines in the header). The statement now always looks the same as the printed and PDF copy: black text on white.
2. **No percentages.** Tax and deduction lines show the name only — "Social Security", "Medicare", "Local Income Tax" — the way payroll statements are printed. A percentage typed into an old name (for example "FICA (7.65%)") is taken off as well.
3. **Older tax lists show as taxes.** A payroll run with the older list ("FICA", "State Withholding", "Federal Withholding" as "% of Gross") showed those lines under Deductions and $0.00 taxes. They now show under Taxes.
4. **Basis of pay as paid.** "Basis of pay" now shows how the person was paid in that payroll (Hourly or Salaried), not what their profile says today.

## What does not change by itself

A payroll that is already confirmed keeps exactly what it was run with: the pay type, rates and the list of taxes at that time. To show a person's salary or the full Pennsylvania tax list on an older period, that period has to be unlocked and run again.

## Files

- ASO_OT_SYSTEM_SQL.html
- test-tax-engine.js (51 checks)
