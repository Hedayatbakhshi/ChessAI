# Chess AI Analyzer

**Gerçek bir yerel Stockfish motoruyla desteklenen çevrimdışı satranç analizi ve oyunu.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Bulut API'si yok, hesap yok, CDN yok, uzak yazı tipi yok ve simüle edilmiş motor
yok. Her değerlendirme, kendi makinenizde UCI üzerinden çalışan bir Stockfish
sürecinden gelir; satranç kuralları `chess.js` kaynaklıdır. Arayüz, bir
tarayıcıda, Termux'ta veya bir Android WebView'de çalışan yerel bir PWA'dır.

![Chess AI Analyzer — tahta oklarıyla canlı MultiPV analizi](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](../README.md) · [English](./README.en.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Beğenmenizin nedenleri

- **Gerçek motor, gerçek derinlik.** Canlı MultiPV analizi (en iyi 3 hat),
  değerlendirme çubuğu, renkli en iyi hamle okları, PV önizlemeleri,
  derinlik/skor/süre ve tek bir serileştirilmiş motor kuyruğu üzerinden
  iptal edilebilir aramalar.
- **Oyunu istediğiniz gibi oynayın.** İnsan vs insan veya insan vs motor,
  seçilebilir renkler ve güç seviyeleri, artışlı gerçek satranç saatleri,
  geri alma ve yeniden başlatma.
- **Her hamleyi gözden geçirin.** Tüm oyun analizi her hamleyi sınıflandırır
  (en iyi, mükemmel, iyi, isabetsizlik, hata, gaf, kaçırılan zafer, dahiyane),
  iki taraf için doğruluk gösterir ve Stockfish'ın en iyi hamlesiyle
  karşılaştırır.
- **Oyunlarınız sizde kalır.** Oyunları kaydedin, yeniden adlandırın, tekrar
  oynayın, kaldığınız yerden devam edin ve PGN olarak dışa aktarın. Analiz oyun
  başına önbelleğe alınır ve oyun veya motor ayarları değiştiğinde geçersiz
  kılınır.
- **Küçük ekranlar için yapıldı.** RTL Farsça ve LTR İngilizce arayüz, ahşap
  tahta temaları, yerel olarak üretilen 12 SVG taş, sekmeli çalışma alanı,
  dokunma/sürükleme girişi ve kurulabilir çevrimdışı PWA.

| Masaüstü | Mobil |
| --- | --- |
| ![Masaüstünde analiz çalışma alanı](../screenshots/desktop-analysis.png) | ![Mobilde analiz tahtası](../screenshots/mobile-analysis.png) |

## Hızlı başlangıç

[Bun](https://bun.sh) ve bir Stockfish çalıştırılabilir dosyasına ihtiyacınız
var. Docker gerekli değildir.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Tarayıcınızda <http://127.0.0.1:8787> adresini açın. Sunucu varsayılan olarak
yalnızca `127.0.0.1` adresine bağlanır (`HOST` ve `PORT` bunu geçersiz
kılabilir).

Android/Termux'ta:

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Ardından Chrome'da `http://127.0.0.1:8787` adresini açın ve PWA'yı kurmak için
**Ana ekrana ekle**'yi kullanın.

Kullanışlı komutlar:

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Motor keşfi

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish`
→ Termux sistem yolu → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
Algılama, `which` komutunu asla kabuk üzerinden çalıştırmaz. Yayınlanan
Stockfish çalıştırılabilir dosyası NNUE ağını içerdiğinden ayrı bir `.nnue`
dosyası gerekmez.

## Parçalar nasıl bir araya geliyor

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

İki küçük eklem, test edilmiş mantığı barındığı ortamdan bağımsız tutar:

- `src/client/api.ts`, `/api/*` çağrısını yapan tek modüldür; Tauri IPC ile
  değiştirilebilir.
- `EngineTransport` satır tabanlıdır, bu nedenle yerel bir süreç, bir JNI
  köprüsü veya bir wasm worker'ı `UciEngine`'i çalıştırabilir.

```
src/
  chess/          rules wrapper, FEN/SAN/PGN, snapshots
  engine/         UciEngine, UCI parser, transport, engine discovery
  classification/ centipawn loss, move quality, accuracy, caches
  server/         HTTP routes, analysis/game-analysis/play services
  storage/        atomic JSON stores and Tauri adapters
  shared/         pure logic: clocks, orientation, strength, validation
  client/         API facade and Tauri bridge
web/              index.html, styles.css, app.ts → app.js, service worker
scripts/          build, env check, engine verification, asset generators
src-tauri/        Tauri 2 back end (engine commands, app-private storage)
tests/            unit and integration tests
data/             runtime games and analyses (gitignored)
```

## HTTP API

| Uç nokta | Amaç |
| --- | --- |
| `GET /api/status` | motor yolu, sürüm ve bağlantı durumu |
| `POST /api/analyze` / `POST /api/stop` | canlı MultiPV analizi / iptal |
| `POST /api/game-analysis/start` `status` `stop` | tüm oyun inceleme işi |
| `GET /api/games` `POST` | oyunları listele / kaydet |
| `GET|PUT|PATCH|DELETE /api/games/:id` | yükle / güncelle / yeniden adlandır / sil |
| `GET /api/games/:id/pgn` | PGN dışa aktar |
| `GET /api/games/:id/analysis` | önbelleğe alınmış inceleme |
| `POST /api/pgn/import` | PGN'i doğrula ve içe aktar |
| `/api/play/*` | motorla oyun modu |
| `/api/wake-lock/*` | isteğe bağlı Termux uyku kilidi |

UCI girdisi sunucu tarafında doğrulanır (yalnızca FEN konumları, sınırlı alanlar
ve bir komut beyaz listesi); geçersiz girdi 422 döndürür. `curl -sS http://127.0.0.1:8787/api/status`
komutunu deneyin.

## Platform durumu

| Hedef | Durum |
| --- | --- |
| Tarayıcı / PWA (Bun sunucusu) | Çalışıyor; kurulabilir, çevrimdışı kabuk, localhost üzerinden canlı motor |
| Termux / Android WebView | Çalışıyor; uyku kilidi isteğe bağlı |
| Tauri 2 masaüstü | Arka uç derleniyor ve komutları test edildi; masaüstünde tam uçtan uca çalışma henüz doğrulanmadı |
| Standalone APK | Devam ediyor; bkz. [docs/ANDROID.md](../docs/ANDROID.md) |

## Belgeler

- [Mimari](../docs/ARCHITECTURE.md)
- [Ön yüz geçiş notları](../docs/FRONTEND-MIGRATION.md)
- [Android derleme notları](../docs/ANDROID.md)
- [Sınıflandırma kuralları](../src/classification/README.md)
- [Depolama biçimi](../src/storage/README.md)
- [Sunucu iç yapısı](../src/server/README.md)

## Bilinen sınırlamalar

- Kaydedilmemiş bir oyunun incelenmesi yalnızca bellekte tutulur.
- Kaydedilmiş oyunlar yerinde üzerine yazılmaz; inceleme düzenlemeleri
  kaydedilene kadar bellekte kalır.
- Windows yardımcı uygulaması henüz paketlenmedi; desteklenen kurulum yolu
  PWA'dır.
- Masaüstü uygulaması uçtan uca test edilmedi; yukarıdaki arayüz ekran
  görüntüleri tarayıcı/PWA arayüzünü göstermektedir.

## Lisans

MIT — bkz. [LICENSE](../LICENSE).
