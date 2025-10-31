# WJ Group CRM Design Guidelines

## Brand Overview
This CRM system is for WJ Group, a professional timber engineering company with 4 business divisions. The design reflects industrial craftsmanship, precision, and reliability.

## Official WJ Group Brand Colors

### Primary Brand Colors
- **WJ Orange** (Primary): `#F28C00` - RGB(242, 140, 0) - Pantone 144
  - Main brand color used for primary actions, buttons, and highlights
- **WJ Black**: `#000000` - RGB(0, 0, 0) - Pantone Black
  - Used for sidebar, dark mode elements, and typography
- **White**: `#FFFFFF` - RGB(255, 255, 255)
  - Used for backgrounds and contrast

### Division-Specific Colors
Each WJ division has its own brand color for identification:

1. **WJ Timber Treatments Green**: `#2FAC66` - RGB(47, 172, 102) - Pantone 2249
   - Used for badges, division indicators, and WJ Timber Treatments branding

2. **WJ Fire Retardant Ltd Red**: `#DB2128` - RGB(219, 33, 40) - Pantone P 48-8 C
   - Used for badges and WJ Fire Retardant Ltd branding

3. **WJ Components Blue**: `#009FE3` - RGB(0, 159, 227) - Pantone Process Cyan
   - Used for badges and WJ Components branding

4. **DeckWright Orange**: `#F28C00` - RGB(242, 140, 0) - Pantone 144 (Same as WJ Orange)
   - DeckWright is a brand under WJ Timber Treatments
   - Uses the same WJ Orange color

## Color Usage

### Light Mode
- **Background**: Clean white (`#FFFFFF`)
- **Cards/Panels**: Subtle off-white/gray tones
- **Text Primary**: Dark gray/black for readability
- **Text Secondary**: Medium gray for less important information
- **Primary Actions**: WJ Orange (`#F28C00`)
- **Borders**: Light gray for subtle separation

### Dark Mode
- **Background**: Very dark gray/black
- **Cards/Panels**: Slightly lighter dark gray
- **Text Primary**: White/off-white
- **Text Secondary**: Light gray
- **Primary Actions**: Brighter WJ Orange
- **Borders**: Dark gray

### Sidebar
- **Background**: Pure black (`#141414`) - permanent, always visible
- **Text**: White/light gray for contrast
- **Active Item**: Forest green highlight for selected menu item
- **Logo**: WJ Group official logo prominently displayed at top

## Typography
- **Font Family**: System fonts (Inter, -apple-system, sans-serif)
- **Headings**: Bold, clear hierarchy
- **Body**: Regular weight, readable sizes (14-16px)
- **Labels**: Slightly smaller, medium weight

## Component Styling

### Buttons
- **Primary**: WJ Orange background with white text
- **Secondary**: Light gray background
- **Outline**: Border only
- **Ghost**: No background until hover
- All buttons have subtle hover states and proper spacing

### Division Badges
- Color-coded with division-specific colors:
  - WJ Timber Treatments: Green background with green text
  - WJ Fire Retardant Ltd: Red background with red text
  - WJ Components: Blue background with blue text
  - DeckWright: Orange background with orange text
- Semi-transparent backgrounds (10% opacity)
- Rounded corners, compact size
- Used throughout to identify which division an opportunity belongs to

### Cards
- Clean, minimal design
- Subtle shadows for depth
- Rounded corners (small radius)
- Consistent padding (p-6)
- Hover states for interactive cards

### Forms
- Clear labels above inputs
- Consistent input heights
- Proper spacing between fields
- Validation messages in red
- Required fields marked with *

## Layout Structure

### Navigation
- **Sidebar**: Black, permanently visible (no toggle), left-aligned
- **Logo**: WJ Group logo at top of sidebar
- **Menu Items**: Icons + text, forest green highlight when active
- **Main Content**: White/light background, generous padding

### Page Structure
- **Header**: Page title + description + primary action button
- **Search Bar**: Prominent, with icon
- **Content Grid**: Responsive (1-3 columns based on screen size)
- **Cards**: Uniform sizing within grids

## Spacing
- **Small**: 0.5rem (8px)
- **Medium**: 1rem (16px)
- **Large**: 1.5rem (24px)
- **XL**: 2rem (32px)

## Accessibility
- High contrast text for readability
- Clear focus states
- Keyboard navigation support
- Semantic HTML structure
- ARIA labels where needed

## Business Context
WJ Group has 4 divisions:
1. **WJ Timber Treatments** - Core timber treatment business (includes DeckWright brand)
2. **WJ Fire Retardant Ltd** - Fire safety treatments
3. **WJ Components** - Component manufacturing
4. **DeckWright** - Premium decking brand (under WJ Timber Treatments)

Sales representatives need to easily identify and filter opportunities by division. Division badges appear on companies, contacts, deals, and orders throughout the system.

## Professional Aesthetic
- Industrial yet modern
- Clean and organized
- Data-dense but scannable
- Professional color palette
- Consistent branding throughout
- Trust and reliability conveyed through design
