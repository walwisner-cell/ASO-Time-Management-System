# v135 — House hours page comes second

In the DSP Management Report, the **House hours against allocation** page now comes second, right after the Summary. Before, it was fourth.

The new page order:

1. Summary
2. House hours against allocation
3. Charts at a glance
4. Hours and overtime
5. Overtime rule check
6. Locations and fatigue
7. Lateness by house
8. Each person (if ticked)

Nothing else changed: the figures, the CSV, server.js and the database are the same as v134. The Office report has no house hours page, so its order is unchanged.

`node test-management-report.js`: 124 passed. The new check confirms the house hours page is second, right after the Summary.
