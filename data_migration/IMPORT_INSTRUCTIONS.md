# Production Database Import Instructions

## Overview
This guide will help you import 1,223 companies, 1,997 contacts, and 873 deals from your development database into your production database.

## Files
- `companies_export.csv` - 1,223 companies
- `contacts_export.csv` - 1,997 contacts  
- `deals_export.csv` - 873 deals

## Steps to Import Data to Production

### 1. Access Production Database Console
1. Go to your Replit workspace
2. Open the **Database** tab (left sidebar)
3. Switch to the **Production** environment (top right dropdown)
4. Click **Console** to open the PostgreSQL console

### 2. Upload CSV Files
1. In the database console, you'll need to upload these CSV files
2. Or copy the file contents and use the import feature

### 3. Run Import Commands (in this exact order)

**IMPORTANT: Import in this order to preserve relationships:**

```sql
-- Start transaction
BEGIN;

-- Import companies first (no dependencies)
\copy companies FROM 'companies_export.csv' WITH CSV HEADER;

-- Import contacts second (depends on companies)
\copy contacts FROM 'contacts_export.csv' WITH CSV HEADER;

-- Import deals last (depends on companies and contacts)
\copy deals FROM 'deals_export.csv' WITH CSV HEADER;

-- Commit if everything looks good
COMMIT;
```

### 4. Verify Import

After importing, run these queries to verify:

```sql
-- Check counts
SELECT 'companies' as table_name, COUNT(*) as count FROM companies
UNION ALL
SELECT 'contacts', COUNT(*) FROM contacts
UNION ALL
SELECT 'deals', COUNT(*) FROM deals;

-- Expected results:
-- companies: 1223
-- contacts: 1997
-- deals: 873
```

### 5. Check for Any Issues

```sql
-- Check for orphaned contacts (contacts without companies)
SELECT COUNT(*) FROM contacts WHERE company_id IS NOT NULL 
  AND company_id NOT IN (SELECT id FROM companies);

-- Check for orphaned deals
SELECT COUNT(*) FROM deals WHERE company_id IS NOT NULL 
  AND company_id NOT IN (SELECT id FROM companies);
```

## Alternative Method: Use Replit's Database Import UI

If the SQL console method doesn't work:

1. Go to Database tab → Production
2. Look for an "Import" button or similar feature
3. Upload each CSV file to its corresponding table
4. Make sure to import in order: companies → contacts → deals

## Troubleshooting

**If import fails with foreign key error:**
- Make sure you imported in the correct order (companies first, then contacts, then deals)
- Run `ROLLBACK;` and start over

**If you see duplicate key errors:**
- The data might already be partially imported
- Check current row counts
- You may need to truncate tables first: `TRUNCATE companies, contacts, deals CASCADE;`

## After Import

Once import is complete:
1. Verify all users can see the data in the published app
2. Test creating new records to ensure everything works
3. Consider backing up your production database

## Support

If you encounter issues, the CSV files contain all your data and can be re-imported safely.
