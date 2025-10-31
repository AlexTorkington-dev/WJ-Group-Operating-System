# WJ Group CRM Design Guidelines

## Design Approach

**Selected Approach:** Design System (Hybrid - Linear + Custom Industrial Aesthetic)
**Justification:** Enterprise CRM requiring efficiency and data clarity, enhanced with WJ Group's professional industrial brand identity. Combines Linear's modern productivity interface with custom timber/engineering-inspired visual language that conveys expertise and reliability.

## Core Design Principles

1. **Professional Industrial:** Clean, structured layouts reflecting engineering precision
2. **Brand-Aligned:** Timber/sustainability aesthetic integrated subtly without compromising functionality
3. **Information Density:** Efficient data presentation for complex B2B operations
4. **Role Clarity:** Optimized dashboards for sales, coordinators, and quality teams

## Colors

**Primary Palette:**
- Forest Green: Primary actions, navigation accents, sustainability indicators
- Warm Timber: Secondary accents, hover states, warm data highlights
- Slate Gray: Primary text, data tables, professional neutrals
- Sage Green: Success states, completed items, positive metrics

**Neutral Foundation:**
- Charcoal: Headings, primary navigation text
- Medium Gray: Body text, labels, secondary information
- Light Gray: Borders, dividers, table alternating rows
- Off-White: Backgrounds, cards, modal overlays
- Pure White: Main content areas, cards

**Semantic Colors:**
- Success: Sage green tones
- Warning: Amber/golden timber tones
- Error: Muted terracotta
- Info: Steel blue-gray

**Application:**
- Sidebar navigation: Dark charcoal background with forest green active states
- Top bar: Off-white background with subtle timber-toned accent line
- Cards/panels: White backgrounds with light gray borders
- Primary buttons: Forest green with timber-toned hover
- Data emphasis: Warm timber highlights for key metrics
- Status badges: Sage green (active), slate gray (neutral), terracotta (alert)

## Typography System

**Font Families:**
- Primary: Inter (Google Fonts) - clean, professional, excellent at small sizes
- Monospace: JetBrains Mono - data fields, IDs, technical information

**Hierarchy:**
- Page Titles: text-2xl font-semibold tracking-tight
- Section Headers: text-xl font-semibold
- Card Titles: text-lg font-medium
- Body Text: text-base font-normal
- Labels: text-sm font-medium
- Metadata: text-xs font-normal tracking-wide uppercase for categories

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, and 12
- Component gaps: 2, 4
- Card/section padding: 6, 8
- Major sections: 12

**Grid Structure:**
- Sidebar: w-64 fixed with dark background
- Main content: flex-1 with max-w-7xl container
- Dashboard: 12-column grid
- Card layouts: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Data tables: Full-width responsive

## Component Library

### Navigation & Layout

**Sidebar Navigation:**
- Dark charcoal background with forest green logo accent
- Menu sections: Contacts, Deals, Pipeline, Activities, Quality, Reports
- Active state: border-l-4 forest green + lighter background
- Icon + label layout (w-5 h-5 icons)
- User profile at bottom with avatar + name + role
- Responsive: Icon-only on tablet, hamburger on mobile

**Top Bar:**
- Off-white background, h-16, subtle timber-toned bottom border
- Left: Breadcrumb navigation (text-sm with chevron separators)
- Center: Global search (w-96, rounded with search icon)
- Right: Quick actions (+ New dropdown), notifications bell, user avatar

**Page Headers:**
- Page title (text-2xl) + action buttons aligned
- Below: Filter chips for active filters with remove buttons
- Tab navigation for multi-view pages

### Dashboard Components

**KPI Statistics Cards:**
- Grid of 4 cards (grid-cols-4 on desktop)
- White background, p-6, rounded-lg, subtle shadow
- Icon in forest green (w-8 h-8) top-left
- Large metric number (text-3xl font-bold) in charcoal
- Label (text-sm) in medium gray
- Trend indicator: percentage + arrow icon in sage green (up) or terracotta (down)

**Pipeline Kanban (Sales Funnel):**
- Horizontal scrollable stages
- Stage columns: min-w-80, off-white background header with count
- Deal cards: white, p-4, rounded, border, with drag handle visual
- Card content: Company name (font-medium), value (text-lg timber-toned), owner avatar, stage duration badge

**Activity Timeline:**
- Left-aligned vertical timeline with connecting lines
- Activity type icons (call/meeting/visit) in circles with forest green background
- Activity cards: white, p-4, left border accent based on type
- Structure: Title, customer linked, date/time (text-sm gray), notes preview
- Load more button at bottom

**Data Tables:**
- Fixed header on scroll, alternating row backgrounds (even rows light gray)
- Row height: h-14, cell padding: px-6 py-3
- Sortable headers with arrow indicators
- Checkbox column (w-12) for bulk selection
- Status badges inline
- Action icons (edit/delete) in final column
- Mobile: Card-based list transformation

### Forms & Data Entry

