/** The sidebar is one workspace at a time; these are its five panes. */
export type SideTab = "analysis" | "history" | "review" | "saved" | "settings";

export const SIDE_TABS: ReadonlyArray<{
  id: SideTab;
  label: string;
  labelEn: string;
  icon: string;
}> = [
  { id: "analysis", label: "تحلیل", labelEn: "Analysis", icon: "♞" },
  { id: "history", label: "حرکت‌ها", labelEn: "Moves", icon: "☰" },
  { id: "review", label: "مرور", labelEn: "Review", icon: "◔" },
  { id: "saved", label: "بازی‌ها", labelEn: "Games", icon: "▤" },
  { id: "settings", label: "تنظیمات", labelEn: "Settings", icon: "⚙" },
];

export const SIDE_PANEL_IDS: Record<SideTab, string> = {
  analysis: "analysis-panel",
  history: "history-panel",
  review: "game-analysis-panel",
  saved: "saved-panel",
  settings: "settings-panel",
};

export function isSideTab(value: string): value is SideTab {
  return SIDE_TABS.some((tab) => tab.id === value);
}
