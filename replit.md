# KASCORE Soccer Academy

A complete Android app for KASCORE Soccer Academy — manage players, attendance, fees, coaches, and expenses with local storage.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Mobile: Expo (React Native) with AsyncStorage

## Where things live

- `artifacts/kascore/` — Expo mobile app
- `artifacts/kascore/app/` — Expo Router screens
- `artifacts/kascore/context/` — AuthContext, AppContext (data management)
- `artifacts/kascore/components/` — Reusable UI components
- `artifacts/kascore/types/index.ts` — Shared TypeScript types
- `artifacts/kascore/constants/colors.ts` — Green/black football theme

## Architecture decisions

- All data stored locally via `@react-native-async-storage/async-storage` — no backend required
- Admin auth hardcoded: `admin` / `kascore123` — persisted to AsyncStorage
- Charts built from scratch using React Native Views (no third-party chart libs needed)
- UUID generation uses `Date.now() + Math.random()` pattern (no uuid package — crashes on Android)
- Dark theme enforced in both light/dark keys of colors.ts

## Product

- Admin login screen
- Dashboard with 8 stat cards (players, attendance, fees, expenses, net income)
- Player Management: photo, name, DOB, age, parent, phone, address, batch, jersey
- Daily Attendance: date navigation, tap-to-toggle present/absent per player
- Fee Collection: monthly filter, record payments, payment history per player
- Coaches Management: add/edit/delete with specialization and salary
- Expenses Management: categorized expenses with edit support
- Reports: 5 bar charts (monthly fees, expenses, net income, category breakdown, attendance rate)
- 6-tab bottom navigation

## User preferences

- Green and black football theme
- Local SQLite-style storage (implemented with AsyncStorage)
- No Firebase, no internet required

## Gotchas

- Do not use `uuid` package — crashes on Android/iOS
- `expo-image-picker` requires `expo-image-picker` plugin in `app.json`
- App forces dark mode via `userInterfaceStyle: "dark"` in app.json

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
