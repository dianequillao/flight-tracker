import { Flight } from "./types";
import { DashboardConstraints, totalLegCost } from "./constraints";

function firstName(name: string): string {
  return name.split(" ")[0];
}

// Drafts a Slack-DM-style message calling out exactly which status flags
// tripped, so the founder isn't starting from a blank box when following up.
export function buildChangeRequestMessage(flight: Flight, constraints: DashboardConstraints): string {
  const issues: string[] = [];

  if (!flight.status.on_budget) {
    const total = totalLegCost(flight.legs);
    issues.push(
      `Your total cost is $${total.toFixed(2)}, which is over our $${constraints.budgetLimit} per-person budget.`,
    );
  }

  if (!flight.status.on_time) {
    issues.push(
      `Your flight arrives after our ${constraints.arrivalDeadlineTime} deadline on ${constraints.arrivalDeadlineDate} — we need everyone in by then for the final dinner.`,
    );
  }

  if (!flight.status.correct_airport) {
    const wrongLeg = flight.legs.find((leg) => !constraints.validArrivalAirports.includes(leg.arrival_airport));
    issues.push(
      `Your ${wrongLeg?.label.toLowerCase() ?? "outbound"} flight lands at ${
        wrongLeg?.arrival_airport ?? "an airport that isn't on our list"
      }, which isn't one of our offsite airports (${constraints.validArrivalAirports.join(", ")}).`,
    );
  }

  if (flight.status.low_confidence) {
    for (const leg of flight.legs) {
      for (const [key, field] of Object.entries(leg.parsed_data)) {
        if (field && field.confidence < 0.9) {
          const label = key.replace(/_/g, " ");
          const reason = field.reason ? ` (${field.reason.toLowerCase()})` : "";
          issues.push(
            `We couldn't clearly read the ${label} on your ${leg.label.toLowerCase()} screenshot${reason} — could you send a clearer one?`,
          );
        }
      }
    }
  }

  const greeting = `Hi ${firstName(flight.employee_name)}! 👋 Quick follow-up on your flight booking for the offsite:`;
  const body = issues.length > 0 ? issues.map((issue) => `• ${issue}`).join("\n") : "• Just want to double-check a couple of details on your booking.";
  const closing = "Could you take a look and send an updated screenshot, or let me know what's going on? Thanks!";

  return [greeting, "", body, "", closing].join("\n");
}
