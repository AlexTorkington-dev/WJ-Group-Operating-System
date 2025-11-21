# CRM System - E2E Testing Checklist

**Test Account**: test@example.com / test123  
**Status**: Admin user logged in successfully ✅

---

## ✅ AUTHENTICATION & DASHBOARD
- [x] Login successful with test@example.com / test123
- [ ] Dashboard loads with sidebar navigation
- [ ] User info displays in header
- [ ] Logout functionality works
- [ ] Password reset link accessible at `/request-reset`

---

## 📋 COMPANIES (CRUD)
- [ ] **CREATE**: Click "+ New Company" button
  - [ ] Enter: Name, Phone, Website, Address, Division, Notes
  - [ ] Verify company appears in list
- [ ] **READ**: Click on company in list
  - [ ] Verify all fields display correctly
  - [ ] Verify spending metrics display (if CSV imported)
- [ ] **UPDATE**: Click "Edit" button on company detail
  - [ ] Change name and phone
  - [ ] Save changes
  - [ ] Verify updates appear in list and detail view
- [ ] **DELETE**: Click "Delete" button with confirmation
  - [ ] Verify company removed from list

---

## 👥 CONTACTS (CRUD)
- [ ] **CREATE**: Click "+ New Contact"
  - [ ] Select company from dropdown
  - [ ] Enter: First name, Last name, Email, Phone, Position
  - [ ] Verify contact appears in company's contact list
- [ ] **READ**: Click on contact
  - [ ] Verify all details display
  - [ ] Verify company association shows
- [ ] **UPDATE**: Edit contact details
  - [ ] Change position or email
  - [ ] Verify changes persist
- [ ] **DELETE**: Delete contact
  - [ ] Verify removed from list

---

## 💼 DEALS (CRUD + KANBAN)
- [ ] **CREATE**: Click "+ New Deal" or "+ Add" in kanban
  - [ ] Enter: Title, Value, Company, Contact
  - [ ] Select stage (Leads, Proposals, etc.)
  - [ ] Verify appears in correct kanban column
- [ ] **READ**: Click on deal card in kanban
  - [ ] Verify detail page loads with all info
  - [ ] Verify company and contact links work
  - [ ] View activity timeline
- [ ] **UPDATE STAGE (Drag & Drop)**:
  - [ ] Drag deal card from "Leads" to "Proposals"
  - [ ] Verify deal moves in real-time
  - [ ] Verify stage updates persist on refresh
- [ ] **EDIT INLINE**: Click stage dropdown in kanban detail
  - [ ] Change to different stage
  - [ ] Verify updates immediately
- [ ] **QUOTATION FILE UPLOAD**:
  - [ ] Upload PDF/Word file to deal (< 10MB)
  - [ ] Verify file name and size display
  - [ ] Verify file is downloadable
- [ ] **DELETE**: Delete deal with confirmation
  - [ ] Verify removed from kanban and lists

---

## 📞 ACTIVITIES (CRUD)
- [ ] **CREATE**: Click "+ New Activity"
  - [ ] Enter: Type (call/email/meeting), Title, Description, Date
  - [ ] Link to company, contact, deal (optional)
  - [ ] Verify appears in activity timeline
- [ ] **READ**: View activity in timeline
  - [ ] Verify all details display
  - [ ] Verify linked entities show
- [ ] **DELETE**: Delete activity
  - [ ] Verify removed from timeline

---

## 🎯 SALES FUNNEL (CRUD)
- [ ] **CREATE**: Click "+ New Entry" in Sales Funnel
  - [ ] Enter: Company, Stage, Value, Division, Notes
  - [ ] Verify entry appears in funnel view
- [ ] **READ**: Click on funnel entry
  - [ ] Verify detail page loads
  - [ ] Can link to deal (optional)
- [ ] **UPDATE**: Click "Edit" in funnel entry
  - [ ] Change stage or value
  - [ ] Verify updates persist
- [ ] **INLINE EDIT**: Edit stage directly from funnel view
  - [ ] Click stage dropdown
  - [ ] Change to different stage
  - [ ] Verify updates immediately
