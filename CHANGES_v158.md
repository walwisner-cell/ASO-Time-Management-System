# v158 — Pay stub laid out like the ADP earnings statement, staff address, tax overrides

## What I changed

**Pay stub (screen, print and PDF)**
- The stub now follows the ADP earnings statement layout:
  - Top left: ASO logo, name and address. Top right: "Earnings Statement" with Period Starting, Period Ending, Pay Date and Employee ID.
  - Tax set-up block, as on ADP:
    - Taxable Filing Status.
    - Exemptions/Allowances: Federal "Higher W/H Table" when the W-4 Step 2 box is ticked, otherwise "Standard".
    - Tax Override: Federal "x.xx Addnl", the W-4 Step 4(c) extra; State and Local "x.xx Flat" when set, otherwise "None".
    - Social Security Number shown masked as XXX-XX-XXXX. The system does not store Social Security numbers.
  - The employee's name and mailing address in large type on the right.
  - Left column: Earnings (rate, hours/units, this period, year to date), Gross Pay, Statutory Deductions, Voluntary Deductions and Net Pay.
  - Right column:
    - Other Benefits and Information: hours worked, overtime hours, and paid time off balance when there is one.
    - Important Notes: basis of pay, and the note for the pre-tax lines.
- The summary bar along the bottom is gone, as on ADP.

**Staff Register → Edit**
- New section "Mailing address (printed on pay stubs)": Street, City, State, ZIP code. The state must be 2 letters and the ZIP 5 digits or ZIP+4.
- New boxes under Benefits & local tax: "State tax override" and "Local tax override", each a flat dollar amount per pay period (ADP "Tax Override ... Flat"). When a box is filled, that amount is withheld instead of working the tax out at the rate. When it is empty, the rate is used as before.

**server.js**
- Keeps `address`, `stateTaxOverride` and `localTaxOverride` with the staff record and checks them.
- Hides them from supervisors who only enter time.

## Tests
- test-tax-engine.js: 64 checks. New checks cover the layout, the address lines, the address form and its checks, the overrides ($200.83 and $65.42 withheld exactly), and the server keeping the new fields.
- All other suites pass unchanged.
