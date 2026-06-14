# Room Booking — Frontend

Single-page web app for the [Room Booking API](../room-booking): manage the
location hierarchy (**Building › Floor › Room**), departments, users, and create
/ cancel room bookings with the API's rule enforcement surfaced in the UI.

Built with **React 18 · Vite · TypeScript · Tailwind CSS · TanStack Query · React Router · Axios**.

## Features

- **JWT auth** — login, token persisted in `localStorage`, auto-logout on `401`.
- **Role-based UI** — navigation and routes gated by role (`ADMIN` / `MANAGER` / `MEMBER`):
  | Area | ADMIN | MANAGER | MEMBER |
  | ---- | :---: | :-----: | :----: |
  | Bookings | ✅ | ✅ | ✅ |
  | Locations | ✅ | ✅ | — |
  | Departments | ✅ | ✅ | — |
  | Users | ✅ | — | — |
- **Dashboard** — summary stats + recent bookings.
- **Bookings** — filterable, paginated list; create (room picker, attendees,
  time window) and cancel. Business-rule errors (capacity, operating hours,
  department, overlap) are shown as toasts.
- **Locations** — interactive tree with inline add-child / edit / delete,
  capacity, operating hours, open-days multi-select and department ownership.
- **Departments & Users** — full CRUD with modal forms.
- **Bilingual (vi / en)** — lightweight built-in i18n with a header language
  switcher; choice persisted in `localStorage`, dates & weekday labels localised.

## Getting started

### Prerequisites
- Node.js 20+
- The Room Booking API running (default `http://localhost:3000`). Seed it
  (`npm run seed` in the backend) to get the sample admin: `admin@acme.com` /
  `Password123`.

### Install & run
```bash
npm install
cp .env.example .env   # default VITE_API_BASE_URL=/api works with the dev proxy
npm run dev            # http://localhost:5173
```

In development, Vite proxies `/api` → `http://localhost:3000` (see
[`vite.config.ts`](vite.config.ts)), so there are no CORS issues.

### Build
```bash
npm run build     # type-check + production bundle in dist/
npm run preview   # serve the built bundle
```

## Configuration

| Variable | Default | Description |
| -------- | ------- | ----------- |
| `VITE_API_BASE_URL` | `/api` | Base URL of the API. In dev keep `/api` (proxied). In prod set the deployed API origin, e.g. `https://api.example.com/api`. |

The API versions its routes under `/v1`, which the client appends automatically.

## Project structure

```
src/
├── api/            # axios instance, interceptors, typed endpoint wrappers
├── auth/           # AuthContext (login/logout, role checks)
├── components/     # Layout, Modal, Toast, UI primitives, state views
├── hooks/          # TanStack Query hooks + query keys
├── lib/            # date / open-day formatting helpers
├── pages/          # Login, Dashboard, Bookings, Locations, Departments, Users
├── types/          # domain types mirroring the API contracts
├── App.tsx         # routes
└── main.tsx        # providers (QueryClient, Router, Toast, Auth)
```

## Notes
- The API evaluates room **operating hours in UTC**; the booking form sends the
  selected local time converted to a UTC instant. Times shown on rooms are the
  stored `HH:mm` (UTC) values.
- `MEMBER` accounts cannot list locations (API restricts `/locations` to
  ADMIN/MANAGER); the booking form falls back to a manual room-id input in that
  case.
