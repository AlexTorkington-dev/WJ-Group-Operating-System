# CRM System

## Overview

This comprehensive Customer Relationship Management (CRM) system manages business relationships across the entire customer lifecycle. It allows users to track companies, contacts, deals, activities, orders, and quality issues through an intuitive web interface. The system is designed for sales teams, coordinators, and quality assurance personnel to efficiently manage customer interactions, monitor sales pipelines, and ensure quality standards. It features a modern full-stack architecture with a React-based frontend using shadcn/ui components and a Node.js/Express backend powered by PostgreSQL. Key capabilities include detailed company views with file attachments, a streamlined sales funnel with two divisions (DeckWright Sales and FireWright Sales), and robust authentication.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Updates

### Activity-Company Linking System (November 11, 2025)

Implemented comprehensive activity-company linking to ensure activities are properly connected to companies, solving a critical data integrity issue where 99.9% of activities lacked company associations.

**Problem Solved:**
- Only 5 out of 5,029 activities (0.1%) were linked to companies
- Company detail pages showed no activities despite thousands existing in the system
- No automatic linking when creating activities via contacts

**Solution Implemented:**

1. **Automatic Linking on Creation:**
   - Contact selection auto-populates `companyId` from contact's company
   - Frontend validates and shows toast notification if contact has no company
   - Cache invalidation ensures company pages refresh immediately

2. **Backend Validation & Reconciliation:**
   - `createActivity()` and `updateActivity()` auto-resolve `companyId` from `contactId`
   - Validates contact/company alignment to prevent mismatched data
   - Rejects submissions with conflicting contact/company pairs

3. **Dual-Source Activity Queries:**
   - Company detail pages show activities from TWO sources:
     - Direct: `activities.companyId = companyId`
     - Contact-based: Activities linked via `contactId → contact.companyId`
   - Database-level ordering and map-based deduplication
   - Complete activity history visible on company pages

4. **Historical Data Migration:**
   - Pattern-matching migration linked 2,894 legacy activities:
     - 967 linked via company name in title (e.g., "Meeting with Acme Corp")
     - 1,927 linked via contact full name in title (e.g., "Call with John Smith")
   - Increased company linkage from 0.1% to 57.6%
   - Remaining 2,130 activities (42.4%) have generic titles without clear company/contact references

**Technical Implementation:**
- Frontend: `client/src/pages/activities.tsx` with watch-based form updates
- Backend: `server/storage.ts` reconciliation in create/update methods
- UI: `client/src/pages/company-detail.tsx` with dual-source activity display
- Migration: SQL pattern matching using `LOWER()` and `LIKE` operations

**User Value:**
- Complete activity history visible on company pages
- No manual linking required when logging activities
- Data integrity enforced automatically
- Historical data recovered through intelligent pattern matching

### Activity Data Correction (November 11, 2025)

Performed comprehensive data integrity audit and correction of all call and meeting activities, fixing critical mismatches where activities were linked to incorrect companies.

**Problem Identified:**
- Pattern-matching migration had linked activities to companies based on names in titles
- Did not verify that contacts actually worked at those companies
- Example: "Outgoing call to Mike Edwards" linked to Jon Walker Timber Products, but Mike Edwards actually works at International Plywood
- 573 activities had incorrect company assignments

**Activities Corrected:**
- **573 activities** re-linked from wrong companies to correct companies based on contact relationships
- **19 Arnold Laver meetings** linked to proper location-specific companies
- **Notable corrections:**
  - Richard Simmonds calls (9+) → C.B North Ltd ❌ → Falcon Timber ✓
  - Mike Edwards calls → Jon Walker Timber ❌ → International Plywood ✓
  - John Davidson calls (2) → Russwood Ltd ❌ → The Timber Group ✓
  - Barry Sowersby calls → Park and Leisure ❌ → Jewsons ✓
  - brian mackie calls (5+) → BW Timber ❌ → Meyer Timber Limited ✓
  - Sam Deacon calls (20+) → Emmerson Kitney ❌ → Specialised Panel Products Ltd ✓
  - Nigel Taylor calls (2) → Taylor Roberts LTD ❌ → Decor Acoustics ✓
  - John Wood calls (3) → Russwood Ltd ❌ → Altripan UK ✓

