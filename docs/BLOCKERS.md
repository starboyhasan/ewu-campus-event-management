# Blockers: things only the project owner can provide

## B-1 · Public GitHub repository: RESOLVED

Originally blocked because `gh` was not installed and no GitHub login existed on the machine. I installed the GitHub CLI as a portable binary, and the owner approved GitHub's device login (account `starboyhasan`). The public repo was then created and pushed:

**https://github.com/starboyhasan/ewu-campus-event-management** (public, default branch `main`)

The footer link (`src/lib/env.ts`) and the README now point to it.

## B-2 · Supabase Auth URL configuration (dashboard only)

The Supabase MCP tools cannot change Auth settings. Email/password sign-in does not depend on redirect URLs, and the app works today: all three roles were tested on the live URL. For completeness, set these in **Supabase → Authentication → URL Configuration**:
- **Site URL:** `https://ewu-campus-event-management.vercel.app`
- **Redirect URLs:** `https://ewu-campus-event-management.vercel.app/**`, `http://localhost:3000/**`

## B-3 · Leaked-password protection (security advisor WARN, not an error)

The security advisor reports one **warning**: `auth_leaked_password_protection`. It can only be turned on in the dashboard: **Authentication → Sign In / Providers → Email → "Prevent use of leaked passwords"**. (On some plans this is a Pro feature.) The advisor reports **0 errors**.