- [ ] **DELETE**: Delete funnel entry
  - [ ] Verify removed from view

---

## ⚠️ QUALITY ISSUES (CRUD)
- [ ] **CREATE**: Click "+ New Issue"
  - [ ] Enter: Title, Description, Severity, Status, Company, Contact
  - [ ] Verify issue appears in list
- [ ] **READ**: Click on issue
  - [ ] Verify all fields display
- [ ] **UPDATE**: Edit issue
  - [ ] Change status to "Resolved" or "In Progress"
  - [ ] Verify updates persist
- [ ] **DELETE**: Delete issue
  - [ ] Verify removed from list

---

## 📊 ANALYTICS DASHBOARDS
- [ ] **ACTIVITY ANALYTICS**:
  - [ ] Navigate to Activity Analytics page
  - [ ] Verify activities display in chart/table
  - [ ] Filter by salesperson dropdown
  - [ ] Verify dropdown shows only "Adis Talic" and "Zac Yeats"
  - [ ] Verify list is alphabetically sorted
  - [ ] Select each salesperson and verify data updates
- [ ] **OPPORTUNITIES ANALYTICS**:
  - [ ] Navigate to Opportunities Analytics page
  - [ ] Verify deals display with values
  - [ ] Filter by salesperson (same two users)
  - [ ] Verify filtered data updates

---

## 🔗 DATA RELATIONSHIPS (Integration Tests)
- [ ] Create company → Create contact for that company → Create deal linking both
  - [ ] Verify all three are linked in detail views
  - [ ] Delete company → Verify cascades correctly
- [ ] Create activity linked to company, contact, and deal
  - [ ] Verify activity appears in all related entity timelines
- [ ] Upload quotation to deal
  - [ ] Navigate to deal detail
  - [ ] Verify file is linked correctly
  - [ ] Verify can download file

---

## 👨‍💼 ADMIN FEATURES
- [ ] **PASSWORD RESET MANAGER** (if accessible at `/admin/password-reset`):
  - [ ] Verify admin can generate reset links for users
  - [ ] Test link works for password reset
- [ ] **ACTIVITY LINKAGE FIX** (if accessible at `/admin/fix-activities`):
  - [ ] Verify can access utility
  - [ ] Verify orphaned activities are fixed
- [ ] **ADMIN SIDEBAR LINKS**:
  - [ ] Verify admin sees all admin-only links
  - [ ] Verify non-admin users cannot access admin pages

---

## 🎨 UI/UX FEATURES
- [ ] **COMPANY COMBOBOX**: Search and select companies
  - [ ] Type in company field and see autocomplete results
  - [ ] Verify alphabetical sorting
  - [ ] Verify can clear selection
- [ ] **CONTACT COMBOBOX**: Filters by selected company
  - [ ] Select company first
  - [ ] Verify contact dropdown only shows contacts from that company
  - [ ] Verify alphabetical sorting
- [ ] **DARK MODE** (if implemented):
  - [ ] Toggle dark mode in header
  - [ ] Verify UI adjusts colors correctly
- [ ] **RESPONSIVE DESIGN**:
  - [ ] Test on desktop (1920px)
  - [ ] Test on tablet (768px)
  - [ ] Test on mobile (375px)

---

## 🐛 ERROR HANDLING
- [ ] Try submitting form with invalid email
  - [ ] Verify validation error displays
- [ ] Try creating deal with empty required fields
  - [ ] Verify error message shows
- [ ] Try uploading file > 10MB to deal
  - [ ] Verify size limit error displays
- [ ] Try accessing non-existent company ID in URL
  - [ ] Verify 404 or error message

---

## ✨ SUMMARY OF FIXED ISSUES
✅ Authentication bug fixed (7 endpoints updated from OIDC to local auth)  
✅ Company edit and delete functionality added  
✅ Salesperson filter shows only "Adis Talic" and "Zac Yeats" (alphabetically sorted)  
✅ New admin test account created (test@example.com / test123)  
✅ All CRUD endpoints verified working with proper auth

---

## 🚀 NEXT STEPS
1. Go through checklist systematically
2. Document any failures in the notes section below
3. Report any missing functionality or bugs

**Notes**:
