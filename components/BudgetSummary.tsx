import { Flight } from "@/lib/types";
import { cleanRoster, DashboardConstraints, missingAttendees, totalLegCost } from "@/lib/constraints";

export default function BudgetSummary({
  flights,
  constraints,
}: {
  flights: Flight[];
  constraints: DashboardConstraints;
}) {
  const rosterCount = cleanRoster(constraints.attendeeRoster).length;
  const missingCount = missingAttendees(constraints.attendeeRoster, flights).length;
  const totalSpend = flights.reduce((sum, f) => sum + totalLegCost(f.legs), 0);
  const poolBudget = rosterCount * constraints.budgetLimit;
  const overPool = totalSpend > poolBudget;
  const pct = Math.min(100, (totalSpend / poolBudget) * 100);

  const flaggedCount = flights.filter(
    (f) => !f.status.on_time || !f.status.on_budget || !f.status.correct_airport || f.status.low_confidence,
  ).length;
  const approvedCount = flights.filter((f) => f.approval_state === "approved").length;
  const pendingCount = flights.filter((f) => f.approval_state === "pending").length;
  const changeRequestedCount = flights.filter((f) => f.approval_state === "requested_change").length;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-zinc-700">
          Total spend: ${totalSpend.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} of $
          {poolBudget.toLocaleString("en-US")} pool budget (
          {rosterCount} attendees × ${constraints.budgetLimit})
        </span>
        <span className={`text-sm font-semibold ${overPool ? "text-red-600" : "text-green-600"}`}>
          {overPool ? "⚠️ Over pool budget" : "✓ Within pool budget"}
        </span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
        <div
          className={`h-2 rounded-full transition-all ${overPool ? "bg-red-500" : "bg-green-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-100 pt-3 text-sm">
        <span className={flaggedCount > 0 ? "font-medium text-amber-700" : "font-medium text-green-700"}>
          {flaggedCount > 0 ? `⚠️ ${flaggedCount} flagged for review` : "✓ Nothing flagged"}
        </span>
        <span className="text-zinc-500">{approvedCount} approved</span>
        <span className="text-zinc-500">{pendingCount} pending</span>
        {changeRequestedCount > 0 && <span className="text-zinc-500">{changeRequestedCount} change requested</span>}
        {missingCount > 0 && (
          <span className="font-medium text-red-700">⚠️ {missingCount} haven&apos;t booked yet</span>
        )}
      </div>
    </div>
  );
}
