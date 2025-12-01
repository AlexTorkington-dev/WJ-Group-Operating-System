# WJ Group Business OS

## Overview

This business operating system manages WJ Group operations across multiple divisions. The system now includes 7 main modules: CRM, Maintenance & Engineering, Transport Planning, Health & Safety, Human Resources, Projects, and Costing Portal. It features an intuitive web interface for sales teams, coordinators, and quality assurance personnel to manage customer interactions, monitor sales pipelines, and ensure quality standards. The system boasts a modern full-stack architecture with a React frontend using shadcn/ui and a Node.js/Express backend powered by PostgreSQL. Key capabilities include detailed company views with file attachments, a streamlined sales funnel with two divisions (DeckWright Sales and FireWright Sales), robust authentication, and customer spending data integration from Qlik Cloud dashboards. The system tracks current year spending, historical spending by year, lifetime totals, and products treated/anti-slipped for each customer. The ambition is to provide a comprehensive tool that streamlines operations, enhances customer engagement, and improves sales efficiency and quality management for businesses.

**Main Modules:**
1. **CRM** (blue) - Customer relationship management with companies, contacts, deals, activities, quotes
2. **Maintenance & Engineering** (green) - Equipment maintenance, work orders, facility management
3. **Transport Planning** (cyan) - Fleet management, route planning, delivery scheduling
4. **Health & Safety** (red) - Incident reporting, risk assessments, compliance tracking
5. **Human Resources** (purple) - Employee management, training records, HR documentation
6. **Projects** (amber) - Project management, task tracking, resource allocation
7. **Costing Portal** (orange) - Product costing and pricing across all divisions

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend is built with React 18, TypeScript, and Vite, using Wouter for client-side routing. UI components are sourced from shadcn/ui (built on Radix UI) and styled with Tailwind CSS, following design principles inspired by Linear and Carbon Design System for high information density. Typography uses Inter and JetBrains Mono, with custom theme support for light/dark modes. State management for server data relies on TanStack Query, while React Hook Form with Zod handles form validation, avoiding a global client state management library.

**Form UX Enhancements:**
- Searchable combobox component for company and contact selection
- Alphabetical sorting of all dropdown lists
- Automatic contact filtering by selected company
- Automatic validation and clearing of invalid selections
- Nullable value support with explicit "Clear selection" option
- Real-time search with keyboard navigation

**UI/UX Components (December 2025 Modernization):**
- **PageHeader**: Consistent page headers with title, description, icon, and optional action buttons
- **PageSection**: Content sections with optional titles and descriptions for better visual hierarchy
- **StatCard**: Metric display cards with variants (blue/green/orange/red) for dashboards
- **DataTable**: Enhanced data tables with sorting, filtering, column visibility, and pagination
- **StatusBadge**: Status taxonomy with 5 variants (default, success, warning, error, info)
- **CommandPalette**: Quick navigation with Cmd+K/Ctrl+K keyboard shortcut, searchable modules and actions
- **DivisionBadge**: Division-specific styling with brand colors (DeckWright orange, FireWright red, Timber green, Components blue)

**Design Tokens in index.css:**
- Division colors: `--division-deckwright`, `--division-firewright`, `--division-timber`, `--division-components`
- Status colors: `--status-success`, `--status-warning`, `--status-error`, `--status-info`
- Animation tokens: `--transition-fast` (150ms), `--transition-normal` (200ms), `--transition-slow` (300ms)
- Utility classes: `transition-all-fast`, `transition-all-normal`, `transition-all-slow` for micro-interactions

### Backend Architecture

The backend is developed with Express.js, Node.js, TypeScript, and ESM modules. It exposes a RESTful API with session-based authentication using secure cookie storage and middleware for logging and error handling. The data layer uses Drizzle ORM for type-safe interactions with PostgreSQL, employing a schema-first approach with TypeScript and Zod for runtime validation.

### Data Storage & Schema

The database is PostgreSQL, provisioned via Neon serverless. Core entities include Users, Companies, Contacts, Deals, Activities, Orders, Quality Issues, and Sales Funnel Entries. Sales Funnel Entries are division-specific (DeckWright/FireWright), support inline editing, deal-linking, and specialized fields for timber sales with a 6-stage workflow and species tracking. All currency is stored as pence and displayed as pounds. Foreign keys establish relationships between entities, and audit fields track changes.

