import { db } from "./db";
import { companies, contacts, deals, activities } from "@shared/schema";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";
import { sql } from "drizzle-orm";

interface ZohoAccount {
  "Account Name": string;
  "Account Owner": string;
  "Phone": string;
  "Website": string;
  "Billing Street": string;
  "Billing City": string;
  "Billing State": string;
  "Billing Code": string;
  "Billing Country": string;
  "Industry": string;
  "Description": string;
  [key: string]: string;
}

interface ZohoContact {
  "First Name": string;
  "Last Name": string;
  "Account Name": string;
  "Email": string;
  "Phone": string;
  "Mobile": string;
  "Title": string;
  "Description": string;
  [key: string]: string;
}

interface ZohoOpportunity {
  "Deal Name": string;
  "Account Name": string;
  "Amount": string;
  "Stage": string;
  "Closing Date": string;
  "Contact Name": string;
  "Description": string;
  "Deal Owner": string;
  [key: string]: string;
}

interface ZohoActivity {
  "Subject": string;
  "Related To": string;
  "Contact Name": string;
  "Due Date": string;
  "Status": string;
  "Description": string;
  "Call Type"?: string;
  "Call Duration"?: string;
  [key: string]: string;
}

// Helper function to parse CSV
function parseCSV<T>(filePath: string): T[] {
  const fileContent = readFileSync(filePath, "utf-8");
  return parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });
}

// Map Zoho stage to WJ CRM stage
function mapDealStage(zohoStage: string): string {
  const stageMap: Record<string, string> = {
    "Qualification": "lead",
    "Needs Analysis": "qualified",
    "Value Proposition": "qualified",
    "Identify Decision Makers": "qualified",
    "Perception Analysis": "proposal",
    "Proposal/Price Quote": "proposal",
    "Negotiation/Review": "negotiation",
    "Closed Won": "won",
    "Closed Lost": "lost",
  };
  return stageMap[zohoStage] || "lead";
}

// Helper to build full address
function buildAddress(record: ZohoAccount): string {
  const parts = [
    record["Billing Street"],
    record["Billing City"],
    record["Billing State"],
    record["Billing Code"],
    record["Billing Country"],
  ].filter(Boolean);
  return parts.join(", ");
}

// Helper to parse date
function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  try {
    return new Date(dateStr);
  } catch {
    return null;
  }
}

