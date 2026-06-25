"use client";

import { Fragment, useMemo, useState } from "react";
import { Flight, FlightLeg, FlightStatus } from "@/lib/types";
import { DashboardConstraints, totalLegCost } from "@/lib/constraints";
import { downloadCsv, flightsToCsv } from "@/lib/exportCsv";
import StatusBadges from "./StatusBadges";
import ScreenshotModal from "./ScreenshotModal";
import BudgetSummary from "./BudgetSummary";
import MissingFlights from "./MissingFlights";
import RequestChangeModal from "./RequestChangeModal";

function formatCost(cost: number, currency?: string) {
  if (currency && currency !== "USD") return `${currency} ${cost.toFixed(2)}`;
  return `$${cost.toFixed(2)}`;
}

function formatUpdatedAt(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function flagCount(status: FlightStatus): number {
  return (status.on_time ? 0 : 1) + (status.on_budget ? 0 : 1) + (status.correct_airport ? 0 : 1) + (status.low_confidence ? 1 : 0);
}

type SortKey = "employee" | "date" | "cost" | "status";
type SortState = { key: SortKey; dir: "asc" | "desc" };
type FilterOption = "all" | "flagged" | "pending" | "approved" | "requested_change";

function compareFlights(a: Flight, b: Flight, sort: SortState): number {
  let result = 0;
  switch (sort.key) {
    case "employee":
      result = a.employee_name.localeCompare(b.employee_name);
      break;
    case "cost":
      result = totalLegCost(a.legs) - totalLegCost(b.legs);
      break;
    case "date": {
      const aKey = `${a.legs[0]?.departure_date ?? ""} ${a.legs[0]?.departure_time ?? ""}`;
      const bKey = `${b.legs[0]?.departure_date ?? ""} ${b.legs[0]?.departure_time ?? ""}`;
      result = aKey.localeCompare(bKey);
      break;
    }
    case "status":
      result = flagCount(a.status) - flagCount(b.status);
      break;
  }
  return sort.dir === "asc" ? result : -result;
}

function SortableHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  sort: SortState | null;
  onSort: (key: SortKey) => void;
}) {
  const active = sort?.key === sortKey;
  return (
    <button onClick={() => onSort(sortKey)} className="flex items-center gap-1 hover:text-zinc-700">
      {label}
      <span className="text-[10px]">{active ? (sort.dir === "asc" ? "▲" : "▼") : ""}</span>
    </button>
  );
}

function ApprovalActions({
  flight,
  onApprove,
  onRequestChange,
}: {
  flight: Flight;
  onApprove: () => void;
  onRequestChange: () => void;
}) {
  if (flight.approval_state === "approved") {
    return <span className="text-xs font-medium text-green-700">✓ Approved</span>;
  }
  if (flight.approval_state === "requested_change") {
    return (
      <span
        title={flight.lastRequestMessage ?? undefined}
        className="cursor-help text-xs font-medium text-amber-700"
      >
        Change requested
      </span>
    );
  }
  return (
    <div className="flex gap-1.5">
      <button
        onClick={onApprove}
        className="rounded-md bg-green-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-green-700"
      >
        Approve
      </button>
      <button
        onClick={onRequestChange}
        className="rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-200"
      >
        Request change
      </button>
    </div>
  );
}

