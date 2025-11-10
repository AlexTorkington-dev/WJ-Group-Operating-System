# CRM System

## Overview

This is a comprehensive Customer Relationship Management (CRM) system built for managing business relationships across the entire customer lifecycle. The application enables users to track companies, contacts, deals, activities, orders, and quality issues through an intuitive web interface. The system is designed for sales teams, coordinators, and quality assurance personnel to efficiently manage customer interactions, monitor sales pipelines, and ensure quality standards.

The application follows a modern full-stack architecture with a React-based frontend using shadcn/ui components and a Node.js/Express backend powered by PostgreSQL for data persistence.

## Recent Changes (November 2025)

### Sales Funnel Division Restructure (November 10, 2025)
Simplified sales funnel module to two divisions with updated branding:

**Changes Made:**
- **Removed FR Treatment Funnel**: Eliminated the Fire Retardant Treatment division entirely
  - Deleted renderFRTreatmentTable function and associated UI components
  - Removed FR Treatment from sales funnel entries grouping logic
  - Updated handleAddEntry to only support DeckWright division
- **Renamed Fire Sales to FireWright Sales**: Rebranded timber sales division for consistency
  - Updated all references throughout the application
  - Modified dialog titles, card headers, and state management
  - Updated data-testid attributes for testing
- **Renamed DeckWright Service Sales to DeckWright Sales**: Simplified division naming
  - Streamlined card titles and descriptions
  - Updated throughout the UI for cleaner branding

**Result**: Sales Funnel now features two divisions:
1. **DeckWright Sales** - Decking service sales
2. **FireWright Sales** - Timber sales with species tracking, 6-stage workflow, auto-calculating value/margin

### Authentication & UI Fixes for Published Deployment (November 10, 2025)
Fixed critical issues preventing new users from accessing the published CRM:

**Authentication Redirect:**
- Added 401 error detection in Sales Funnel page to redirect unauthenticated users to login
- New users (Adis, Zac) now properly redirected to `/api/login` when accessing protected pages
- Error detection checks for both "401" and "Unauthorized" in error messages
- Prevents silent failures where queries return empty arrays instead of prompting login

**Fire Sales Dialog Fix:**
- Fixed stale state issue where Fire Sales dialog showed "Add FR Treatment Entry" instead of "Add Fire Sales Entry"
- Added `key={addDivision}` prop to DialogContent to force re-rendering when division changes
- Dialog title now correctly updates based on the selected division

**Implementation:**
- Sales Funnel page (`client/src/pages/sales-funnel.tsx`): Added useEffect to monitor query errors and redirect on 401
- All queries now include `retry: false` and error tracking for immediate 401 detection
- Toast notification shown before redirect: "You are logged out. Logging in again..."

### Fire Sales Division Implementation (November 10, 2025)
Implemented complete Fire Sales division as third funnel in Sales Funnel module with dedicated schema, specialized fields, and auto-calculating value/margin:

**Features Added:**
- **Dedicated Table**: `fire_sales_funnel_entries` with specialized fields for timber sales
- **Species Tracking**: 17 wood types (Eucalyptus Ply, BF Eucalyptus core Ply, Birch Ply, Pine Ply, Larch, Cedar, Spruce, Pine, Ash, Accoya, Oak, Thermo Pine, Thermo Ash, Thermo Ayous, Thermo Spruce, Thermo Tulipwood, Douglas Fir, Thermo Radiata Pine)
- **Stage Workflow**: 6 stages (outstanding, on-site, treated, kilning, ready to collect, invoiced)
- **Customer Linking**: Company search with typeahead (Command/Combobox pattern)
- **Auto-Calculations**: Value = quantity × pricePerCube, Margin = value × marginPercent
- **Monthly Grouping**: Current/Next/Following month tables with totals
- **Inline Editing**: All fields editable with auto-calculation on change
- **Currency Handling**: Prices stored as pence (integers), displayed as pounds (£)

