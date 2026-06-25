"use client";

import { useState } from "react";
import { cleanRoster, DashboardConstraints } from "@/lib/constraints";

export default function SettingsPanel({
  constraints,
  onChange,
}: {
  constraints: DashboardConstraints;
  onChange: (next: DashboardConstraints) => void;
}) {
  const [open, setOpen] = useState(false);

  const update = (patch: Partial<DashboardConstraints>) => onChange({ ...constraints, ...patch });

  return (
    <div className="mt-3">
      <button onClick={() => setOpen((o) => !o)} className="text-sm font-medium text-blue-600 hover:underline">
        {open ? "Hide constraints" : "⚙ Adjust constraints"}
      </button>

      {open && (
        <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-3">
          <label className="flex flex-col text-xs font-medium text-zinc-600">
            Budget per person ($)
            <input
              type="number"
              min={0}
              value={constraints.budgetLimit}
              onChange={(e) => update({ budgetLimit: Number(e.target.value) })}
              className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>

          <div className="text-xs font-medium text-zinc-600 sm:col-span-2">
            <span>{cleanRoster(constraints.attendeeRoster).length} attendees on the roster</span>
          </div>

          <label className="flex flex-col text-xs font-medium text-zinc-600">
            Offsite start date
            <input
              type="date"
              value={constraints.offsiteStartDate}
              onChange={(e) => update({ offsiteStartDate: e.target.value })}
              className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>

          <label className="flex flex-col text-xs font-medium text-zinc-600">
            Offsite end date
            <input
              type="date"
              value={constraints.offsiteEndDate}
              onChange={(e) => update({ offsiteEndDate: e.target.value })}
              className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>

          <div />

          <label className="flex flex-col text-xs font-medium text-zinc-600">
            Arrival deadline date
            <input
              type="date"
              value={constraints.arrivalDeadlineDate}
              onChange={(e) => update({ arrivalDeadlineDate: e.target.value })}
              className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>

          <label className="flex flex-col text-xs font-medium text-zinc-600">
            Arrival deadline time
            <input
              type="time"
              value={constraints.arrivalDeadlineTime}
              onChange={(e) => update({ arrivalDeadlineTime: e.target.value })}
              className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>

          <div />

          <label className="col-span-2 flex flex-col text-xs font-medium text-zinc-600 sm:col-span-3">
            Valid arrival airports (comma-separated codes)
            <input
              type="text"
              value={constraints.validArrivalAirports.join(", ")}
              onChange={(e) =>
                update({
                  validArrivalAirports: e.target.value
                    .split(",")
                    .map((s) => s.trim().toUpperCase())
                    .filter(Boolean),
                })
              }
              className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>

          <label className="col-span-2 flex flex-col text-xs font-medium text-zinc-600 sm:col-span-3">
            Attendee roster (one name per line — anyone here without a flight shows as missing)
            <textarea
              rows={6}
              value={constraints.attendeeRoster.join("\n")}
              onChange={(e) => update({ attendeeRoster: e.target.value.split("\n") })}
              className="mt-1 rounded border border-zinc-300 px-2 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
            />
          </label>
        </div>
      )}
    </div>
  );
}