**Deal Management Features:**
- Interactive kanban board with drag-and-drop reordering using dedicated drag handles
- Click navigation to deal detail pages (100ms debounce prevents accidental navigation after drag)
- Full CRUD operations: create, read, update, delete deals
- Multiple document attachments with type classification (PDF, Word, Excel) stored in Replit object storage
  - Document types: Quotation, Purchase Order, Inspection Report, Contract, Other
  - `dealDocuments` table tracks all attachments per deal with metadata (fileName, fileSize, fileType, uploadedById, uploadedAt)
  - Full CRUD for documents: upload, list, download, delete
- Deal detail pages display company info, contact info, activity timeline, and document management
- File size limit: 10MB per document
- Object storage configured with `DEFAULT_OBJECT_STORAGE_BUCKET_ID` environment variable
- API endpoints for documents:
  - GET /api/deals/:id/documents - list all documents for a deal
  - POST /api/deals/:id/documents/upload - upload new document with type
  - GET /api/deals/:id/documents/:docId/download - download document
  - DELETE /api/deals/:id/documents/:docId - delete document

Companies now include spending data fields imported from Qlik Cloud:
- `currentYearSpend` (integer, pence): Current year spending
- `yearlySpending` (jsonb): Historical spending by year stored as {year: amount in pence}
- `productsTreated` (text array): List of products treated for the customer
- `productsAntiSlipped` (text array): List of products anti-slipped for the customer

A CSV import feature allows bulk updates of customer spending data, with data displayed on company detail pages via the SpendingMetrics component.

**Quoting System:**
The system includes a comprehensive automated quoting system supporting all four WJ Group divisions:
- **Products**: Product catalog with division-specific items, pricing in pence, and unit of measure
- **Price Lists**: Division-specific price lists with effective dates
- **Quotes**: Full quote lifecycle (draft → sent → accepted/rejected/expired) with:
  - Quote number auto-generation (format: WJ -YY-XXXX)
  - Optional company/contact linking or custom customer details
  - Line items from product catalog or custom entries
  - Automatic calculation of subtotal, discount, VAT (20% default), and total
  - PDF generation via PDFKit library
  - Quote history tracking
- **Quote Line Items**: Support for product-based pricing or custom manual entries with:
  - Quantity, unit of measure, unit price
  - Optional measurement-based calculations (area, volume, length)
  - Automatic line total calculation

API endpoints for quoting:
- GET/POST /api/quotes - List and create quotes
- GET/PATCH/DELETE /api/quotes/:id - Quote CRUD operations
- GET /api/quotes/:id/pdf - Download quote as PDF
- GET /api/quotes/:quoteId/history - Quote change history
- GET/POST /api/products - Product catalog
- GET/POST/PATCH/DELETE /api/price-lists - Price list management
- GET/POST/PATCH/DELETE /api/quote-line-items - Line item management

**WJ Components Truss Costing System:**
A comprehensive costing calculator for truss manufacturing with:
- **Timber Products**: 34 timber products with dimensions (e.g., 47x22 TR26) and cost prices per metre stored in pence
- **Nail Plates**: 62 nail plate sizes with descriptions and cost prices per 100 units
- **Machines**: 7 machine types with operation times (seconds per operation)
- **Timber Lengths**: 15 standard lengths (2400mm to 6000mm) for wastage calculations
- **Drawing Extraction**: Automatic extraction of timber components from uploaded drawings
  - DXF files: Direct parsing using `dxf-parser` library with encoding detection (UTF-8 and Latin-1)
  - PDF files: AI-powered vision analysis using OpenAI GPT-4o to identify timber components
  - DWG files: Users prompted to export as DXF (requires external CAD software)
  - Extraction review UI allows users to verify and select extracted components before applying
  - Automatic matching of extracted dimensions to timber products in the database
  - Confidence scoring helps identify uncertain extractions for manual verification