**Implementation Details:**
1. **Schema** (`shared/schema.ts`): Added `fire_sales_funnel_entries` table with fields for customer, species, quantity, uptake, pricePerCube, stage, value, marginPercent, marginPounds, etc.
2. **Storage** (`server/storage.ts`): CRUD methods for Fire Sales entries
3. **API Routes** (`server/routes.ts`): GET/POST/PUT/DELETE endpoints with Zod validation and defensive recalculation
4. **Frontend** (`client/src/pages/sales-funnel.tsx`): Fire Sales card with 3 monthly tables, CREATE form with auto-calculations, inline editing

**Testing:**
- E2E playwright test passed successfully
- Verified CREATE flow, auto-calculations (Value £125.00, Margin £25.00), currency conversion, and data persistence
- Confirmed species/stage dropdowns, customer search, and inline editing work correctly

### Margin Calculation Bug Fixes
Fixed critical percentage scaling bug affecting the DeckWright sales funnel where marginPercent was incorrectly treated as currency (multiplied/divided by 100) instead of a plain percentage value:

**Issues Resolved:**
- CREATE form: marginPercent input was converting to/from pennies (20% stored as 2000 instead of 20)
- Inline edit: marginPercent displayed incorrectly and didn't trigger auto-calculation of marginPounds
- Display function: formatPercent was dividing by 100, showing "0.20%" instead of "20.00%"

**Fixes Applied:**
1. **Frontend CREATE form** - Removed currency conversion, marginPercent now stored as plain number (20 for 20%)
2. **Frontend inline edit** - Added client-side auto-calculation when value or marginPercent changes:
   - When user edits value: `marginPounds = Math.round(newValue × marginPercent / 100)`
   - When user edits marginPercent: `marginPounds = Math.round(value × newMarginPercent / 100)`
3. **Display function** - formatPercent now displays plain number without division
4. **Backend PUT route** - Added defensive recalculation when value or marginPercent present in update

**Testing:**
- E2E tests passed for both CREATE and EDIT flows
- Verified auto-calculation triggers immediately in UI before save
- Confirmed persisted values are correct after all operations

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System:**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server
- Wouter for client-side routing (lightweight alternative to React Router)

**UI Component Library:**
- shadcn/ui component system built on Radix UI primitives
- Tailwind CSS for styling with a custom design system
- Design philosophy follows Linear's modern productivity aesthetic with Carbon Design System principles
- Typography: Inter for UI text, JetBrains Mono for data fields
- Custom theme system supporting light/dark modes via CSS variables

**State Management:**
- TanStack Query (React Query) for server state management and caching
- React Hook Form with Zod for form validation
- No global client state management library (relying on server state and local component state)

**Design Rationale:**
The frontend prioritizes information density and workflow efficiency over visual flourish. This makes sense for a utility-focused enterprise application where users need to quickly scan data, perform actions, and navigate between different modules (companies, contacts, deals, etc.). The component library choice (shadcn/ui) provides consistency while remaining customizable.

### Backend Architecture

**Server Framework:**
- Express.js running on Node.js
- TypeScript for type safety across the stack
- ESM module system (type: "module" in package.json)

**API Design:**
- RESTful API endpoints organized by resource type
- Session-based authentication with secure cookie storage
- Middleware for request logging and error handling
- Raw body capture for webhook validation scenarios

**Database Layer:**
- Drizzle ORM for type-safe database interactions
- PostgreSQL as the primary database (via Neon serverless)
- Schema-first approach with TypeScript types generated from Drizzle schema
- Zod schemas for runtime validation (generated from Drizzle using drizzle-zod)

**Authentication:**
- Replit Auth (OpenID Connect) integration via Passport.js
- Session storage in PostgreSQL using connect-pg-simple
- Secure session cookies with configurable settings based on environment
- User profile data synchronized from OIDC provider

