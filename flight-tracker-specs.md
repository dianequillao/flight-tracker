# Overjoy Flight Approval Dashboard - Build Spec

## Product Overview

A flight approval dashboard that parses flight booking screenshots using Claude Vision API and surfaces them in a single dashboard for the co-founder to review, approve, or request changes.

**Core problem:** Co-founder manually reads 15 Slack screenshots to track group travel, can't see who's booked what or if flights meet budget/date constraints.

**Solution:** Parse screenshots → extract structured data → display in a dashboard with approval workflow.

---

## User Flows

### Flow 1: Employee Booking (Simplified for prototype)

1. Employee finds flight on Google Flights
2. Takes screenshot
3. Sends to founder via Slack DM or dedicated channel (in prototype, assume it's received)
4. Waits for approval

**Prototype assumption:** Screenshot already exists in the system; you don't need to build Slack integration.

---

### Flow 2: Founder Approval (This is what you're building)

1. Screenshot arrives (fake data for prototype)
2. Claude Vision API parses it → extracts departure, arrival, date, time, cost
3. Dashboard displays:
   - Parsed flight info
   - Confidence flags (low confidence on any field)
   - Original screenshot thumbnail/link
   - Status: On time? On budget?
   - Action buttons: Approve / Request change
4. Founder scans all 15 flights in one view (30 seconds vs. 15 minutes)
5. Clicks Approve on good ones, Request change on problematic ones

**Prototype scope:** Show the dashboard with parsed data + fake data. Don't implement actual approval persistence (just show buttons are clickable).

---

## Technical Architecture

### Frontend
- React component
- Drag-and-drop image upload form
- Dashboard table showing all flights
- Status flags and confidence indicators

### Backend
- Node.js endpoint (or Python if you prefer)
- Receives image
- Calls Claude Vision API
- Returns structured JSON with parsing results + confidence scores
- Frontend displays the result

### Claude Vision Integration

**Prompt for parsing:**
```
You are parsing a flight booking screenshot. Extract the following fields with high precision:
- Departure airport (3-letter code, e.g., SFO)
- Arrival airport (3-letter code, e.g., JFK)
- Departure date (YYYY-MM-DD format)
- Departure time (HH:MM in 24-hour format)
- Total cost (numeric, e.g., 450.00)

For each field, return:
1. The extracted value
2. A confidence score (0.0 to 1.0, where 1.0 is certain)
3. If confidence < 0.9, explain why

Return as JSON only, no preamble.

Example response:
{
  "departure_airport": { "value": "SFO", "confidence": 0.95 },
  "arrival_airport": { "value": "JFK", "confidence": 0.92 },
  "departure_date": { "value": "2024-08-06", "confidence": 0.98 },
  "departure_time": { "value": "14:30", "confidence": 0.85, "reason": "time partially blurry" },
  "cost": { "value": "650.00", "confidence": 0.99 }
}
```

---

## UI Spec

### Screen 1: Upload Form
- Headline: "Upload Flight Screenshot"
- Drag-and-drop zone (with fallback file input button)
- Instructions: "Drag a flight booking screenshot here or click to browse"
- Accepted file types: PNG, JPG, JPEG, WebP
- Submit button: "Parse screenshot"
- Loading state while Claude Vision is processing

### Screen 2: Parsed Result (optional, can skip if going straight to dashboard)
- Show the extracted JSON
- Allow user to confirm or manually correct before adding to dashboard
- Or skip this and auto-add to dashboard

### Screen 3: Approval Dashboard (Main view)
- Table with these columns:
  1. Employee name (fake data: use generic names like "Alice", "Bob")
  2. Departure airport
  3. Arrival airport
  4. Departure date
  5. Departure time
  6. Cost
  7. Status (badges):
     - ✓ On time (arrives by 8pm on Aug 8)
     - ✓ On budget (under $700)
     - ⚠️ Late arrival (after 8pm on Aug 8)
     - ⚠️ Over budget (above $700)
     - ⚠️ Low confidence parsing (any field < 0.9)
  8. Original screenshot (thumbnail, click to view full)
  9. Actions: Approve button | Request change button

- For each row with a low confidence flag, highlight or add a visual indicator (⚠️ icon)
- Clicking the screenshot thumbnail opens it in a modal or new tab

---

## Data Structure

### Flight Object (what the dashboard displays)
```javascript
{
  id: "flight_1", // unique ID
  employee_name: "Alice Chen",
  departure_airport: "SFO",
  arrival_airport: "JFK",
  departure_date: "2024-08-06",
  departure_time: "14:30",
  cost: 650.00,
  screenshot_url: "data:image/png;base64,...", // or URL to stored image
  parsed_data: {
    departure_airport: { value: "SFO", confidence: 0.95 },
    arrival_airport: { value: "JFK", confidence: 0.92 },
    departure_date: { value: "2024-08-06", confidence: 0.98 },
    departure_time: { value: "14:30", confidence: 0.85 },
    cost: { value: "650.00", confidence: 0.99 }
  },
  status: {
    on_time: true,
    on_budget: true,
    low_confidence: false
  },
  approval_state: "pending" // or "approved" or "requested_change"
}
```

---

## Edge Cases to Test

### Case 1: Clean, Standard Screenshot (Baseline)
- Google Flights, domestic one-way flight
- Clear resolution, all info visible
- Expected: All fields parse with >0.95 confidence
- Test with: A real Google Flights screenshot of a flight SFO to JFK, Aug 6, around $650

### Case 2: International Multi-leg Flight (Complexity)
- Flight with a connecting city (e.g., SFO -> ORD -> JFK)
- Does parser correctly identify the final destination (JFK)?
- Expected: Correctly extracts final arrival airport, not the connection
- Test with: A multi-leg flight screenshot

### Case 3: Missing or Obscured Info (Failure Mode)
- Screenshot where departure time is cut off or blurry
- Expected: Parser returns confidence < 0.9 for that field and flags it
- Dashboard shows ⚠️ low confidence warning
- Test with: A screenshot where you manually blur the time field, or crop part of it

### Case 4: Multiple Screenshots in Batch (Scale)
- Simulate uploading 3 screenshots in sequence
- Expected: All three parse and appear in dashboard
- Test with: Upload screenshot 1, then screenshot 2, then screenshot 3. Show all three in final dashboard.

### Case 5: Unusual Currency or Format (Variation)
- Screenshot showing price in EUR, GBP, or CAD (not USD)
- Expected: Parser extracts the number but ideally notes the currency
- Test with: A Kayak or international booking site showing cost in a different currency
- Note in dashboard: "EUR 550" or convert to USD if possible

---

## Implementation Checklist

### Frontend
- [ ] Create React component for image upload
- [ ] Add drag-and-drop handlers
- [ ] Add file input button fallback
- [ ] Build dashboard table component
- [ ] Add status badge logic (on_time, on_budget, low_confidence)
- [ ] Add screenshot preview modal or link
- [ ] Add Approve / Request change button handlers (can be no-ops for now)
- [ ] Add loading state during parsing
- [ ] Add error handling (if image upload fails or parsing fails)

### Backend
- [ ] Create endpoint: POST /api/parse-flight (receives image)
- [ ] Integrate Claude Vision API call with the prompt above
- [ ] Parse response and extract confidence scores
- [ ] Return structured JSON with all parsed fields + confidence
- [ ] Add error handling and logging

### Data Management
- [ ] Initialize dashboard with fake data (10-15 flights, mix of good and flagged)
- [ ] When new screenshot is parsed, add it to the dashboard state
- [ ] Persist data in component state (don't need a database for prototype)

### Testing
- [ ] Test Case 1: Clean screenshot
- [ ] Test Case 2: Multi-leg flight
- [ ] Test Case 3: Missing info (low confidence)
- [ ] Test Case 4: Batch upload
- [ ] Verify all status badges display correctly
- [ ] Verify screenshot links/thumbnails work

### Deployment
- [ ] Push to GitHub
- [ ] Deploy to Vercel
- [ ] Set Claude API key in environment variables
- [ ] Test live URL

---

## Fake Data for Dashboard

Pre-populate the dashboard with these 15 flights (mix of good, over-budget, late arrival, and low-confidence):

```javascript
const fakeFlights = [
  {
    id: "1",
    employee_name: "Alice Chen",
    departure_airport: "SFO",
    arrival_airport: "JFK",
    departure_date: "2024-08-06",
    departure_time: "14:30",
    cost: 650.00,
    status: { on_time: true, on_budget: true, low_confidence: false }
  },
  {
    id: "2",
    employee_name: "Bob Johnson",
    departure_airport: "LAX",
    arrival_airport: "JFK",
    departure_date: "2024-08-06",
    departure_time: "09:00",
    cost: 750.00, // Over budget
    status: { on_time: true, on_budget: false, low_confidence: false }
  },
  {
    id: "3",
    employee_name: "Carol Smith",
    departure_airport: "ORD",
    arrival_airport: "JFK",
    departure_date: "2024-08-08",
    departure_time: "21:00", // After dinner (8pm)
    cost: 480.00,
    status: { on_time: false, on_budget: true, low_confidence: false }
  },
  {
    id: "4",
    employee_name: "Diana Patel",
    departure_airport: "BOS",
    arrival_airport: "JFK",
    departure_date: "2024-08-06",
    departure_time: "16:00",
    cost: 520.00,
    status: { on_time: true, on_budget: true, low_confidence: true } // Low confidence on time
  },
  // ... repeat pattern for flights 5-15
  // Mix: ~10 "good" flights, ~3 over budget, ~2 late arrival
];
```

---

## Constraints & Assumptions

- **Budget:** $700 per person
- **Offsite dates:** August 6-8, 2024
- **Arrival deadline:** Must arrive by 8pm on Aug 8 (so they can attend final dinner)
- **Number of attendees:** 15 people
- **Success metric:** Founder can review all 15 flights and identify issues in under 30 seconds

---

## What's NOT in scope for this prototype

- Slack bot integration (just mention it exists in Loom)
- Auto-notification to employees (mention in phase two)
- Database persistence (component state is fine)
- Form submission from employees (assume they send screenshots)
- Real reimbursement workflow
- Price conversion for different currencies (nice to have, not required)

---

## Loom Script Outline (5-10 min)

1. **Intro (30 sec)**
   - "This is an approval dashboard for managing group travel bookings."
   - "The co-founder currently spends 15 minutes reading 15 Slack screenshots. We're cutting that to 30 seconds."

2. **Upload flow (1 min)**
   - Show drag-and-drop upload
   - Upload a screenshot
   - Show it parsing with Claude Vision
   - Show extracted JSON

3. **Dashboard view (1.5 min)**
   - Show the full table with 15 flights
   - Point out the status badges (on time, on budget, low confidence)
   - Point out the screenshot links
   - Show a low-confidence row and explain why it's flagged

4. **Interaction (1 min)**
   - Click Approve on a good flight
   - Click Request change on a bad flight
   - Show the button responds

5. **Edge cases (1 min)**
   - "I tested on three scenarios: a clean screenshot, a multi-leg international flight, and a screenshot with missing info."
   - "The parser nailed the first two. On incomplete data, it flags low confidence, which is good because the founder knows to follow up manually."

6. **Design choices (1 min)**
   - "I chose to show the original screenshot because trust is critical. The founder can verify with one click."
   - "The confidence flags mean we're not replacing human judgment, just augmenting it."

7. **Next steps (1 min)**
   - "With more time, I'd validate parsing on 20 real-world screenshots."
   - "I'd also talk to employees: would they prefer a form or screenshot? That changes the UX."
   - "And I'd build the Slack bot so employees don't have to DM the founder."

---

## Quick Start (for Claude Code)

1. Create a React app
2. Build the upload component with drag-and-drop
3. Build the dashboard table
4. Create a backend endpoint to call Claude Vision
5. Hardcode fake data in the dashboard
6. Wire everything up
7. Test on the 4 test cases
8. Deploy to Vercel
9. Record Loom

Total time: ~2 hours.

Good luck!