# Blockers: things only the project owner can provide

## B-1 · Public GitHub repository: RESOLVED

Originally blocked because `gh` was not installed and no GitHub login existed on the machine. I installed the GitHub CLI as a portable binary, and the owner approved GitHub's device login (account `starboyhasan`). The public repo was then created and pushed:

**https://github.com/starboyhasan/ewu-campus-event-management** (public, default branch `main`)

The footer link (`src/lib/env.ts`) and the README now point to it.

## B-2 · Supabase Auth URL configuration: DONE for production (dashboard-only setting)

The Supabase tools I had cannot change Auth settings, so the project owner set them in the dashboard. I verified the result against the live auth server on 2026-12-02:
- The **Site URL** is `https://ewu-campus-event-management.vercel.app`.
- A `redirect_to` on the Vercel domain, including a sub-path such as `/auth/callback`, is honoured.
- An unknown site (`https://evil.example.com/steal`) is not honoured; Supabase falls back to the Site URL.
- `http://localhost:3000/**` is **not** on the list. This is optional and only affects email confirmation or password-reset links when running locally. To add it, go to **Supabase → Authentication → URL Configuration → Redirect URLs** and add `http://localhost:3000/**`.

Email/password sign-in does not depend on redirect URLs, and works on the live site.

## B-3 · Leaked-password protection (security advisor WARN, not an error)

The security advisor reports one **warning**: `auth_leaked_password_protection`. It can only be turned on in the dashboard: **Authentication → Sign In / Providers → Email → "Prevent use of leaked passwords"**. (On some plans this is a Pro feature.) The advisor reports **0 errors**.
