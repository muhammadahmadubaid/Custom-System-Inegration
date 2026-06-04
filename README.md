# Company A ↔ Company B — Order Integration

Two independent systems that communicate **only over authenticated HTTP**:

| System | Role | Port | Database |
|--------|------|------|----------|
| **Company A** (`company-a/`) | Delivery / last-mile. Serves many e-commerce platforms. | `4000` | `company_a_delivery` |
| **Company B** (`company-b/`) | E-commerce platform. Has orders, needs them delivered. | `5000` | `company_b_ecommerce` |

Both use the same MongoDB cluster but **separate databases**, and never touch each
other's data — every interaction goes through an authenticated API or webhook,
exactly as two real, separate companies would integrate.

---

## What was built (mapped to the requirements)

1. **Company B sends its orders to Company A** — `POST /orders/:orderId/dispatch`
   on Company B calls Company A's `POST /api/orders`, authenticated with
   Company B's API key.
2. **Status updates at Company A reflect on Company B** — when Company A changes
   a status it pushes a **signed webhook** to the owning platform's callback URL,
   and Company B updates its local order.
3. **Only Company B's updates go to Company B** — every order in Company A is
   tagged with the `platformId` derived from the API key that created it. Updates
   are sent **only** to that platform's callback. A Company C order's update is
   routed to Company C and never reaches Company B.
4. **Company B only accepts updates for orders it actually sent** — the webhook
   handler requires a matching `companyAOrderId` with `sentToCompanyA === true`.
5. **Authentication & authorization on both directions** (see below).

### Added schema fields
- **Company A order:** `platformId` (owning platform — enforces isolation),
  `externalOrderId` (the platform's own `order_id`).
- **Company B order:** `sentToCompanyA` (bool), `companyAOrderId` (A's id).

---

## Security model

| Direction | Mechanism | Purpose |
|-----------|-----------|---------|
| **B → A** (send order) | `x-api-key` header, one key per platform | Authenticates the platform. Authorizes it: the order is tagged to *its* `platformId`, so it can't act for another platform. |
| **A → B** (status update) | `x-signature` = HMAC-SHA256 of the raw body, using a per-platform shared secret | Lets Company B verify the update genuinely came from Company A and was not tampered with. Compared in constant time. |
| **A → B** (authorization) | `sentToCompanyA` + matching `companyAOrderId` | Company B updates an order only if it previously dispatched it to Company A. |
| **A internal** (change status) | `x-admin-key` header | Only Company A's own staff/tooling can move an order's status — platforms cannot. |

Tenant isolation comes from routing: Company A looks up the order's `platformId`
and sends the webhook to **that** platform's registered `callbackUrl` only.

---

## Run it

> Requires Node 18+ (uses the built-in `fetch`). MongoDB connection string and
> all keys are in `config.js` and overridable via environment variables.

```bash
npm install          # deps already vendored, but safe to run

npm start            # starts BOTH systems (company-a on :4000, company-b on :5000)
# or run them separately:
#   npm run start:a
#   npm run start:b

npm run demo         # in a second terminal — full end-to-end walkthrough
```

Company A's list of platforms it serves (Company B + Company C, with their keys
and callback URLs) is plain config in `config.js`. Company B seeds 5 random
orders on first start.

### The demo (`npm run demo`) exercises every requirement
1. Shows Company B's local orders.
2. Dispatches two of them to Company A (B → A, API key).
3. Shows Company A's view — orders tagged `owner=company-b`.
4. Company A advances one order `pending → in_progress → delivered`.
5. Confirms the new status reflected back on Company B.
6. **Isolation:** creates a Company C order, updates it — shows the webhook is
   routed to Company C, and Company B has no such order.
7. **Security:** a forged webhook (bad signature) → `401`.
8. **Security:** a validly-signed update for a never-dispatched order → `404`.

### Trigger a status update manually (API or CLI)

CLI (simulates a delivery agent / Company A ops):
```bash
npm run update-status -- <companyAOrderId> <pending|in_progress|delivered>
```

Equivalent raw API call:
```bash
curl -X PATCH http://localhost:4000/api/orders/<companyAOrderId>/status \
  -H 'content-type: application/json' \
  -H 'x-admin-key: A-INTERNAL-ADMIN-KEY' \
  -d '{"status":"delivered"}'
```

---

## API reference

### Company A (`:4000`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/orders` | `x-api-key` | Platform submits an order for delivery. |
| `PATCH`| `/api/orders/:id/status` | `x-admin-key` | Update status; pushes webhook to owning platform. |
| `GET`  | `/api/orders` | `x-admin-key` | Internal list (optional `?platformId=`). |

### Company B (`:5000`)
| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/orders` | List local orders. |
| `GET`  | `/orders/:orderId` | View one order. |
| `POST` | `/orders/:orderId/dispatch` | Send the order to Company A. |
| `POST` | `/seed` | (Re)generate demo orders. |
| `POST` | `/webhooks/company-a/order-status` | Inbound status webhook (HMAC-verified). |

---

## Layout
```
config.js                     shared/seeded config + platform registry
shared/db.js                  per-database MongoDB connection helper
company-a/                    Delivery system
  models/order.model.js
  middleware/auth.js          x-api-key (platforms) + x-admin-key (internal)
  services/notifier.js        signs & sends webhooks to the OWNING platform
  controllers/orders.controller.js
  routes.js  server.js
company-b/                    E-commerce system
  models/order.model.js
  services/companyAClient.js  dispatch orders to A (x-api-key)
  controllers/orders.controller.js
  controllers/webhook.controller.js   verifies signature + "previously sent" rule
  routes.js  seedOrders.js  server.js
scripts/
  demo.js                     end-to-end walkthrough
  update-status.js            Company A status-update CLI
server.js                     launcher that runs both systems
```