**Technical Implementation:**
- SQL query to match activity titles with contact names (unique names only)
- Automated linking of both `contact_id` and `company_id` based on contact relationships
- Location-based matching for Arnold Laver branches (Bradford, Manchester, Borehamwood, etc.)
- Verification queries to confirm zero contact-company mismatches remain

**Final Statistics:**
- Total calls & meetings: 5,029
- Linked to companies: 2,918 (58.0%)
- Remaining orphaned: 2,111 (42.0% - generic titles without identifiable contacts/companies)
- **Contact-company mismatches: 0** (100% data integrity for linked activities)

**User Value:**
- Analytics now reflect accurate engagement with correct companies
- Revenue-per-interaction ratios are reliable for decision-making
- Company activity histories show true relationship patterns
- No phantom activities on wrong company pages

### Activity-Revenue Analytics (November 11, 2025)

Added comprehensive analytics with **efficiency-based classification** to identify which customer relationships deliver the best return on engagement effort. The system rewards high revenue with low effort as the ultimate success metric.

**Organization-Wide Analytics Dashboard:**
- **Summary Cards**: Total interactions, total revenue, and count of efficient success companies
- **Scatter Plot Visualization**: Efficiency analysis with color-coded classifications
  - **Green dots**: Efficient Success (low activity + high revenue = best ROI)
  - **Orange dots**: Engaged Success (high activity + high revenue = good but less efficient)
  - **Red dots**: Time-Wasting (high activity + low revenue = poor ROI)
  - **Gray dots**: Balanced (all other combinations)
- **Percentile-Based Classification**: Companies ranked using 25th/75th percentile thresholds
  - Efficient: P75+ revenue + P25- activity
  - Engaged: P75+ revenue + P75+ activity
  - Time-Wasting: P75+ activity + P25- revenue
  - Balanced: All other combinations
- **Comparison Table**: Full company breakdown with interactions, revenue, efficiency ratios, and classifications

**Company-Level Analytics Tab:**
- **Engagement Metrics**: Call count, meeting count, total interactions
- **Revenue Breakdown**: Revenue by source (closed won deals, DeckWright funnel, FireWright funnel)
- **Monthly Trends**: Activity and revenue trends over the past 90 days
- **Efficiency Indicators**: Activity-to-revenue ratio showing return on engagement effort

**Technical Implementation:**
- Backend aggregation method `getActivityRevenueAnalytics()` in storage layer
- Revenue normalization: deals stored in pounds, funnel entries stored in pence (converted to pounds for analysis)
- API endpoint `/api/analytics/activity-revenue` with optional `companyId` parameter
- 90-day default time window with monthly granularity
- Activity types limited to calls and meetings (excludes notes and emails)
- Standard TanStack Query patterns for consistent error handling and caching
- Recharts library for scatter plot visualization

**User Value:**
- Quickly identify high-value customers requiring continued engagement
- Spot time-wasting relationships with high effort but low returns
- Make data-driven decisions about where to focus sales and relationship efforts
- Track engagement effectiveness over time

### Company Detail Kanban Board & Deals Summary (November 11, 2025)

Transformed the company detail page Deals tab into a drag-and-drop kanban board with visual deal summaries for quick pipeline insights.

**Kanban Board Features:**
- **4-Stage Pipeline**: Qualified → Quoted → Closed Won → Closed Lost
- **Drag-and-Drop**: Move deals between stages by dragging cards
- **Stage Metrics**: Each column shows count and total value
- **Real-time Updates**: Changes sync immediately via API mutation
- **Responsive Layout**: Adapts from 1 column (mobile) to 4 columns (desktop)

**Deals Summary (Company Overview):**
- **Open Deals Total**: Combined value of Qualified + Quoted deals
- **Closed Won Total**: Total value of all won deals
- **Deal Counts**: Number of deals in each category
- **Auto-updates**: Refreshes when deal stages change

