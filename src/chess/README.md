# chess — هسته قوانین (پیادهشده در مرحله ۲)

این پوشه تنها مسئول قوانین شطرنج است و **هیچ وابستگی به Stockfish ندارد**.

| فایل | مسئولیت |
|---|---|
| `types.ts` | انواع عمومی شامل `GameSnapshot` و `MoveInput` |
| `moveUtils.ts` | تبدیل UCI/SAN و ساخت `MoveRecord` |
| `game.ts` | کلاس `ChessGame` — API رسمی بازی |
| `index.ts` | صادرات عمومی |

قوانین، FEN، SAN، PGN، کیش/مات/پات، قلعه، آنپاسان و ارتقا همگی توسط `chess.js@1.4.0` تعیین میشوند. در این لایه قانون شطرنجی بهصورت دستی نوشته نشده است.

مصرف سریع:

```ts
import { ChessGame } from "./src/chess";

const game = new ChessGame();
const result = game.playMove("e2e4");
const state = game.snapshot();
const enginePosition = game.getEnginePosition();
```
