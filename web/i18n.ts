/**
 * Lightweight UI language support. Persian stays the source language: the
 * static HTML is translated in place and the controller/components choose
 * English strings explicitly for values they render themselves.
 */
import type { Side } from "../src/chess/browser";

export type Lang = "fa" | "en";

export const LANG_KEY = "chessai.lang";

export function isLang(value: string | null): value is Lang {
  return value === "fa" || value === "en";
}

export function storedLang(): Lang {
  try {
    const raw = localStorage.getItem(LANG_KEY);
    return isLang(raw) ? raw : "en";
  } catch {
    return "en";
  }
}

export function persistLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Private browsing may block storage; the in-memory choice still works.
  }
}

/** Pick the Persian or English variant at a call site. */
export function T(lang: Lang, fa: string, en: string): string {
  return lang === "fa" ? fa : en;
}

export function sideName(lang: Lang, side: Side): string {
  return T(lang, side === "w" ? "سفید" : "سیاه", side === "w" ? "White" : "Black");
}

const NORMALIZE = /[\u200c\u200e\u200f]/g;

function normalize(value: string): string {
  return value.replace(NORMALIZE, "").replace(/\s+/g, " ").trim();
}

/** Exact static strings from index.html; dynamic text is translated in app.ts. */
const STATIC_EN: Record<string, string> = Object.fromEntries(
  Object.entries({
    "تحلیلگر آفلاین شطرنج — Stockfish 19": "Offline chess analyzer — Stockfish 19",
    "تحلیل آفلاین شطرنج": "Offline chess analysis",
    "تحلیل آفلاین": "Offline analysis",
    "تحلیل عمیق، موتور قدرتمند": "Deep analysis, powerful engine",
    "در حال بررسی موتور…": "Checking engine…",
    "حالت تحلیل": "Analysis mode",
    "حالت بازی": "Play mode",
    "تنظیمات": "Settings",
    "ذخیره": "Save",
    "بازگشت به موقعیت فعلی": "Back to current position",
    "بازگشت به بازی": "Back to game",
    "جدید": "New",
    "ابتدا": "Start",
    "قبلی": "Prev",
    "بعدی": "Next",
    "پایان": "End",
    "توقف": "Pause",
    "فلش‌ها": "Arrows",
    "تحلیل": "Analysis",
    "تاریخچه": "History",
    "تحلیل موتور": "Engine analysis",
    "عمق": "Depth",
    "نکته سریع": "Quick Tip",
    "حرکت‌های پیشنهادی موتور را بررسی کنید تا بهترین ادامه را پیدا کنید.":
      "Try exploring the best moves suggested by the engine.",
    "نمودار ارزیابی": "Evaluation graph",
    "نمودار ارزیابی بازی": "Game evaluation graph",
    "افتتاحیه": "Opening",
    "MultiPV · 3 خط برتر": "MultiPV · top 3 lines",
    "تاریخچه حرکتها": "Move history",
    "برای مشاهده موقعیت کلیک کنید": "Click a move to view the position",
    "تحلیل بازی": "Game analysis",
    "حالت": "Mode",
    "سریع": "Fast",
    "دقیق": "Deep",
    "شروع تحلیل": "Start analysis",
    "بازی‌های ذخیره‌شده": "Saved games",
    "0 بازی": "0 games",
    "ذخیره بازی فعلی": "Save current game",
    "وارد کردن PGN": "Import PGN",
    "جهت صفحه": "Board orientation",
    "نمایش تخته": "Board display",
    "ترجیحات": "Preferences",
    "چیدمان، رنگ، پوسته و جزئیات تخته.":
      "Layout, colours, theme and board details.",
    "صفحه، صدا و نگهداری نشست.": "Screen, sound and session.",
    "قدرت، رنگ و رفتار بازی.": "Strength, colour and play behaviour.",
    "پیش‌حرکت (Premove)": "Premove",
    "اجازهٔ آماده‌کردن حرکت پیش از نوبت شما":
      "Queue a move before your turn",
    "حالت نمایش": "Layout",
    "استاندارد": "Standard",
    "فشرده": "Compact",
    "تئاتر (تمرکز)": "Theater (focus)",
    "تئاتر": "Theater",
    "خروج از تمرکز": "Exit focus",
    "رنگ بازیکن (مهره پایین صفحه)": "Player color (side at the bottom)",
    "سفید در پایین": "White at the bottom",
    "سیاه در پایین": "Black at the bottom",
    "رنگ هدف تحلیل": "Analysis target color",
    "سفید": "White",
    "سیاه": "Black",
    "پوستهٔ تخته و مهره‌ها": "Board and piece theme",
    "پوستهٔ قبلی (Staunton)": "Legacy theme (Staunton)",
    "بارگذاری موقعیت (FEN)": "Load position (FEN)",
    "بارگذاری موقعیت": "Load position",
    "FEN را وارد کنید تا موقعیت برای تحلیل بارگذاری شود. شش فیلد لازم است.":
      "Enter a FEN to load a position for analysis. Six fields are required.",
    "بارگذاری": "Load",
    "تورنمنت (سیاه و کرم)": "Tournament (black & cream)",
    "اقیانوس (آبی و کرم)": "Ocean (blue & cream)",
    "اسلیت (آبی و خاکستری)": "Slate (blue & gray)",
    "سیستم": "System",
    "حالت رنگی": "Colour theme",
    "پیروی از سیستم": "Follow system",
    "روشن": "Light",
    "تاریک": "Dark",
    "مختصات خانه‌ها": "Board coordinates",
    "برجسته‌کردن آخرین حرکت": "Highlight last move",
    "انیمیشن حرکت مهره‌ها": "Piece animations",
    "برد": "Wins",
    "باخت": "Losses",
    "تساوی": "Draws",
    "بازی": "Games",
    "مساوی": "Draw",
    "راهنما": "Hint",
    "پس‌گیری حرکت": "Takeback",
    "تسلیم": "Resign",
    "بازی مجدد": "Rematch",
    "روشن ماندن صفحه هنگام تحلیل بازی": "Keep the screen awake during game analysis",
    "صدای حرکت مهره‌ها": "Piece move sounds",
    "آزمایش صدا": "Test sound",
    "در حال بررسی…": "Checking…",
    "بازی با موتور": "Play against the engine",
    "حالت بازی با قدرت مستقل": "Play mode with independent strength",
    "نوع بازی": "Game type",
    "انسان در مقابل انسان": "Human vs human",
    "انسان در مقابل موتور": "Human vs engine",
    "رنگ بازیکن انسانی": "Human player color",
    "قدرت بازیکن (سطح هدف تقریبی)": "Player strength (approximate target)",
    "قدرت حریف (سطح هدف تقریبی)": "Opponent strength (approximate target)",
    "توقف جستجوی بازی": "Stop game search",
    "شروع بازی جدید": "Start a new game",
    "رنگ مهره‌ها و زمان بازی را انتخاب کنید؛ صفحه براساس رنگ جهت‌گیری می‌شود.":
      "Choose your side and time control; the board follows your color.",
    "بازی با مهره سفید": "Play as White",
    "بازی با مهره سیاه": "Play as Black",
    "قدرت اختیاری هر رنگ برای بازی با موتور؛ اگر تغییری ندهید، تنظیم فعلی حفظ می‌شود.":
      "Optional strength per color for engine games; leave unchanged to keep current settings.",
    "قدرت مهره‌های سفید": "White strength",
    "قدرت مهره‌های سیاه": "Black strength",
    "زمان بازی": "Time control",
    "1 دقیقه": "1 min",
    "3 دقیقه": "3 min",
    "5 دقیقه": "5 min",
    "10 دقیقه": "10 min",
    "15 دقیقه": "15 min",
    "زمان سفارشی": "Custom time",
    "زمان سفارشی (دقیقه)": "Custom time (minutes)",
    "افزایش زمان پس از هر حرکت (ثانیه) — مثلاً 3+2 یعنی 3 دقیقه و 2 ثانیه":
      "Increment per move (seconds) — e.g. 3+2 means 3 minutes with a 2-second increment",
    "لغو": "Cancel",
    "ارتقای سرباز": "Pawn promotion",
    "مهره مورد نظر را انتخاب کنید.": "Choose a piece.",
    "وزیر": "Queen",
    "رخ": "Rook",
    "فیل": "Bishop",
    "اسب": "Knight",
    "نام بازیکنان و نتیجه در PGN و فهرست بازی‌ها ذخیره می‌شود.":
      "Player names and the result are saved in the PGN and game list.",
    "نام بازی (اختیاری)": "Game name (optional)",
    "بازیکن سفید": "White player",
    "بازیکن سیاه": "Black player",
    "نتیجه": "Result",
    "نامشخص (*)": "Unknown (*)",
    "پیروزی سفید (1-0)": "White wins (1-0)",
    "پیروزی سیاه (0-1)": "Black wins (0-1)",
    "تساوی (1/2-1/2)": "Draw (1/2-1/2)",
    "بازی‌های تکراری به‌صورت خودکار ذخیره نمی‌شوند.":
      "Duplicate games are not saved automatically.",
    "تغییر نام بازی": "Rename game",
    "نام جدید بازی": "New game name",
    "ذخیره نام": "Save name",
    "تأیید حذف": "Confirm deletion",
    "آیا از حذف این بازی اطمینان دارید؟": "Are you sure you want to delete this game?",
    "حذف": "Delete",
  }).map(([fa, en]) => [normalize(fa), en]),
);