**Technical Implementation:**
- DndKit library for drag-and-drop with sortable/droppable components
- Mutation invalidates both `/api/deals` and `/api/companies/:id/details` queries
- Stage totals calculated client-side and displayed in pounds (£)
- Fixed critical bug: Added `id={stage.value}` to SortableContext for proper drag target resolution

**User Value:**
- Quickly see "what is live and what is not" at a glance
- Manage deals without leaving company view
- Visual pipeline shows deal progression instantly

## System Architecture

### Frontend Architecture

**Framework & Build System:** React 18 with TypeScript, Vite for building, and Wouter for client-side routing.

**UI Component Library:** shadcn/ui components built on Radix UI primitives, styled with Tailwind CSS. The design follows Linear's aesthetic and Carbon Design System principles, prioritizing information density and workflow efficiency. Typography uses Inter and JetBrains Mono, with a custom theme supporting light/dark modes.

**State Management:** TanStack Query for server state management and caching, React Hook Form with Zod for form validation. No global client state management library.

### Backend Architecture

**Server Framework:** Express.js running on Node.js with TypeScript and ESM module system.

**API Design:** RESTful API endpoints, session-based authentication with secure cookie storage, middleware for logging and error handling.

**Database Layer:** Drizzle ORM for type-safe interactions with PostgreSQL (via Neon serverless). Uses a schema-first approach with TypeScript types and Zod for runtime validation.

**Authentication:** Replit Auth (OpenID Connect) integration via Passport.js, with session storage in PostgreSQL using connect-pg-simple. Secure session cookies and synchronized user profile data from OIDC provider.

### Data Storage & Schema

**Database:** PostgreSQL, provisioned via Neon serverless, using connection pooling.

**Core Entities:**
- **Users:** Authentication and profiles.
- **Companies:** Business entities with contact info and notes.
- **Contacts:** Individuals linked to companies.
- **Deals:** Sales opportunities with value, stage, and related entities.
- **Activities:** Interaction logs.
- **Orders:** Sales funnel tracking, linked to deals/companies.
- **Quality Issues:** Problem tracking.
- **Sales Funnel Entries:** Division-specific sales tracking (DeckWright/FireWright) with monthly grouping, inline editing, and deal-linking. Includes specialized fields for timber sales (Fire Sales Funnel Entries) with species tracking, a 6-stage workflow, customer linking, and auto-calculating value/margin. All currency is stored as pence and displayed as pounds.
- **Sessions:** For authentication.

**Relationships:** Foreign keys establish relationships between entities, with audit fields for tracking changes.

### Development & Deployment

**Development Workflow:** Local development with `npm run dev`, TypeScript type checking, and Drizzle Kit for database migrations.

**Build & Production:** Vite builds the client, esbuild bundles the server. Production runs compiled JavaScript.

**Replit-Specific Features:** Runtime error overlay, Cartographer plugin, dev banner, and automatic HTTPS in production.

## External Dependencies

### Third-Party Services

**Authentication:**
- **Replit Auth (OpenID Connect):** Used for user authentication, requiring `ISSUER_URL`, `REPL_ID`, and `SESSION_SECRET` environment variables.

**Database:**
- **Neon serverless PostgreSQL:** Requires `DATABASE_URL` environment variable and supports WebSocket connections.

### UI Component Libraries

- **Radix UI Primitives:** Provides unstyled, accessible components like dialogs, dropdowns, and tabs.
- **lucide-react:** Icon library.
- **cmdk:** Command palette component.
- **date-fns:** Date manipulation and formatting.
- **vaul:** Drawer component.

### Form & Validation

- **react-hook-form:** Form state management.
- **@hookform/resolvers:** Integrates Zod with React Hook Form.
- **zod:** Schema validation for runtime type checking.
- **drizzle-zod:** Generates Zod schemas from Drizzle database schemas.

### Build & Development Tools

- **Vite:** Fast build tool.
- **esbuild:** JavaScript bundler.
- **TypeScript:** Type system.
- **Tailwind CSS:** Utility-first CSS framework.
- **PostCSS with autoprefixer:** CSS processing.