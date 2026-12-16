Rookhouse 4.2: Fix Vercel Rollup build error

Your main.js imports reviewMove from src/engine.js, but the previous version
of engine.js does not export that function.

Replace your existing GitHub file src/engine.js with the included src/engine.js.
Commit directly to main. Vercel should start a new deployment automatically.
No other source files, chess artwork, or database settings need to change.

A build can still fail for a separate reason; if so, inspect the first
red error line in Vercel's Build Logs.
