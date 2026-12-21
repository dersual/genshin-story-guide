import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { App } from "../../App";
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
