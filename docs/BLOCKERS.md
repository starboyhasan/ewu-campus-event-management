# Blockers: things only the project owner can provide

## B-1 · Public GitHub repository (needs GitHub authentication)

The GitHub CLI (`gh`) is **not installed**. No GitHub credentials are available on this machine: there is no `GITHUB_TOKEN`/`GH_TOKEN`, no SSH key, and the Git Credential Manager has no stored login. The brief says to push "if `gh` is authenticated", so the push was skipped. Everything is committed locally on branch `main`.

To publish, pick one option.

Option A, using the GitHub CLI:

```powershell
winget install GitHub.cli
gh auth login
cd ewu-campus-event-management
gh repo create ewu-campus-event-management --public --source . --push
```

Option B, using the website: create an empty **public** repo named `ewu-campus-event-management` on github.com, then run:

```powershell
git remote add origin https://github.com/<your-username>/ewu-campus-event-management.git
git push -u origin main
```

After pushing, update the GitHub link in these two places, then commit and redeploy (`vercel deploy --prod`):
- `src/lib/env.ts`: the `githubUrl` value, which is the footer link
- `README.md`: the badge or link

## B-2 · Supabase Auth URL configuration (dashboard only)

The Supabase MCP tools cannot change Auth settings. Email/password sign-in does not depend on redirect URLs, and the app works today: all three roles were tested on the live URL. For completeness, set these in **Supabase → Authentication → URL Configuration**:
- **Site URL:** `https://ewu-campus-event-management.vercel.app`
- **Redirect URLs:** `https://ewu-campus-event-management.vercel.app/**`, `http://localhost:3000/**`

## B-3 · Leaked-password protection (security advisor WARN, not an error)

The security advisor reports one **warning**: `auth_leaked_password_protection`. It can only be turned on in the dashboard: **Authentication → Sign In / Providers → Email → "Prevent use of leaked passwords"**. (On some plans this is a Pro feature.) The advisor reports **0 errors**.
