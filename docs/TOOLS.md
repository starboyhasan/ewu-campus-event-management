# Tools and technologies

| Area | Tool | Version / notes |
|---|---|---|
| DBMS | **PostgreSQL** (hosted by **Supabase**) | PostgreSQL 17 · extensions `btree_gist` (exclusion constraint) and `pgcrypto` (password hashing in the seed) |
| Database server-side languages | **SQL** and **PL/pgSQL** | Tables, constraints, triggers, RLS policies, RPC functions, views |
| Authentication | **Supabase Auth** (GoTrue), email and password | `@supabase/ssr` 0.12 for cookie sessions |
| Web framework | **Next.js** (App Router, Turbopack) | 16.4 |
| UI library | **React** | 19.3 |
| Language | **TypeScript** (strict) | 5.x |
| Styling | **Tailwind CSS** | 4.3 |
| Components | **shadcn/ui** (Base UI primitives) and **lucide-react** icons | |
| Charts | **Recharts** | 3.x |
| Forms and validation | **react-hook-form** and **zod** | 7.x / 4.x |
| Toasts | **sonner** | |
| SQL syntax highlighting | **prism-react-renderer** | |
| Testing | **Playwright** (end-to-end) | 1.65 · Chromium |
| Linting and type checks | **ESLint** (`eslint-config-next`) and `tsc --noEmit` | |
| Hosting | **Vercel** (Fluid compute, Node.js runtime) | Production: https://ewu-campus-event-management.vercel.app |
| Version control | **git** | |
| Database tooling | Supabase MCP (migrations, `execute_sql`, security and performance advisors, type generation) | |
| Diagrams | **Mermaid** (`erDiagram`, flowchart) in Markdown · **DBML** for dbdiagram.io · Mermaid CLI for the PNG export | |
| IDE | OpenCode agent with VS Code-compatible tooling | |
| OS | Windows 11 (development) · Linux (Vercel build and runtime) | |
| Runtime | Node.js | 26.x locally, 24.x on Vercel |