const STATIC_ATTRS = Object.fromEntries(
  Object.entries({
    "منو": "Menu",
    "منوی اصلی": "Main menu",
    "تنظیمات": "Settings",
    "حالت نمایش": "Layout",
    "خروج از حالت تمرکز": "Exit focus mode",
    "ذخیره بازی فعلی": "Save current game",
    "اولین حرکت": "First move",
    "حرکت قبلی": "Previous move",
    "حرکت بعدی": "Next move",
    "آخرین حرکت": "Last move",
    "ابزارهای بازی و تحلیل": "Game and analysis tools",
    "شروع بازی جدید": "Start a new game",
    "ابتدای بازی": "Start of game",
    "انتهای بازی": "End of game",
    "توقف یا ادامه ساعت": "Pause or resume the clock",
    "نمایش یا مخفی کردن فلش‌ها": "Show or hide arrows",
    "نمایش یا مخفی کردن تحلیل": "Show or hide analysis",
    "نمایش یا مخفی کردن تاریخچه": "Show or hide history",
    "عمق تحلیل موتور": "Engine search depth",
    "پنل‌های کنار تخته": "Side panels",
    "پیش‌نمایش پوستهٔ تخته": "Board theme preview",
    "مثلاً بازی 26 نوامبر 2026": "e.g. Game of 26 November 2026",
  }).map(([fa, en]) => [normalize(fa), en]),
);

