import { FlightLeg, FlightStatus, ParsedData } from "@/lib/types";

function Badge({ ok, okLabel, warnLabel }: { ok: boolean; okLabel: string; warnLabel: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        ok ? "bg-green-50 text-green-700 ring-1 ring-green-600/20" : "bg-amber-50 text-amber-800 ring-1 ring-amber-600/30"
      }`}
    >
      {ok ? "✓" : "⚠️"} {ok ? okLabel : warnLabel}
    </span>
  );
}

const FIELD_LABELS: Record<keyof ParsedData, string> = {
  departure_airport: "Departure airport",
  arrival_airport: "Arrival airport",
  departure_date: "Departure date",
  departure_time: "Departure time",
  cost: "Cost",
  currency: "Currency",
};

function lowConfidenceIssues(legs: FlightLeg[]): string[] {
  return legs.flatMap((leg) =>
    (Object.entries(leg.parsed_data) as [keyof ParsedData, ParsedData[keyof ParsedData]][])
      .filter(([, field]) => field && field.confidence < 0.9)
      .map(
        ([key, field]) =>
          `${leg.label} — ${FIELD_LABELS[key] ?? key}: ${
            field!.reason ?? "low confidence, double-check this value against the screenshot"
          }`,
      ),
  );
}

export default function StatusBadges({ status, legs }: { status: FlightStatus; legs: FlightLeg[] }) {
  const issues = status.low_confidence ? lowConfidenceIssues(legs) : [];

  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge ok={status.on_time} okLabel="On time" warnLabel="Late arrival" />
      <Badge ok={status.on_budget} okLabel="On budget" warnLabel="Over budget" />
      <Badge ok={status.correct_airport} okLabel="Correct airport" warnLabel="Wrong destination airport" />
      {status.low_confidence && (
        <span className="group relative inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-red-600/20 whitespace-nowrap">
          ⚠️ Low confidence
          <span
            tabIndex={0}
            aria-label="Why is this flagged as low confidence?"
            className="ml-0.5 flex h-4 w-4 shrink-0 cursor-help items-center justify-center rounded-full bg-red-200 text-[10px] font-bold text-red-800 focus:outline-none focus:ring-2 focus:ring-red-400"
          >
            i
          </span>
          <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-1.5 w-64 -translate-x-1/2 rounded-md bg-zinc-900 p-2.5 text-left text-xs font-normal whitespace-normal text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            {issues.map((issue, i) => (
              <div key={i} className={i > 0 ? "mt-1.5" : ""}>
                {issue}
              </div>
            ))}
          </span>
        </span>
      )}
    </div>
  );
}
