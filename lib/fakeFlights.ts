import { Flight, FlightLeg, ParsedData } from "./types";
import { computeFlightStatus, flightConfidences, DEFAULT_CONSTRAINTS } from "./constraints";
import { placeholderScreenshot } from "./placeholder";

type LegInput = {
  departure_airport: string;
  arrival_airport: string;
  departure_date: string;
  departure_time: string;
  cost: number;
  confidenceOverrides?: Partial<Record<keyof ParsedData, { confidence: number; reason?: string }>>;
  screenshotUrl?: string;
};

type FlightInput = {
  id: string;
  employee_name: string;
  legs: LegInput[];
};

function buildParsedData(leg: LegInput): ParsedData {
  const defaults = {
    departure_airport: 0.97,
    arrival_airport: 0.96,
    departure_date: 0.98,
    departure_time: 0.95,
    cost: 0.99,
  };
  const overrides = leg.confidenceOverrides ?? {};
  return {
    departure_airport: {
      value: leg.departure_airport,
      confidence: overrides.departure_airport?.confidence ?? defaults.departure_airport,
      reason: overrides.departure_airport?.reason,
    },
    arrival_airport: {
      value: leg.arrival_airport,
      confidence: overrides.arrival_airport?.confidence ?? defaults.arrival_airport,
      reason: overrides.arrival_airport?.reason,
    },
    departure_date: {
      value: leg.departure_date,
      confidence: overrides.departure_date?.confidence ?? defaults.departure_date,
      reason: overrides.departure_date?.reason,
    },
    departure_time: {
      value: leg.departure_time,
      confidence: overrides.departure_time?.confidence ?? defaults.departure_time,
      reason: overrides.departure_time?.reason,
    },
    cost: {
      value: leg.cost.toFixed(2),
      confidence: overrides.cost?.confidence ?? defaults.cost,
      reason: overrides.cost?.reason,
    },
  };
}

// Seed data is treated as having arrived a few days ago, distinct from any
// "just now" timestamp a real upload through the form would get. Fixed
// (not computed from Date.now()) so server and client render the same value.
const SEED_UPDATED_AT = "2026-06-22T11:00:00.000Z";

function buildFlight(input: FlightInput): Flight {
  const legs: FlightLeg[] = input.legs.map((leg, i) => ({
    id: `${input.id}_leg${i + 1}`,
    label: input.legs.length > 1 ? (i === 0 ? "Outbound" : "Return") : "Outbound",
    departure_airport: leg.departure_airport,
    arrival_airport: leg.arrival_airport,
    departure_date: leg.departure_date,
    departure_time: leg.departure_time,
    cost: leg.cost,
    screenshot_url: leg.screenshotUrl ?? placeholderScreenshot(leg.departure_airport, leg.arrival_airport, leg.cost),
    parsed_data: buildParsedData(leg),
  }));

  const status = computeFlightStatus(legs, flightConfidences(legs), DEFAULT_CONSTRAINTS);

  return {
    id: input.id,
    employee_name: input.employee_name,
    legs,
    status,
    approval_state: "pending",
    updatedAt: SEED_UPDATED_AT,
  };
}

