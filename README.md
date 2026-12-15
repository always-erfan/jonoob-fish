# Mahy Jonoub POS (jonoob-fish)

A local-first point-of-sale and store management application for a fish and seafood business. The system is built with Electron, React, TypeScript, and SQLite, and runs entirely on the operator machine without a remote backend.

The user interface is Persian and right-to-left. All business data, including invoices, inventory movements, customer credit, and shift reports, is stored in a single SQLite database inside the Electron `userData` directory.

## Table of Contents

- [Feature Summary](#feature-summary)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Application Modules](#application-modules)
- [Hardware Integration](#hardware-integration)
- [Data Layer](#data-layer)
- [IPC and Preload API](#ipc-and-preload-api)
- [Getting Started](#getting-started)
- [Testing and Quality Gates](#testing-and-quality-gates)
- [Continuous Integration](#continuous-integration)
- [Engineering Conventions](#engineering-conventions)
- [Security and Operational Notes](#security-and-operational-notes)
- [Known Limitations](#known-limitations)
- [License](#license)

## Feature Summary

- Point of sale with product search by name or barcode, category filtering, cart-level discounts, split payments across multiple rows (cash, card, credit, transfer), and F8 checkout.
- Weight-based selling using an RS232 scale, with live readings, gram-level quantities, and per-row weight refresh inside the cart.
- Inventory tracking with automatic stock reduction on completed sales, stock restoration on voided invoices, and an inventory movement ledger.
- Customer accounts with credit sales, outstanding balances, invoice-level credit settlement, and a customer ledger.
- Shift management with opening cash, closing cash, expected cash, and reconciliation data.
- Expense tracking by shift and category.
- Shift-end reporting with payment summaries, bank-card summaries, credit summary, void summary, expense breakdown, sales by product, and cash reconciliation.
- Database backup, restore, and deletion from the application.
- RS232 scale integration with real and simulator implementations.
- RS232 card-reader terminal subsystem with configurable serial parameters, raw HEX/ASCII monitoring, and a protocol registry.
- Local developer tools for inspecting the database and exercising serial hardware outside the application.

## System Architecture

### Process Model

The application follows the standard Electron process split.

```text
Renderer process (React, Zustand, Tailwind CSS)
        |
        | window.api.<domain>.<action>()
        v
Preload script (contextBridge, typed IPC client)
        |
        | ipcRenderer.invoke / ipcRenderer.on
        v
Main process (IPC handlers, services, device managers)
        |
        | better-sqlite3 / serialport
        v
SQLite database and RS232 devices
```

- The renderer never accesses Node.js, the file system, SQLite, or serial ports directly.
- The preload script exposes a single `window.api` object through `contextBridge`.
- IPC request channels follow the `<domain>:<action>` naming convention, for example `invoices:complete` and `pos:sendRaw`.
- Main-process services return a consistent `ServiceResult<T>` envelope: `{ success: true, data }` or `{ success: false, error }`.
- Push-style events use dedicated channels, for example `scale:weightChanged`, `pos:frame`, and `pos:statusChanged`.

### Service Flow

```text
Renderer page / hook / store
        -> renderer service
        -> window.api.<domain>
        -> preload IPC client
        -> main IPC handler
        -> main service
        -> database model or hardware device
```

Hardware services add a second factory layer:

```text
pos.service.ts / scale.service.ts
        -> device factory
        -> real device (serialport) or simulator
        -> protocol parser and, for POS, payment protocol
```

### Repository Layout

```text
jonoob-fish/
├── build/                          electron-builder resources
├── resources/                      packaged application assets
├── scripts/
│   ├── db-studio.mjs               local SQLite inspection server
│   ├── scale-studio.mjs            RS232 scale laboratory
│   └── pos-studio.mjs              RS232 POS terminal laboratory
├── src/
│   ├── main/
│   │   ├── index.ts                application bootstrap
│   │   ├── database/
│   │   │   ├── index.ts            connection, table creation, seed data
│   │   │   ├── BaseModel.ts        shared CRUD and query helpers
│   │   │   ├── models/             one model per table
│   │   │   └── test*.ts            standalone database diagnostics
│   │   ├── ipc/                    one IPC module per domain
│   │   └── services/
│   │       ├── __tests__/          Vitest suites for main-process services
│   │       ├── pos/                POS device, protocol, and payment layers
│   │       └── scale/              scale device implementations
│   ├── preload/
│   │   ├── index.ts                contextBridge API implementation
│   │   └── index.d.ts              renderer-facing API types
│   ├── renderer/src/
│   │   ├── components/             layout, common, and UI primitives
│   │   ├── hooks/                  reusable data and device hooks
│   │   ├── libs/                   shared renderer helpers such as class merging
│   │   ├── pages/                  route-level screens
│   │   ├── services/               renderer-side IPC wrappers
│   │   ├── stores/                 Zustand state containers
│   │   ├── utils/                  formatting, logging, weight conversion
│   │   ├── App.tsx                 route definitions
│   │   └── main.tsx                renderer entry point
│   └── shared/
│       └── types/                  contracts shared by all processes
├── electron-builder.yml            packaging configuration
├── electron.vite.config.ts         Electron Vite and renderer alias configuration
├── eslint.config.mjs               ESLint configuration
├── schema.md                       design reference for the data model
├── tsconfig.json                   base TypeScript configuration
├── tsconfig.node.json              main and preload TypeScript configuration
├── tsconfig.web.json               renderer TypeScript configuration
└── vitest.config.ts                test runner configuration
```

## Technology Stack

| Layer                  | Technology                                      |
| ---------------------- | ----------------------------------------------- |
| Desktop runtime        | Electron 44                                     |
| Build tooling          | electron-vite 6, Vite 8                         |
| UI                     | React 19, TypeScript 5.9, Tailwind CSS 4        |
| UI primitives          | Radix UI, shadcn-style components, Lucide icons |
| State management       | Zustand 5                                       |
| Forms and validation   | React Hook Form, Zod                            |
| Routing                | React Router 7                                  |
| Charts                 | Recharts                                        |
| Notifications          | Sonner                                          |
| Database               | SQLite through better-sqlite3 13                |
| Serial communication   | serialport 13                                   |
| Testing                | Vitest 5 with V8 coverage                       |
| Packaging              | electron-builder 26                             |
| Linting and formatting | ESLint 9, Prettier 3                            |

## Application Modules

| Route            | Module           | Responsibilities                                                              |
| ---------------- | ---------------- | ----------------------------------------------------------------------------- |
| `/`              | Dashboard        | Sales totals, sales trend, payment method distribution, invoice counts        |
| `/pos`           | Point of sale    | Product grid, live scale panel, POS terminal panel, cart, discounts, checkout |
| `/products`      | Products         | Product CRUD, price and unit management, low-stock indicators                 |
| `/categories`    | Categories       | Category CRUD and activation state                                            |
| `/customers`     | Customers        | Customer CRUD, debtor list, profile navigation                                |
| `/customers/:id` | Customer profile | Invoices, credit invoices, payments, ledger, debt settlement                  |
| `/bank-cards`    | Bank cards       | Bank card records used by card payment methods                                |
| `/shifts`        | Shifts           | Open and close shifts with cash reconciliation inputs                         |
| `/expenses`      | Expenses         | Expense CRUD scoped to a shift                                                |
| `/backup`        | Backup           | Create, list, restore, and delete database backups                            |
| `/reports`       | Reports          | Shift-end report with print-oriented layout                                   |
| `/settings`      | Settings         | Store profile, receipt text, POS hardware, system information                 |

Additional domains are exposed through IPC without a dedicated page in the current renderer: users, activity logs, and inventory movement history.

## Hardware Integration

### RS232 Scale

The scale subsystem is split into an application service, a device interface, a factory, and two implementations.

```text
src/main/services/scale.service.ts
src/main/services/scale/
├── scale.interface.ts
├── scale.factory.ts
├── real-scale.service.ts
└── simulator-scale.service.ts
```

- Real mode opens a serial port with `serialport` and supports automatic port detection through `SerialPort.list()`.
- The current frame parser reads a 4-byte little-endian signed integer per frame. This layout is specific to the deployed scale and must be verified before using a different model.
- Readings are published to the renderer through `scale:weightChanged` with `{ weight, stable, timestamp }`.
- Stability is calculated from the last five consecutive readings. The POS page uses the live reading regardless of stability; stability is informational only.
- Scale readings are interpreted as grams. When a product is priced per kilogram, the renderer converts grams to kilograms before storing the cart quantity, so invoice totals and stock deductions remain correct.
- The simulator generates changes in memory and never touches a physical port.
- Default configuration is simulator mode, port `AUTO`, and 9600 baud. Configuration is held in the main process for the current session.

### RS232 POS Terminal

The POS terminal subsystem follows the same layering and adds a protocol registry.

```text
src/main/services/pos.service.ts
src/main/services/pos/
├── pos.interface.ts
├── pos.factory.ts
├── real-pos.service.ts
├── simulator-pos.service.ts
├── device-profiles.ts
├── pos-serial-utils.ts
├── pos-payment-registry.ts
└── protocols/
    ├── pos-protocol.interface.ts
    ├── protocol.registry.ts
    ├── raw-serial.protocol.ts
    ├── stx-etx.protocol.ts
    ├── ack-nak.protocol.ts
    └── reference-protocols.ts
```

Implemented capabilities:

- Serial configuration: port, baud rate, data bits, stop bits, parity, and flow control.
- Connection lifecycle: connect, disconnect, connection timeout, unexpected close detection, and status reporting.
- Raw monitoring: RX and TX frames with HEX and ASCII views, direction, context, byte count, timestamp, and simulator flag.
- Manual TX: validated hexadecimal payloads with a maximum size of 4096 bytes.
- Privacy protection: payloads that match PAN or track-2 patterns are redacted before being logged or returned to the renderer.
- Payment state model: preparing, awaiting card, processing, approved, declined, cancelled, timeout, failed, and unknown.
- Payment safeguards: one active payment at a time, completed request-id memory, duplicate suppression, and explicit failure when a protocol cannot encode payment frames.
- Bounded in-memory frame history with RX/TX byte counters and timestamps.

Protocol registry:

| Protocol ID | Label      | Support level  | Payment  |
| ----------- | ---------- | -------------- | -------- |
| `raw`       | Raw Serial | reference-only | Disabled |
| `custom`    | Custom ECR | reference-only | Disabled |
| `stx-etx`   | STX / ETX  | reference-only | Disabled |
| `ack-nak`   | ACK / NAK  | reference-only | Disabled |
| `zvt`       | ZVT        | unavailable    | Disabled |
| `nexo-opi`  | Nexo / OPI | unavailable    | Disabled |
| `iso8583`   | ISO 8583   | unavailable    | Disabled |

Registered device profiles:

| Profile ID          | Device                   | Protocol  | Payment  |
| ------------------- | ------------------------ | --------- | -------- |
| `toshan-q80`        | Toshan Techno Q80        | `raw`     | Disabled |
| `generic-rs232-ecr` | Generic RS232 ECR        | `raw`     | Disabled |
| `generic-stx-etx`   | Generic STX/ETX terminal | `stx-etx` | Disabled |
| `custom-rs232`      | Custom RS232 terminal    | `custom`  | Disabled |

The protocol layer is intentionally transport-independent. A production payment protocol must implement `encodePayment`, `decodePayment`, and optionally `encodeCancel`, and must be marked with verified payment support. Until that happens, the service rejects payment attempts with `PROTOCOL_NOT_SUPPORTED`, and the UI keeps the payment action disabled. A successful serial write is never treated as a successful payment.

The simulator echoes raw traffic and can inject RX frames and simulated errors. It does not fabricate payment outcomes.

### Serial Device Notes

- Ports are opened with the serial parameters stored in the POS configuration. Defaults are 9600 baud, 8 data bits, 1 stop bit, no parity, and no flow control.
- Automatic detection prefers a single USB-identified device and otherwise falls back to platform-specific port name patterns.
- On Linux, the operating-system user must have permission to open the port, typically through membership in the `dialout` group.
- Only one process can open a serial port at a time. Close the serial studio tools before connecting the application.

## Data Layer

### Runtime Database

- Database engine: SQLite through `better-sqlite3`.
- File name: `mahy-jonoub.db`.
- Location: Electron `app.getPath('userData')`, which resolves to a platform-specific application data directory.
- Pragmas: WAL journal mode and foreign key enforcement.
- Tables are created through `CREATE TABLE IF NOT EXISTS` statements in the model classes during startup.
- `PaymentModel` contains an additive migration that introduces `payment_purpose` and makes `invoice_id` nullable on existing databases.

Typical database locations:

| Platform | Path                                                       |
| -------- | ---------------------------------------------------------- |
| Linux    | `~/.config/jonoob-fish/mahy-jonoub.db`                     |
| macOS    | `~/Library/Application Support/jonoob-fish/mahy-jonoub.db` |
| Windows  | `%APPDATA%\jonoob-fish\mahy-jonoub.db`                     |

The actual directory can differ if the packaged application name differs from the package name. Use the backup page or the database studio tool to confirm the active file.

### Tables

| Table                     | Purpose                                                   |
| ------------------------- | --------------------------------------------------------- |
| `users`                   | Operators and roles                                       |
| `categories`              | Product categories                                        |
| `products`                | Product catalogue, pricing, units, stock thresholds       |
| `customers`               | Customer records and outstanding credit                   |
| `bank_cards`              | Bank card records for card payments                       |
| `shifts`                  | Shift lifecycle and cash reconciliation                   |
| `invoices`                | Invoice headers, totals, status, and sale type            |
| `invoice_items`           | Invoice line items with product and price snapshots       |
| `payments`                | Payment records, including credit and settlement purposes |
| `inventory_movements`     | Stock changes with movement type and reason               |
| `expenses`                | Shift expenses                                            |
| `activity_logs`           | Domain activity records                                   |
| `settings`                | Key-value store settings                                  |
| `customer_transactions`   | Customer credit ledger                                    |
| `invoice_credit_payments` | Per-invoice allocation of credit settlements              |

### Seed Data

On first launch, the application creates:

- An `admin` user with the placeholder password `admin123`, if no user named `admin` exists.
- Three categories: fish, chicken, and shrimp, if the category table is empty.

The seeded password is a development placeholder and is not hashed. There is currently no authentication gate in the renderer; the seeded user is used as the operator identity in invoices and logs.

### Design Reference

`schema.md` is a Prisma-style design document that describes the intended domain model. It is not executed at runtime. The authoritative schema is defined by the SQL in `src/main/database/models/`.

## IPC and Preload API

The preload script exposes the following namespaces on `window.api`:

| Namespace            | Examples                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `products`           | `getAll`, `getAllActive`, `getByBarcode`, `create`, `update`, `reduceStock`              |
| `categories`         | `getAll`, `create`, `update`, `activate`, `deactivate`                                   |
| `customers`          | `search`, `getDebtors`, `updateCredit`, `settleCredit`                                   |
| `bankCards`          | `getAllActive`, `create`, `update`, `deactivate`                                         |
| `users`              | `getAll`, `create`, `updatePassword`, `activate`                                         |
| `shifts`             | `getOpenShift`, `open`, `close`                                                          |
| `expenses`           | `getByShift`, `create`, `update`, `delete`                                               |
| `activityLogs`       | `getAll`, `getByUser`, `getByShift`, `log`                                               |
| `invoices`           | `create`, `addItem`, `complete`, `void`, `getShiftTotals`                                |
| `payments`           | `getByInvoice`, `getTotalByMethod`, `getTotalByBankCard`                                 |
| `inventoryMovements` | `getByProduct`, `getByType`, `getNetMovement`                                            |
| `reports`            | `generateShiftReport`, `getDailySummary`, `getSalesByDateRange`, `getTopSellingProducts` |
| `scale`              | `connect`, `disconnect`, `getStatus`, `onWeightChange`                                   |
| `pos`                | `connect`, `disconnect`, `sendRaw`, `startPayment`, `onFrame`, `onPaymentChange`         |
| `settings`           | `getStoreSettings`, `setStoreSettings`, `get`, `set`                                     |
| `backup`             | `create`, `list`, `restore`, `delete`, `export`                                          |
| `credit`             | `getCreditInvoices`, `getCustomerLedger`, `receivePayment`, `getSettlementsByShift`      |

Event channels currently emitted by the main process:

| Channel               | Payload                                                     |
| --------------------- | ----------------------------------------------------------- |
| `scale:weightChanged` | Scale weight, stability flag, timestamp                     |
| `scale:statusChanged` | Scale connection status                                     |
| `pos:frame`           | Serial frame with direction, HEX, ASCII, and redaction flag |
| `pos:statusChanged`   | POS terminal status                                         |
| `pos:paymentChanged`  | Payment state transition                                    |

Renderer services under `src/renderer/src/services/` wrap these calls and normalize errors and toasts. Components should not call `window.api` directly when a renderer service exists.

## Getting Started

### Prerequisites

- Node.js and npm. The CI pipeline currently targets Node.js 26.x.
- A C/C++ build toolchain may be required when rebuilding native modules (`better-sqlite3`, `serialport`) for Electron.
- Linux only: permission to access the relevant `/dev/ttyUSB*`, `/dev/ttyACM*`, or `/dev/serial/by-id/*` device.

### Install and Run

```bash
npm install
npm run dev
```

`npm install` triggers `postinstall`, which installs Electron and rebuilds application native dependencies through `electron-builder install-app-deps`.

To preview a production build:

```bash
npm run build
npm start
```

### Quality Gates

```bash
npm run lint
npm run typecheck
npm test -- --run
npm run test:coverage
npm run format:check
```

`npm run typecheck` runs both the Node/main configuration and the web/renderer configuration.

### Packaging

| Command                | Output                                    |
| ---------------------- | ----------------------------------------- |
| `npm run build`        | Typecheck and production bundle in `out/` |
| `npm run build:unpack` | Unpacked application directory            |
| `npm run build:win`    | Windows installer                         |
| `npm run build:mac`    | macOS disk image                          |
| `npm run build:linux`  | Linux AppImage, snap, and deb packages    |

Packaging configuration lives in `electron-builder.yml`. Branding resources belong in `build/` and `resources/`.

### Local Developer Tools

| Command                | Port | Purpose                                                |
| ---------------------- | ---- | ------------------------------------------------------ |
| `npm run db:studio`    | 3456 | Express server for browsing the SQLite database        |
| `npm run scale:studio` | 3457 | Serial laboratory for inspecting scale traffic         |
| `npm run pos:studio`   | 3458 | Serial laboratory for testing POS frames and templates |

These tools run outside Electron and open hardware directly. They are development utilities and are not part of the packaged application.

## Testing and Quality Gates

Vitest is configured for a Node environment and discovers tests matching `src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}`.

Current coverage focus:

- `src/main/services/__tests__/settings.service.test.ts`: settings behavior.
- `src/main/services/__tests__/pos.protocols.test.ts`: raw, STX/ETX, and ACK/NAK parsers, registry metadata, and device profiles.
- `src/main/services/__tests__/pos.serial-utils.test.ts`: HEX parsing, configuration validation, and sensitive-data redaction.
- `src/main/services/__tests__/pos.payment.test.ts`: duplicate prevention, active payment handling, and terminal states.
- `src/main/services/__tests__/pos.service.test.ts`: service lifecycle, simulator behavior, frame history, and redaction.
- `src/renderer/src/utils/weight.test.ts`: gram and kilogram conversion helpers.

Coverage reports are produced with the V8 provider and written to `coverage/`.

## Continuous Integration

The GitHub Actions workflow in `.github/workflows/ci.yml` runs on:

- Pushes to `feat/backend-core`, `main`, and `dev`.
- Pull requests targeting `main` and `dev`.

Pipeline steps:

1. Checkout the repository.
2. Install Node.js 26.x with npm caching.
3. Run `npm ci`.
4. Run `npm run lint`.
5. Run `npm run typecheck`.
6. Run `npm run test:coverage`.
7. Upload the coverage report as a build artifact.

## Engineering Conventions

- TypeScript is used in all processes. Shared contracts live in `src/shared/types` and are imported by main, preload, and renderer code.
- Renderer imports use the `@` alias, which maps to `src/renderer/src`.
- Business logic belongs in main-process services. IPC handlers validate input and delegate; they do not contain domain logic.
- Database access is encapsulated in model classes that extend `BaseModel`.
- Hardware access is isolated behind device interfaces and factories so that real and simulated implementations remain interchangeable.
- Device protocols are registered through the protocol registry instead of being hard-coded into the POS service.
- Renderer state is managed with Zustand stores. Services perform IPC calls; stores hold state; hooks coordinate lifecycle and subscriptions.
- New main-process code uses two-space indentation and no trailing semicolons. Renderer code follows the existing four-space indentation style.
- Commit messages and code identifiers are written in English. User-facing strings remain Persian.
- Changes should keep `npm run typecheck`, `npm run lint`, and the test suite green.

## Security and Operational Notes

- The application is local-first. It does not include a remote API, cloud synchronization, or telemetry.
- Card-reader frames are scanned for PAN and track-2 patterns. Matching payloads are redacted before being written to logs or returned to the renderer.
- Only masked card identifiers should be stored in the database. Raw card numbers and PIN data must never be persisted.
- The POS payment pipeline never treats a successful serial write as proof of payment. A terminal result requires a validated protocol response.
- Real payment commands are disabled for every protocol currently registered. Toshan Techno Q80 remains a raw-diagnostics profile because its payment protocol documentation is not available in this repository.
- Database backups contain all business and customer data. Store and transfer them as sensitive files.
- Restoring a backup replaces the live database file. Restart the application after a restore so that the SQLite connection is reopened against the restored file.
- The default `admin` account uses a placeholder password and no hashing. Before any shared or production deployment, replace the credential handling and add an authentication gate.

## Known Limitations

- No authentication or authorization layer is wired into the renderer, despite the presence of users and roles in the data model.
- The Q80 and all other registered POS profiles expose diagnostics only. No verified card-reader payment protocol is implemented.
- Scale and POS hardware configurations are kept in the main process for the current session and are not persisted to the settings table.
- The real scale parser assumes a fixed 4-byte little-endian frame. Other scale models require a matching parser implementation.
- Restoring a backup does not reopen the database connection automatically.
- `schema.md` and the runtime SQL models can diverge. The models are the source of truth.
- Monetary values are stored as SQLite `REAL`. For stricter accounting guarantees, integer minor units would be preferable in a future schema revision.
- Some IPC domains, such as users, activity logs, and inventory movement history, have services and preload methods but no dedicated renderer page.

## License

No license file is included in this repository. Treat the source as proprietary and internal unless a license is added by the project owner.
