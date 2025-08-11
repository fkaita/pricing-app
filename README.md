# Pricing App (Frontend App for Pricing API)

This is frontend app for pricing. To run this app.

```bash
npx expo start
```

## **📦 Core Framework**

- **Typescript**
- **Expo SDK** (managed workflow)
  - Wraps React Native and adds cross-platform APIs for camera, sensors, filesystem, etc.
  - Handles web support through `react-native-web`.

- **React Native** (UI layer for mobile & web via `react-native-web`).
- **React** (hooks, state management, rendering).

## **🎨 Styling**

- **NativeWind** (Tailwind CSS utilities for React Native).
- Tailwind config (`tailwind.config.js`) to customize theme/colors.
- Works across **iOS / Android / Web**.
- For Price chart, use react-native-gifted-charts

## **🌐 Platform Targets**

- **iOS** — via Expo → Xcode build.
- **Android** — via Expo → Gradle build.
- **Web** — via `expo start --web` using Metro + `react-native-web`.

Below is spec of backend API

# Backend API Base

- `BASE_URL = /api/v1`

# Route Map (unchanged)

`/`, `/users`, `/users/:id`, `/products`, `/products/:id`, `/stakeholders`, `/stakeholders/:id`, `/conditions`, `/conditions/:id?`, `/offers`, `/offers/:id`, `/prices`, `/prices/series`

---

# Frontend ↔ Backend Contracts (exact paths & query params)

## Health

- `GET /health` → `{status, db}`

## Users

- `POST /users`
- `GET /users?q=&status=&role=&limit=&offset=`
- `GET /users/{user_id}`
- `PATCH /users/{user_id}` // name, role, status
- `DELETE /users/{user_id}` // soft delete

## Stakeholders

- `POST /stakeholders`
- `GET /stakeholders?q=&type=&owner_user_id=&tags=&tag_mode=` // tag_mode: any|all|exclude
- `GET /stakeholders/{stakeholder_id}`
- `PATCH /stakeholders/{stakeholder_id}`
- `DELETE /stakeholders/{stakeholder_id}` // soft delete

## Products

- `POST /products` // unique SKU among active
- `GET /products?q=&category=&tags=&tag_mode=&limit=&offset=`
- `GET /products/{product_id}`
- `PATCH /products/{product_id}`
- `DELETE /products/{product_id}` // soft delete

## Prices (drives “Transactions” and charts)

- `POST /prices`
  - Notes: validates product (and stakeholder if present). If `offer_id` present: offer must be **draft**, currency must match, and `qty` is **required** (becomes offer line; totals recomputed).

- `GET /prices?product_id=&stakeholder_id=&record_type=&currency=&source=&tags=&min_price=&max_price=&date_from=&date_to=&limit=&skip=&sort=&order=`
  - `record_type` values align to roles: `cost | competitor | offer`
  - Use for: ledger table, detail page price history list, export.

- `GET /prices/latest?product_id=&stakeholder_id=` // latest price; stakeholder optional
- `GET /prices/series?product_id=&from=&to=&freq=&stakeholder_id=&record_type[]=&include_deleted=&currency=&unit=&source=&min_confidence=`
  - `freq`: `day|week|month`
  - Use to render the mini trends and compare series.

- `GET /prices/{price_id}`
- `PATCH /prices/{price_id}` // backend enforces stakeholder/role alignment
- `DELETE /prices/{price_id}` // soft delete
- `POST /prices/{price_id}/conditions:attach`
- `POST /prices/{price_id}/conditions:detach`

## Offers

- `POST /offers`
  - Validates: `customer_id`, all lines `record_type=offer`, same currency, valid `qty`. Optional `code` unique among active.

- `GET /offers?customer_id=&status=&q=&date_from=&date_to=&limit=&offset=`
- `GET /offers/{offer_id}`
- `PATCH /offers/{offer_id}` // update basic fields; if `items` provided, offer must be **draft**
- `POST /offers/{offer_id}/status` // transitions:
  - `draft → sent | canceled`
  - `sent → accepted | rejected | canceled`

- `DELETE /offers/{offer_id}` // soft delete unless `accepted`
- `POST /offers/{offer_id}/conditions:attach`
- `POST /offers/{offer_id}/conditions:detach`
- `POST /offers/{offer_id}/price:evaluate` // returns computed totals + terms applying price‑level then offer‑level conditions

## Conditions

- `POST /conditions`
- `GET /conditions?q=&target=&status=&limit=&offset=` // `target: offer | price_record`
- `GET /conditions/{condition_id}`
- `PATCH /conditions/{condition_id}`
- `DELETE /conditions/{condition_id}`
- Effects supported (UI affordances should reflect these):
  - `adjust_percent`, `adjust_absolute`, `round` (nearest/up/down by unit), `set_term` (key/value term)

