/**
 * English translations for dynamic controller/server messages.
 *
 * Static shell text is translated by i18n.ts. Messages produced after startup
 * (API errors, wake-lock state, analysis failures) arrive as Persian strings
 * from the Bun/Tauri services, so they are translated at the presentation
 * boundary by exact key or by a known prefix plus a recursively translated
 * suffix.
 */
import type { Lang } from "./i18n";

const MESSAGE_EN: Record<string, string> = {
  // Dynamic controller/server messages.
  "خطای نامشخص سرور محلی.": "Unknown local server error.",
  "در حال بررسی…": "Checking…",
  "بازی ذخیره‌شده باز شد. می‌توانید حرکات را بازبینی کنید.":
    "Saved game opened. You can review the moves.",
  "این بازی تمام شده است؛ قابل ادامه نیست. آنرا بازبینی کنید.":
    "This game is finished and cannot be resumed. Review it instead.",
  "بازی ذخیره‌شده از آخرین position ادامه می‌یابد.":
    "The saved game resumes from its last position.",
  "هیچ حرکتی برای ذخیره وجود ندارد.": "There are no moves to save.",
  "ذخیره بازی ناموفق بود.": "Saving the game failed.",
  "تغییر جدیدی برای ذخیره وجود ندارد؛ رکورد قبلی دست‌نخورده ماند.":
    "Nothing new to save; the previous record was left unchanged.",
  "ادامهٔ بازی ذخیره و آخرین وضعیت به‌روزرسانی شد.":
    "The game was saved and its latest state updated.",
  "بازی حالت بازی ذخیره شد.": "The play-mode game was saved.",
  "بازی ذخیره شد. تحلیل بازی فعلی در حافظه بود؛ برای پیوند آن به بازی ذخیره‌شده، بازی را باز کنید و دوباره تحلیل را آغاز کنید.":
    "Game saved. The current analysis was only in memory; open the saved game and start the analysis again to link it.",
  "بازی با موفقیت ذخیره شد.": "Game saved successfully.",
  "بازی حذف شد.": "Game deleted.",
  "فایل PGN صادر شد.": "PGN file exported.",
  "فایل PGN بیش از حد بزرگ است.": "The PGN file is too large.",
  "وارد کردن PGN ناموفق بود.": "PGN import failed.",
  "نام بازی به‌روزرسانی شد.": "Game name updated.",
  "تغییر نام بازی ناموفق بود.": "Renaming the game failed.",
  "تحلیل کامل شد، اما ذخیرهٔ نتیجه ناموفق بود؛ نتیجه فقط در حافظه است.":
    "Analysis finished, but saving the result failed; it exists only in memory.",
  "تحلیل متوقف شد و نتیجه‌ای ذخیره نشد.": "Analysis stopped without saving a result.",
  "هیچ حرکتی برای تحلیل وجود ندارد.": "There are no moves to analyze.",
  "شروع تحلیل بازی ناموفق بود.": "Starting game analysis failed.",
  "در حالت بازبینی نمی‌توان حرکت جدید زد. ابتدا به بازی جدید بازگردید.":
    "You cannot make a new move while reviewing. Return to a new game first.",
  "شروع جستجوی بازی ناموفق بود.": "Starting the game search failed.",
  "جستجو نتیجه‌ای نداد.": "The search returned no result.",
  "حرکت انتخاب‌شده قانونی نبود و اجرا نشد.":
    "The selected move was not legal and was not played.",
  "جستجو توسط کاربر متوقف شد.": "The search was stopped by the user.",
  " · توقف ایمنی دستگاه، نتیجه ناپایدار": " · device safety stop, unstable result",
  " · نتیجه ناپایدار": " · unstable result",

  // Wake lock (server-reported state).
  "قفل بیداری صفحه در دسترس است و فقط هنگام تحلیل بازی فعال می‌شود.":
    "Screen wake lock is available and is only used during long game analysis.",
  "قفل بیداری صفحه در این دستگاه در دسترس نیست؛ برنامه بدون آن کار می‌کند.":
    "Screen wake lock is unavailable on this device; the app works without it.",
  "قفل بیداری صفحه فعال است.": "The screen wake lock is active.",
  "قفل بیداری آزاد شد (دستور آزادسازی موجود نبود).":
    "The wake lock was released (no unlock command was available).",
  "قفل بیداری صفحه آزاد شد.": "The screen wake lock was released.",
  "وضعیت قفل بیداری در دسترس نیست؛ تحلیل بدون آن ادامه می‌یابد.":
    "Wake-lock status is unavailable; analysis continues without it.",
  "خطای نامشخص": "unknown error",

  // Server routes.
  "بازی یافت نشد.": "Game not found.",
  "بازی توسط درخواست دیگری تغییر کرد.": "The game was changed by another request.",
  "نام بازی نامعتبر یا بیش از حد طولانی است.":
    "The game name is invalid or too long.",
  "این بازی قبلاً ذخیره شده است. از ذخیره مجدد تکراری جلوگیری شد.":
    "This game was already saved; duplicate saving was prevented.",
  "حرکات ارسال‌شده با PGN مطابقت ندارند.":
    "The submitted moves do not match the PGN.",
  "درخواست ارسال‌شده نامعتبر است.": "The request is invalid.",
  "روش درخواست مجاز نیست.": "This request method is not allowed.",
  "نتیجه بازی نامعتبر است. یکی از مقادیر 1-0، 0-1، 1/2-1/2 یا * انتخاب کنید.":
    "Invalid result. Choose 1-0, 0-1, 1/2-1/2, or *.",
  "شناسه بازی نامعتبر است.": "The game ID is invalid.",
  "تحلیل ذخیره‌ای یافت نشد.": "No cached analysis was found.",
  "تحلیل ذخیره‌ای برای این بازی یافت نشد.":
    "No cached analysis was found for this game.",
  "این بازی هیچ حرکتی برای تحلیل ندارد.": "This game has no moves to analyze.",

  // Analysis service and persistence.
  "صف تحلیل پر است.": "The analysis queue is full.",
  "سرویس تحلیل بسته شده است.": "The analysis service is closed.",
  "تحلیل توسط کاربر متوقف شد.": "The analysis was stopped by the user.",
  "Stockfish یافت نشد. ابتدا نصب کنید: pkg install stockfish یا مسیر را با CHESSAI_ENGINE_PATH مشخص کنید.":
    "Stockfish was not found. Install it, or set its path with CHESSAI_ENGINE_PATH.",
  "سطح قدرت نامعتبر است.": "Invalid strength level.",
  "هیچ حرکت قانونی در این موقعیت وجود ندارد.":
    "There are no legal moves in this position.",
  "هیچ بستهٔ کامل تحلیل یافت نشد.": "No complete analysis batch was found.",
  "هیچ کاندیدای قانونی معتبری یافت نشد.": "No valid legal candidate was found.",
  "حرکت انتخاب‌شده قانونی نبود؛ اجرا نشد.":
    "The selected move was not legal and was not played.",
  "موتور هیچ ارزیابی معتبری برای این موقعیت ارسال نکرد.":
    "The engine did not send a valid evaluation for this position.",
  "FEN تحلیل نامعتبر بود.": "The analysis FEN was invalid.",
  "تحلیل بازی کامل نشد؛ نتیجه‌ای ثبت نشد.":
    "Game analysis did not complete; no result was saved.",
  "بازی در حین تحلیل تغییر کرد؛ نتیجه قدیمی ذخیره نشد.":
    "The game changed during analysis; the stale result was not saved.",
  "نتیجه تحلیل نامعتبر است و ذخیره نشد.":
    "The analysis result was invalid and was not saved.",
  "تحلیل جدیدتر دیگری برای این بازی ذخیره شده است.":
    "A newer analysis was already saved for this game.",
  "نتیجه تحلیل با تنظیمات دیگری ایجاد شده است.":
    "The stored analysis was created with different settings.",
  "نتیجه تحلیل با نسخه دیگری از موتور ایجاد شده است.":
    "The stored analysis was created with a different engine version.",
  "نتیجه تحلیل مربوط به محتوای دیگری از این بازی است.":
    "The stored analysis belongs to different game content.",
  "ورودی نامعتبر است.": "The input is invalid.",
  "فایل PGN خالی است.": "The PGN file is empty.",
};

