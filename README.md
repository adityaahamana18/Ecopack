# EcoPack — Sustainable Packaging. Smarter Business.

B2B sustainable paper-based food packaging marketplace built for the **SIP 2026 Startup-in-a-Box** capstone project.

EcoPack sources paper-based food packaging products from manufacturers and supplies them to local Indian food businesses including college canteens, cafes, restaurants, bakeries, food startups, and cloud kitchens.

## Tech Stack

- **Frontend:** React.js, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express.js, REST API
- **Database:** Local SQLite using Node.js `node:sqlite`; persistent file at `backend/data/ecopack.sqlite`
- **Auth:** JWT, bcryptjs, Role-Based Access Control (`customer`, `admin`)
- **AI:** Optional Groq API (server-side and catalogue-grounded; requires internet only when configured and called)
- **Deployment:** Vercel (frontend), Render (backend)

## Folder Structure

```text
EcoPack/
├── backend/
│   ├── src/
│   │   ├── config/        # Database connection & environment config
│   │   ├── controllers/   # Express route handlers
│   │   ├── middleware/    # Auth, RBAC, and centralized error handling
│   │   ├── models/        # Local SQLite models and persistence adapter
│   │   ├── routes/        # REST API route definitions
│   │   ├── seeds/         # Demonstration product & admin seeders
│   │   ├── services/      # Business logic & Groq AI Packaging Assistant service
│   │   └── utils/         # Shared helpers & validators
│   ├── test/              # Backend tests
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── public/
    ├── src/
    │   ├── assets/        # Static assets
    │   ├── components/    # Reusable UI, layout, and product components
    │   ├── context/       # Auth & Cart React contexts
    │   ├── pages/         # Customer, Auth, and Admin pages
    │   └── services/      # Axios API client & endpoint modules
    └── .env.example
```

## Implementation Phases

1. **Phase 1:** Project inspection and folder structure *(Completed)*
2. **Phase 2:** Backend setup, Express server, and local SQLite connection *(Completed)*
3. **Phase 3:** Authentication and role-based authorization *(Completed)*
4. **Phase 4:** Product catalogue APIs and sample product seeding *(Completed)*
5. **Phase 5:** Premium frontend design and customer website *(Completed)*
6. **Phase 6:** Product catalogue and product details *(Completed)*
7. **Phase 7:** Cart and checkout *(Completed)*
8. **Phase 8:** Order management and quotations *(Completed)*
9. **Phase 9:** Groq-powered AI Packaging Assistant *(Completed)*
10. **Phase 10:** Custom branding module *(Completed)*
11. **Phase 11:** Admin dashboard and analytics *(Completed)*
12. **Phase 12:** Testing, bug fixing, and deployment preparation *(Completed; live integrations require deployment credentials)*

## Backend Development

Use Node.js 22.13 or newer. No database server or internet connection is needed. From the `backend/` directory, copy `.env.example` to `.env` and replace the example `JWT_SECRET` with a unique random secret of at least 32 characters. `DATABASE_PATH` defaults to `./data/ecopack.sqlite`; the directory and database file are created automatically.

```bash
npm install --offline --no-audit
npm run dev
```

The API listens on port `5001` by default. `GET /api/health` reports API and local database readiness. SQLite is file-backed and persists data across restarts. The local database and its WAL files are ignored by Git.

Authentication endpoints include customer registration (`POST /api/auth/register`), login (`POST /api/auth/login`), current profile (`GET /api/auth/me`), and logout (`POST /api/auth/logout`). Admin-only API access is demonstrated by `GET /api/admin/access`. Public registration always assigns the `customer` role; administrator accounts must be provisioned by a trusted operator.

The public catalogue supports `GET /api/products`, `GET /api/products/categories`, and `GET /api/products/:slug`. Listing filters include `q`, `category`, `minPrice`, `maxPrice`, `sort` (`price_asc`, `price_desc`, or `newest`), `page`, and `limit`. To insert demonstration catalogue records into the local SQLite database, run `npm run seed:products` from `backend/`. Seeding is insert-only by product slug; each sample is marked `isDemoData` and has illustrative pricing and stock pending supplier verification.

Customer order requests require a customer JWT: `POST /api/orders` accepts product IDs, quantities, delivery details, and notes. The API re-reads active products, uses catalogue prices rather than client-supplied prices, checks minimum quantities and listed stock, and stores a `Pending` order request. `GET /api/orders` and `GET /api/orders/:orderNumber` return only the authenticated customer's requests. Orders do not process payment or reserve stock; supplier availability, delivery, and final pricing still require confirmation.

Quotation requests use `POST /api/quotations` with product IDs, quantities, and a message or customization requirements. `GET /api/quotations` and `GET /api/quotations/:quotationNumber` are customer-scoped. Quotation records do not contain a quoted price or imply supplier commitment. Branding enquiries use the same quotation workflow and include a validated PNG, JPEG, or WebP logo for a visual preview only.

The AI Packaging Assistant is available at `POST /api/ai/recommendations` to authenticated customers. It reads active products from SQLite before asking Groq for product IDs and rationale; the server rejects IDs outside that catalogue and computes unit and order estimates from catalogue values. The Groq key remains server-side. Leave `GROQ_API_KEY` unset for a fully offline run; the assistant then reports that AI recommendations are unavailable rather than contacting an external provider.

Every `/api/admin` route is protected by administrator authentication and authorization. Public registration always creates a customer account. Create the first admin account once from a trusted operator environment by setting `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_BUSINESS_NAME`, and `ADMIN_BUSINESS_TYPE`, then running `npm run admin:bootstrap` from `backend/`. The command hashes the password, creates an admin only if that email does not already exist, and never promotes or overwrites an existing account. Do not put these bootstrap credentials in frontend configuration or commit them. For example, in PowerShell, provide the password through a masked secure prompt, run the command, and then remove the temporary environment variables:

```powershell
$env:ADMIN_NAME = 'EcoPack Admin'
$env:ADMIN_EMAIL = 'admin@example.com'
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host -AsSecureString 'Admin password')).Password
$env:ADMIN_BUSINESS_NAME = 'EcoPack Operations'
$env:ADMIN_BUSINESS_TYPE = 'Other'
npm run admin:bootstrap
Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD, Env:ADMIN_BUSINESS_NAME, Env:ADMIN_BUSINESS_TYPE
```

Run the backend suite with `npm test`. SQLite persistence tests use temporary local databases and do not require a cloud account.

## Frontend Development

From the `frontend/` directory, install dependencies and start the Vite development server:

```bash
npm install
npm run dev
```

The responsive customer storefront includes catalogue search and filters, product details, local cart, authenticated order and quotation requests, order history, the optional Groq packaging assistant, and the logo mockup enquiry. Homepage product cards may use demonstration listings with illustrative prices; the contact email is a reserved demo address and must be replaced before launch.

The admin workspace includes overview metrics and request-value analytics, product listing management, order and quotation status tracking, and inventory updates. Analytics show estimates from submitted requests rather than revenue or completed sales.

The catalogue pages call the backend using `VITE_API_BASE_URL`; the local default is `http://localhost:5001/api`. For an offline local run, leave the Groq key unset. The backend start command is `npm start`; the frontend build command is `npm run build` and the output directory is `dist`.

No cloud database or AI credentials are required for local development. The cart persists product snapshots in browser storage and validates minimum quantities. Authenticated checkout submits a pending order request; the customer can view its status in order history. Orders do not process payment, reserve stock, or confirm supplier availability or final pricing.