- Attachments store `enabled` + `order` (respect order in UI)

---

# Page‑Level Behaviors (aligned to backend)

## Users

- List filters exactly: `q`, `status`, `role`, `limit`, `offset`.
- Detail: show “Offers for this user” via `GET /offers?owner=<id>` **only if your backend supports `owner`;** if not, show “created by” column but fetch offers normally (safe fallback).

## Products

- List filters: `q`, `category`, `tags`, `tag_mode`, `limit`, `offset`.
- Detail:
  - “Stakeholders with price”: drive from `GET /prices?product_id=<pid>&limit=...` and group by `stakeholder_id`.
  - Mini trends: call `/prices/series?product_id=<pid>&freq=week&record_type[]=cost&record_type[]=competitor&record_type[]=offer&stakeholder_id=<sid?>`.
  - Filter by stakeholder type: fetch IDs from `/stakeholders?type=...` then intersect with prices result (or expose a backend join later).

## Stakeholders

- List filters: `q`, `type`, `owner_user_id`, `tags`, `tag_mode`.
- Detail:
  - If **customer**:
    - Tab “Products offered”: `GET /prices?stakeholder_id=<cid>&record_type=offer`
    - Tab “Offers”: `GET /offers?customer_id=<cid>`

  - If **supplier/competitor**:
    - “Products with prices”: `GET /prices?stakeholder_id=<sid>&record_type=<cost|competitor>`

## Offers

- List filters: `customer_id`, `status`, `q`, `date_from`, `date_to`, paging via `limit/offset`.
- Editor:
  - Header fields: `customer_id`, `currency`, `owner_user_id?`, `valid_until?`, `status` (driven by transitions)
  - Lines are **price records** with `record_type=offer`; to add a line from the editor:
    - Either create price with `POST /prices` including `offer_id` **and** `qty`
    - Or PATCH offer with `items` (**only if draft)**

  - Side panel “Compare”: call `/prices/latest` and `/prices/series` with current `product_id` and selected `customer_id` vs competitors/suppliers.
  - Buttons:
    - Save Draft → `PATCH /offers/{id}` (draft only for items)
    - Duplicate → `POST /offers` (client deep clone, omit `code` or generate)
    - Export CSV → serialize current offer
    - Status changes → `POST /offers/{id}/status` with `{"to":"sent" | "accepted" | ...}`

  - Evaluate (preview final price & terms) → `POST /offers/{id}/price:evaluate`
  - Conditions at offer level → `.../conditions:attach|detach`
  - Validation:
    - All lines currency == offer currency
    - Quantities present on linked price records
    - Edits to `items` blocked when status != `draft`

## Conditions

- List and editor support:
  - Pick `target: offer | price_record`
  - Configure `effect` and parameters
  - Set default `enabled` and attachment `order` when linking

## Prices

- Backed entirely by `/prices` list. Show columns: `date`, `stakeholder`, `product`, `record_type (cost/competitor/offer)`, `currency`, `value`, `source`, `offer_id?`.
- Filters map to `/prices` list params 1:1.
- Price Chart that display offer, cost, and competitor price for specific time period by product_id and optional stakeholder_id. → accepts `/prices/series` payload

# Shared Components

- `MiniTrendSparkline` → accepts `/prices/series` payload
- `ComparePanel` → calls:
  - `/prices/latest?product_id=&stakeholder_id=`
  - `/prices/series?product_id=&record_type[]=cost&record_type[]=competitor&record_type[]=offer&stakeholder_id=<focus?>`

- `ConditionChip` → shows `effect` + ordered index; supports enable/disable; drag to reorder (frontend keeps order then calls attach with `order`)
- `OfferLineEditor` → creates/edits **price records** with `record_type=offer`; when linked, calls `POST /prices` with `offer_id` + `qty`

# Frontend Types (lightweight)

Keep these enums in sync with backend:

```ts
type RecordType = 'cost' | 'competitor' | 'offer';
type Freq = 'day' | 'week' | 'month';
type OfferStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'canceled';
type TagMode = 'any' | 'all' | 'exclude';
type ConditionTarget = 'offer' | 'price_record';
type ConditionEffect = 'adjust_percent' | 'adjust_absolute' | 'round' | 'set_term';
```

# State & Validation Rules (mirroring backend)

- Offer items editable only in `draft`.
- When creating price for an offer, require `qty` and enforce currency match.
- Series charts respect `freq` and `[from,to]` window; default `freq=week`, `from=now-90d`.
- Respect soft deletes in all lists (backend already filters actives; expose a “Show archived” toggle by adding `include_deleted=true` **only** where supported, i.e., `/prices/series`).
