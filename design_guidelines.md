# WJ Group Business Operating System - Design Guidelines v2.0

## Brand Overview
This is a comprehensive business operating system for WJ Group, a professional timber engineering company with 4 divisions. The design reflects industrial craftsmanship, precision, reliability, and modern professional standards. The system serves as the central hub for CRM, analytics, quality management, costing, and sales operations.

## Official WJ Group Brand Colors

### Core Brand Colors
- **WJ Orange** (Primary/CTAs): `#F28C00` - RGB(242, 140, 0) - Pantone 144
  - Primary action buttons, highlights, and key visual elements
- **WJ Black** (Sidebar/Hierarchy): `#000000` - RGB(0, 0, 0) - Pantone Black
  - Sidebar background, premium elements, typography hierarchy
- **White**: `#FFFFFF` - RGB(255, 255, 255)
  - Primary background, content surfaces

### Division-Specific Colors
Each WJ division has distinct brand color for identification throughout the system:

| Division | Color Name | Hex | RGB | Usage |
|----------|-----------|-----|-----|-------|
| DeckWright | Orange | `#F28C00` | 242, 140, 0 | Division badges, charts, status |
| FireWright | Red | `#DB2128` | 219, 33, 40 | Division markers, alerts |
| Timber Treatments | Green | `#2FAC66` | 47, 172, 102 | Division badges, success states |
| Components | Blue | `#009FE3` | 0, 159, 227 | Division identification |

### Status Colors
| Status | Light Mode | Dark Mode | Usage |
|--------|-----------|-----------|-------|
| Success | `#2FAC66` | `#34D399` | Completed, approved, active |
| Warning | `#F59E0B` | `#FBBF24` | Pending, attention needed |
| Error | `#DB2128` | `#EF4444` | Failed, rejected, critical |
| Info | `#009FE3` | `#3B82F6` | Informational, neutral |

## Typography System

### Font Stack
```css
--font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
--font-mono: "JetBrains Mono", Menlo, Consolas, monospace;
```

### Type Scale
| Level | Size | Weight | Line Height | Usage |
|-------|------|--------|-------------|-------|
| Display | 36px | 700 | 1.1 | Hero sections, landing pages |
| H1 | 28px | 700 | 1.2 | Page titles |
| H2 | 22px | 600 | 1.25 | Section headers |
| H3 | 18px | 600 | 1.3 | Card titles, subsections |
| H4 | 16px | 600 | 1.4 | Widget headers |
| Body | 14px | 400 | 1.5 | Main content |
| Body Small | 13px | 400 | 1.5 | Secondary content |
| Caption | 12px | 500 | 1.4 | Labels, metadata |
| Micro | 11px | 500 | 1.3 | Badges, tags |

### Text Colors
- **Primary**: Full contrast for main content
- **Secondary**: 60% opacity for supporting text
- **Tertiary**: 40% opacity for metadata, timestamps
- **Muted**: 30% opacity for placeholders

## Spacing System

### Base Unit: 4px

| Token | Value | Usage |
|-------|-------|-------|
| space-1 | 4px | Tight spacing, icon gaps |
| space-2 | 8px | Button padding, small gaps |
| space-3 | 12px | Form field spacing |
| space-4 | 16px | Card padding, section gaps |
| space-5 | 20px | Medium section spacing |
| space-6 | 24px | Large section spacing |
| space-8 | 32px | Page section breaks |
| space-10 | 40px | Major section dividers |
| space-12 | 48px | Page-level spacing |

### Container Widths
- **Compact**: 640px (forms, modals)
- **Default**: 1024px (standard content)
- **Wide**: 1280px (dashboards, tables)
- **Full**: 100% (edge-to-edge layouts)

## Component Specifications

### Buttons

| Variant | Background | Text | Border | Usage |
|---------|-----------|------|--------|-------|
| Primary | WJ Orange | White | Darker orange | Main actions, CTAs |
| Secondary | Gray 100 | Gray 900 | Gray 200 | Alternative actions |
| Outline | Transparent | Gray 700 | Gray 300 | Tertiary actions |
| Ghost | Transparent | Gray 600 | None | Menu items, inline actions |
| Destructive | Red | White | Darker red | Delete, remove |

**Button Sizes:**
| Size | Height | Padding | Font Size | Icon Size |
|------|--------|---------|-----------|-----------|
| sm | 32px | 12px | 13px | 14px |
| default | 36px | 16px | 14px | 16px |
| lg | 44px | 24px | 16px | 18px |
| icon | 36px | 0 | - | 18px |

### Cards

**Structure:**
- Border radius: 8px (0.5rem)
- Padding: 16px default, 24px for larger cards
- Shadow: Subtle in light mode, none in dark mode
- Border: 1px solid border color

**Card Variants:**
- **Default**: Standard content container
- **Interactive**: Hover state with elevation
- **Selected**: Highlighted border or background
- **Stat Card**: Compact, data-focused layout

### Form Elements

**Input Fields:**
- Height: 40px (36px compact)
- Border radius: 6px
- Padding: 12px horizontal
- Focus: 2px ring in primary color

**Labels:**
- Font size: 14px
- Font weight: 500
- Margin bottom: 6px
- Required indicator: asterisk in red

### Tables

**Structure:**
- Header: Bold text, subtle background
- Rows: Alternating backgrounds (subtle)
- Cells: 12px padding vertical, 16px horizontal
- Hover: Slight background elevation

**Features:**
- Sticky headers on scroll
- Sortable columns with indicators
- Row selection with checkboxes
- Inline actions on hover

