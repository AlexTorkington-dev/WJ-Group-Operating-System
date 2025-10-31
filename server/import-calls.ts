import { db } from "./db";
import { activities, deals, contacts, companies } from "@shared/schema";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";
import { sql, eq } from "drizzle-orm";

interface ZohoCall {
  "Record Id": string;
  "Call Owner.id": string;
  "Call Owner": string;
  "Subject": string;
  "Call Type": string;
  "Contact Name.id": string;
  "Contact Name": string;
  "Related To.id": string;
  "Related To": string;
  "Call Start Time": string;
  "Call Duration": string;
  "Call Duration (in seconds)": string;
  "Description": string;
  "Call Status": string;
  [key: string]: string;
}

// Map Zoho owner name to CRM user ID
function mapOwner(ownerName: string): string | null {
  if (!ownerName) return null;
  
  const name = ownerName.trim();
  const ownerMap: Record<string, string> = {
    "Zac Yeats": "zac-yeats-001",
    "Adis Talic": "adis-talic-001",
  };
  
  return ownerMap[name] || null;
}

async function importCalls() {
  console.log("Starting calls import...");

  // Read the CSV file
  const csvContent = readFileSync("attached_assets/Calls_2025_10_31_1761924594455.csv", "utf-8");
  const records: ZohoCall[] = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  console.log(`Found ${records.length} total calls in CSV`);

  // Filter for only Zac Yeats and Adis Talic calls
  const filteredRecords = records.filter(record => {
    const owner = record["Call Owner"]?.trim();
    return owner === "Zac Yeats" || owner === "Adis Talic";
  });

  console.log(`Filtered to ${filteredRecords.length} calls for Zac Yeats and Adis Talic`);

  // Create maps for Zoho IDs to our database IDs
  console.log("Building ID mapping tables...");

  // Get all deals
  const allDeals = await db.select().from(deals);
  const dealMap = new Map<string, string>();
  for (const deal of allDeals) {
    if (deal.notes) {
      const match = deal.notes.match(/Zoho ID: (zcrm_\d+)/);
      if (match) {
        dealMap.set(match[1], deal.id);
      }
    }
  }
  console.log(`Mapped ${dealMap.size} deals`);

  // Get all contacts
  const allContacts = await db.select().from(contacts);
  const contactMap = new Map<string, string>();
  for (const contact of allContacts) {
    if (contact.notes) {
      const match = contact.notes.match(/Zoho ID: (zcrm_\d+)/);
      if (match) {
        contactMap.set(match[1], contact.id);
      }
    }
  }
  console.log(`Mapped ${contactMap.size} contacts`);

  // Get all companies
  const allCompanies = await db.select().from(companies);
  const companyMap = new Map<string, string>();
  for (const company of allCompanies) {
    if (company.notes) {
      const match = company.notes.match(/Zoho ID: (zcrm_\d+)/);
      if (match) {
        companyMap.set(match[1], company.id);
      }
    }
  }
  console.log(`Mapped ${companyMap.size} companies`);

  let imported = 0;
  let skipped = 0;
  const batchSize = 500;
  const activitiesToInsert: any[] = [];

  for (const record of filteredRecords) {
    try {
      const zohoId = record["Record Id"];
      const subject = record.Subject || "Call";
      const callStartTime = record["Call Start Time"];
      const callType = record["Call Type"] || "Outbound";
      const description = record.Description || "";
      const relatedToId = record["Related To.id"];
      const relatedToName = record["Related To"];
      const contactNameId = record["Contact Name.id"];
      const contactName = record["Contact Name"];
      const callOwner = record["Call Owner"];
      const callDuration = record["Call Duration"];
      const callStatus = record["Call Status"];

      // Map owner to user ID
      const userId = mapOwner(callOwner);
      if (!userId) {
        skipped++;
        continue;
      }

      // Parse call date
      const activityDate = new Date(callStartTime);
      if (isNaN(activityDate.getTime())) {
        console.warn(`Invalid date for call ${zohoId}: ${callStartTime}`);
        skipped++;
        continue;
      }

      // Try to link to deal, company, or contact
      let dealId: string | null = null;
      let companyId: string | null = null;
      let contactId: string | null = null;

      // First try to link to a deal
      if (relatedToId) {
        dealId = dealMap.get(relatedToId) || null;
        
        // If not found as deal, try as company
        if (!dealId) {
          companyId = companyMap.get(relatedToId) || null;
        }
      }

      // Try to link to contact
      if (contactNameId) {
        contactId = contactMap.get(contactNameId) || null;
      }

      // Create detailed description
      let fullDescription = `${callType} Call: ${subject}`;
      if (description) {
        fullDescription += `\n${description}`;
      }
      if (relatedToName) {
        fullDescription += `\nRelated to: ${relatedToName}`;
      }
      if (contactName) {
        fullDescription += `\nWith: ${contactName}`;
      }
      if (callDuration) {
        fullDescription += `\nDuration: ${callDuration}`;
      }
      if (callStatus) {
        fullDescription += `\nStatus: ${callStatus}`;
      }
      fullDescription += `\nZoho ID: ${zohoId}`;

      // Add to batch
      activitiesToInsert.push({
        type: "call",
        title: subject,
        description: fullDescription,
        activityDate,
        dealId,
        companyId,
        contactId,
        userId,
      });

      // Insert in batches
      if (activitiesToInsert.length >= batchSize) {
        await db.insert(activities).values(activitiesToInsert);
        imported += activitiesToInsert.length;
        console.log(`Imported ${imported} calls...`);
        activitiesToInsert.length = 0;
      }
    } catch (error) {
      console.error(`Error preparing call ${record["Record Id"]}:`, error);
      skipped++;
    }
  }

  // Insert remaining activities
  if (activitiesToInsert.length > 0) {
    await db.insert(activities).values(activitiesToInsert);
    imported += activitiesToInsert.length;
    console.log(`Imported ${imported} calls...`);
  }

  console.log("\n=== Import Complete ===");
  console.log(`Total calls in CSV: ${records.length}`);
  console.log(`Filtered for Zac/Adis: ${filteredRecords.length}`);
  console.log(`Successfully imported: ${imported}`);
  console.log(`Skipped: ${skipped}`);
}

// Run the import
importCalls()
  .then(() => {
    console.log("Calls import finished successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Failed to import calls:", error);
    process.exit(1);
  });