**Design Rationale:**
The backend uses a traditional server-rendered approach with session-based auth rather than JWT tokens, which simplifies security concerns and works well within the Replit ecosystem. Drizzle ORM provides type safety while maintaining SQL transparency, avoiding the complexity of heavier ORMs.

### Data Storage & Schema

**Database:**
- PostgreSQL (provisioned via Neon serverless for Replit deployment)
- Connection pooling via @neondatabase/serverless with WebSocket support

**Core Entities:**
1. **Users** - Authentication and user profiles (email, name, role, profile image)
2. **Companies** - Business entities (name, industry, website, contact info, notes)
3. **Contacts** - Individual people at companies (name, email, phone, position, company relationship)
4. **Deals** - Sales opportunities (title, value, stage, expected close date, relationships to companies/contacts)
5. **Activities** - Interaction logs (type, date, duration, description, related entities)
6. **Orders** - Sales funnel tracking (stage, value, dates, relationships to deals/companies)
7. **Quality Issues** - Problem tracking (title, severity, status, description, relationships)
8. **Sales Funnel Entries** - Division-specific (DeckWright/FR Treatment) sales tracking with monthly grouping, inline editing, and deal-linking capabilities. Entries can be linked to existing deals which automatically move to Closed Won status.
9. **Fire Sales Funnel Entries** - Timber sales tracking (dedicated table) with species selection (17 wood types), stage workflow (6 stages), customer linking, monthly grouping, and auto-calculating value/margin fields. All currency stored as pence (integers), displayed as pounds (£).
10. **Sessions** - Session storage for authentication

**Relationships:**
- Foreign keys establish relationships between entities (e.g., contacts → companies, deals → contacts/companies)
- Soft references via IDs with Drizzle relations defined
- Audit fields (createdAt, updatedAt, createdById) for tracking changes

**Design Rationale:**
The schema supports a typical CRM workflow: companies contain contacts, contacts are associated with deals, deals progress through stages and become orders, activities log all interactions, and quality issues track problems. The relational structure allows for comprehensive reporting and filtering.

### Development & Deployment

**Development Workflow:**
- Local development via `npm run dev` with hot module replacement
- TypeScript type checking via `npm run check`
- Database migrations via Drizzle Kit (`npm run db:push`)

**Build & Production:**
- Vite builds the client to `dist/public`
- esbuild bundles the server to `dist/index.js`
- Production runs compiled JavaScript with NODE_ENV=production

**Replit-Specific Features:**
- Runtime error overlay plugin for development
- Cartographer plugin for code navigation
- Dev banner for Replit environment
- Automatic HTTPS in production, HTTP in development

## External Dependencies

### Third-Party Services

**Authentication:**
- Replit Auth (OpenID Connect) - provides user authentication via `ISSUER_URL` and `REPL_ID`
- Requires `SESSION_SECRET` environment variable for session encryption

**Database:**
- Neon serverless PostgreSQL - requires `DATABASE_URL` environment variable
- WebSocket connection support for serverless compatibility

### UI Component Libraries

**Radix UI Primitives:**
- Comprehensive set of unstyled, accessible components (@radix-ui/react-*)
- Includes: dialog, dropdown, popover, select, tabs, toast, sidebar, and 20+ other primitives
- Chosen for accessibility compliance and flexibility

**Supporting Libraries:**
- lucide-react - Icon library for consistent iconography
- cmdk - Command palette component
- date-fns - Date manipulation and formatting
- vaul - Drawer component for mobile interactions

### Form & Validation

- react-hook-form - Form state management with minimal re-renders
- @hookform/resolvers - Integrates Zod with React Hook Form
- zod - Schema validation for runtime type checking
- drizzle-zod - Generates Zod schemas from Drizzle database schema

### Build & Development Tools

- Vite - Fast build tool with HMR
- esbuild - JavaScript bundler for production server build
- TypeScript - Type system for entire codebase
- Tailwind CSS - Utility-first CSS framework
- PostCSS with autoprefixer - CSS processing