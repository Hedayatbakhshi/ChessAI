import { expect, test } from "bun:test";
import { translateMessage } from "../web/messageTranslations";

test("wake-lock state from the server is fully translated", () => {
  expect(
    translateMessage(
      "قفل بیداری صفحه در این دستگاه در دسترس نیست؛ برنامه بدون آن کار می‌کند.",
      "en",
    ),
  ).toBe("Screen wake lock is unavailable on this device; the app works without it.");
  expect(translateMessage("قفل بیداری صفحه فعال است.", "en")).toBe(
    "The screen wake lock is active.",
  );
  // The server source uses Arabic yeh/kaf; the catalog uses Persian ones.
  expect(
    translateMessage(
      "قفل بيداري صفحه در اين دستگاه در دسترس نيست؛ برنامه بدون آن كار مي‌كند.",
      "en",
    ),
  ).toBe("Screen wake lock is unavailable on this device; the app works without it.");
});

test("prefixed errors translate both the prefix and the server suffix", () => {
  expect(translateMessage("خطا در بازکردن بازی: بازی یافت نشد.", "en")).toBe(
    "Error opening game: Game not found.",
  );
  expect(
    translateMessage("فعال‌سازی قفل بیداری ناموفق بود: خطای نامشخص", "en"),
  ).toBe("Enabling the wake lock failed: unknown error");
  expect(
    translateMessage(
      "ذخیره بازی ناموفق بود: بازی توسط درخواست دیگری تغییر کرد.",
      "en",
    ),
  ).toBe("Saving the game failed: The game was changed by another request.");
});

test("PGN errors keep an English parser detail and translate the wrapper", () => {
  expect(
    translateMessage("PGN نامعتبر است و قابل ثبت نیست. Invalid move", "en"),
  ).toBe("The PGN is invalid and cannot be imported. Invalid move");
  expect(translateMessage("PGN معتبر بود و 12 حرکت وارد شد.", "en")).toBe(
    "PGN was valid; 12 moves imported.",
  );
});

test("Persian mode, English text and unknown messages are untouched", () => {
  expect(translateMessage("قفل بیداری صفحه فعال است.", "fa")).toBe(
    "قفل بیداری صفحه فعال است.",
  );
  expect(translateMessage("Failed to fetch", "en")).toBe("Failed to fetch");
  expect(translateMessage("متن ناشناخته", "en")).toBe("متن ناشناخته");
});
