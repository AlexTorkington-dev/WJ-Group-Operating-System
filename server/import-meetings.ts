import { db } from "./db";
import { activities, deals, contacts, users } from "@shared/schema";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";
import { sql, eq } from "drizzle-orm";

interface ZohoMeeting {
  "Record Id": string;
  "Title": string;
  "From": string;
  "To": string;
  "Related To.id": string;
  "Related To": string;
  "Contact Name.id": string;
  "Contact Name": string;
  "Host.id": string;
  "Host": string;
  [key: string]: string;
}

// Map Zoho owner name to CRM user ID
function mapHost(hostName: string): string | null {
  if (!hostName) return null;
  
  const name = hostName.trim();
  const hostMap: Record<string, string> = {
    "Zac Yeats": "zac-yeats-001",
    "Adis Talic": "adis-talic-001",
  };
  
  return hostMap[name] || null;
}

async function importMeetings() {
  console.log("Starting meetings import...");

  // Read the CSV file
  const csvContent = readFileSync("attached_assets/Meetings_2025_10_31_1761924161327.csv", "utf-8");
  const records: ZohoMeeting[] = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  console.log(`Found ${records.length} total meetings in CSV`);

  // Filter for only Zac Yeats and Adis Talic meetings
  const filteredRecords = records.filter(record => {
    const host = record.Host?.trim();
    return host === "Zac Yeats" || host === "Adis Talic";
  });

  console.log(`Filtered to ${filteredRecords.length} meetings for Zac Yeats and Adis Talic`);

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
  const { companies: companiesTable } = await import("@shared/schema");
  const allCompanies = await db.select().from(companiesTable);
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
      const title = record.Title || "Meeting";
      const fromDate = record.From;
      const relatedToId = record["Related To.id"];
      const relatedToName = record["Related To"];
      const contactNameId = record["Contact Name.id"];
      const hostName = record.Host;

      // Map host to user ID
      const userId = mapHost(hostName);
      if (!userId) {
        skipped++;
        continue;
      }

      // Parse meeting date
      const activityDate = new Date(fromDate);
      if (isNaN(activityDate.getTime())) {
        console.warn(`Invalid date for meeting ${zohoId}: ${fromDate}`);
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

      // Create description with related info
      let description = `Meeting: ${title}`;
      if (relatedToName) {
        description += `\nRelated to: ${relatedToName}`;
      }
      if (record["Contact Name"]) {
        description += `\nWith: ${record["Contact Name"]}`;
      }
      description += `\nZoho ID: ${zohoId}`;

      // Add to batch
      activitiesToInsert.push({
        type: "meeting",
        title,
        description,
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
        console.log(`Imported ${imported} meetings...`);
        activitiesToInsert.length = 0;
      }
    } catch (error) {
      console.error(`Error preparing meeting ${record["Record Id"]}:`, error);
      skipped++;
    }
  }

  // Insert remaining activities
  if (activitiesToInsert.length > 0) {
    await db.insert(activities).values(activitiesToInsert);
    imported += activitiesToInsert.length;
    console.log(`Imported ${imported} meetings...`);
  }

  console.log("\n=== Import Complete ===");
  console.log(`Total meetings in CSV: ${records.length}`);
  console.log(`Filtered for Zac/Adis: ${filteredRecords.length}`);
  console.log(`Successfully imported: ${imported}`);
  console.log(`Skipped: ${skipped}`);
}

// Run the import
importMeetings()
  .then(() => {
    console.log("Meetings import finished successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Failed to import meetings:", error);
    process.exit(1);
  });
