export type ParsedField<T> = {
  value: T;
  confidence: number;
  reason?: string;
};

export type ParsedData = {
  departure_airport: ParsedField<string>;
  arrival_airport: ParsedField<string>;
  departure_date: ParsedField<string>;
  departure_time: ParsedField<string>;
  cost: ParsedField<string>;
  currency?: ParsedField<string>;
};

export type LegLabel = "Outbound" | "Return" | "Other";

export type FlightLeg = {
  id: string;
  label: LegLabel;
  departure_airport: string;
  arrival_airport: string;
  departure_date: string;
  departure_time: string;
  cost: number;
  currency?: string;
  screenshot_url: string;
  parsed_data: ParsedData;
};

export type FlightStatus = {
  on_time: boolean;
  on_budget: boolean;
  low_confidence: boolean;
  correct_airport: boolean;
};

export type ApprovalState = "pending" | "approved" | "requested_change";

export type Flight = {
  id: string;
  employee_name: string;
  legs: FlightLeg[];
  status: FlightStatus;
  approval_state: ApprovalState;
  updatedAt: string;
  lastRequestMessage?: string;
};
