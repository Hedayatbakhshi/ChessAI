# Chess AI Analyzer

**Analyse et jeu d'échecs hors ligne, propulsés par un vrai moteur Stockfish local.**

`Bun 1.4.5` · `Stockfish 19` · `chess.js 1.4.0` · `Preact` · `MIT`

Pas d'API cloud, ni de compte, ni de CDN, ni de polices distantes, ni de moteur simulé. Chaque évaluation provient d'un processus Stockfish sur votre propre machine via UCI ; les règles des échecs proviennent de `chess.js`. L'interface est une PWA locale qui fonctionne dans un navigateur, dans Termux ou dans un WebView Android.

![Chess AI Analyzer — live MultiPV analysis with board arrows](../screenshots/desktop-analysis.png)

🌐 **Read in another language:** [فارسی](./README.fa.md) · [English](../README.md) · [العربية](./README.ar.md) · [বাংলা](./README.bn.md) · [Deutsch](./README.de.md) · [Español](./README.es.md) · [Français](./README.fr.md) · [हिन्दी](./README.hi.md) · [Bahasa Indonesia](./README.id.md) · [Italiano](./README.it.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [Nederlands](./README.nl.md) · [Polski](./README.pl.md) · [Português](./README.pt.md) · [Русский](./README.ru.md) · [ไทย](./README.th.md) · [Türkçe](./README.tr.md) · [Українська](./README.uk.md) · [Tiếng Việt](./README.vi.md) · [简体中文](./README.zh-CN.md) · [繁體中文](./README.zh-TW.md)

## Pourquoi vous allez l'aimer

- **Un vrai moteur, une vraie profondeur.** Analyse MultiPV en direct (les 3 meilleures lignes), barre d'évaluation, flèches colorées pour les meilleurs coups, aperçus PV, profondeur/score/temps et recherches annulables via une unique file d'attente du moteur sérialisée.
- **Jouez à votre façon.** Humain contre humain ou humain contre moteur, couleurs et niveaux de force sélectionnables, vraies horloges d'échecs avec incrément, annulation et redémarrage.
- **Revisez chaque coup.** L'analyse complète de la partie classe chaque coup (meilleur, excellent, bon, imprécision, erreur, gaffe, victoire manquée, brillant), affiche la précision des deux camps et la compare avec le meilleur coup de Stockfish.
- **Vos parties restent les vôtres.** Enregistrez, renommez, rejouez, reprenez et exportez les parties en PGN. L'analyse est mise en cache par partie et invalidée lorsque la partie ou les paramètres du moteur changent.
- **Conçu pour les petits écrans.** Interface persane RTL et anglaise LTR, thèmes de plateau en bois, 12 pièces SVG générées localement, espace de travail à onglets, saisie tactile/glisser-déposer et une PWA installable hors ligne.

| Ordinateur | Mobile |
| --- | --- |
| ![Analysis workspace on desktop](../screenshots/desktop-analysis.png) | ![Analysis board on mobile](../screenshots/mobile-analysis.png) |

## Démarrage rapide

Vous avez besoin de [Bun](https://bun.sh) et d'un binaire Stockfish. Docker n'est pas nécessaire.

```bash
bun install
CHESSAI_ENGINE_PATH="$PWD/.tools/engine/stockfish" bun run start
```

Ouvrez <http://127.0.0.1:8787> dans votre navigateur. Le serveur n'écoute que sur `127.0.0.1` par défaut (`HOST` et `PORT` peuvent le modifier).

Sur Android/Termux :

```bash
pkg install bun stockfish
cd ~/ChessAI
bun run start
```

Ouvrez ensuite `http://127.0.0.1:8787` dans Chrome et utilisez **Ajouter à l'écran d'accueil** pour installer la PWA.

Commandes utiles :

```bash
bun run env              # platform, Bun version, engine path, UCI handshake
bun run verify-engine    # live UCI checks against Stockfish
bun run build:web        # rebuild the UI bundle only
bun test                 # full test suite
bun run generate:icons   # regenerate PWA icons
bun run generate:skins   # regenerate board skins
```

### Détection du moteur

`CHESSAI_ENGINE_PATH` → `~/ChessAI/data/engines/stockfish` → `$PREFIX/bin/stockfish` → Termux system path → `/usr/bin/stockfish` → `/usr/local/bin/stockfish` → `PATH`.
La détection ne fait jamais appel à `which` via le shell. Le binaire Stockfish publié intègre son réseau NNUE, aucun fichier `.nnue` distinct n'est donc nécessaire.

## Comment ça s'assemble

```
Browser / WebView ──HTTP──▶ Bun server (127.0.0.1:8787) ──stdin/stdout──▶ Stockfish
   PWA, RTL/LTR UI          /api/* + static files             UCI, one process,
   bundled app.js           serialised analysis queue         MultiPV search
```

Deux petites coutures gardent la logique testée indépendante de son hôte :

- `src/client/api.ts` est le seul module qui appelle `/api/*` ; il peut être remplacé par IPC Tauri.
- `EngineTransport` est basé sur les lignes, donc un processus local, un pont JNI ou un worker wasm peuvent tous piloter `UciEngine`.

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

## API HTTP

| Endpoint | Rôle |
| --- | --- |
| `GET /api/status` | chemin du moteur, version et état de la connexion |
| `POST /api/analyze` / `POST /api/stop` | analyse MultiPV en direct / annulation |
| `POST /api/game-analysis/start` `status` `stop` | tâche de révision complète de la partie |
| `GET /api/games` `POST` | lister / enregistrer les parties |
| `GET|PUT|PATCH|DELETE /api/games/:id` | charger / mettre à jour / renommer / supprimer |
| `GET /api/games/:id/pgn` | exporter au format PGN |
| `GET /api/games/:id/analysis` | révision en cache |
| `POST /api/pgn/import` | valider et importer un PGN |
| `/api/play/*` | mode de jeu contre le moteur |
| `/api/wake-lock/*` | verrou de réveil Termux facultatif |

Les entrées UCI sont validées côté serveur (positions FEN uniquement, champs bornés et liste blanche de commandes) ; une entrée invalide renvoie 422. Essayez `curl -sS http://127.0.0.1:8787/api/status`.

## État des plateformes

| Cible | État |
| --- | --- |
| Browser / PWA (Bun server) | Fonctionne ; installable, coquille hors ligne, moteur en direct via localhost |
| Termux / Android WebView | Fonctionne ; le verrou de réveil est facultatif |
| Tauri 2 desktop | Le backend compile et ses commandes sont testées ; un parcours complet de bout en bout sur bureau n'est pas encore vérifié |
| Standalone APK | En cours ; voir [docs/ANDROID.md](../docs/ANDROID.md) |

## Documentation

- [Architecture](../docs/ARCHITECTURE.md)
- [Frontend migration notes](../docs/FRONTEND-MIGRATION.md)
- [Android build notes](../docs/ANDROID.md)
- [Classification rules](../src/classification/README.md)
- [Storage format](../src/storage/README.md)
- [Server internals](../src/server/README.md)

## Limites connues

- La révision d'une partie non enregistrée ne vit que dans la mémoire.
- Les parties enregistrées ne sont pas écrasées sur place ; les modifications de la révision restent en mémoire jusqu'à l'enregistrement.
- Le sidecar Windows n'est pas encore empaqueté ; la PWA est la voie d'installation prise en charge.
- L'application de bureau n'a pas été testée de bout en bout ; les captures d'écran ci-dessus montrent l'interface du navigateur/PWA.

## Licence

MIT — voir [LICENSE](../LICENSE).
