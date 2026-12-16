# Rookhouse 3.2 — SVG Boards & Pieces

A chess-club web app for Vercel, redesigned with an original, compact dark interface inspired by modern chess dashboards. Screens include Home, Play, Bots, Local Chess, Puzzles, Learn, Friends, Game History, Profile, Settings, Sign In, Sign Up, and Game Review.

## What's new in 3.2

- Official-style piece SVGs from the uploaded `pieces-svg.zip` are used instead of Unicode chess glyphs, on gameplay, puzzles, reviews, previews, and promotion selections.
- The supplied `boards-svg.zip` is integrated as three **8×8 board finishes**: Classic Flat, Vector Grid, and Framed SVG. Choose **Settings → Board & Pieces → SVG Board**. The SVG geometry overlays preserve your existing color palettes.
- Board finish selection persists across page refreshes and is reflected in standard boards, previews, puzzles and mini boards.
- Other board SVG shapes are **not** presented as playable; variant rules have not been implemented. See `ASSET_CREDITS.md` for source attribution.
- No Supabase schema migration is needed.

## What's new in 3.0

- **Game room:** oversized chessboard, side-panel game setup, clock presets, rated toggle, opponent search, game list, player list, move history and result controls.
- **Spring animations:** overshooting page entrances, pressable buttons, smooth chess piece slides (including online moves), dialog bounce, settings-panel transitions, and optional celebration effects.
- **Club homepage:** featured header, quick time controls, mini-board cards, recent games, rating snapshot, and friends.
- **Profile:** overview, Elo, results, game list, stats and friends (all from actual club data).
- **Settings:** twelve board palettes, six visual piece treatments, backgrounds, four presets, coordinates, last move, legal-move highlights, custom motion feel, move sounds and toggles. Preferences are saved on this device.
- **Separate login and signup screens**, a mobile-friendly responsive layout, and a simple original mate-in-one tactical exercise.
- **Challenge clock options:** backend accepts custom 1–60 minute time controls, with 0–30 seconds increment.
- **No database migration.** Existing Supabase games, accounts, ratings and secrets remain compatible.

The design and branding are original Rookhouse work. The supplied screenshots were visual reference only; Chess.com branding, paid content and server infrastructure are not included.

## Update an existing Vercel installation

1. Download and unzip the source.
2. In the existing GitHub repository that Vercel deploys, replace the repository's `src/`, `api/`, `index.html`, `package.json`, `vercel.json`, `README.md` and other project files with the **contents** of the unzipped folder, not a nested extra folder.
3. Commit and push to the `main` branch. Vercel will rebuild automatically.
4. Keep `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as existing server-only Vercel environment variables. **Do not put the service-role key in any frontend file or in GitHub.**
5. Test sign-in, challenge between two different accounts, gameplay, results, friend actions and spectators after deployment.

If your existing deployment already works, you **do not need to rerun schema.sql** or recreate your Supabase project.

## Brand-new installation

- Requires Node 20+.
- `npm install` then `npm run dev` for frontend/local games.
- Vercel: framework Vite, root directory where `package.json` lives, build `npm run build`, output `dist`.
- Create a Supabase project. Run `schema.sql` once in Supabase SQL Editor.
- Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel **server-side** environment settings, then deploy.
- Vite's local development server does not emulate Vercel functions; use `vercel dev` when testing online endpoints locally.

## Supported

- Legal standard chess rules through `chess.js`: castling, en passant, promotion, checks, mates and draws.
- Local two-player matches, three minimax bots, online friend-to-friend challenges, spectators, private username/password accounts and Elo starting at 1200.
- Server-side validation of online moves, server-managed clocks, Elo changes and a lightweight local move-review evaluator.
- Instant visual feedback on selections plus animated moves and board customization.

## Important prototype limitations

- **No public random matchmaking or Chess960/other variants.** Those are not exposed as functional features. Unsupported variants are labeled as upcoming, not playable.
- Games update by polling about every 1.8 seconds, not WebSockets.
- The Supabase backend stores all club state in one row; suitable for a small trusted test club, **not a scalable public chess website**. It needs rate limiting, session expiration, moderation and stronger production security before public launch.
- The evaluation is heuristic and shallow, **not Stockfish or Chess.com's proprietary analysis**. Reviews and "Brilliant candidate" labels are approximate.
- Custom board palette and piece styles are CSS effects, not paid or proprietary artwork from the reference screenshots.
- The daily tactic is a single built-in practice puzzle, not a live daily puzzle feed. The Learn page is a short fundamentals page.
- Frontend route and interaction checks were run using a temporary mock chess data model in Chromium (not included in the project). All shipped JavaScript passed `node --check`. Full dependency installation, production Vercel build and end-to-end live online testing could not be performed in this environment.

This project should be used on networks where playing games is authorized.
