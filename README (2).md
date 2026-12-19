# Spare-Link

### Find the spare part. Restart the production line.

Spare-Link is a hyperlocal industrial spare-parts discovery and coordination platform designed to help factories find parts that may already be available at nearby factories, industrial dealers, and repair suppliers.

A production line can stop because of one small component: a bearing, belt, sensor, valve, or motor. At the same time, the same or a compatible part may be sitting unused in a nearby facility. The problem is not always a lack of stock — it is that local stock is difficult to discover quickly, especially when records are spread across paper registers and basic spreadsheets.

Spare-Link aims to make this fragmented local supply visible through a shared discovery workflow, while keeping the longer-term goal of controlled inventory visibility and supplier privacy at the centre of the design.

> **Project status:** Working MVP / pilot prototype. The application includes real database-backed inventory, alert, and order records, alongside clearly identified simulations for selected AI, notification, courier, and analytics experiences. It is not yet a production-ready industrial procurement network.

<p align="center">
  <a href="https://sparelink-nagpur-pwo2.arcada.app/#/pilot"><strong>Open the Spare-Link Pilot</strong></a>
  &nbsp; • &nbsp;
  <a href="https://github.com/CodeStrom-Web3/spare-link"><strong>View Source Code</strong></a>
</p>

---

## The problem

Industrial businesses often maintain spare-parts information in separate systems: paper registers, Excel files, accounting exports, local dealer catalogues, or simply the knowledge of a storekeeper. When a critical part is unavailable, the maintenance team may have to contact several suppliers individually or wait for a new part to arrive.

Meanwhile, another factory or dealer in the same industrial area may have the required item in stock.

This creates a local information gap:

- **The buyer cannot see nearby availability.** The factory knows the part it needs, but not who nearby has it.
- **The seller's stock is difficult to discover.** A nearby supplier may have stock, but no searchable public catalogue.
- **Inventory data is inconsistent.** Part names, model numbers, units, and descriptions may differ between registers and spreadsheets.
- **Time matters.** A slow search can extend an avoidable production interruption.

## The Spare-Link approach

Spare-Link creates a local discovery layer between factories and industrial suppliers. A buyer can search for a part by name, number, category, brand, or specifications, narrow results by industrial zone, and create an order from an available listing. A factory or supplier can add stock manually or publish multiple rows from a CSV file.

The current pilot is organised around three Nagpur industrial zones:

- **MIDC Hingna**
- **Butibori**
- **MIHAN**

The initial product categories represented in the application are bearings, belts, sensors, valves, and motors.

### The intended value

| Stakeholder | Current problem | How Spare-Link is intended to help |
|---|---|---|
| Factory maintenance team | Needs a critical component quickly | Search nearby listings instead of starting every search from scratch |
| Procurement team | Has limited visibility into local alternatives | Compare available listings, seller details, price, quantity, and pickup information |
| Factory with surplus stock | Has usable inventory that is not visible to other businesses | Publish selected surplus stock through a structured listing |
| Local dealer or repair supplier | Relies on direct calls and existing contacts | Make selected inventory easier for nearby buyers to discover |
| Industrial ecosystem | Local stock and urgent demand are disconnected | Improve coordination and the use of existing local resources |

---

## How the system works

### 1. Application architecture

The project uses a React and TypeScript frontend, server-side API handlers, and Supabase as the data store.

```mermaid
flowchart TB
    subgraph People[Industrial users]
        BUYER[Factory maintenance / procurement]
        SELLER[Nearby factory / dealer / supplier]
    end

    subgraph UI[Spare-Link web application]
        DASH[Dashboard]
        FIND[Emergency Part Finder]
        INV[Seller Inventory]
        ORD[Order Tracker]
        ANA[Pilot Analytics]
    end

    subgraph API[Server-side API handlers]
        PARTS[ /api/parts ]
        ALERTS[ /api/alerts ]
        ORDERS[ /api/orders ]
        NETWORK[ /api/network ]
    end

    DBCLIENT[Supabase server client]
    DB[(Supabase database)]

    BUYER --> DASH
    BUYER --> FIND
    BUYER --> ORD
    BUYER --> ANA
    SELLER --> INV

    DASH --> NETWORK
    FIND --> PARTS
    FIND --> ORDERS
    FIND --> ALERTS
    INV --> PARTS
    ORD --> ORDERS
    ANA --> NETWORK

    PARTS --> DBCLIENT
    ALERTS --> DBCLIENT
    ORDERS --> DBCLIENT
    NETWORK --> DBCLIENT
    DBCLIENT --> DB

    DB --- T1[(parts)]
    DB --- T2[(alerts)]
    DB --- T3[(orders)]
    DB --- T4[(suppliers)]
```