export default function FlightDashboard({
  flights,
  onUpdateApproval,
  onSendChangeRequest,
  constraints,
}: {
  flights: Flight[];
  onUpdateApproval: (id: string, state: Flight["approval_state"]) => void;
  onSendChangeRequest: (id: string, message: string) => void;
  constraints: DashboardConstraints;
}) {
  const [modalLeg, setModalLeg] = useState<{ leg: FlightLeg; employeeName: string } | null>(null);
  const [requestChangeFlight, setRequestChangeFlight] = useState<Flight | null>(null);
  const [sort, setSort] = useState<SortState | null>(null);
  const [filter, setFilter] = useState<FilterOption>("all");

  const handleSort = (key: SortKey) => {
    setSort((prev) => (prev?.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  };

  const visibleFlights = useMemo(() => {
    let result = flights;
    if (filter === "flagged") result = result.filter((f) => flagCount(f.status) > 0);
    else if (filter !== "all") result = result.filter((f) => f.approval_state === filter);
    if (sort) result = [...result].sort((a, b) => compareFlights(a, b, sort));
    return result;
  }, [flights, sort, filter]);

  return (
    <div className="space-y-4">
      <BudgetSummary flights={flights} constraints={constraints} />
      <MissingFlights flights={flights} roster={constraints.attendeeRoster} />

      <div className="rounded-xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 p-4">
          <h2 className="text-lg font-semibold text-zinc-900">Approval Dashboard</h2>
          <div className="flex items-center gap-2">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as FilterOption)}
              className="rounded-md border border-zinc-300 px-2 py-1.5 text-xs font-medium text-zinc-700 focus:border-blue-400 focus:outline-none"
            >
              <option value="all">All flights</option>
              <option value="flagged">Flagged only</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="requested_change">Change requested</option>
            </select>
            <span className="text-sm text-zinc-500">{visibleFlights.length} of {flights.length}</span>
            <button
              onClick={() => downloadCsv("flight-approvals.csv", flightsToCsv(visibleFlights))}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Export CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                <th className="w-28 px-3 py-2.5">
                  <SortableHeader label="Employee" sortKey="employee" sort={sort} onSort={handleSort} />
                </th>
                <th className="px-3 py-2.5">Leg</th>
                <th className="px-3 py-2.5">From</th>
                <th className="px-3 py-2.5">To</th>
                <th className="px-3 py-2.5">
                  <SortableHeader label="Date" sortKey="date" sort={sort} onSort={handleSort} />
                </th>
                <th className="px-3 py-2.5">Time</th>
                <th className="px-3 py-2.5">
                  <SortableHeader label="Cost" sortKey="cost" sort={sort} onSort={handleSort} />
                </th>
                <th className="px-3 py-2.5">
                  <SortableHeader label="Status" sortKey="status" sort={sort} onSort={handleSort} />
                </th>
                <th className="px-3 py-2.5">Screenshot</th>
                <th className="px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleFlights.map((flight) => {
                const total = totalLegCost(flight.legs);
                const rowSpan = flight.legs.length + 1;
                return (
                  <Fragment key={flight.id}>
                    {flight.legs.map((leg, i) => (
                      <tr
                        key={leg.id}
                        className={`border-b border-zinc-100 ${flight.status.low_confidence ? "bg-red-50/30" : ""}`}
                      >
                        {i === 0 && (
                          <td
                            rowSpan={rowSpan}
                            className="w-28 truncate border-r border-zinc-100 px-3 py-2.5 align-top font-medium text-zinc-900"
                            title={flight.employee_name}
                          >
                            <div className="truncate">{flight.employee_name}</div>
                            <div className="mt-0.5 text-[11px] font-normal text-zinc-400">
                              {formatUpdatedAt(flight.updatedAt)}
                            </div>
                          </td>
                        )}
                        <td className="px-3 py-2.5 whitespace-nowrap text-zinc-500">{leg.label}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap">{leg.departure_airport}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap">{leg.arrival_airport}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap">{leg.departure_date}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap">{leg.departure_time}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap">{formatCost(leg.cost, leg.currency)}</td>
                        <td className="px-3 py-2.5" />
                        <td className="px-3 py-2.5">
                          {i > 0 && leg.screenshot_url === flight.legs[i - 1].screenshot_url ? (
                            <button
                              onClick={() => setModalLeg({ leg, employeeName: flight.employee_name })}
                              className="text-xs text-zinc-400 underline-offset-2 hover:text-zinc-600 hover:underline"
                            >
                              Same as {flight.legs[i - 1].label}
                            </button>
                          ) : (
                            <button onClick={() => setModalLeg({ leg, employeeName: flight.employee_name })} className="block">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={leg.screenshot_url}
                                alt={`${flight.employee_name} ${leg.label} screenshot`}
                                className="h-10 w-14 rounded border border-zinc-200 object-cover transition-opacity hover:opacity-80"
                              />
                            </button>
                          )}
                        </td>
                        <td className="px-3 py-2.5" />
                      </tr>
                    ))}
                    <tr
                      key={`${flight.id}_totals`}
                      className={`border-b border-zinc-100 bg-zinc-50/60 last:border-0 ${
                        flight.status.low_confidence ? "bg-red-50/40" : ""
                      }`}
                    >
                      <td className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        Total
                      </td>
                      <td className="px-3 py-2.5" colSpan={4} />
                      <td className="px-3 py-2.5 font-semibold whitespace-nowrap">{formatCost(total)}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadges status={flight.status} legs={flight.legs} />
                      </td>
                      <td className="px-3 py-2.5" />
                      <td className="px-3 py-2.5">
                        <ApprovalActions
                          flight={flight}
                          onApprove={() => onUpdateApproval(flight.id, "approved")}
                          onRequestChange={() => setRequestChangeFlight(flight)}
                        />
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalLeg && (
        <ScreenshotModal
          src={modalLeg.leg.screenshot_url}
          alt={`${modalLeg.employeeName} — ${modalLeg.leg.label}: ${modalLeg.leg.departure_airport} to ${modalLeg.leg.arrival_airport}`}
          onClose={() => setModalLeg(null)}
        />
      )}

      {requestChangeFlight && (
        <RequestChangeModal
          flight={requestChangeFlight}
          constraints={constraints}
          onCancel={() => setRequestChangeFlight(null)}
          onSend={(message) => {
            onSendChangeRequest(requestChangeFlight.id, message);
            setRequestChangeFlight(null);
          }}
        />
      )}
    </div>
  );
}
