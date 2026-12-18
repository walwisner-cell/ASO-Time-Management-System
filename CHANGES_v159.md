# v159 — Salaried staff are paid their salary only

## The problem
A salaried person who also clocks in was paid twice:
- the salary, and
- every clock-in by the hour.

If they had no hourly rate of their own, the location's rate was used. Dambuo Wisner's Office clock-ins were paid at $15/hr this way.

## What I changed
- Payroll pays salaried staff (and external-payroll staff) only from their own row. Their clock-ins are no longer paid by the hour.
- Their clock-in hours are still kept. They show on the pay stub as "Hours worked", this period and year to date.
- Overtime and holiday premium do not apply to salaried staff, because there is no hourly pay to add them to.

## What you need to do
A payroll confirmed before this fix keeps what it was run with. Unlock and re-run any period where a salaried person was paid by the hour.

## Tests
test-tax-engine.js has 66 checks. Every other suite is unchanged.
