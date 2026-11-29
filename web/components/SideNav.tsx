/** Left navigation rail: the same five panes as the compact tab bar. */
import type { Lang } from "../i18n";
import { SIDE_TABS, type SideTab } from "../sideTabs";

export function SideNav({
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
            class={selected ? "side-nav-item active" : "side-nav-item"}
            data-side-nav={tab.id}
            aria-current={selected ? "page" : undefined}
            onClick={() => onSelect(tab.id)}
          >
            <span class="side-nav-icon" aria-hidden="true">
              {tab.icon}
            </span>
            <span class="side-nav-label">{lang === "fa" ? tab.label : tab.labelEn}</span>
          </button>
        );
      })}
    </>
  );
}