**Architecture notes**

- The frontend is a single-page application using React Router's hash-based routes.
- The frontend calls the `/api/*` endpoints through `src/lib/api.ts`.
- API handlers use the Supabase JavaScript client in `api/db-client.js`.
- The `parts`, `alerts`, and `orders` tables store the main operational records. The network endpoint also reads the `suppliers` table.
- The frontend keeps a small browser `localStorage` cache for previously fetched parts, alerts, orders, and network data. The database remains the source used by the API.
- API files in the root `api/` directory are intended to run as serverless functions on a compatible deployment platform (the current project is deployed on a Vercel-compatible setup).

### 2. Buyer workflow: from missing part to order

```mermaid
flowchart TD
    A([Production line needs a spare part]) --> B[Maintenance team enters part details]
    B --> C[Search active inventory]
    C --> D{Any suitable listing found?}
    D -- Yes --> E[Review part number, brand, specs, quantity, price and zone]
    E --> F{Buyer chooses a listing?}
    F -- No --> C
    F -- Yes --> G[Create reservation / order]
    G --> H[Order record is stored]
    H --> I[Available quantity is reduced when a part ID is supplied]
    I --> J[Track the order through its 4 status stages]
    J --> K([Part received and line can be assessed for restart])
    D -- No --> L[Create a line-down requirement alert]
    L --> M[Alert is recorded in the system]
    M --> N[Supplier notification and response workflow is a future integration]
```

The current search endpoint supports filters for category and zone, and the application can search text across part name, number, brand, category, specifications, seller name, and zone. Reserving a listing creates an order record. When the order contains a `part_id`, the API attempts to reduce that listing's quantity.

> **Important:** Search currently matches catalogue text and stored fields. It does not prove engineering interchangeability. A similar-looking or similarly named part must not be treated as a safe equivalent without verifying its technical specifications and obtaining the required maintenance approval.

### 3. Seller workflow: make local stock discoverable

```mermaid
flowchart TD
    A([Factory or supplier has spare stock]) --> B{How will stock be entered?}
    B --> C[Manual item entry]
    B --> D[Upload CSV stock sheet]
    B --> E[Try paper-register / shelf scan demo]
    C --> F[Review item details]
    D --> G[Map spreadsheet columns and preview rows]
    G --> F
    E --> H[Demo generates sample extracted rows]
    H --> F
    F --> I[Publish selected item records]
    I --> J[(Supabase parts table)]
    J --> K[Listings become available to the part finder]
```

Manual entry and CSV parsing/bulk publishing are implemented in the current source. The paper-register and shelf-photo OCR path is a simulation: it creates sample rows rather than extracting text from the uploaded image.

### 4. Line-down alert workflow

When a part is not found, a user can create a line-down alert with a part query, category, industrial zone, requesting factory, contact details, urgency context, and search radius. The API stores the alert and the dashboard can display the record and its status.

The current code does **not** connect that record to a live SMS, WhatsApp, email, push-notification, or supplier-response service. The number of suppliers shown as notified is currently assigned from preset zone values for the pilot experience; it is not evidence that real suppliers received a message.

---

## Main application modules