**Form Layout:**
- Two-column grid for related fields (grid-cols-2 gap-6)
- Full-width for textareas and complex selects
- Field groups with section headers (text-sm font-semibold uppercase tracking-wide)
- Required asterisks in forest green

**Input Styling:**
- Height: h-10 for standard inputs
- Rounded borders, px-4 padding
- Focus: forest green ring
- Dropdowns with custom arrow icon
- Date pickers with calendar icon
- Validation messages (text-sm) below inputs in appropriate colors

**Form Actions:**
- Sticky bottom footer for long forms
- Right-aligned button group
- Primary button (forest green) + ghost cancel button

### Data Display

**Contact/Customer Cards:**
- Avatar/logo (w-12 h-12 rounded-full)
- Name (text-base font-medium)
- Company/role (text-sm gray)
- Tag badges for categories
- Hover: subtle shadow elevation + quick action icons reveal

**Deal Cards:**
- p-4 white cards with rounded corners
- Value prominently displayed (text-lg timber-toned)
- Stage badge with appropriate color
- Customer name linked (underline on hover)
- Owner avatar (w-8 h-8 bottom-right)
- Days in stage indicator

**Quality Issue Tracker:**
- Severity badges (Critical: terracotta, High: amber, Medium: slate, Low: sage)
- Issue type tags
- Customer linked with company logo
- Assigned coordinator with avatar
- Status progression indicator
- Timeline accordion for updates

### Modals & Overlays

**Modal Dialogs:**
- Centered with backdrop blur
- White background, rounded-lg, shadow-xl
- Header: Title (text-xl) + close icon
- Content: p-6 scrollable area
- Footer: p-6 border-t with action buttons
- Mobile: Full-screen presentation

**Slide-Out Panels:**
- Right-side, w-96 or w-1/3, full height
- White background with shadow
- Detail views for contacts, deals, activities
- Header with close, scrollable content

**Toast Notifications:**
- Top-right position, auto-dismiss 5s
- Icon + message + close button
- Styled per semantic color palette
- Stack maximum 3 visible

### Reporting Components

**Charts & Visualizations:**
- Use placeholder areas with dimensions and data structure comments
- Bar charts for quality metrics
- Line charts for trends over time
- Consistent spacing (mb-8) between sections
- Export controls (PDF/Excel icons) top-right

**Weekly Activity Report:**
- Date range selector at top
- Summary KPI cards (total meetings, calls, visits)
- Grouped by day with collapsible sections
- Activity list with type icons

## Icons

**Library:** Heroicons (CDN)

**Sizes:**
- Navigation/Actions: w-5 h-5
- Buttons: w-4 h-4
- Status: w-3 h-3
- Decorative: w-8 h-8

**Key Icons:**
- Navigation: home, users, briefcase, calendar, chart-bar, clipboard-check, cog
- Actions: plus, pencil, trash, magnifying-glass, funnel, arrow-down-tray
- Status: check-circle, x-circle, clock, exclamation-triangle
- Activity: phone, video-camera, map-pin, envelope

## Images

**Hero Section (Login/Dashboard Welcome):**
- Full-width hero image (h-64 on dashboard, h-96 on login)
- Image: Professional timber treatment facility or engineered timber products
- Overlay: Dark gradient (bottom-to-top) for text readability
- Text: White, centered, with CTA buttons featuring backdrop blur backgrounds
- Buttons on hero: forest green primary with backdrop-blur-sm, white text

**Supporting Imagery:**
- Empty states: Subtle illustrations of timber/tools in sage green line art
- Contact avatars: Circular, w-12 h-12 standard size
- Company logos: Contained within w-16 h-16 areas
- Quality issue photos: Inline thumbnails (w-24 h-24) expandable to modal lightbox

**Image Placement:**
- Dashboard: Optional hero banner at top showcasing facility/team
- Login page: Full-height split layout with brand imagery (50% width)
- Reports: Header imagery for printed/exported documents
- Empty states: Centered illustrations with accompanying text

## Animations

**Minimal, Purposeful Motion:**
- Modal/panel transitions: fade and slide (duration-200)
- Dropdown menus: expand with ease-out
- Loading spinners only for data fetching
- No scroll animations or parallax
- Button hover: subtle transform scale (scale-105) on cards only

## Responsive Behavior

**Breakpoints:**
- Mobile (<768px): Single column, hamburger menu, stacked forms, card-based tables
- Tablet (768px-1024px): 2-column grids, icon-only sidebar
- Desktop (>1024px): Full layout with sidebar, multi-column dashboards

**Mobile Optimizations:**
- Filters collapse to bottom sheet
- Tables transform to vertical cards
- Forms stack to single column
- Navigation as bottom tab bar for core functions
- Full-screen modals

## Accessibility

- Touch targets: minimum 44x44px
- Focus indicators: ring-2 forest green
- Form labels properly associated
- ARIA labels for icon buttons
- Keyboard navigation throughout
- Sufficient contrast ratios (WCAG AA minimum)
- Screen reader announcements for dynamic content