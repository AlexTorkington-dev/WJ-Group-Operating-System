import { db } from "./db";
import { contacts, companies } from "@shared/schema";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";
import { sql, eq } from "drizzle-orm";

interface ZohoContact {
  "Record Id": string;
  "Contact Name": string;
  "Account Name.id": string;
  "Account Name": string;
  "Email": string;
  "Phone": string;
  "Mobile": string;
  "Contact Owner.id": string;
  "Contact Owner": string;
  "Created Time": string;
}

// Helper to split contact name into first/last
function splitName(fullName: string): { firstName: string; lastName: string } {
  if (!fullName || !fullName.trim()) {
    return { firstName: "Unknown", lastName: "" };
  }

  const parts = fullName.trim().split(/\s+/);
  
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "" };
  }
  
  // Last part is last name, rest is first name
  const lastName = parts[parts.length - 1];
  const firstName = parts.slice(0, -1).join(" ");
  
  return { firstName, lastName };
}

// Main import function with batch processing
export async function importContactsBatch(filePath: string) {
  console.log("🚀 Starting Zoho Contacts import (batch mode)...\n");

  // Parse CSV
  const fileContent = readFileSync(filePath, "utf-8");
  const zohoContacts = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as ZohoContact[];

  console.log(`📊 Found ${zohoContacts.length} contacts to import`);

  // Check existing count
  const existingCount = await db.execute(sql`SELECT COUNT(*) as count FROM contacts`);
  const existing = Number(existingCount.rows[0].count);
  console.log(`📦 ${existing} contacts already in database`);

  if (existing >= zohoContacts.length) {
    console.log("\n✅ All contacts already imported!");
    return {
      total: zohoContacts.length,
      success: existing,
      failed: 0,
    };
  }

  // Build company name → ID mapping for quick lookups
  console.log("🔗 Loading company mappings...");
  const allCompanies = await db.select({
    id: companies.id,
    name: companies.name,
  }).from(companies);

  const companyMap = new Map<string, string>();
  allCompanies.forEach((company) => {
    companyMap.set(company.name, company.id);
  });
  console.log(`   Found ${companyMap.size} companies for linking\n`);

  // Prepare batch data
  const BATCH_SIZE = 100;
  let successCount = existing;
  let errorCount = 0;
  let linkedCount = 0;

  console.log(`🔄 Importing in batches of ${BATCH_SIZE}...\n`);

  for (let i = existing; i < zohoContacts.length; i += BATCH_SIZE) {
    const batch = zohoContacts.slice(i, Math.min(i + BATCH_SIZE, zohoContacts.length));
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil((zohoContacts.length - existing) / BATCH_SIZE);

    try {
      const values = batch.map((contact) => {
        const { firstName, lastName } = splitName(contact["Contact Name"]);
        const companyId = contact["Account Name"] 
          ? companyMap.get(contact["Account Name"]) || null
          : null;
        
        if (companyId) linkedCount++;

        // Prefer mobile over phone
        const phoneNumber = contact["Mobile"] || contact["Phone"] || null;

        return {
          firstName,
          lastName,
          email: contact["Email"] || null,
          phone: phoneNumber,
          position: null,
          companyId,
          notes: null,
          division: null,
        };
      });

      await db.insert(contacts).values(values);

      successCount += batch.length;
      console.log(
        `✓ Batch ${batchNum}/${totalBatches}: Imported ${batch.length} contacts (Total: ${successCount}/${zohoContacts.length})`
      );
    } catch (error) {
      errorCount += batch.length;
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`✗ Batch ${batchNum}/${totalBatches} failed: ${errorMsg}`);
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("📊 IMPORT SUMMARY");
  console.log("=".repeat(60));
  console.log(`✅ Successfully imported: ${successCount} contacts`);
  console.log(`🔗 Linked to companies: ${linkedCount} contacts`);
  console.log(`📝 Without company: ${successCount - linkedCount} contacts`);
  console.log(`❌ Failed: ${errorCount} contacts`);
  console.log(`📈 Success rate: ${((successCount / zohoContacts.length) * 100).toFixed(1)}%`);

  console.log("\n" + "=".repeat(60));
  console.log("ℹ️  NEXT STEPS:");
  console.log("=".repeat(60));
  console.log("1. ✅ Contacts imported and linked to companies!");
  console.log("2. 📤 Upload Opportunities CSV next");
  console.log("3. 📤 Then upload Tasks, Meetings, and Calls CSV");
  console.log("=".repeat(60) + "\n");

  return {
    total: zohoContacts.length,
    success: successCount,
    failed: errorCount,
    linked: linkedCount,
  };
}

// CLI execution
const filePath = process.argv[2] || "attached_assets/Contacts_2025_10_31_1761920900364.csv";

console.log(`📁 Importing from: ${filePath}\n`);

importContactsBatch(filePath)
  .then((result) => {
    if (result.failed === 0) {
      console.log("🎉 Import completed successfully!\n");
      process.exit(0);
    } else {
      console.log("⚠️  Import completed with some errors.\n");
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error("\n💥 Import failed:", error);
    process.exit(1);
  });
