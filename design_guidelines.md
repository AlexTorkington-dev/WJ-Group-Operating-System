# CRM System Design Guidelines

## Design Approach

**Selected Approach:** Design System (Hybrid)
**Primary Reference:** Linear's modern productivity aesthetic + Carbon Design System principles
**Justification:** This CRM is a utility-focused, information-dense enterprise application where efficiency, data clarity, and daily usability are paramount. The hybrid approach combines Linear's clean, modern interface design that makes work enjoyable with Carbon Design's robust patterns for handling complex data structures and enterprise workflows.

## Core Design Principles

1. **Information Clarity:** Prioritize scannable layouts, clear hierarchy, and efficient data density
2. **Workflow Efficiency:** Minimize clicks, provide quick actions, maintain consistency across modules
3. **Role-Based Clarity:** Each dashboard and view should be optimized for its user type (sales, coordinators, quality)
4. **Professional Restraint:** Clean, business-appropriate aesthetic without unnecessary visual flourish

## Typography System

**Font Families:**
- Primary: Inter (via Google Fonts CDN) - for all UI text, labels, and body content
- Monospace: JetBrains Mono - for data fields, IDs, timestamps

**Typography Hierarchy:**
- Page Titles: text-2xl font-semibold (32px)
- Section Headers: text-xl font-semibold (24px)
- Card/Module Titles: text-lg font-medium (20px)
- Body Text: text-base font-normal (16px)
- Labels/Meta: text-sm font-medium (14px)
- Captions/Timestamps: text-xs font-normal (12px)

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, and 16
- Tight spacing (gaps, small padding): 2, 4
- Standard spacing (card padding, margins): 6, 8
- Section spacing: 12, 16

