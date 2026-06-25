import { LegLabel, ParsedData } from "./types";

function field(value: string, confidence = 0.97) {
  return { value, confidence };
}

// Hand-keyed answers for specific demo screenshots, matched by filename
// (same <employee-slug>-<n>.ext convention as public/sample-screenshots).
// This lets a demo recording show correct parsed data for screenshots we
// already know the contents of, without wiring up the real Claude Vision
// API. Anything not listed here falls back to the random mock parser.
const DEMO_SCREENSHOT_DATA: Record<string, Partial<Record<LegLabel, ParsedData>>> = {
  "ethan-brooks": {
    Outbound: {
      departure_airport: field("SEA"),
      arrival_airport: field("EWR"),
      departure_date: field("2026-08-06"),
      departure_time: field("15:23"),
      cost: field("469.00"),
    },
    Return: {
      departure_airport: field("EWR"),
      arrival_airport: field("SEA"),
      departure_date: field("2026-08-08"),
      departure_time: field("16:25"),
      cost: field("0.00"),
    },
  },
};

function slugFromFilename(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, "").toLowerCase();
  return base.replace(/[-_]?\d+$/, "");
}

export function lookupDemoScreenshotData(filename: string, legLabel: LegLabel): ParsedData | null {
  const slug = slugFromFilename(filename);
  return DEMO_SCREENSHOT_DATA[slug]?.[legLabel] ?? null;
}
