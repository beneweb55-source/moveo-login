# Cloudflare Workers migration

Moveo is prepared to deploy on **Cloudflare Workers with the OpenNext Cloudflare adapter**. This is the supported Next.js path; it is not a static export and retains Route Handlers/SSR. Do not deploy this app with the archived `@cloudflare/next-on-pages` adapter or as Pages static assets.

## Local validation

```bash
cp .env.example .env.local   # fill existing local secrets; never commit it
npx wrangler login
npm run preview              # builds the OpenNext Worker and runs it in workerd
```

`npm run build` remains the standard Next.js production build. The Cloudflare scripts are `preview`, `deploy`, `upload` and `cf-typegen`.

## First Cloudflare deployment

1. In Cloudflare, create a Workers project named `moveo-login` connected to this GitHub repository and select the intended production branch. Or deploy from a developer machine using `npm run deploy` after `wrangler login`.
2. Set production secrets in the Cloudflare Worker settings (or `npx wrangler secret put KEY`). Required runtime settings are the same application settings already in `.env.example`: `DATABASE_URL`, `SCRAPER_DATABASE_URL` if film requests need the scraper DB, `JWT_SECRET`, `TMDB_API_KEY` or `NEXT_PUBLIC_TMDB_API_KEY`, and service secrets such as `RESEND_API_KEY`, `GOOGLE_CLIENT_SECRET`, Gemini keys and webhook URLs as used by enabled routes. Never put secret values in `wrangler.jsonc`, source control or chat.
3. **PostgreSQL:** preferred path is Cloudflare Hyperdrive. Create a Hyperdrive configuration and add its ID as a binding named `HYPERDRIVE`; if the scraper database is separate, add `SCRAPER_HYPERDRIVE`. `lib/db.ts` resolves those bindings per request and uses short-lived `pg` pools, leaving cross-request connection pooling to Hyperdrive. The existing `DATABASE_URL` / `SCRAPER_DATABASE_URL` variables remain the local Node fallback. Do not create a module-global pg connection pool on Workers.
4. If Hyperdrive is not used, provide the database connection strings as Worker secrets and verify that the database provider permits Cloudflare egress/TLS. This fallback has not been validated against Moveo's production database; Hyperdrive is recommended.
5. Set `APP_URL`, `NEXTAUTH_URL` and `AUTH_URL` to the final HTTPS custom domain (the latter two are compatibility environment variables still read by current handlers). Update the Google OAuth authorized redirect URI to `https://<domain>/api/auth/google/callback`, and any Resend links/allowlists. Configure the custom domain and DNS in Cloudflare.
6. Add/confirm Worker secrets in both preview/staging and production environments. Bindings/secrets are not copied from Vercel automatically. Keep Vercel deployed until Cloudflare smoke tests pass; then switch DNS and disable the old deployment deliberately.
7. Run production smoke checks: `/`, `/turkiye`, login/register/logout, Google OAuth, TMDB search, a detail page/player, favorites/lists, watch-history APIs, password reset email and admin routes. Confirm database reads/writes survive consecutive Worker requests. Check Worker logs for unsupported runtime modules, outbound DB connectivity, CORS, cookie `Secure` behavior, and request limits.

## Validation performed in this workspace

- `npx tsc --noEmit`, targeted ESLint and `git diff --check`: passed.
- `npm test`: 705 passed, 0 failed.
- OpenNext build succeeded on Next.js 15.5.29 / adapter 1.20.20 and generated `.open-next/worker.js`.
- Wrangler `deploy --dry-run` succeeded and showed a 1,765.79 KiB gzip Worker bundle.
- Local workerd preview returned HTTP 200 for `/` and `/turkiye`; unauthenticated `/api/auth/me` returned the expected 401. This does not validate authenticated DB routes or production secrets.
- Cloudflare deploy, Hyperdrive, real database writes, email, OAuth, DNS and domain cutover were not performed.

## Runtime caveats

- The app uses PostgreSQL through `pg`, Node crypto/bcrypt, middleware, a self-request in the auth middleware, external mail/OAuth/API services and background-ish DB code. OpenNext runs the Node.js runtime compatibility layer on Workers. The `preview` command is required before production; a successful `next build` alone does not validate the Workers runtime.
- `HYPERDRIVE` is optional in the committed config because its resource ID is account-specific. Add actual binding IDs in the Cloudflare dashboard/Wrangler config—never use a fabricated ID.
- `NEXT_PUBLIC_*` values are build-time client values; configure them in the build environment. Server-only keys should remain Worker secrets.
- Cloudflare Workers limits (compressed worker size, CPU, request duration, subrequests) and third-party service/network rules still apply. Local Wrangler dry-run reported 9,361.84 KiB total / 1,765.79 KiB gzip with the current bundle, below the published 3 MiB free-plan compressed-size limit at the time of this check; re-check after every deployment and against current account limits. This dry-run does not validate database or third-party runtime connectivity.
- No Cloudflare account login, domain, database binding ID, secrets or DNS change was available in this workspace. This is a code/configuration migration scaffold; it has **not** switched production traffic or deployed a Worker.

## References

- OpenNext Cloudflare adapter setup: https://opennext.js.org/cloudflare/get-started
- OpenNext bindings: https://opennext.js.org/cloudflare/bindings
- Cloudflare Hyperdrive: https://developers.cloudflare.com/hyperdrive/get-started/
