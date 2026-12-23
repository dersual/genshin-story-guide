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
  completedIds: ReadonlySet<string>;
  validIds: ReadonlySet<string>;
  onApplyImport: (ids: readonly string[], mode: ImportMode) => void;
}

export function ProgressModal({ completedIds, validIds, onApplyImport }: ProgressModalProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const fileRequest = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ParsedImport | null>(null);
  const [mode, setMode] = useState<ImportMode>("merge");
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function handleClose() {
    fileRequest.current += 1;
    setError(null);
    setPending(null);
    setConfirmReplace(false);
    setSuccessMsg(null);
    triggerRef.current?.focus();
  }

  function handleDownload() {
    const payload = buildProgressExport(completedIds);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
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
    const request = ++fileRequest.current;
    setError(null);
    setSuccessMsg(null);
    setPending(null);
    setConfirmReplace(false);
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setError(
        `File is too large (${(file.size / 1024 / 1024).toFixed(2)} MB). Max allowed is 1 MB.`,
      );
      return;
    }
    try {
      const text = await file.text();
      if (request !== fileRequest.current) return;
      const parsed = parseProgressImport(text, validIds);
      if (!parsed.ok) {
        setError(parsed.error);
      } else {
        setPending(parsed);
        setMode("merge");
      }
    } catch {
      if (request === fileRequest.current) setError("Could not read the selected file.");
    }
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
    <>
      <button
        type="button"
        ref={triggerRef}
        aria-haspopup="dialog"
        onClick={() => {
          dialogRef.current?.showModal();
          closeRef.current?.focus();
        }}
      >
        Backup
      </button>
      <dialog
        ref={dialogRef}
        className="progress-dialog overflow-y-auto rounded-2xl border border-[#bbc7b6] bg-[#f4f1e5] p-5"
        aria-labelledby="progress-modal-title"
        onClose={handleClose}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="progress-modal-title" className="text-lg font-semibold text-[#233e34]">
              Export / Import Progress
            </h2>
            <p className="mt-0.5 text-xs text-[#4c6054]">
              Your checkmarks stay in this browser. Export a JSON file to back up or move devices.
            </p>
          </div>
          <button
            type="button"
            ref={closeRef}
            onClick={() => dialogRef.current?.close()}
            aria-label="Close Backup"
            className="grid size-11 shrink-0 place-items-center rounded-lg text-[#4c6054] hover:bg-[#e7ecde] hover:text-[#233e34]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-medium text-[#255c4a] transition hover:bg-amber-500/25"
          >
            <Download className="h-4 w-4" />
            Export JSON ({completedIds.size})
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#bbc7b6] bg-[#fffcf2] px-4 py-2.5 text-sm font-medium text-[#233e34] transition hover:border-slate-500"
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
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-50 p-3 text-xs text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 p-3 text-xs text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {pending && (
          <div className="mt-4 space-y-3 rounded-xl border border-[#bbc7b6] bg-[#fffcf2] p-4 text-xs">
            <div className="space-y-1 text-[#354c40]">
              <p>
                Found <strong className="text-[#233e34]">{pending.validIds.length}</strong> valid
                completed entries (exported {pending.exportedAt.slice(0, 10)}).
              </p>
              {pending.duplicateCount > 0 && (
                <p className="text-[#4c6054]">Duplicates ignored: {pending.duplicateCount}</p>
              )}
              {pending.unknownIds.length > 0 && (
                <p className="text-[#255c4a]">Unknown IDs skipped: {pending.unknownIds.length}</p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#bbc7b6] p-2 hover:border-slate-600">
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
                  <strong className="text-[#233e34]">Merge (default)</strong> — keep your current{" "}
                  {completedIds.size} checkmarks and add imported ones.
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#bbc7b6] p-2 hover:border-slate-600">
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
                  <strong className="text-[#233e34]">Replace</strong> — clear your current{" "}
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
                className="rounded-lg border border-[#bbc7b6] px-3 py-1.5 text-[#354c40] hover:text-[#233e34]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmApply}
                className={`rounded-lg px-3 py-1.5 font-medium transition ${
                  mode === "replace" && confirmReplace
                    ? "bg-rose-800 text-white hover:bg-rose-900"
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
      </dialog>
    </>
  );
}