| Module | What it is for | Current implementation |
|---|---|---|
| **Dashboard** | View active listings, line-down alerts, dispatches, and pilot overview | Reads API/network data and displays the main workspace |
| **Emergency Part Finder** | Search available parts by text, category, and industrial zone | Searches active part records; includes a simulated photo-to-part demo |
| **Seller Inventory** | Add stock and maintain listings | Manual entry, CSV parsing/column mapping, bulk publish, quantity updates, and listing removal |
| **Order Tracker** | Follow an order from confirmation to delivery | Database-backed order record with four manually advanced status stages; courier details are mocked |
| **Pilot Analytics** | View supply, demand, zone and fulfilment summaries | Combines database records with fixed pilot/demo values; metrics are not yet a validated impact study |

### Current feature status

Being explicit about prototype boundaries is important. The following table distinguishes implemented functionality from demo behaviour and future work.

| Capability | Status | Notes |
|---|---|---|
| Manual inventory entry | **Implemented** | Writes part records through `/api/parts` |
| CSV import and column mapping | **Implemented** | Parses a CSV file in the browser and bulk-publishes mapped rows |
| Search by part text / category / zone | **Implemented** | Text matching is catalogue-based; not semantic or engineering-grade matching |
| Inventory quantity update / removal | **Implemented** | Uses the parts API |
| Create line-down alert | **Implemented** | Stores alert records in Supabase |
| Create order and update order stage | **Implemented** | Stores order data and updates status; progression is user-triggered |
| Photo-based part recognition | **Simulated** | Uses entered text / filename rules, not a computer-vision model |
| Paper ledger / shelf OCR | **Simulated** | Generates sample rows; does not run a real OCR engine |
| Supplier broadcast and live responses | **Not integrated** | Alert records are created, but no live notification provider is connected |
| Courier allocation and GPS tracking | **Simulated** | Courier details come from a predefined list; there is no live GPS feed |
| Safe-equivalent engineering match | **Not implemented** | Requires structured specifications, compatibility rules, and qualified review |
| User login, roles, and private inventory permissions | **Not implemented in this codebase** | Must be added before real factories use confidential stock data |
| Production-verified impact metrics | **Not available yet** | Some dashboard and analytics figures are demo/baseline values |

---

## How Spare-Link can create real-world impact

Spare-Link does not create new spare parts. Its potential impact comes from making existing local stock easier to discover and coordinate.

```mermaid
flowchart LR
    A[Idle or surplus stock nearby] --> B[Structured, searchable listings]
    C[Urgent factory requirement] --> D[Local part discovery]
    B --> D
    D --> E[Buyer verifies exact specification and availability]
    E --> F[Supplier confirms and fulfils request]
    F --> G[Less time spent searching across disconnected contacts]
    G --> H[Potential reduction in spare-part waiting time]
    H --> I[Potential reduction in avoidable production downtime]
```

### Why this can matter

- **Faster discovery:** A buyer can search multiple local listings in one place instead of depending only on separate calls and informal contacts.
- **Better use of existing stock:** An unused but serviceable item may be useful to another nearby facility, subject to condition and specification checks.
- **More visibility for smaller suppliers:** A dealer or small factory can publish selected listings without first building a large e-commerce operation.
- **A practical path from informal data:** CSV import gives suppliers a way to start with spreadsheet-based records instead of re-entering every item manually.
- **Local coordination:** Searching within a defined industrial area can help buyers consider nearby pickup options before waiting for a distant supply chain.

These are the intended impact pathways, not measured results. Actual improvement depends on accurate stock data, supplier participation, part verification, response speed, and fulfilment reliability.

### How impact should be measured in a pilot

A credible pilot should record timestamps and outcomes for every request. The following measures can turn the idea into evidence:

| Metric | Suggested measurement | Why it matters |
|---|---|---|
| Time to first relevant listing | First relevant listing timestamp − request timestamp | Shows whether discovery is becoming faster |
| Time to supplier confirmation | Supplier confirmation timestamp − request timestamp | Measures response speed, not just search speed |
| Request fulfilment rate | Fulfilled eligible requests ÷ total eligible requests × 100 | Shows whether discovery leads to successful sourcing |
| Local fulfilment share | Requests fulfilled within the selected local area ÷ all fulfilled requests × 100 | Tests the value of hyperlocal sourcing |
| Downtime avoided | Comparable baseline recovery time − actual recovery time | Estimates the time saved against a documented comparison |
| Inventory data freshness | Listings verified within the agreed update window ÷ active listings × 100 | Indicates whether displayed stock can be trusted |

