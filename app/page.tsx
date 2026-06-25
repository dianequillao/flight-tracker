"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flight, FlightLeg } from "@/lib/types";
import { fakeFlights } from "@/lib/fakeFlights";
import { DashboardConstraints, DEFAULT_CONSTRAINTS, recomputeStatusForLegs } from "@/lib/constraints";
import UploadForm from "@/components/UploadForm";
import FlightDashboard from "@/components/FlightDashboard";
import ConfirmDuplicateModal from "@/components/ConfirmDuplicateModal";
import SettingsPanel from "@/components/SettingsPanel";

type PendingDuplicate = {
  employeeName: string;
  leg: FlightLeg;
  existingId: string;
  existingName: string;
  resolve: () => void;
};

export default function Home() {
  const [flights, setFlights] = useState<Flight[]>(fakeFlights);
  const [constraints, setConstraints] = useState<DashboardConstraints>(DEFAULT_CONSTRAINTS);
  const [pendingDuplicate, setPendingDuplicate] = useState<PendingDuplicate | null>(null);

  // Lets handleFlightParsed see the latest flights synchronously without
  // re-subscribing every time the list changes.
  const flightsRef = useRef(flights);
  useEffect(() => {
    flightsRef.current = flights;
  }, [flights]);

  // Status depends on the current constraints (budget, deadline, valid
  // airports, etc), so it's derived at render time rather than stored —
  // adjusting a constraint should re-flag every flight immediately.
  const displayFlights = useMemo(
    () => flights.map((f) => ({ ...f, status: recomputeStatusForLegs(f.legs, constraints) })),
    [flights, constraints],
  );

  const handleFlightParsed = useCallback(
    (employeeName: string, leg: FlightLeg): Promise<void> => {
      return new Promise((resolve) => {
        const existing = flightsRef.current.find(
          (f) => f.employee_name.trim().toLowerCase() === employeeName.trim().toLowerCase(),
        );

        if (!existing) {
          const newFlight: Flight = {
            id: `upload_${Date.now()}`,
            employee_name: employeeName,
            legs: [leg],
            status: recomputeStatusForLegs([leg], constraints),
            approval_state: "pending",
            updatedAt: new Date().toISOString(),
          };
          setFlights((prev) => [newFlight, ...prev]);
          resolve();
          return;
        }

        setPendingDuplicate({
          employeeName,
          leg,
          existingId: existing.id,
          existingName: existing.employee_name,
          resolve,
        });
      });
    },
    [constraints],
  );

  const resolveDuplicate = (action: "add-leg" | "replace" | "cancel") => {
    if (!pendingDuplicate) return;
    const { leg, existingId, resolve } = pendingDuplicate;

    if (action === "add-leg") {
      setFlights((prev) =>
        prev.map((f) => {
          if (f.id !== existingId) return f;
          const legs = [...f.legs, leg];
          return {
            ...f,
            legs,
            status: recomputeStatusForLegs(legs, constraints),
            updatedAt: new Date().toISOString(),
          };
        }),
      );
    } else if (action === "replace") {
      setFlights((prev) =>
        prev.map((f) =>
          f.id === existingId
            ? {
                ...f,
                legs: [leg],
                status: recomputeStatusForLegs([leg], constraints),
                updatedAt: new Date().toISOString(),
              }
            : f,
        ),
      );
    }

    setPendingDuplicate(null);
    resolve();
  };

  const handleUpdateApproval = (id: string, state: Flight["approval_state"]) => {
    setFlights((prev) => prev.map((f) => (f.id === id ? { ...f, approval_state: state } : f)));
  };

  const handleSendChangeRequest = (id: string, message: string) => {
    setFlights((prev) =>
      prev.map((f) => (f.id === id ? { ...f, approval_state: "requested_change", lastRequestMessage: message } : f)),
    );
  };

  const existingEmployeeNames = useMemo(
    () => Array.from(new Set(flights.map((f) => f.employee_name))).sort(),
    [flights],
  );

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-5">
          <h1 className="text-xl font-semibold text-zinc-900">Flight Approval Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Offsite {constraints.offsiteStartDate} – {constraints.offsiteEndDate} · Budget $
            {constraints.budgetLimit}/person · Arrive by {constraints.arrivalDeadlineTime} on the final day
          </p>
          <SettingsPanel constraints={constraints} onChange={setConstraints} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <FlightDashboard
          flights={displayFlights}
          onUpdateApproval={handleUpdateApproval}
          onSendChangeRequest={handleSendChangeRequest}
          constraints={constraints}
        />
        <UploadForm onFlightParsed={handleFlightParsed} existingEmployeeNames={existingEmployeeNames} />
      </main>

      {pendingDuplicate && (
        <ConfirmDuplicateModal
          employeeName={pendingDuplicate.existingName}
          onAddLeg={() => resolveDuplicate("add-leg")}
          onReplace={() => resolveDuplicate("replace")}
          onCancel={() => resolveDuplicate("cancel")}
        />
      )}
    </div>
  );
}
