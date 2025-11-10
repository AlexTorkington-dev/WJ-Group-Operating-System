# CRM System

## Overview

This comprehensive Customer Relationship Management (CRM) system manages business relationships across the entire customer lifecycle. It allows users to track companies, contacts, deals, activities, orders, and quality issues through an intuitive web interface. The system is designed for sales teams, coordinators, and quality assurance personnel to efficiently manage customer interactions, monitor sales pipelines, and ensure quality standards. It features a modern full-stack architecture with a React-based frontend using shadcn/ui components and a Node.js/Express backend powered by PostgreSQL. Key capabilities include detailed company views with file attachments, a streamlined sales funnel with two divisions (DeckWright Sales and FireWright Sales), and robust authentication.

## User Preferences

Preferred communication style: Simple, everyday language.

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