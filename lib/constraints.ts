import { FlightLeg, FlightStatus } from "./types";

export type DashboardConstraints = {
  budgetLimit: number;
  attendeeRoster: string[];
  offsiteStartDate: string;
  offsiteEndDate: string;
  arrivalDeadlineDate: string;
  arrivalDeadlineTime: string;
  validArrivalAirports: string[];
};

export const DEFAULT_CONSTRAINTS: DashboardConstraints = {
  budgetLimit: 700,
  // The full expected attendee list — used to flag anyone who hasn't
  // submitted a flight yet, separate from the flights that have arrived.
  attendeeRoster: [
    "Alice Chen",
    "Bob Johnson",
    "Carol Smith",
    "Diana Patel",
    "Ethan Brooks",
    "Fiona Garcia",
    "George Kim",
    "Hannah Lee",
    "Ivan Petrov",
    "Julia Novak",
    "Kevin Wright",
    "Laura Chen",
    "Marcus Bell",
    "Nina Torres",
    "Oscar Diaz",
  ],
  offsiteStartDate: "2026-08-06",
  offsiteEndDate: "2026-08-08",
  arrivalDeadlineDate: "2026-08-08",
  arrivalDeadlineTime: "20:00",
  // NYC offsite — any of the three major airports counts as a correct destination.
  validArrivalAirports: ["JFK", "LGA", "EWR"],
};

// The roster textarea stores raw lines (including a trailing blank one
// while the founder is typing a new name) — clean it before using it for
// counts or comparisons.
export function cleanRoster(roster: string[]): string[] {
  return roster.map((name) => name.trim()).filter(Boolean);
}

export function missingAttendees(roster: string[], flights: { employee_name: string }[]): string[] {
  const submitted = new Set(flights.map((f) => f.employee_name.trim().toLowerCase()));
  return cleanRoster(roster).filter((name) => !submitted.has(name.toLowerCase()));
}

export function totalLegCost(legs: { cost: number }[]): number {
  return legs.reduce((sum, leg) => sum + leg.cost, 0);
}

// Of an employee's legs, the one landing at the offsite city is what the
// on-time / correct-airport checks care about (a return leg lands at home,
// not at the offsite, so it shouldn't be judged against the arrival deadline).
function findOffsiteLeg<T extends { arrival_airport: string }>(legs: T[], validAirports: string[]): T {
  return legs.find((leg) => validAirports.includes(leg.arrival_airport)) ?? legs[0];
}

export function computeFlightStatus(
  legs: { departure_date: string; departure_time: string; cost: number; arrival_airport: string }[],
  confidences: number[],
  constraints: DashboardConstraints,
): FlightStatus {
  const offsiteLeg = findOffsiteLeg(legs, constraints.validArrivalAirports);
  const correct_airport = constraints.validArrivalAirports.includes(offsiteLeg.arrival_airport);
  const on_time = !(
    offsiteLeg.departure_date === constraints.arrivalDeadlineDate &&
    offsiteLeg.departure_time > constraints.arrivalDeadlineTime
  );
  const on_budget = totalLegCost(legs) <= constraints.budgetLimit;
  const low_confidence = confidences.some((c) => c < 0.9);
  return { on_time, on_budget, low_confidence, correct_airport };
}

export function flightConfidences(legs: { parsed_data: Record<string, { confidence: number } | undefined> }[]): number[] {
  return legs.flatMap((leg) => Object.values(leg.parsed_data).map((f) => f?.confidence ?? 1));
}

export function recomputeStatusForLegs(legs: FlightLeg[], constraints: DashboardConstraints): FlightStatus {
  return computeFlightStatus(legs, flightConfidences(legs), constraints);
}
