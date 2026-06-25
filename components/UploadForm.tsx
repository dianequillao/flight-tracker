"use client";

import { useCallback, useRef, useState } from "react";
import { FlightLeg, LegLabel, ParsedData } from "@/lib/types";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const LEG_LABELS: LegLabel[] = ["Outbound", "Return", "Other"];

type PendingFile = {
  key: string;
  file: File;
  previewUrl: string;
  employeeName: string;
  legLabel: LegLabel;
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function UploadForm({
  onFlightParsed,
  existingEmployeeNames,
}: {
  // Returning a promise lets the parent show a replace/add-leg confirmation
  // per file and have the batch upload wait for the founder's decision
  // before moving on to the next screenshot.
  onFlightParsed: (employeeName: string, leg: FlightLeg) => Promise<void>;
  existingEmployeeNames: string[];
}) {
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((fileList: FileList | File[]) => {
    setError(null);
    const accepted: PendingFile[] = [];
    const rejected: string[] = [];

    Array.from(fileList).forEach((file) => {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        rejected.push(file.name);
        return;
      }
      accepted.push({
        key: `${file.name}_${file.lastModified}_${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        employeeName: "",
        legLabel: "Outbound",
      });
    });

    if (rejected.length > 0) {
      setError(
        `Skipped unsupported file(s): ${rejected.join(", ")}. Please upload PNG, JPG, JPEG, or WebP.`,
      );
    }
    if (accepted.length > 0) {
      setPendingFiles((prev) => [...prev, ...accepted]);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
    },
    [addFiles],
  );

  const updateName = (key: string, name: string) => {
    setPendingFiles((prev) => prev.map((p) => (p.key === key ? { ...p, employeeName: name } : p)));
  };

  const updateLegLabel = (key: string, legLabel: LegLabel) => {
    setPendingFiles((prev) => prev.map((p) => (p.key === key ? { ...p, legLabel } : p)));
  };

  const removeFile = (key: string) => {
    setPendingFiles((prev) => {
      const target = prev.find((p) => p.key === key);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.key !== key);
    });
  };

  const allNamed = pendingFiles.length > 0 && pendingFiles.every((p) => p.employeeName.trim().length > 0);

  const handleSubmit = async () => {
    if (!allNamed) return;
    setIsLoading(true);
    setError(null);

    const queue = [...pendingFiles];
    try {
      for (let i = 0; i < queue.length; i++) {
        setProgress({ current: i + 1, total: queue.length });
        const { file, employeeName, legLabel } = queue[i];

        const formData = new FormData();
        formData.append("screenshot", file);
        formData.append("legLabel", legLabel);

        const res = await fetch("/api/parse-flight", { method: "POST", body: formData });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(`${employeeName || file.name}: ${body.error ?? "Failed to parse screenshot"}`);
        }

        const { parsed_data }: { parsed_data: ParsedData } = await res.json();
        const screenshot_url = await fileToDataUrl(file);
        const cost = parseFloat(parsed_data.cost.value);

        const leg: FlightLeg = {
          id: `leg_${Date.now()}_${i}`,
          label: legLabel,
          departure_airport: parsed_data.departure_airport.value,
          arrival_airport: parsed_data.arrival_airport.value,
          departure_date: parsed_data.departure_date.value,
          departure_time: parsed_data.departure_time.value,
          cost,
          screenshot_url,
          parsed_data,
        };

        // Wait for the founder to resolve any replace/add-leg prompt before
        // moving on to the next screenshot in the batch.
        await onFlightParsed(employeeName.trim(), leg);
      }

      pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPendingFiles([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
      setProgress(null);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-zinc-900">Manually Add a Flight</h2>
      <p className="mt-1 text-sm text-zinc-500">
        Stand-in for the Slack ingestion pipeline — use this to add a flight on someone&apos;s
        behalf, or to test parsing. Drag in one or more screenshots, assign an employee name and
        leg (outbound/return) to each, then submit. Uploading another screenshot for an existing
        employee lets you add it as another leg of their trip.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors ${
          isDragging ? "border-blue-400 bg-blue-50" : "border-zinc-300 bg-zinc-50 hover:bg-zinc-100"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <p className="text-sm text-zinc-500">PNG, JPG, JPEG, or WebP — multiple files allowed</p>
        <p className="mt-1 text-sm font-medium text-blue-600">
          Drag screenshots here or click to browse
        </p>
      </div>

      {pendingFiles.length > 0 && (
        <div className="mt-4 space-y-2">
          {pendingFiles.map((p) => (
            <div key={p.key} className="flex items-center gap-3 rounded-lg border border-zinc-200 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.previewUrl} alt={p.file.name} className="h-12 w-16 rounded object-cover" />
              <div className="flex-1">
                <p className="truncate text-xs text-zinc-500">{p.file.name}</p>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    list="existing-employee-names"
                    placeholder="Employee name (e.g. Alice Chen)"
                    value={p.employeeName}
                    onChange={(e) => updateName(p.key, e.target.value)}
                    className="flex-1 rounded border border-zinc-300 px-2 py-1 text-sm focus:border-blue-400 focus:outline-none"
                  />
                  <select
                    value={p.legLabel}
                    onChange={(e) => updateLegLabel(p.key, e.target.value as LegLabel)}
                    className="rounded border border-zinc-300 px-2 py-1 text-sm focus:border-blue-400 focus:outline-none"
                  >
                    {LEG_LABELS.map((label) => (
                      <option key={label} value={label}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                onClick={() => removeFile(p.key)}
                className="rounded-full px-2 py-1 text-sm text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
                aria-label={`Remove ${p.file.name}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <button
        onClick={handleSubmit}
        disabled={!allNamed || isLoading}
        className="mt-4 w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
      >
        {isLoading
          ? `Parsing screenshot ${progress?.current ?? 1} of ${progress?.total ?? 1}…`
          : pendingFiles.length > 1
            ? `Parse ${pendingFiles.length} screenshots`
            : "Parse screenshot"}
      </button>
      {pendingFiles.length > 0 && !allNamed && (
        <p className="mt-2 text-xs text-zinc-500">Enter an employee name for every screenshot to continue.</p>
      )}

      <datalist id="existing-employee-names">
        {existingEmployeeNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </div>
  );
}
