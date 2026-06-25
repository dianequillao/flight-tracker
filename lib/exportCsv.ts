import { Flight } from "./types";

const HEADERS = [
  "Employee",
  "Leg",
  "From",
  "To",
  "Date",
  "Time",
  "Cost",
  "On Time",
  "On Budget",
  "Correct Airport",
  "Low Confidence",
  "Approval State",
  "Updated At",
];

function escapeCsvField(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function flightsToCsv(flights: Flight[]): string {
  const rows = [HEADERS];

  for (const flight of flights) {
    for (const leg of flight.legs) {
      rows.push([
        flight.employee_name,
        leg.label,
        leg.departure_airport,
        leg.arrival_airport,
        leg.departure_date,
        leg.departure_time,
        leg.cost.toFixed(2),
        flight.status.on_time ? "Yes" : "No",
        flight.status.on_budget ? "Yes" : "No",
        flight.status.correct_airport ? "Yes" : "No",
        flight.status.low_confidence ? "Yes" : "No",
        flight.approval_state,
        flight.updatedAt,
      ]);
    }
  }

  return rows.map((row) => row.map(escapeCsvField).join(",")).join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