### Status Badges

| Type | Background | Text | Usage |
|------|-----------|------|-------|
| Success | Green 100 | Green 700 | Completed, won, active |
| Warning | Amber 100 | Amber 700 | Pending, in progress |
| Error | Red 100 | Red 700 | Failed, lost, critical |
| Info | Blue 100 | Blue 700 | New, draft |
| Neutral | Gray 100 | Gray 700 | Archived, closed |
| Division | Division color 10% | Division color | Division identification |

## Layout System

### Page Structure
```
┌─────────────────────────────────────────────────────────┐
│ Sidebar (256px)  │  Main Content Area                   │
│                  │  ┌─────────────────────────────────┐ │
│ ┌──────────────┐ │  │ Page Header                     │ │
│ │ Logo         │ │  │ Title + Description + Actions   │ │
│ └──────────────┘ │  └─────────────────────────────────┘ │
│                  │                                       │
│ ┌──────────────┐ │  ┌─────────────────────────────────┐ │
│ │ Navigation   │ │  │ Content Area                    │ │
│ │ Groups       │ │  │ (Cards, Tables, Forms)          │ │
│ └──────────────┘ │  │                                 │ │
│                  │  │                                 │ │
│ ┌──────────────┐ │  └─────────────────────────────────┘ │
│ │ User Menu    │ │                                       │
│ └──────────────┘ │                                       │
└─────────────────────────────────────────────────────────┘
```

### Page Header Pattern
```
┌─────────────────────────────────────────────────────────┐
│ [Icon/Logo] Title                        [Action Btns]  │
│             Subtitle/Description                        │
│                                                         │
│ [Breadcrumb: Home > Section > Current Page]             │
└─────────────────────────────────────────────────────────┘
```

### Responsive Breakpoints
| Breakpoint | Width | Columns | Sidebar |
|------------|-------|---------|---------|
| Mobile | <640px | 1 | Hidden |
| Tablet | 640-1024px | 2 | Collapsed |
| Desktop | 1024-1440px | 3-4 | Visible |
| Wide | >1440px | 4-6 | Visible |

## Dashboard Patterns

### Stat Cards Grid
- 4 columns on desktop, 2 on tablet, 1 on mobile
- Icon on left, value + label on right
- Optional trend indicator (up/down arrow with percentage)

### Charts
- Use division colors for multi-series
- Include legends for accessibility
- Responsive sizing with aspect ratio preservation
- Loading skeleton during data fetch

### Activity Feeds
- Chronological list with timestamps
- Avatar/icon on left
- Compact layout with hover details
- "Load more" pagination

## Interaction Patterns

### Hover States
- Cards: Slight elevation with shadow
- Buttons: Darker/lighter background
- Links: Underline or color shift
- Table rows: Background highlight

### Focus States
- 2px ring in primary color
- High contrast for accessibility
- Visible on all interactive elements

### Loading States
- Skeleton screens for content
- Spinner for actions
- Progress bar for uploads
- Disabled state for pending buttons

### Transitions
- Duration: 150-200ms for micro-interactions
- Duration: 300ms for page transitions
- Easing: ease-out for enter, ease-in for exit
- No animation for reduced-motion preference

## Navigation Patterns

### Sidebar Navigation
- Collapsible to icon-only mode
- Grouped sections with labels
- Active state with primary color
- Hover state with subtle background

### Breadcrumbs
- Show on detail pages (3+ levels deep)
- Separator: chevron-right icon
- Current page: non-linked, bold
- Truncate middle items on overflow

### Command Palette (Cmd+K)
- Quick access to all pages and actions
- Recent items section
- Keyboard navigation support
- Fuzzy search matching

### Quick Actions
- Floating action button on calculators
- Context menu on right-click
- Keyboard shortcuts for common actions

## Accessibility Requirements

### Color Contrast
- Text: Minimum 4.5:1 ratio
- Large text: Minimum 3:1 ratio
- Icons: Minimum 3:1 ratio
- Focus rings: Minimum 3:1 ratio

### Keyboard Navigation
- All interactive elements focusable
- Tab order follows visual order
- Escape closes modals/popovers
- Arrow keys for menu navigation

### Screen Readers
- Semantic HTML structure
- ARIA labels for icons/buttons
- Live regions for dynamic content
- Skip links for main content

## Animation Guidelines

### Motion Tokens
```css
--transition-fast: 100ms ease-out;
--transition-normal: 200ms ease-out;
--transition-slow: 300ms ease-out;
--transition-enter: 200ms ease-out;
--transition-exit: 150ms ease-in;
```

### When to Animate
- ✅ State changes (hover, focus, active)
- ✅ Page transitions
- ✅ Modal/drawer open/close
- ✅ Loading indicators
- ❌ Background decorations
- ❌ Text color changes
- ❌ Continuous loops (unless loading)

## Dark Mode Considerations

- Reduce white to off-white for less eye strain
- Increase saturation of colors slightly
- Use higher contrast for borders
- Shadows become subtle or removed
- Primary colors may need brightness adjustment

## Implementation Notes

### CSS Custom Properties
All design tokens should be defined as CSS custom properties in `:root` for light mode and `.dark` for dark mode. This enables runtime theme switching.

### Component Library
Use shadcn/ui components as the foundation, customizing tokens to match WJ Group branding. Prefer composition over custom implementations.

### Icon Usage
- Use Lucide React for UI icons (consistent, accessible)
- Use react-icons/si for brand logos
- Icon size: 16px for inline, 20px for buttons, 24px for headers
