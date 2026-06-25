import { Flight } from "@/lib/types";
import { missingAttendees } from "@/lib/constraints";

export default function MissingFlights({ flights, roster }: { flights: Flight[]; roster: string[] }) {
  const missing = missingAttendees(roster, flights);
  if (missing.length === 0) return null;

  const headline = `⚠️ ${missing.length} ${missing.length === 1 ? "person" : "people"} haven't booked a flight yet`;

  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-red-800">{headline}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {missing.map((name) => (
          <li
            key={name}
            className="rounded-full bg-white px-3 py-1 text-sm font-medium text-red-700 ring-1 ring-red-200"
          >
            {name} — needs to book
          </li>
        ))}
      </ul>
    </div>
  );
}
