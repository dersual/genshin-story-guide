import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, Upload, X } from "lucide-react";
import {
  buildProgressExport,
  formatExportFilename,
  MAX_IMPORT_BYTES,
  parseProgressImport,
  type ImportMode,
  type ParsedImport,
} from "../lib/progress";

interface ProgressModalProps {
  open: boolean;
  onClose: () => void;
  completedIds: ReadonlySet<string>;
  validIds: ReadonlySet<string>;
  onApplyImport: (ids: readonly string[], mode: ImportMode) => void;
}

export function ProgressModal({
  open,
  onClose,
  completedIds,
  validIds,
  onApplyImport,
}: ProgressModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ParsedImport | null>(null);
  const [mode, setMode] = useState<ImportMode>("merge");
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!open) return null;

  function handleDownload() {
    const payload = buildProgressExport(completedIds);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = formatExportFilename();
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setSuccessMsg(`Exported ${payload.completedIds.length} completed entries.`);
    setError(null);
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    setSuccessMsg(null);
    setPending(null);
    setConfirmReplace(false);
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setError(`File is too large (${(file.size / 1024 / 1024).toFixed(2)} MB). Max allowed is 1 MB.`);
      event.target.value = "";
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseProgressImport(text, validIds);
      if (!parsed.ok) {
        setError(parsed.error);
      } else {
        setPending(parsed);
        setMode("merge");
      }
    } catch {
      setError("Could not read the selected file.");
    }
    event.target.value = "";
  }

  function handleConfirmApply() {
    if (!pending) return;
    if (mode === "replace" && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    onApplyImport(pending.validIds, mode);
    const action = mode === "merge" ? "Merged" : "Replaced progress with";
    setSuccessMsg(
      `${action} ${pending.validIds.length} valid entries` +
        (pending.unknownIds.length > 0 ? ` (${pending.unknownIds.length} unknown skipped)` : "") +
        (pending.duplicateCount > 0 ? ` (${pending.duplicateCount} duplicates ignored)` : "") +
        ".",
    );
    setPending(null);
    setConfirmReplace(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="progress-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="progress-modal-title" className="text-lg font-semibold text-white">
              Export / Import Progress
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Your checkmarks stay in this browser. Export a JSON file to back up or move devices.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-medium text-amber-100 transition hover:bg-amber-500/25"
          >
            <Download className="h-4 w-4" />
            Export JSON ({completedIds.size})
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:border-slate-500"
          >
            <Upload className="h-4 w-4" />
            Choose JSON File
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3 text-xs text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {pending && (
          <div className="mt-4 space-y-3 rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-xs">
            <div className="space-y-1 text-slate-300">
              <p>
                Found <strong className="text-white">{pending.validIds.length}</strong> valid
                completed entries (exported {pending.exportedAt.slice(0, 10)}).
              </p>
              {pending.duplicateCount > 0 && (
                <p className="text-slate-400">
                  Duplicates ignored: {pending.duplicateCount}
                </p>
              )}
              {pending.unknownIds.length > 0 && (
                <p className="text-amber-300">
                  Unknown IDs skipped: {pending.unknownIds.length}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 p-2 hover:border-slate-600">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === "merge"}
                  onChange={() => {
                    setMode("merge");
                    setConfirmReplace(false);
                  }}
                />
                <span>
                  <strong className="text-slate-100">Merge (default)</strong> — keep your current{" "}
                  {completedIds.size} checkmarks and add imported ones.
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 p-2 hover:border-slate-600">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === "replace"}
                  onChange={() => {
                    setMode("replace");
                    setConfirmReplace(false);
                  }}
                />
                <span>
                  <strong className="text-slate-100">Replace</strong> — clear your current{" "}
                  {completedIds.size} checkmarks and use only this file.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPending(null);
                  setConfirmReplace(false);
                }}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmApply}
                className={`rounded-lg px-3 py-1.5 font-medium transition ${
                  mode === "replace" && confirmReplace
                    ? "bg-rose-500 text-white hover:bg-rose-400"
                    : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                }`}
              >
                {mode === "replace"
                  ? confirmReplace
                    ? `Confirm clear & replace (${pending.validIds.length})`
                    : "Replace progress"
                  : `Merge ${pending.validIds.length} entries`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
