# Rookhouse
Original chess club prototype. Vite, chess.js, Vercel serverless API and Supabase Postgres.

## Local play
Install Node.js 20 or later. Run `npm install` and `npm run dev`. Local chess and bot play do not require a database. Vite's dev server does not implement the online API; use Vercel CLI `vercel dev` to test online locally.

## Deployment
1. Create a Supabase project and run schema.sql in its SQL editor.
2. Import this folder as a Git repository into Vercel, using the Vite preset.
3. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel's server environment settings. Never expose the service role key in browser code or commit it.
4. Deploy. Register separate accounts to test challenges and spectating. Use the app only on networks where it is permitted.

## Features
- Legal chess moves, promotion, castling, en passant, checkmate and draws via chess.js.
- Local play and three minimax bot levels.
- Online accounts, friend list, challenges, rated or casual games, clock settings, spectators and game history.
- Elo starts at 1200, K=32. Server validates moves and uses optimistic database version checks to avoid duplicate concurrent updates.
- Four board themes, flip board, move review and heuristic move labels including Brilliant candidate, Best, Good, Inaccuracy, Mistake, Blunder.

## Prototype limitations
Online updates poll every 1.8 seconds. A single database row stores all club state; this is intended for a small trusted test group, not public production. Passwords use salted scrypt but accounts need rate limiting, session expiration, moderation, privacy controls, recovery and abuse protection before a public release. All registered users can access game records through the API. No automated matchmaking or anti-cheat. Local clocks begin after the first move. The analysis engine is shallow and does not reproduce Chess.com classifications. Hard bots and long reviews may briefly block the UI. No external service or browser integration test was performed; dependencies were not available in the offline environment. JavaScript syntax was checked. Deployment is not performed automatically.

## Version 2.0 frontend update
Separate hash-routed screens (overview, login, registration, online, bots, local, current game, review, friends, history, profile, settings) work with the existing Vercel static hosting configuration. Replace the repository files and deploy. Keep existing environment variables and Supabase data. Existing installations do not need to run schema.sql again. The original backend and analysis engine are unchanged. The graph uses the existing lightweight position evaluator. Motion can be disabled in Settings. Online games remain challenge-based; no automatic matchmaking is added.
