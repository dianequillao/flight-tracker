import { ParsedData } from "./types";

// Stand-in for the real Claude Vision call described in the spec.
// Swap this out for an actual `anthropic.messages.create(...)` call against
// the screenshot once an ANTHROPIC_API_KEY is wired up — the response shape
// here matches what that prompt is expected to return.
const SAMPLE_ROUTES: { departure_airport: string; arrival_airport: string }[] = [
  { departure_airport: "SFO", arrival_airport: "JFK" },
  { departure_airport: "LAX", arrival_airport: "LGA" },
  { departure_airport: "ORD", arrival_airport: "EWR" },
  { departure_airport: "SEA", arrival_airport: "JFK" },
  { departure_airport: "BOS", arrival_airport: "LGA" },
  // Booked into the wrong city's airport entirely — should trip the
  // "wrong destination airport" flag rather than the on-time/budget ones.
  { departure_airport: "MIA", arrival_airport: "BWI" },
];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomTime(): string {
  const hour = Math.floor(Math.random() * 24);
  const minute = randomFrom([0, 15, 30, 45]);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export async function mockParseFlightScreenshot(): Promise<ParsedData> {
  // Simulate Claude Vision API latency.
  await new Promise((resolve) => setTimeout(resolve, 1200 + Math.random() * 800));

  const route = randomFrom(SAMPLE_ROUTES);
  const date = randomFrom(["2024-08-06", "2024-08-07", "2024-08-08"]);
  const time = randomTime();
  const cost = (400 + Math.random() * 400).toFixed(2);

  // Occasionally simulate a low-confidence field, mirroring real-world
  // blurry/cropped screenshots (see Edge Case 3 in the spec).
  const lowConfidenceField = Math.random() < 0.3 ? randomFrom(["departure_time", "cost"]) : null;

  const fields: ParsedData = {
    departure_airport: { value: route.departure_airport, confidence: 0.94 + Math.random() * 0.05 },
    arrival_airport: { value: route.arrival_airport, confidence: 0.92 + Math.random() * 0.06 },
    departure_date: { value: date, confidence: 0.95 + Math.random() * 0.04 },
    departure_time: { value: time, confidence: 0.93 + Math.random() * 0.06 },
    cost: { value: cost, confidence: 0.96 + Math.random() * 0.03 },
  };

  if (lowConfidenceField === "departure_time") {
    fields.departure_time = {
      value: time,
      confidence: 0.7 + Math.random() * 0.15,
      reason: "Time field partially blurry or cropped in screenshot",
    };
  } else if (lowConfidenceField === "cost") {
    fields.cost = {
      value: cost,
      confidence: 0.65 + Math.random() * 0.2,
      reason: "Price digits partially obscured in screenshot",
    };
  }

  return fields;
}
