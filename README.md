# TransitOps

Fleet management system built for the Odoo Hackathon 2026. Tracks vehicles, drivers, trips, maintenance, and expenses — all in one place.

---

## What it does

You register vehicles and drivers. You create trips, assign a vehicle + driver to it, dispatch it, and when it's done you mark it complete. Along the way you log fuel fills and other expenses. The system keeps a running tally of what each vehicle is actually costing you vs the revenue it's generating, and shows you ROI per vehicle.

There's also a maintenance workflow — open a ticket, vehicle gets pulled from the dispatch pool automatically, close the ticket, vehicle comes back available.

Four roles: fleet manager, driver, safety officer, financial analyst. Each sees a different dashboard view.

---

## Stack

**Frontend** — React 19 + Vite, TypeScript, Tailwind v4, TanStack Query, React Hook Form

**Backend** — Express + TypeScript, Prisma ORM, PostgreSQL (hosted on Neon)

**Shared** — Zod schemas in a local `shared/` workspace package so validation logic runs on both client and server

---

## Running locally

You'll need Node 20+ and a PostgreSQL database. We use Neon but any Postgres URL works.

```bash
# clone and install everything
git clone https://github.com/RishabhGarg1808/TransitOps-Odoo-2026.git
cd TransitOps-Odoo-2026
npm install
```

Set up the server env:

```bash
cp server/.env.example server/.env
# fill in DATABASE_URL, JWT_SECRET, PORT (default 4000)
```

Then:

```bash
# push schema to your database
cd server && npx prisma migrate deploy

# optional: seed some starter data
npx ts-node prisma/seed.ts

# back to root, start everything
cd ..
npm run dev:server   # terminal 1
npm run dev:client   # terminal 2
```

Client runs on `http://localhost:5173`, server on `http://localhost:4000`.

---

## Folder structure

```
/
├── client/          # React frontend
│   └── src/
│       ├── pages/   # one file per page
│       ├── components/
│       ├── api/     # fetch wrappers
│       ├── hooks/
│       └── lib/     # utilities (PDF export etc.)
├── server/
│   └── src/
│       ├── modules/ # auth, vehicles, drivers, trips, maintenance, reports, fuel-expense, documents
│       ├── middleware/
│       └── lib/
├── shared/          # Zod schemas shared between client and server
└── prisma/
    └── schema.prisma
```

---

## Business rules (enforced server-side)

- Vehicle registration number is unique
- Retired or In Shop vehicles don't show up in trip dispatch
- Drivers with expired licenses or a Suspended status can't be assigned
- Cargo weight is validated against the vehicle's max load capacity (via shared Zod schema)
- Dispatching a trip flips both vehicle and driver to `OnTrip` in a single transaction
- Completing a trip flips them both back to `Available` and updates the odometer
- Cancelling a dispatched trip also restores both
- Opening a maintenance log flips the vehicle to `InShop`; closing it restores to `Available` (unless the vehicle was retired)

---

## Reports

The reports page calculates per vehicle:

- **Fuel efficiency** — total distance ÷ total liters
- **Fleet utilization** — % of non-retired vehicles currently on a trip
- **Operational cost** — fuel + maintenance + other expenses
- **ROI** — (revenue − total cost) ÷ acquisition cost

Exports to CSV (live data) or PDF (jsPDF, includes KPI summary and color-coded table).

---

## Default roles

When you seed the database you get test accounts for all four roles. Check `prisma/seed.ts` for the credentials. Passwords are bcrypt-hashed.

---

## Notes

- The database points to a shared Neon instance — don't run `prisma migrate dev` against it, use `migrate deploy` only
- Dark mode is on by default if your OS is set to dark; toggle is in the top-right corner
- The "Send Reminder" button on driver profiles is wired up but doesn't actually send email (no SMTP configured)