Costing calculation logic:
- Timber cost: Rounds up to nearest available length, calculates price per metre × length × quantity × batch
- Nail plates: Price per plate × quantity × 2 (pair) × batch
- Machine shop: Total operation time × £0.30 per minute (MACHINE_COST_PER_MINUTE_PENCE = 30)
- Press labour: Batch ÷ output per hour × men count × £15/hour (PRESS_HOURLY_RATE_PENCE = 1500)
- Sell price: Total cost ÷ (1 - target gross margin)

Database tables:
- `componentTimberProducts`: Timber product catalog
- `componentNailPlates`: Nail plate catalog
- `componentMachines`: Machine definitions with operation times
- `componentTimberLengths`: Available timber lengths for wastage calculation
- `trussCostings`: Saved costing headers with totals and metadata
- `trussCostingTimberItems`: Timber items per costing
- `trussCostingNailPlates`: Nail plates per costing
- `trussCostingMachineOps`: Machine operations per costing
- `trussCostingDrawings`: Uploaded drawing files per costing

API endpoints:
- GET /api/components/timber-products - List all timber products
- GET /api/components/nail-plates - List all nail plates
- GET /api/components/machines - List all machines
- GET /api/components/timber-lengths - List available timber lengths
- GET/POST /api/components/costings - List and create costings
- GET/PATCH/DELETE /api/components/costings/:id - Costing CRUD operations
- POST /api/components/costings/:id/drawings/upload - Upload drawing file
- GET /api/components/costings/:id/drawings - List drawings
- GET /api/components/costings/:id/drawings/:drawingId/download - Download drawing
- POST /api/components/drawings/extract - Extract timber components from uploaded drawing file (PDF/DXF)

Pages:
- /costing/components/costings - Saved costings list
- /costing/components/costings/:id - Costing detail view
- /costing/components/calculator - Truss costing calculator

Costing number format: WJ-TC-YY-XXXX (e.g., WJ-TC-24-0001)

### Authentication & Authorization

Authentication uses local email/password authentication with bcrypt password hashing and session storage in PostgreSQL via `connect-pg-simple`. This replaces the previous Replit Auth system to enable users to switch between development and production accounts on the same browser. Key features include:

- **Email/Password Authentication**: Local authentication using Passport.js with bcrypt-hashed passwords
- **Password Reset System**: Self-service password reset accessible at `/request-reset` that generates time-limited reset tokens
- **Admin Password Reset Tools**: Admin users can generate password reset links for any user via `/admin/password-reset`
- **Account Security**: Rate limiting, account lockout after failed attempts, and password complexity requirements
- **Session Management**: Secure session cookies stored in PostgreSQL

The password reset system is designed for environments without email service configuration:
- Users request reset links by entering their email at `/request-reset`
- Reset links are displayed directly in the browser (1-hour expiration, single-use)
- Tokens are bcrypt-hashed before database storage
- Admin users can generate reset links for other users when needed

Authorization uses role-based access control with an `isAdmin` middleware protecting admin-only endpoints. Admin users have access to special tools like the Activity Linkage Auto-Fix utility at `/admin/fix-activities` and the Password Reset Manager at `/admin/password-reset`. Admin-only sidebar links are filtered based on user role.

### Development & Deployment

The development workflow uses `npm run dev` for local development, TypeScript for type checking, and Drizzle Kit for database migrations. Production builds use Vite for the client and esbuild for the server. The system supports Replit-specific features like a runtime error overlay, Cartographer plugin, dev banner, and automatic HTTPS.

## External Dependencies

### Third-Party Services

-   **Authentication:** Replit Auth (OpenID Connect)
-   **Database:** Neon serverless PostgreSQL

### UI Component Libraries

-   **Radix UI Primitives:** Accessible, unstyled components.
-   **lucide-react:** Icon library.
-   **cmdk:** Command palette.
-   **date-fns:** Date manipulation.
-   **vaul:** Drawer component.

### Form & Validation

-   **react-hook-form:** Form state management.
-   **@hookform/resolvers:** Zod integration for React Hook Form.
-   **zod:** Schema validation.
-   **drizzle-zod:** Generates Zod schemas from Drizzle.

### Build & Development Tools

-   **Vite:** Fast build tool.
-   **esbuild:** JavaScript bundler.
-   **TypeScript:** Type system.
-   **Tailwind CSS:** Utility-first CSS framework.
-   **PostCSS with autoprefixer:** CSS processing.