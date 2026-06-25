"use client";

import { useState } from "react";
import { Flight } from "@/lib/types";
import { DashboardConstraints } from "@/lib/constraints";
import { buildChangeRequestMessage } from "@/lib/changeRequestMessage";

export default function RequestChangeModal({
  flight,
  constraints,
  onSend,
  onCancel,
}: {
  flight: Flight;
  constraints: DashboardConstraints;
  onSend: (message: string) => void;
  onCancel: () => void;
}) {
  const [message, setMessage] = useState(() => buildChangeRequestMessage(flight, constraints));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onCancel}>
      <div
        className="w-full max-w-lg rounded-lg bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-semibold text-zinc-900">Draft Slack message to {flight.employee_name}</h3>
        <p className="mt-1 text-sm text-zinc-500">
          Simulated Slack DM — edit as needed before sending. (No real Slack integration in this prototype.)
        </p>
        <textarea
          rows={10}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-3 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md px-3 py-2 text-sm text-zinc-500 hover:bg-zinc-50">
            Cancel
          </button>
          <button
            onClick={() => onSend(message)}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Send on Slack (simulated)
          </button>
        </div>
      </div>
    </div>
  );
}