For a fair evaluation, record unsuccessful requests too, define what counts as a relevant match, and compare similar part shortages. Do not count an alert as fulfilled merely because it was created or displayed.

---

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript 5.9, Vite 7 |
| Navigation | React Router 7 (HashRouter) |
| Styling | Tailwind CSS 4 and custom CSS |
| UI / motion | Lucide React and Framer Motion |
| Data access | Supabase JavaScript client |
| Backend | JavaScript serverless API handlers in `api/` |
| Database | Supabase (PostgreSQL) |
| Deployment shape | Vite frontend with Vercel-compatible serverless API routes |

Vite 7 requires Node.js `20.19+` or `22.12+`. See the [official Vite migration guide](https://v7.vite.dev/guide/migration#node-js-support) for the supported Node.js versions.

---

## Getting started

### Prerequisites

- Node.js `20.19+` or `22.12+`
- npm
- A Supabase project with the required tables
- A deployment/runtime that can execute the JavaScript handlers in `api/`

### 1. Clone the repository

```bash
git clone https://github.com/CodeStrom-Web3/spare-link.git
cd spare-link
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root for the serverless API runtime:

```dotenv
# Supabase project URL (read by the server-side Supabase client)
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co

# Secret server-side key. Never expose this in frontend code or commit it to Git.
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY

# Optional: used by the database wake/restore helper if your hosting platform provides it.
FULLSTACK_PROJECT_REF=
FULLSTACK_RESTORE_API_URL=
```

The current `api/db-client.js` reads `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` using `process.env`. The URL is a project identifier, not a secret; the Vite configuration also makes `NEXT_PUBLIC_` variables available to the frontend build. The service-role key is different: it must be available only to the server-side API runtime. **Never put the service-role key in a `VITE_*` or `NEXT_PUBLIC_*` variable, browser code, a public repository, or a client-side environment setting.**

### 4. Prepare the Supabase database

The source code expects these four tables:

| Table | Purpose | Main fields read or written by this project |
|---|---|---|
| `parts` | Searchable stock listings | `id`, `part_name`, `part_number`, `category`, `brand`, `specs`, `condition`, `quantity`, `price_inr`, `zone`, `seller_name`, `seller_type`, `trust_badge`, `seller_phone`, `seller_whatsapp`, `pickup_address`, `distance_km`, `eta_mins`, `source_method`, `is_active`, `created_at` |
| `alerts` | Factory line-down requirements | `id`, `part_query`, `part_number`, `category`, `zone`, `requester_factory`, `requester_phone`, `urgency`, `radius_km`, `notes`, `notified_count`, `responses_count`, `status`, `matched_supplier`, `lat`, `lng`, `created_at` |
| `orders` | Reservations and dispatch status | `id`, `order_code`, `part_id`, `part_name`, `part_number`, `category`, `quantity`, `unit_price_inr`, `total_inr`, `seller_name`, `seller_phone`, `pickup_location`, `buyer_factory`, `buyer_gate`, `buyer_zone`, `status_step`, `courier_name`, `courier_phone`, `vehicle_number`, `eta_mins`, `estimated_downtime_saved_hrs`, `dispatched_at`, `created_at` |
| `suppliers` | Supplier directory for network overview | `id`, `name`, `seller_type`, `zone`, `address`, `phone`, `whatsapp`, `trust_score`, `verified`, `lat`, `lng`, `avg_dispatch_mins`, `created_at` |

Use the exact column types and constraints appropriate for your deployment. The list above documents fields referenced by the current application; it is not a generated migration and does not replace reviewing the database schema. In particular, use numeric types for quantities, prices, coordinates, and metrics; timestamps for date fields; and appropriate constraints for the categories, zones, and status values used by the UI.

### 5. Run the application locally

For frontend-only development:

```bash
npm run dev
```

Vite will start the frontend, normally at `http://localhost:5173`. The `npm run dev` script starts Vite only; it does **not** start the `/api/*` serverless handlers. To test the complete application locally, use the Vercel CLI (or the equivalent local runtime for your deployment platform):

```bash
npx vercel dev
```

Make sure the local serverless runtime can read the environment variables and connect to the Supabase project. Without the API runtime and database configuration, pages that fetch `/api/*` endpoints will not have live backend data.

### 6. Build and lint

```bash
npm run build
npm run lint
```

To preview the production frontend bundle:

```bash
npm run preview
```

---

## API overview

The frontend API wrapper is in `src/lib/api.ts`.

| Endpoint | Methods | Purpose |
|---|---|---|
| `/api/parts` | `GET`, `POST`, `PUT`, `DELETE` | List/search, create (single or bulk), update, and remove part listings |
| `/api/alerts` | `GET`, `POST`, `PUT`, `DELETE` | Read, create, update status/details, and remove line-down alerts |
| `/api/orders` | `GET`, `POST`, `PUT`, `DELETE` | Read, create, update stage/ETA, and remove orders |
| `/api/network` | `GET` | Aggregate supplier, inventory, alert, order, zone, and pilot metrics |

### Important data behaviour

- `GET /api/parts` returns active listings by default. It accepts `category` and `zone` filters; the `q` text filter is applied to the fetched records in the API handler.
- `POST /api/parts` accepts one item or an `{ "items": [...] }` bulk payload.
- `POST /api/alerts` creates a `BROADCASTING` alert record. The current implementation sets `notified_count` from fixed zone defaults and does not send an actual notification.
- `POST /api/orders` creates an order and selects courier details from a mock list. If `part_id` is supplied, it attempts to decrement the corresponding part quantity.
- `PUT /api/orders` updates the order's `status_step` and optional ETA. The user advances the four stages in the interface.
- `/api/network` reads from the `suppliers`, `parts`, `alerts`, and `orders` tables and combines live database records with fixed pilot/demo assumptions for selected metrics.

---

## Repository structure

```text
spare-link/
├── api/
│   ├── alerts.js          # Line-down alert endpoints
│   ├── db-client.js       # Server-side Supabase client
│   ├── db-wake.js         # Optional database restore helper
│   ├── network.js         # Supplier and pilot analytics endpoint
│   ├── orders.js          # Reservation and order endpoints
│   └── parts.js           # Inventory and part search endpoints
├── public/                # Static public assets
├── src/
│   ├── components/        # Layout, map, reservation and alert modals
│   ├── contexts/          # Toast notification context
│   ├── lib/
│   │   ├── api.ts         # Frontend API client and local cache
│   │   └── simulators.ts  # Explicit demo logic for AI/OCR examples
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── EmergencyFinder.tsx
│   │   ├── OrderTracker.tsx
│   │   ├── PilotAnalytics.tsx
│   │   └── SellerInventory.tsx
│   ├── types/             # Shared TypeScript domain types
│   ├── App.tsx            # Application routes and shared state
│   ├── App.css
│   └── main.tsx           # React entry point
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vercel.json
```

---

## Security, privacy, and production readiness

The project's product goal includes helping factories discover selected local stock without exposing their complete inventory to competitors. That is an important design goal, but the current codebase does **not yet implement the access-control system needed to make that promise in production**.

In the inspected source:

- There is no application-level login, factory identity, role, or ownership check in the API handlers.
- The API uses a Supabase service-role key on the server. That key has elevated database privileges and must remain secret.
- The current parts endpoint selects all columns from active part records, including seller contact fields.
- The API handlers accept write requests without verifying that the caller owns the affected listing, alert, or order.
- The browser cache stores fetched records in `localStorage`; it should not be treated as a secure store for confidential inventory.

**Do not use the current pilot with confidential business inventory or expose it as a production procurement system until these controls are implemented and tested.**

### Before a real industrial pilot

1. Add authentication and verified factory/supplier accounts.
2. Add role-based permissions for buyers, sellers, and administrators.
3. Enforce record ownership and authorization in every API operation; do not rely only on hiding buttons in the frontend.
4. Use Supabase Row Level Security and carefully scoped server-side access policies. Review every use of the service-role key.
5. Return only the fields a buyer is permitted to see. Keep private stock details and direct contact information hidden until the relevant sharing/transaction step.
6. Add audit records for inventory changes, requests, supplier responses, reservations, and fulfilment.
7. Validate quantities and reserve stock atomically to prevent two buyers from reserving the same remaining unit.
8. Add rate limiting, input validation, error handling, and monitoring to the API.
9. Connect a real, consent-based notification provider before describing an alert as broadcast to suppliers.
10. Validate any proposed equivalent part with technical specifications and authorised maintenance review. Never recommend a substitute based only on text similarity.

---

## Roadmap

The roadmap below separates the next engineering priorities from features already present in the prototype.

- [ ] **Secure company accounts:** authentication, factory/supplier roles, ownership checks, and private inventory permissions.
- [ ] **Improve data quality:** verified part numbers, standard units, required specifications, stock update timestamps, and duplicate detection.
- [ ] **Build a stronger matching engine:** exact part-number matching first, then specification-based candidate ranking with transparent reasons.
- [ ] **Add technical-equivalence review:** configurable compatibility rules and explicit human approval before presenting an alternative as suitable.
- [ ] **Connect supplier notifications:** consent-based WhatsApp/SMS/email or in-app delivery, delivery receipts, and supplier response capture.
- [ ] **Add real OCR:** extract candidate rows from registers or shelf labels, show confidence, and require user verification before publishing.
- [ ] **Improve image-assisted lookup:** use a genuine image/model pipeline only as an aid to identification, with manual specification confirmation.
- [ ] **Make reservations reliable:** atomic stock reservation, expiry/release rules, cancellation, and transaction history.
- [ ] **Integrate real logistics updates:** seller dispatch confirmation and optional courier status integration.
- [ ] **Measure pilot outcomes:** collect timestamped request, match, confirmation, fulfilment, and downtime data.

---

## Pilot expansion approach

A practical rollout should start with a small, trusted group rather than trying to digitise an entire industrial region at once.

```mermaid
flowchart TD
    A[Select one anchor industrial cluster] --> B[Onboard a small group of factories and dealers]
    B --> C[Collect and verify a focused set of high-demand parts]
    C --> D[Run real search and request workflows]
    D --> E[Record supplier response and fulfilment outcomes]
    E --> F[Review data quality, trust, and time-to-source]
    F --> G{Is the workflow reliable and useful?}
    G -- No --> H[Fix matching, stock freshness, and participation issues]
    H --> D
    G -- Yes --> I[Expand to nearby industrial zones]
```

For the Nagpur concept, MIDC Hingna can be used as the first anchor cluster, with Butibori and MIHAN considered for later expansion once supplier participation, data quality, security, and fulfilment have been validated.

---

## Contributing

Contributions that improve correctness, security, accessibility, data quality, and real supplier workflows are welcome.

1. Fork the repository.
2. Create a focused feature branch.
3. Make and test your change.
4. Run `npm run build` and `npm run lint`.
5. Open a pull request describing the problem, implementation, and any testing performed.

For changes involving inventory visibility, matching, or orders, include the relevant privacy and data-integrity considerations in the pull request.

## Disclaimer

Spare-Link is an MVP/pilot project for local industrial spare-parts discovery. It is not an authorised engineering approval system, a guaranteed stock exchange, or a live logistics network. Buyers and maintenance teams must verify part identity, condition, dimensions, ratings, compatibility, seller availability, and transaction terms before purchase or installation.

## License

No license file is included in the supplied repository snapshot. Unless a license is added to the repository, the project should be treated as **all rights reserved**; do not assume that others have permission to reuse, modify, or redistribute the code.

---

<p align="center">
  <strong>Spare-Link — Connecting nearby spare-parts supply to urgent industrial demand.</strong><br />
  <sub>Discover locally. Verify carefully. Reduce avoidable waiting.</sub>
</p>
