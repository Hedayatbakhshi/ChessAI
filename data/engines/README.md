# محل باینری قابل حمل Stockfish

در حال حاضر موتور از طریق `$PREFIX/bin/stockfish` استفاده میشود:

```
/data/data/com.termux/files/usr/bin/stockfish
```

برای ساخت نسخه کاملاً قابل حمل پروژه، میتوان باینری را در همین پوشه کپی کرد:

```bash
cp "$PREFIX/bin/stockfish" ~/ChessAI/data/engines/stockfish
chmod +x ~/ChessAI/data/engines/stockfish
```

در این صورت `findEngine()` بهطور خودکار نسخه vendored را ترجیح میدهد.
هیچ کپی در حال حاضر انجام نشده است. باینری حدود ۹۷MB فضا میگیرد.

اگر Stockfish شبکه NNUE جداگانه ای را گزارش کند، فایل `.nnue` را هم در کنار باینری قرار دهید و گزینه `EvalFile` را تنظیم کنید. در نسخه نصبشده ۱۹، چنین فایلی جداگانه ای نیاز نشد.
