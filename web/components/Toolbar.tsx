/** Toolbar buttons. All disabled/pressed state comes from the pure view model. */
import { T, type Lang } from "../i18n";
import type { ToolbarView } from "../toolbarView";

export type ToolbarActions = {
  newGame: () => void;
  first: () => void;
  prev: () => void;
  next: () => void;
  last: () => void;
  toggleClock: () => void;
  toggleArrows: () => void;
  openAnalysis: () => void;
  openHistory: () => void;
};

export function Toolbar({
  view,
  actions,
  lang = "fa",
}: {
  view: ToolbarView;
  actions: ToolbarActions;
  lang?: Lang;
}) {
  const text = (fa: string, en: string) => T(lang, fa, en);
  return (
    <>
      <div class="toolbar-group nav-group">
        <button
          id="btn-new"
          type="button"
          title={text("شروع بازی جدید", "Start a new game")}
          onClick={actions.newGame}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 8v8M8 12h8" />
            </svg>
          </span>
          <small>{text("جدید", "New")}</small>
        </button>
        <button
          id="btn-start"
          type="button"
          title={text("ابتدای بازی", "Start of game")}
          disabled={view.nav.first}
          onClick={actions.first}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M6 6v12" />
              <path d="M18 7l-8 5 8 5z" />
            </svg>
          </span>
          <small>{text("ابتدا", "Start")}</small>
        </button>
        <button
          id="btn-prev"
          type="button"
          title={text("حرکت قبلی", "Previous move")}
          disabled={view.nav.prev}
          onClick={actions.prev}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </span>
          <small>{text("قبلی", "Prev")}</small>
        </button>
        <button
          id="btn-next"
          type="button"
          title={text("حرکت بعدی", "Next move")}
          disabled={view.nav.next}
          onClick={actions.next}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </span>
          <small>{text("بعدی", "Next")}</small>
        </button>
        <button
          id="btn-current"
          type="button"
          title={text("انتهای بازی", "End of game")}
          disabled={view.nav.last}
          onClick={actions.last}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M18 6v12" />
              <path d="M6 7l8 5-8 5z" />
            </svg>
          </span>
          <small>{text("پایان", "End")}</small>
        </button>
      </div>
      <div class="toolbar-group toggle-group">
        <button
          id="btn-clock"
          type="button"
          title={text("توقف یا ادامه ساعت", "Pause or resume the clock")}
          aria-pressed={String(view.clockRunning)}
          class={view.clockRunning ? "on" : ""}
          disabled={view.clockDisabled}
          onClick={actions.toggleClock}
        >
          <span id="clock-icon" class="toolbar-glyph" aria-hidden="true">
            {view.clockIcon}
          </span>
          <small id="clock-action">{view.clockAction}</small>
        </button>
        <button
          id="btn-arrows"
          type="button"
          title={text("نمایش یا مخفی کردن فلش‌ها", "Show or hide arrows")}
          aria-pressed={String(view.showArrows)}
          class={view.showArrows ? "on" : ""}
          onClick={actions.toggleArrows}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 19L19 5" />
              <path d="M10 5h9v9" />
            </svg>
          </span>
          <small>{text("فلش‌ها", "Arrows")}</small>
        </button>
        <button
          id="btn-analysis"
          type="button"
          title={text("نمایش پنل تحلیل", "Open analysis panel")}
          aria-pressed={String(view.analysisActive)}
          class={view.analysisActive ? "on" : ""}
          onClick={actions.openAnalysis}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 19v-7M12 19V5M19 19v-5" />
            </svg>
          </span>
          <small>{text("تحلیل", "Analysis")}</small>
        </button>
        <button
          id="btn-history"
          type="button"
          title={text("نمایش پنل حرکت‌ها", "Open move history")}
          aria-pressed={String(view.historyActive)}
          class={view.historyActive ? "on" : ""}
          onClick={actions.openHistory}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M9 6h10M9 12h10M9 18h10M4 6h.01M4 12h.01M4 18h.01" />
            </svg>
          </span>
          <small>{text("تاریخچه", "History")}</small>
        </button>
      </div>
    </>
  );
}