// Main import function
export async function importZohoData(
  accountsPath?: string,
  contactsPath?: string,
  opportunitiesPath?: string,
  tasksPath?: string,
  meetingsPath?: string,
  callsPath?: string
) {
  console.log("Starting Zoho CRM import...");

  // Store mappings for relationships
  const accountIdMap = new Map<string, string>();
  const contactIdMap = new Map<string, string>();
  const dealIdMap = new Map<string, string>();

  // Import Accounts → Companies
  if (accountsPath) {
    console.log("Importing accounts...");
    const accounts = parseCSV<ZohoAccount>(accountsPath);
    
    for (const account of accounts) {
      try {
        const [result] = await db
          .insert(companies)
          .values({
            name: account["Account Name"],
            industry: account["Industry"] || null,
            website: account["Website"] || null,
            phone: account["Phone"] || null,
            address: buildAddress(account) || null,
            notes: account["Description"] || null,
            division: null, // You'll need to manually set this or add logic
          })
          .returning({ id: companies.id });
        
        accountIdMap.set(account["Account Name"], result.id);
        console.log(`✓ Imported account: ${account["Account Name"]}`);
      } catch (error) {
        console.error(`✗ Failed to import account: ${account["Account Name"]}`, error);
      }
    }
    console.log(`Imported ${accountIdMap.size} accounts`);
  }

  // Import Contacts
  if (contactsPath) {
    console.log("Importing contacts...");
    const zohoContacts = parseCSV<ZohoContact>(contactsPath);
    
    for (const contact of zohoContacts) {
      try {
        const companyId = accountIdMap.get(contact["Account Name"]) || null;
        
        const [result] = await db
          .insert(contacts)
          .values({
            firstName: contact["First Name"],
            lastName: contact["Last Name"],
            email: contact["Email"] || null,
            phone: contact["Phone"] || contact["Mobile"] || null,
            position: contact["Title"] || null,
            companyId: companyId,
            notes: contact["Description"] || null,
            division: null, // You'll need to manually set this or add logic
          })
          .returning({ id: contacts.id });
        
        const fullName = `${contact["First Name"]} ${contact["Last Name"]}`;
        contactIdMap.set(fullName, result.id);
        console.log(`✓ Imported contact: ${fullName}`);
      } catch (error) {
        console.error(`✗ Failed to import contact: ${contact["First Name"]} ${contact["Last Name"]}`, error);
      }
    }
    console.log(`Imported ${contactIdMap.size} contacts`);
  }

  // Import Opportunities → Deals
  if (opportunitiesPath) {
    console.log("Importing opportunities...");
    const opportunities = parseCSV<ZohoOpportunity>(opportunitiesPath);
    
    for (const opp of opportunities) {
      try {
        const companyId = accountIdMap.get(opp["Account Name"]) || null;
        const contactId = contactIdMap.get(opp["Contact Name"]) || null;
        const amount = parseFloat(opp["Amount"]?.replace(/[^0-9.-]+/g, "") || "0");
        const closeDate = parseDate(opp["Closing Date"]);
        
        const [result] = await db
          .insert(deals)
          .values({
            title: opp["Deal Name"],
            value: Math.round(amount),
            stage: mapDealStage(opp["Stage"]),
            companyId: companyId,
            contactId: contactId,
            expectedCloseDate: closeDate,
            notes: opp["Description"] || null,
            division: null, // You'll need to manually set this or add logic
          })
          .returning({ id: deals.id });
        
        dealIdMap.set(opp["Deal Name"], result.id);
        console.log(`✓ Imported opportunity: ${opp["Deal Name"]}`);
      } catch (error) {
        console.error(`✗ Failed to import opportunity: ${opp["Deal Name"]}`, error);
      }
    }
    console.log(`Imported ${dealIdMap.size} opportunities`);
  }

  // Import Tasks → Activities
  if (tasksPath) {
    console.log("Importing tasks...");
    const tasks = parseCSV<ZohoActivity>(tasksPath);
    
    for (const task of tasks) {
      try {
        const companyId = accountIdMap.get(task["Related To"]) || null;
        const contactId = contactIdMap.get(task["Contact Name"]) || null;
        const dueDate = parseDate(task["Due Date"]) || new Date();
        
        await db.insert(activities).values({
          type: "task",
          title: task["Subject"],
          description: task["Description"] || null,
          activityDate: dueDate,
          companyId: companyId,
          contactId: contactId,
        });
        
        console.log(`✓ Imported task: ${task["Subject"]}`);
      } catch (error) {
        console.error(`✗ Failed to import task: ${task["Subject"]}`, error);
      }
    }
  }

  // Import Meetings → Activities
  if (meetingsPath) {
    console.log("Importing meetings...");
    const meetings = parseCSV<ZohoActivity>(meetingsPath);
    
    for (const meeting of meetings) {
      try {
        const companyId = accountIdMap.get(meeting["Related To"]) || null;
        const contactId = contactIdMap.get(meeting["Contact Name"]) || null;
        const meetingDate = parseDate(meeting["Due Date"]) || new Date();
        
        await db.insert(activities).values({
          type: "meeting",
          title: meeting["Subject"],
          description: meeting["Description"] || null,
          activityDate: meetingDate,
          companyId: companyId,
          contactId: contactId,
        });
        
        console.log(`✓ Imported meeting: ${meeting["Subject"]}`);
      } catch (error) {
        console.error(`✗ Failed to import meeting: ${meeting["Subject"]}`, error);
      }
    }
  }

  // Import Calls → Activities
  if (callsPath) {
    console.log("Importing calls...");
    const calls = parseCSV<ZohoActivity>(callsPath);
    
    for (const call of calls) {
      try {
        const companyId = accountIdMap.get(call["Related To"]) || null;
        const contactId = contactIdMap.get(call["Contact Name"]) || null;
        const callDate = parseDate(call["Due Date"]) || new Date();
        
        await db.insert(activities).values({
          type: "call",
          title: call["Subject"],
          description: call["Description"] || null,
          activityDate: callDate,
          companyId: companyId,
          contactId: contactId,
        });
        
        console.log(`✓ Imported call: ${call["Subject"]}`);
      } catch (error) {
        console.error(`✗ Failed to import call: ${call["Subject"]}`, error);
      }
    }
  }

  console.log("✅ Zoho import complete!");
  return {
    accounts: accountIdMap.size,
    contacts: contactIdMap.size,
    deals: dealIdMap.size,
  };
}

// CLI execution
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log(`
Usage: tsx server/import-zoho.ts [options]

Options:
  --accounts <path>        Path to accounts CSV file
  --contacts <path>        Path to contacts CSV file
  --opportunities <path>   Path to opportunities CSV file
  --tasks <path>          Path to tasks CSV file
  --meetings <path>       Path to meetings CSV file
  --calls <path>          Path to calls CSV file

Example:
  tsx server/import-zoho.ts --accounts ./zoho-data/accounts.csv --contacts ./zoho-data/contacts.csv --opportunities ./zoho-data/opportunities.csv
    `);
    process.exit(0);
  }

  const options: Record<string, string> = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace("--", "");
    options[key] = args[i + 1];
  }

  importZohoData(
    options.accounts,
    options.contacts,
    options.opportunities,
    options.tasks,
    options.meetings,
    options.calls
  )
    .then((result) => {
      console.log("\n📊 Import Summary:");
      console.log(`   Accounts: ${result.accounts}`);
      console.log(`   Contacts: ${result.contacts}`);
      console.log(`   Deals: ${result.deals}`);
      process.exit(0);
    })
    .catch((error) => {
      console.error("Import failed:", error);
      process.exit(1);
    });
}