const textOriginals = new WeakMap<Text, string>();
const attrOriginals = new WeakMap<Element, Record<string, string>>();

function translateTextNode(node: Text, lang: Lang): void {
  let original = textOriginals.get(node);
  if (original === undefined) {
    original = node.data;
    textOriginals.set(node, original);
  }
  if (lang === "fa") {
    if (node.data !== original) node.data = original;
    return;
  }
  const translated = STATIC_EN[normalize(original)];
  if (!translated) return;
  const lead = original.match(/^\s*/)?.[0] ?? "";
  const tail = original.match(/\s*$/)?.[0] ?? "";
  if (node.data !== lead + translated + tail) node.data = lead + translated + tail;
}

function translateAttributes(element: Element, lang: Lang): void {
  const names = ["title", "aria-label", "placeholder"];
  let originals = attrOriginals.get(element);
  if (!originals) {
    originals = {};
    for (const name of names) {
      const value = element.getAttribute(name);
      if (value) originals[name] = value;
    }
    attrOriginals.set(element, originals);
  }
  for (const name of names) {
    const original = originals[name];
    if (!original) continue;
    if (lang === "fa") {
      element.setAttribute(name, original);
      continue;
    }
    const translated = STATIC_ATTRS[normalize(original)];
    if (translated) element.setAttribute(name, translated);
  }
}

function walkStatic(node: Node, lang: Lang): void {
  if (node.nodeType === 3) {
    translateTextNode(node as Text, lang);
    return;
  }
  if (node.nodeType !== 1) return;
  const element = node as Element;
  translateAttributes(element, lang);
  for (const child of Array.from(element.childNodes)) walkStatic(child, lang);
}

/** Translate the static shell in place; dynamic panels translate themselves. */
export function applyStaticLanguage(lang: Lang): void {
  try {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "fa" ? "rtl" : "ltr";
    walkStatic(document.body, lang);
  } catch {
    // Non-DOM harness.
  }
}

/** Re-run the static pass after a string of innerHTML is inserted. */
export function translateInserted(node: Element | null, lang: Lang): void {
  if (node) walkStatic(node, lang);
}
