# Enable Google sign-in

Rookhouse uses Google OpenID Connect solely to verify a stable account identity. It stores the Google subject on the existing user record, not Google passwords, access tokens or email addresses. Existing password accounts continue to work. No database schema migration is required.

1. In Google Cloud, configure Google Auth Platform branding, audience and an OAuth web application client. Add rookhouse.win as an authorized domain and complete any required public-app verification and privacy disclosures. For a testing audience, add authorized test users.
2. Add the exact authorized redirect URIs:
   - https://rookhouse.win/api/google
   - https://www.rookhouse.win/api/google (only if serving the app directly on www)
3. In the Rookhouse Vercel project's Production environment variables, set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET from that client. Keep the secret server-side; never add a VITE_ prefix, paste it into chat or commit it.
4. Redeploy. GET /api/google?config=1 should return {"enabled":true}. Before configuring credentials, the UI intentionally shows Google as unavailable and regular logins remain supported.
5. Test an existing account from Settings > Account > Link Google account. Then sign out and use Continue with Google to verify the same username, rating, friends and games. Test a new Google identity and choose either a new username or an existing account (password required).

For local testing only, optionally configure GOOGLE_REDIRECT_URI to the exact localhost callback and register it in the OAuth client. Do not use development credentials in production.