export const fakeFlights: Flight[] = [
  buildFlight({
    id: "1",
    employee_name: "Alice Chen",
    legs: [
      {
        departure_airport: "SFO",
        arrival_airport: "JFK",
        departure_date: "2026-08-06",
        departure_time: "06:36",
        cost: 446.0,
        screenshotUrl: "/sample-screenshots/alice-chen-1.png",
      },
      {
        departure_airport: "JFK",
        arrival_airport: "SFO",
        departure_date: "2026-08-08",
        departure_time: "08:15",
        cost: 0,
        screenshotUrl: "/sample-screenshots/alice-chen-1.png",
      },
    ],
  }),
  buildFlight({
    id: "2",
    employee_name: "Bob Johnson",
    legs: [
      {
        departure_airport: "LAX",
        arrival_airport: "JFK",
        departure_date: "2026-08-06",
        departure_time: "11:16",
        cost: 508.8,
        screenshotUrl: "/sample-screenshots/bob-johnson-1.png",
      },
      {
        departure_airport: "JFK",
        arrival_airport: "LAX",
        departure_date: "2026-08-08",
        departure_time: "20:00",
        cost: 0,
        screenshotUrl: "/sample-screenshots/bob-johnson-1.png",
      },
    ],
  }),
  buildFlight({
    id: "3",
    employee_name: "Carol Smith",
    legs: [
      {
        departure_airport: "ORD",
        arrival_airport: "LGA",
        departure_date: "2026-08-06",
        departure_time: "11:10",
        cost: 236.0,
        screenshotUrl: "/sample-screenshots/carol-smith-1.png",
      },
      {
        departure_airport: "LGA",
        arrival_airport: "ORD",
        departure_date: "2026-08-08",
        departure_time: "12:05",
        cost: 0,
        screenshotUrl: "/sample-screenshots/carol-smith-1.png",
      },
    ],
  }),
  buildFlight({
    id: "4",
    employee_name: "Diana Patel",
    legs: [
      {
        departure_airport: "BOS",
        arrival_airport: "EWR",
        departure_date: "2026-08-06",
        departure_time: "10:58",
        cost: 83.0,
        screenshotUrl: "/sample-screenshots/diana-patel-1.png",
        confidenceOverrides: {
          departure_date: { confidence: 0.4, reason: "Date not visible in screenshot — only the time range is shown" },
        },
      },
      {
        departure_airport: "JFK",
        arrival_airport: "PHL",
        departure_date: "2026-08-08",
        departure_time: "15:50",
        cost: 154.0,
        screenshotUrl: "/sample-screenshots/diana-patel-2.png",
        confidenceOverrides: {
          departure_date: { confidence: 0.4, reason: "Date not visible in screenshot — only the time range is shown" },
        },
      },
    ],
  }),
  buildFlight({
    id: "5",
    employee_name: "Ethan Brooks",
    legs: [{ departure_airport: "SEA", arrival_airport: "EWR", departure_date: "2026-08-07", departure_time: "11:15", cost: 690.0 }],
  }),
  buildFlight({
    id: "6",
    employee_name: "Fiona Garcia",
    legs: [{ departure_airport: "MIA", arrival_airport: "JFK", departure_date: "2026-08-06", departure_time: "08:45", cost: 410.0 }],
  }),
  buildFlight({
    id: "7",
    employee_name: "George Kim",
    legs: [{ departure_airport: "DEN", arrival_airport: "LGA", departure_date: "2026-08-07", departure_time: "13:00", cost: 560.0 }],
  }),
  buildFlight({
    id: "8",
    employee_name: "Hannah Lee",
    legs: [{ departure_airport: "AUS", arrival_airport: "JFK", departure_date: "2026-08-06", departure_time: "19:30", cost: 615.0 }],
  }),
  buildFlight({
    id: "9",
    employee_name: "Ivan Petrov",
    legs: [{ departure_airport: "PHX", arrival_airport: "JFK", departure_date: "2026-08-08", departure_time: "18:00", cost: 730.0 }],
  }),
  buildFlight({
    id: "11",
    employee_name: "Kevin Wright",
    legs: [{ departure_airport: "SFO", arrival_airport: "BWI", departure_date: "2026-08-08", departure_time: "22:15", cost: 670.0 }],
  }),
  buildFlight({
    id: "13",
    employee_name: "Marcus Bell",
    legs: [
      {
        departure_airport: "DFW",
        arrival_airport: "JFK",
        departure_date: "2026-08-07",
        departure_time: "15:45",
        cost: 600.0,
        confidenceOverrides: {
          cost: { confidence: 0.78, reason: "Price obscured by a UI tooltip in the screenshot" },
        },
      },
    ],
  }),
  buildFlight({
    id: "14",
    employee_name: "Nina Torres",
    legs: [{ departure_airport: "SEA", arrival_airport: "LGA", departure_date: "2026-08-06", departure_time: "12:00", cost: 580.0 }],
  }),
  buildFlight({
    id: "15",
    employee_name: "Oscar Diaz",
    legs: [{ departure_airport: "LAX", arrival_airport: "PHL", departure_date: "2026-08-08", departure_time: "17:30", cost: 705.0 }],
  }),
];
