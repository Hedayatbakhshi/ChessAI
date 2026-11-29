/** Compact tab bar: one sidebar pane visible at a time, no stacked panels. */
import { SIDE_PANEL_IDS, SIDE_TABS, type SideTab } from "../sideTabs";
import type { Lang } from "../i18n";

export function SideTabs({
  active,
  onSelect,
  lang = "fa",
}: {
  active: SideTab;
  onSelect: (tab: SideTab) => void;
  lang?: Lang;
}) {
  return (
    <>
      {SIDE_TABS.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            type="button"
            role="tab"
            id={`side-tab-${tab.id}`}
            class={selected ? "side-tab active" : "side-tab"}
            aria-selected={String(selected)}
            aria-controls={SIDE_PANEL_IDS[tab.id]}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(tab.id)}
          >
            <span class="side-tab-icon" aria-hidden="true">
              {tab.icon}
            </span>
            <span>{lang === "fa" ? tab.label : tab.labelEn}</span>
          </button>
        );
      })}
    </>
  );
}
