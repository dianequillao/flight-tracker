"use client";

export default function ConfirmDuplicateModal({
  employeeName,
  onAddLeg,
  onReplace,
  onCancel,
}: {
  employeeName: string;
  onAddLeg: () => void;
  onReplace: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onCancel}>
      <div
        className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-semibold text-zinc-900">{employeeName} already has a flight</h3>
        <p className="mt-1.5 text-sm text-zinc-500">
          Add this screenshot as another leg of their trip (e.g. a return flight), or replace their
          entire existing booking with it?
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <button
            onClick={onAddLeg}
            className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            Add as another leg
          </button>
          <button
            onClick={onReplace}
            className="rounded-md bg-zinc-100 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-200"
          >
            Replace entire booking
          </button>
          <button onClick={onCancel} className="rounded-md px-3 py-2 text-sm text-zinc-500 hover:bg-zinc-50">
            Cancel — skip this screenshot
          </button>
        </div>
      </div>
    </div>
  );
}
