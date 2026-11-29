/** Toolbar buttons. All disabled/pressed state comes from the pure view model. */
import type { ToolbarView } from "../toolbarView";

export type ToolbarActions = {
  newGame: () => void;
  first: () => void;
  prev: () => void;
  next: () => void;
  last: () => void;
  toggleClock: () => void;
  toggleArrows: () => void;
  toggleAnalysis: () => void;
  toggleHistory: () => void;
};

export function Toolbar({ view, actions }: { view: ToolbarView; actions: ToolbarActions }) {
  return (
    <>
      <div class="toolbar-group nav-group">
        <button id="btn-new" type="button" title="شروع بازی جدید" onClick={actions.newGame}>
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 8v8M8 12h8" />
            </svg>
          </span>
          <small>جدید</small>
        </button>
        <button
          id="btn-start"
          type="button"
          title="ابتدای بازی"
          disabled={view.nav.first}
          onClick={actions.first}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M6 6v12" />
              <path d="M18 7l-8 5 8 5z" />
            </svg>
          </span>
          <small>ابتدا</small>
        </button>
        <button
          id="btn-prev"
          type="button"
          title="حرکت قبلی"
          disabled={view.nav.prev}
          onClick={actions.prev}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </span>
          <small>قبلی</small>
        </button>
        <button
          id="btn-next"
          type="button"
          title="حرکت بعدی"
          disabled={view.nav.next}
          onClick={actions.next}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </span>
          <small>بعدی</small>
        </button>
        <button
          id="btn-current"
          type="button"
          title="انتهای بازی"
          disabled={view.nav.last}
          onClick={actions.last}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M18 6v12" />
              <path d="M6 7l8 5-8 5z" />
            </svg>
          </span>
          <small>پایان</small>
        </button>
      </div>
      <div class="toolbar-group toggle-group">
        <button
          id="btn-clock"
          type="button"
          title="توقف یا ادامه ساعت"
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
          title="نمایش یا مخفی کردن فلش‌ها"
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
          <small>فلش‌ها</small>
        </button>
        <button
          id="btn-analysis"
          type="button"
          title="نمایش یا مخفی کردن تحلیل"
          aria-pressed={String(view.showAnalysis)}
          class={view.showAnalysis ? "on" : ""}
          onClick={actions.toggleAnalysis}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 19v-7M12 19V5M19 19v-5" />
            </svg>
          </span>
          <small>تحلیل</small>
        </button>
        <button
          id="btn-history"
          type="button"
          title="نمایش یا مخفی کردن تاریخچه"
          aria-pressed={String(view.showHistory)}
          class={view.showHistory ? "on" : ""}
          onClick={actions.toggleHistory}
        >
          <span class="toolbar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M9 6h10M9 12h10M9 18h10M4 6h.01M4 12h.01M4 18h.01" />
            </svg>
          </span>
          <small>تاریخچه</small>
        </button>
      </div>
    </>
  );
}
