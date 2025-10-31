# Zoho CRM Import Guide

This guide will help you export data from Zoho CRM and import it into your WJ Group CRM.

## Step 1: Export from Zoho CRM

### Export Accounts
1. In Zoho CRM, go to **Accounts**
2. Click the **⋮** menu (top right) → **Export Accounts**
3. Select format: **CSV**
4. Export all fields
5. Save as: `accounts.csv`

### Export Contacts
1. Go to **Contacts**
2. Click **⋮** → **Export Contacts**
3. Format: **CSV**
4. Save as: `contacts.csv`

### Export Opportunities (Deals)
1. Go to **Deals/Opportunities**
2. Click **⋮** → **Export Deals**
3. Format: **CSV**
4. Save as: `opportunities.csv`

### Export Activities

**Tasks:**
1. Go to **Tasks**
2. Export to CSV
3. Save as: `tasks.csv`

**Meetings:**
1. Go to **Meetings** (under Activities)
2. Export to CSV
3. Save as: `meetings.csv`

**Calls:**
1. Go to **Calls** (under Activities)
2. Export to CSV
3. Save as: `calls.csv`

## Step 2: Prepare Your Files

Create a folder on your computer called `zoho-data` and place all CSV files there:

```
zoho-data/
├── accounts.csv
├── contacts.csv
├── opportunities.csv
├── tasks.csv
├── meetings.csv
└── calls.csv
```

## Step 3: Upload to Replit

1. In this Replit project, create a folder called `zoho-data`
2. Upload all your CSV files to that folder

## Step 4: Run the Import

In the Replit Shell, run:

```bash
tsx server/import-zoho.ts \
  --accounts ./zoho-data/accounts.csv \
  --contacts ./zoho-data/contacts.csv \
  --opportunities ./zoho-data/opportunities.csv \
  --tasks ./zoho-data/tasks.csv \
  --meetings ./zoho-data/meetings.csv \
  --calls ./zoho-data/calls.csv
```

Or import just specific modules:

```bash
# Import only accounts and contacts
tsx server/import-zoho.ts --accounts ./zoho-data/accounts.csv --contacts ./zoho-data/contacts.csv

# Import only opportunities
tsx server/import-zoho.ts --opportunities ./zoho-data/opportunities.csv
```

## Field Mapping Reference

### Accounts → Companies
| Zoho Field | WJ CRM Field |
|------------|--------------|
| Account Name | name |
| Industry | industry |
| Website | website |
| Phone | phone |
| Billing Address | address (combined) |
| Description | notes |

### Contacts → Contacts
| Zoho Field | WJ CRM Field |
|------------|--------------|
| First Name | firstName |
| Last Name | lastName |
| Email | email |
| Phone/Mobile | phone |
| Title | position |
| Account Name | companyId (linked) |
| Description | notes |

### Opportunities → Deals
| Zoho Field | WJ CRM Field |
|------------|--------------|
| Deal Name | title |
| Amount | value |
| Stage | stage (mapped) |
| Account Name | companyId (linked) |
| Contact Name | contactId (linked) |
| Closing Date | expectedCloseDate |
| Description | notes |

### Stage Mapping
| Zoho Stage | WJ CRM Stage |
|------------|--------------|
| Qualification | lead |
| Needs Analysis | qualified |
| Value Proposition | qualified |
| Proposal/Price Quote | proposal |
| Negotiation/Review | negotiation |
| Closed Won | won |
| Closed Lost | lost |

### Activities → Activities
| Zoho Field | WJ CRM Field |
|------------|--------------|
| Subject | title |
| Description | description |
| Due Date | activityDate |
| Related To | companyId (linked) |
| Contact Name | contactId (linked) |
| Type | type (task/meeting/call) |

## Important Notes

### Division Assignment
The import script does **NOT** automatically assign divisions. After import, you'll need to:

1. Review imported records
2. Manually assign the correct WJ division:
   - WJ Timber Treatments
   - WJ Fire Retardant Ltd
   - WJ Components
   - DeckWright

**OR** modify the import script to include division logic based on your data (e.g., if you have a custom field in Zoho that indicates division).

### Data Relationships
The import script automatically links:
- Contacts to Companies (via Account Name)
- Deals to Companies and Contacts (via Account/Contact Name)
- Activities to Companies and Contacts (via Related To/Contact Name)

### Error Handling
- If a record fails to import, the script will log the error and continue
- Check the console output for any failed imports
- You may need to manually add failed records

### Custom Fields
If you have custom fields in Zoho that you want to import, you'll need to:
1. Modify the TypeScript interfaces in `server/import-zoho.ts`
2. Add the field mapping in the insert statements
3. Ensure the WJ CRM schema supports those fields

## Troubleshooting

**"Cannot find module 'csv-parse'"**
- Run: `npm install csv-parse`

**"File not found"**
- Check file paths are correct
- Ensure files are in the `zoho-data` folder

**"Failed to import [record]"**
- Check the error message in console
- Verify CSV format matches expected structure
- Ensure required fields are present

**Division not set**
- This is expected - divisions must be set manually after import
- Or modify the script to auto-assign based on your business logic

## Need Help?

If you encounter issues or need custom field mapping, let me know and I can modify the import script to handle your specific Zoho setup!