const MESSAGE_PREFIX_EN: Array<[string, string]> = [
  ["خطا در بارگذاری بازی‌های ذخیره‌شده: ", "Error loading saved games: "],
  ["خطا در بازکردن بازی: ", "Error opening game: "],
  ["خطا در ادامهٔ بازی: ", "Error resuming game: "],
  ["ذخیره بازی ناموفق بود: ", "Saving the game failed: "],
  ["خطا در حذف بازی: ", "Error deleting game: "],
  ["خطا در صدور PGN: ", "Error exporting PGN: "],
  ["وارد کردن PGN ناموفق بود: ", "PGN import failed: "],
  ["تغییر نام بازی ناموفق بود: ", "Renaming the game failed: "],
  ["خطا در دریافت پیشرفت تحلیل: ", "Error fetching analysis progress: "],
  ["خطا در جستجوی بازی: ", "Game search error: "],
  ["فعال‌سازی قفل بیداری ناموفق بود: ", "Enabling the wake lock failed: "],
  ["آزادسازی قفل بیداری ناموفق بود: ", "Releasing the wake lock failed: "],
  ["نتیجه تحلیل ذخیره نشد: ", "The analysis result could not be saved: "],
  ["تنظیمات تحلیل زنده بازگردانده نشد: ", "Live analysis options could not be restored: "],
  ["PGN نامعتبر است و قابل ثبت نیست. ", "The PGN is invalid and cannot be imported. "],
];

const IMPORTED_MOVES = /^PGN معتبر بود و (\d+) حرکت وارد شد\.$/;

/**
 * Server and controller sources mix Arabic and Persian codepoints for the same
 * letters (ي/ی, ك/ک) and sometimes differ in ZWNJ usage. Normalize both sides
 * before lookup so a copy/paste difference cannot leak Persian into English.
 */
function normalizeMessage(text: string): string {
  return text
    .replace(/\u064a/g, "\u06cc")
    .replace(/\u0643/g, "\u06a9")
    .replace(/[\u200c\u200e\u200f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const NORMALIZED_EN = new Map(
  Object.entries(MESSAGE_EN).map(([fa, en]) => [normalizeMessage(fa), en]),
);
const NORMALIZED_PREFIXES = MESSAGE_PREFIX_EN.map(
  ([fa, en]) => [normalizeMessage(fa), en] as const,
);

export function translateMessage(text: string, lang: Lang): string {
  if (lang === "fa" || !text) return text;
  const normalized = normalizeMessage(text);
  const exact = NORMALIZED_EN.get(normalized);
  if (exact) return exact;
  for (const [prefix, english] of NORMALIZED_PREFIXES) {
    if (normalized.startsWith(prefix)) {
      return english + translateMessage(normalized.slice(prefix.length).trim(), lang);
    }
  }
  const imported = IMPORTED_MOVES.exec(normalized);
  if (imported) return `PGN was valid; ${imported[1]} moves imported.`;
  return text;
}
