# WJ Group Business Operating System - Design Guidelines

## Brand Overview
This is a comprehensive business operating system for WJ Group, a professional timber engineering company with 4 divisions. The design reflects industrial craftsmanship, precision, reliability, and modern professional standards. The system serves as the central hub for CRM, analytics, quality management, and sales operations.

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

1. **WJ Timber Treatments Green**: `#2FAC66` - RGB(47, 172, 102) - Pantone 2249
   - Division badges, identification, category markers
2. **WJ Fire Retardant Ltd Red**: `#DB2128` - RGB(219, 33, 40) - Pantone P 48-8 C
   - FireWright division markers, alerts, critical items
3. **WJ Components Blue**: `#009FE3` - RGB(0, 159, 227) - Pantone Process Cyan
   - Components division identification
4. **DeckWright Orange**: `#F28C00` - RGB(242, 140, 0) - Pantone 144
   - Premium decking brand (under Timber Treatments), uses same WJ Orange

## Color Application Strategy

### Light Mode (Default)
- **Background**: Clean white (`#FFFFFF`)
- **Cards/Panels**: Subtle off-white (98% brightness)
- **Text Primary**: Dark text for maximum readability
- **Text Secondary**: Medium gray for supporting information
- **Primary Actions**: WJ Orange - bold, attention-grabbing CTAs
- **Borders**: Light, subtle separation (8-10% opacity)
- **Sidebar**: Pure WJ Black (#000000) with white text

### Dark Mode
- **Background**: Very dark (near black with slight blue tone)
- **Cards/Panels**: Slightly lighter dark surfaces
- **Text Primary**: White/off-white for contrast
- **Text Secondary**: Light gray for hierarchy
- **Primary Actions**: Brighter WJ Orange (55% lightness)
- **Sidebar**: WJ Black with enhanced contrast

### Sidebar (Always Present)
- **Background**: Pure WJ Black (#000000) - consistent, professional
- **Text**: White for maximum contrast
- **Active Items**: WJ Orange highlight for current section
- **Icons**: White, 4px sizing
- **Logo**: WJ Group official logo (30px minimum web size)

## Typography

### Font Family
- **Primary**: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif
- **Fallback**: Arial for emails and legacy systems
- **Preferred Brand Font**: Swiss 721 (when available in print materials)

### Hierarchy
- **Page Titles**: 28-32px, Bold, Dark text
- **Section Headers**: 18-20px, Bold, Dark text
- **Body**: 14-16px, Regular, Medium gray text
- **Labels/Small**: 12-13px, Medium, Tertiary text

## Component Styling

### Buttons
- **Primary (CTA)**: WJ Orange background (#F28C00), white text
  - Used for main actions, new records, submit
- **Secondary**: Light gray background
  - Used for alternative actions
- **Outline**: Border-only style
  - Used for less important actions
- **Ghost**: No background until hover
  - Used in menus and sidebars
- **Destructive**: Red background for delete/remove actions
- All buttons have consistent 8px padding (vertical) + 16px (horizontal)

### Division Badges
- Color-coded by division with semi-transparent backgrounds
  - WJ Timber Treatments: Green background (#2FAC66)
  - WJ Fire Retardant Ltd: Red background (#DB2128)
  - WJ Components: Blue background (#009FE3)
  - DeckWright: Orange background (#F28C00)
- Used on companies, deals, opportunities, and contacts for quick visual identification
- Rounded corners, compact size, bold text

### Cards & Panels
- Clean, minimal aesthetic
- Subtle shadows for depth (only when elevated)
- Rounded corners (8px border radius)
- Consistent padding: 16px small, 24px medium, 32px large
- Hover states for interactive cards

### Forms
- Clear labels above inputs
- Consistent input heights (40px minimum)
- 16px spacing between fields
- Validation messages in red
- Required fields marked with asterisk (*)
- Focus states with WJ Orange outline

## Layout Structure

### Navigation & Sidebar
- **Sidebar Position**: Left-aligned, always visible (no collapse initially)
- **Sidebar Width**: 16rem (256px) default, can collapse to icon-only (3rem)
- **Logo Placement**: Top of sidebar with WJ Group official logo
- **Menu Organization**: Grouped by function (Core CRM, Analytics, Admin)
- **Active State**: WJ Orange highlight on current section
- **Icons + Labels**: Clear icons (16px) with descriptive labels

### Main Content Area
- **Header Area**: Page title + description + primary action button
- **Search Bar**: Prominent search (if applicable), with magnifying glass icon
- **Content Grid**: Responsive (1-3 columns based on screen size)
- **Card Sizing**: Uniform within grids (280px-360px typical width)

## Spacing System
- **Extra Small (2xs)**: 4px
- **Small (xs)**: 8px
- **Medium (sm)**: 12px
- **Medium (md)**: 16px
- **Large (lg)**: 24px
- **Extra Large (xl)**: 32px
- **2XL**: 48px

## Data Presentation
- **Tables**: Clean, with hover states and row stripes
- **Charts**: Using division colors for consistency
- **Numbers**: Right-aligned in tables, currency formatted
- **Status Indicators**: Use color coding + text (never color alone)
- **Icons**: From Lucide React for consistency

## Accessibility
- High contrast text (WCAG AA minimum)
- Clear focus states (WJ Orange outline + 2px)
- Full keyboard navigation support
- Semantic HTML structure
- ARIA labels for complex components
- Descriptive button and link text

## Professional Aesthetic Guidelines
- Industrial yet modern - professional without being corporate
- Clean and organized - information architecture is clear
- Data-dense but scannable - use whitespace effectively
- Professional color palette - limited to official WJ Group colors
- Consistent branding - WJ elements throughout
- Trust and reliability - solid, dependable design language

## Business Context
WJ Group operates 4 main divisions, each tracked throughout the system:
1. **WJ Timber Treatments** - Core timber treatment business
2. **WJ Fire Retardant Ltd** - Fire safety treatments (FireWright)
3. **WJ Components** - Component manufacturing
4. **DeckWright** - Premium decking brand (under Timber Treatments)

Division identification through color coding appears on:
- Company records
- Deal/Opportunity tracking
- Sales funnel entries
- Quality issues
- Activity records
- Order management

## Design Consistency
- All division badges use consistent styling and placement
- All CTA buttons use WJ Orange for brand consistency
- Sidebar styling remains consistent across all pages
- Form patterns remain standardized throughout
- Spacing follows the defined system consistently