**Grid Structure:**
- Main application: Sidebar navigation (w-64) + Content area (flex-1)
- Dashboard layouts: 12-column grid system (grid-cols-12)
- Card grids: 1-2-3 responsive columns (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
- Data tables: Full-width with horizontal scroll on mobile

**Container Widths:**
- Full application: max-w-full
- Form containers: max-w-2xl
- Modal dialogs: max-w-4xl for complex forms, max-w-xl for simple confirmations

## Component Library

### Navigation & Layout

**Sidebar Navigation (Fixed Left):**
- Persistent navigation with logo at top
- Grouped menu items (Contacts, Deals, Activities, Sales Funnel, Quality, Reports)
- Active state indicator (border-l-4 on active item)
- User profile dropdown at bottom
- Responsive: Collapses to icon-only on tablet, full hamburger menu on mobile

**Top Bar:**
- Search bar (prominent, w-96 on desktop)
- Quick action button (+ New) with dropdown for Contact/Deal/Activity/Issue
- Notifications bell icon
- User avatar with dropdown
- Height: h-16, border-b separator

**Breadcrumb Navigation:**
- Below top bar for deep navigation
- text-sm with separator icons
- Clickable parent levels

### Dashboard Components

**Statistics Cards (KPI Overview):**
- Grid of 4 cards per row on desktop (grid-cols-4)
- Each card: p-6, rounded-lg border
- Large number (text-3xl font-bold)
- Label below (text-sm)
- Small trend indicator (+/- percentage with up/down icon)

**Pipeline View (Deal Stages):**
- Horizontal kanban-style columns
- Each stage column: min-w-80, scrollable
- Deal cards within columns: compact, draggable appearance
- Deal card structure: Company name, value, owner, days in stage

**Activity Timeline:**
- Left-aligned timeline with icon indicators
- Activity type icon (call/meeting/visit) with connecting line
- Card structure: Title, customer name, date/time, quick notes preview
- "Load More" at bottom

**Recent Items Lists:**
- Compact table view (not full data table)
- 3-4 key columns visible
- Row height: h-12
- "View All" link at bottom

### Forms & Data Entry

**Form Layout:**
- Two-column layout for related fields (grid-cols-2 gap-6)
- Single column for complex fields (descriptions, notes)
- Field groups with subtle section headers
- Required field indicators (asterisk)
- Inline validation messages (text-sm below input)

**Input Fields:**
- Standard height: h-10
- Text inputs: w-full, px-4, rounded border
- Textareas: min-h-32 for notes/descriptions
- Dropdowns: Native select styling enhanced with custom arrow icon
- Date pickers: Standard input with calendar icon
- Search inputs: with magnifying glass icon prefix

**Form Actions:**
- Right-aligned button group at bottom
- Primary action (Submit/Save) + Secondary (Cancel)
- Loading states on submission
- Sticky footer for long forms (fixed bottom on scroll)

### Data Tables

**Table Structure:**
- Responsive table with fixed header on scroll
- Alternating row backgrounds for scannability (even rows subtle background)
- Row height: h-14
- Cell padding: px-6 py-3
- Sortable column headers with up/down arrows
- Checkbox column for bulk actions (w-12 fixed width)

**Table Features:**
- Pagination controls at bottom (entries per page + page numbers)
- Bulk action bar appears when items selected (sticky top)
- Row hover state for interactivity
- Inline quick actions (icon buttons) in last column
- Status badges in appropriate columns
- Mobile: Transforms to card-based list view

**Filters & Search:**
- Filter panel: Collapsible side panel or top bar
- Multiple filter types: dropdowns, date ranges, checkboxes
- Active filter chips with remove (x) button
- Clear all filters button
- Applied filter count indicator

### Data Display

**Customer/Contact Cards:**
- Avatar or company logo (w-12 h-12 rounded-full)
- Name as primary text (text-base font-medium)
- Company/role as secondary (text-sm)
- Key info badges (tags, status)
- Hover reveals quick action buttons

**Deal/Opportunity Cards:**
- Clean card design (p-4, rounded-lg, border)
- Value prominently displayed (text-lg font-semibold)
- Stage indicator (badge)
- Customer name linked
- Days in stage (text-sm)
- Owner avatar (small, w-8 h-8)

**Sales Funnel Visualization:**
- Multi-site tabs or dropdown selector
- Stage progression: Open Opportunity → Landed → On Site (stages)
- Each stage as column with order count
- Order cards showing: customer, value, arrival date, current sub-stage
- Visual connection showing pipeline source when applicable

**Quality Issue Tracker:**
- Severity indicator (badge with appropriate styling)
- Issue type categorization
- Customer linked
- Site coordinator assigned
- Status tracking (open/in progress/resolved)
- Timeline of updates

### Modals & Overlays

**Modal Dialog:**
- Centered overlay with backdrop (backdrop-blur-sm)
- Max width based on content (max-w-2xl standard)
- Header: Title + close button (×)
- Content area: p-6
- Footer: Action buttons right-aligned
- Mobile: Full screen on small devices

**Slide-Out Panels:**
- Right-side slide for detail views
- Full height (h-screen)
- Width: w-96 or w-1/3
- Header with close button
- Scrollable content area
- Used for contact details, activity details, quick edits

**Toasts/Notifications:**
- Top-right corner position
- Auto-dismiss after 5 seconds
- Success/Error/Info variants
- Include icon + message + close button
- Stacked when multiple (max 3 visible)

### Reporting Views

**Weekly Activity Report:**
- Date range selector at top
- Summary cards showing totals (meetings, calls, visits)
- Grouped by day sections
- Activity list within each day
- Export button (PDF/Excel)

**Quality Dashboard:**
- Issue count by type (bar chart placeholder area)
- Trend line for issues over time
- Recent critical issues highlighted
- Site breakdown table

## Icons

**Icon Library:** Heroicons (via CDN)
**Icon Sizes:**
- Navigation: w-5 h-5
- Buttons: w-4 h-4
- Status indicators: w-3 h-3
- Large decorative: w-8 h-8

**Common Icons Needed:**
- Navigation: home, users, briefcase, calendar, chart-bar, clipboard-list, cog
- Actions: plus, edit, trash, search, filter, download
- Status: check-circle, x-circle, clock, alert-triangle
- Activity types: phone, video-camera, map-pin, mail

## Animations

**Minimal Motion:**
- Transitions limited to: modal fade-in, dropdown expand, loading spinners
- No scroll-triggered animations
- No parallax or complex motion
- Focus on instant, responsive feel

## Accessibility

- Minimum touch target: 44x44px for all interactive elements
- Form labels properly associated with inputs
- Focus indicators visible (ring-2 on focus)
- Adequate contrast ratios throughout
- Keyboard navigation support for all interactive elements
- ARIA labels for icon-only buttons
- Screen reader announcements for dynamic updates

## Responsive Behavior

**Breakpoints:**
- Mobile: < 768px (single column, hamburger menu, stacked cards)
- Tablet: 768px - 1024px (2-column grids, icon sidebar)
- Desktop: > 1024px (full layout, multi-column dashboards)

**Mobile Optimizations:**
- Collapsible filters
- Card-based table view
- Bottom navigation for key actions
- Full-screen modals
- Stacked form fields