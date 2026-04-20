# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### HASIB CODEX & MEHEDI CODEX TCP Panel (`artifacts/tcp-panel`)
- **Frontend**: React + Vite, premium red glowing dark UI
- **Backend**: Python Flask API (`artifacts/tcp-panel/tcp-backend/flask_server.py`)
- **Preview path**: `/`
- **Ports**: Frontend 25091, Flask API 5001

#### Features
- Super Admin login: admin123@gmail.com / 8gcmic44
- User signup + login
- TCP runner: user inputs Guest UID + Password → writes bot.txt → runs main.py
- Real-time console output (live polling)
- Admin panel: user management (view/delete users)
- bot.txt format: `uid={uid}\npassword={password}`

#### TCP Base Files
- Located at `artifacts/tcp-panel/tcp-backend/`
- Includes: main.py, Pb2/, xC4.py, xHeaders.py, xKEys.py, requirements.txt, etc.
- Flask server auto-installs requirements.txt when starting

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
