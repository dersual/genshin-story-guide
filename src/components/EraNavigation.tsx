import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { EraHeading } from "../types/story";

export function EraNavigation({
  eras,
  onJump,
}: {
  eras: readonly EraHeading[];
  onJump: (eraId: string) => void;
}) {
  const navigation = useRef<HTMLElement>(null);
  const picker = useRef<HTMLDetailsElement>(null);
  const [currentId, setCurrentId] = useState<string>();
  const visibleEraKey = JSON.stringify(eras.map(({ id }) => id));

  useEffect(() => {
    const bar = navigation.current;
    if (!bar) return;

    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(".timeline > .era"),
      (element) => ({
        id: element.id.slice("era-".length),
        element,
      }),
    );
    let frame: number | null = null;

    const findCurrentEra = () => {
      if (
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1
      ) {
        setCurrentId(sections.at(-1)?.id);
        return;
      }
      const readingLine = Math.max(0, bar.getBoundingClientRect().bottom) + 16;
      let activeId = sections[0]?.id;
      for (const { id, element } of sections) {
        if (element.getBoundingClientRect().top > readingLine) break;
        activeId = id;
      }
      setCurrentId(activeId);
    };

    function scheduleRead() {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        findCurrentEra();
      });
    }

    findCurrentEra();
    const resize = new ResizeObserver(scheduleRead);
    resize.observe(bar);
    for (const { element } of sections) resize.observe(element);
    window.addEventListener("scroll", scheduleRead, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", scheduleRead);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [visibleEraKey]);

  const current = eras.find(({ id }) => id === currentId) ?? eras[0];
  if (!current) return null;

  const links = eras.map(({ id, order, label }) => (
    <button
      type="button"
      className="era-link"
      data-era={order}
      key={id}
      aria-current={id === current.id ? "location" : undefined}
      onClick={() => {
        if (picker.current) picker.current.open = false;
        onJump(id);
      }}
    >
      <span className="era-version">{id}</span>
      <span>{label.split(" (")[0]}</span>
    </button>
  ));

  return (
    <nav ref={navigation} className="era-navigation" aria-label="Jump to Era">
      <div className="era-links">{links}</div>
      <details
        className="era-picker"
        ref={picker}
        onBlur={({ currentTarget, relatedTarget }) => {
          if (!currentTarget.contains(relatedTarget)) currentTarget.open = false;
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !event.currentTarget.open) return;
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }}
      >
        <summary className="era-picker-toggle" data-era={current.order}>
          <span className="era-picker-label">Jump to Era</span>
          <span className="era-picker-current">
            <span className="era-version">{current.id}</span> {current.label.split(" (")[0]}
          </span>
          <ChevronDown size={18} aria-hidden="true" />
        </summary>
        <div className="era-picker-options">{links}</div>
      </details>
    </nav>
  );
}
