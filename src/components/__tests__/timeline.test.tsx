import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { App } from "../../App";
import entriesJson from "../../data/story-entries.json";
import { readTimeline } from "../../lib/timeline";
import { loadProgress } from "../../lib/progress";
import { ProgressModal } from "../ProgressModal";
import * as urls from "../../lib/urls";

it("opens one quest without processing other quests' recordings and remembers it across folding", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const checkedUrls = vi.spyOn(urls, "safeHttpUrl");
  try {
    await act(() => root.render(<App />));
    expect(checkedUrls).not.toHaveBeenCalled();
    const recordingRow = () =>
      [...container.querySelectorAll<HTMLButtonElement>(".entry-summary")].find((button) =>
        button.textContent?.includes("The Chalk Prince and the Dragon"),
      )!;
    const era = container.querySelector<HTMLButtonElement>(".era-heading button")!;
    checkedUrls.mockClear();
    await act(() => recordingRow().click());
    expect(recordingRow().getAttribute("aria-expanded")).toBe("true");
    const links = [...container.querySelectorAll<HTMLAnchorElement>(".entry-detail a")];
    expect(links.length).toBeGreaterThan(0);
    expect(checkedUrls.mock.calls.map(([url]) => url)).toEqual(links.map((link) => link.href));
    await act(() => era.click());
    await act(() => era.click());
    expect(recordingRow().getAttribute("aria-expanded")).toBe("true");
  } finally {
    await act(() => root.unmount());
    checkedUrls.mockRestore();
    vi.unstubAllGlobals();
    container.remove();
  }
});

it("keeps Progress visible and lets players undo a checkoff in Remaining", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  window.localStorage.clear();
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(() => root.render(<App />));
    const progress = container.querySelector('[data-facet="Progress"]')!;
    expect(progress.closest("details")).toBeNull();
    const [all, remaining] = progress.querySelectorAll("button");
    expect(all?.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector(".result-count")?.textContent).toBe(
      `${readTimeline(entriesJson).entries.length} entries`,
    );
    const hangout = [
      ...container.querySelectorAll<HTMLButtonElement>('[data-facet="Quest Type"] button'),
    ].find((button) => button.textContent === "Hangout")!;
    await act(() => hangout.click());
    await act(() => remaining!.click());
    expect(
      container.querySelector('button[aria-label="Remove Progress: Remaining"]'),
    ).not.toBeNull();

    const [first, next] = container.querySelectorAll<HTMLInputElement>(".completion-toggle input");
    first!.focus();
    await act(() => first!.click());
    expect(first!.isConnected).toBe(false);
    expect(document.activeElement).toBe(next);
    const id = first!.id.slice("completion-".length);
    expect(loadProgress(new Set([id])).completedIds.has(id)).toBe(true);
    const firstTitle = first!.getAttribute("aria-label")!.slice("Complete ".length);
    expect(container.querySelector(".completion-feedback [role=status]")?.textContent).toContain(
      firstTitle,
    );
    const eraButton = container.querySelector<HTMLButtonElement>(".era-heading button")!;
    await act(() => next!.closest(".update")!.querySelector("button")!.click());
    await act(() => eraButton.click());

    const undo = container.querySelector<HTMLButtonElement>(".completion-feedback button")!;
    expect(undo.textContent).toBe("Undo");
    await act(() => undo.click());
    const restored = document.getElementById(first!.id);
    expect(restored).toBeInstanceOf(HTMLInputElement);
    expect(document.activeElement).toBe(restored);
    expect(loadProgress(new Set([id])).completedIds.size).toBe(0);

    const collapseUpdates = [...container.querySelectorAll("button")].find(
      (button) => button.textContent === "Collapse Updates",
    )!;
    await act(() => collapseUpdates.click());
    const [firstUpdate, nextUpdate] =
      container.querySelectorAll<HTMLButtonElement>(".update-heading button");
    await act(() => firstUpdate!.click());
    for (const checkbox of container.querySelectorAll<HTMLInputElement>(
      ".completion-toggle input",
    )) {
      await act(() => checkbox.click());
    }
    expect(document.activeElement).toBe(nextUpdate);

    const chip = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Remove Progress: Remaining"]',
    )!;
    await act(() => chip.click());
    expect(all?.getAttribute("aria-pressed")).toBe("true");
    expect(hangout.getAttribute("aria-pressed")).toBe("true");
  } finally {
    await act(() => root.unmount());
    window.localStorage.clear();
    vi.unstubAllGlobals();
    container.remove();
  }
});

it("moves focus into Backup and restores it on close", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(() =>
      root.render(
        <ProgressModal completedIds={new Set()} validIds={new Set()} onApplyImport={() => {}} />,
      ),
    );
    const backup = [...container.querySelectorAll("button")].find(
      (button) => button.textContent === "Backup",
    )!;
    backup.focus();
    await act(() => backup.click());
    const dialog = container.querySelector<HTMLDialogElement>("dialog[open]")!;
    expect(dialog).not.toBeNull();
    const close = dialog.querySelector<HTMLButtonElement>('button[aria-label="Close Backup"]')!;
    expect(document.activeElement).toBe(close);
    await act(() => close.click());
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(backup);
  } finally {
    await act(() => root.unmount());
    vi.unstubAllGlobals();
    container.remove();
  }
});
