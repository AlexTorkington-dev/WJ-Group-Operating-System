# WJ Group Business OS

## Overview
The WJ Group Business OS is a comprehensive operating system designed to manage diverse operations across multiple divisions, including CRM, Maintenance & Engineering, Transport Planning, Health & Safety, Human Resources, Projects, and a Costing Portal. It features an intuitive web interface for sales, coordination, and quality assurance, enhancing customer interaction, sales pipeline monitoring, and quality control. The system provides detailed company views with file attachments, a streamlined sales funnel for DeckWright and FireWright divisions, robust authentication, and integrated customer spending data from Qlik Cloud, encompassing current year, historical, and lifetime spending, as well as product treatment details. The ambition is to streamline operations, enhance customer engagement, and improve sales efficiency and quality management.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
The frontend uses React 18, TypeScript, and Vite, with Wouter for routing. UI components are built with shadcn/ui (Radix UI) and styled with Tailwind CSS, inspired by Linear and Carbon Design System for high information density. It supports light/dark modes and uses Inter and JetBrains Mono fonts. State management for server data uses TanStack Query, and form validation is handled by React Hook Form with Zod. The UI includes enhanced forms, consistent page headers, content sections, metric display cards, enhanced data tables, status badges, a command palette, and division-specific styling.

### Backend
The backend is built with Express.js, Node.js, TypeScript, and ESM modules, providing a RESTful API. It uses session-based authentication with secure cookie storage. Drizzle ORM is used for type-safe PostgreSQL interactions with a schema-first approach and Zod for runtime validation.

### Data Storage & Schema
The system uses a PostgreSQL database, provisioned via Neon serverless. Core entities include Users, Companies, Contacts, Deals, Activities, Orders, Quality Issues, and Sales Funnel Entries. Sales Funnel Entries are division-specific and support a 6-stage workflow for timber sales. All currency is stored as pence. Companies include spending data (`currentYearSpend`, `yearlySpending`, `productsTreated`, `productsAntiSlipped`) imported via CSV from Qlik Cloud.

**Key Features:**
- **Deal Management:** Kanban board with drag-and-drop, full CRUD operations, multiple document attachments stored in Replit object storage (up to 10MB per document).
- **Quoting System:** Automated quoting for all four divisions with product catalog, price lists, auto-generated quote numbers, line items (product-based or custom), automatic calculations, PDF generation via PDFKit, and quote history.
- **WJ Components Truss Costing System:** Comprehensive costing calculator for truss manufacturing. It integrates timber products, nail plates, machine operation times, and timber lengths for wastage calculation. Supports automatic extraction of timber components from DXF files using `dxf-parser` and PDF files using OpenAI GPT-4o vision analysis, with a UI for review and verification. Calculates timber, nail plate, machine shop, and press labor costs, and a final sell price based on target gross margin.
  - **Canonical 5-Layer Cost Model:** Backend CostingEngine (`server/services/costing.ts`) implements a structured cost model: (1) Product Definition → (2) Bill of Materials → (3) Routing/Operations → (4) Cost Aggregation → (5) Commercial Overlay. Shared interfaces in `shared/costing.ts` with constants: PRESS_HOURLY_RATE_PENCE=1500, MACHINE_COST_PER_MINUTE_PENCE=30.
  - **Calculation API:** POST `/api/components/costings/calculate` endpoint for backend-authoritative calculations. Frontend retains real-time calculations for UX, with backend serving as canonical source.
  - **Key Formulas:** Timber cost = pricePerMetre × (costedLengthMm/1000) × quantity × batchQty; Nail plate = (costPricePence/100) × 2 × quantity × batchQty; Machine = (totalTimeSeconds/60) × 30p; Press = (batchQty/pressOutputPerHour) × pressMenCount × £15/hr; Sell price = costPerUnit / (1 - margin).
- **HR Training Matrix:** Manages employee training records across categories (Machine Training, COSHH, Other Certifications) and specific courses. Tracks training status (completed with date, required, not required) for sub-columns (Training Doc, SSoW, RA) for 22 factory workers. Data is imported from Excel.

### Authentication & Authorization
Authentication uses local email/password authentication with bcrypt hashing and session storage in PostgreSQL (via `connect-pg-simple`), replacing Replit Auth. Features include a self-service password reset system at `/request-reset` (token displayed in browser, 1-hour expiration) and admin tools for generating reset links. Authorization uses role-based access control with an `isAdmin` middleware.

### Development & Deployment
Development uses `npm run dev`, TypeScript, and Drizzle Kit for migrations. Production builds use Vite for the client and esbuild for the server. Supports Replit-specific features like a runtime error overlay, Cartographer plugin, dev banner, and automatic HTTPS.

## External Dependencies

### Third-Party Services
-   **Database:** Neon serverless PostgreSQL
-   **Object Storage:** Replit Object Storage
-   **AI Vision API:** OpenAI GPT-4o (for PDF drawing analysis)

### Libraries and Frameworks
-   **React:** Frontend framework
-   **Wouter:** Client-side routing
-   **shadcn/ui (Radix UI):** UI component library
-   **Tailwind CSS:** Styling framework
-   **TanStack Query:** Server state management
-   **React Hook Form:** Form management
-   **Zod:** Schema validation
-   **Drizzle ORM:** PostgreSQL ORM
-   **Express.js:** Backend framework
-   **Node.js:** Server runtime
-   **TypeScript:** Language
-   **bcrypt:** Password hashing
-   **Passport.js:** Authentication middleware
-   **connect-pg-simple:** PostgreSQL session store
-   **PDFKit:** PDF generation
-   **dxf-parser:** DXF file parsing
-   **lucide-react:** Icon library
-   **cmdk:** Command palette
-   **date-fns:** Date manipulation
-   **vaul:** Drawer component
-   **drizzle-zod:** Zod schemas from Drizzle
-   **Vite:** Build tool
-   **esbuild:** JavaScript bundler
-   **PostCSS:** CSS processing