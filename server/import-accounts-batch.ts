import { db } from "./db";
import { companies } from "@shared/schema";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";
import { sql } from "drizzle-orm";

interface ZohoAccount {
  "Record Id": string;
  "Account Name": string;
  "Phone": string;
  "Address 1": string;
  "Address 2": string;
  "City": string;
  "PostCode": string;
  "Website": string;
  "Account Owner.id": string;
  "Account Owner": string;
}

// Helper to build full address
function buildAddress(record: ZohoAccount): string | null {
  const parts = [
    record["Address 1"],
    record["Address 2"],
    record["City"],
    record["PostCode"],
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

// Main import function with batch processing
export async function importAccountsBatch(filePath: string) {
  console.log("🚀 Starting Zoho Accounts import (batch mode)...\n");

  // Parse CSV
  const fileContent = readFileSync(filePath, "utf-8");
  const accounts = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as ZohoAccount[];

  console.log(`📊 Found ${accounts.length} accounts to import`);

  // Check how many already exist
  const existingCount = await db.execute(sql`SELECT COUNT(*) as count FROM companies`);
  const existing = Number(existingCount.rows[0].count);
  console.log(`📦 ${existing} companies already in database`);

  if (existing >= accounts.length) {
    console.log("\n✅ All accounts already imported!");
    return {
      total: accounts.length,
      success: existing,
      failed: 0,
      skipped: 0,
    };
  }

  // Prepare batch data
  const BATCH_SIZE = 100;
  let successCount = existing;
  let errorCount = 0;
  let skippedCount = 0;

  console.log(`\n🔄 Importing in batches of ${BATCH_SIZE}...\n`);

  for (let i = existing; i < accounts.length; i += BATCH_SIZE) {
    const batch = accounts.slice(i, Math.min(i + BATCH_SIZE, accounts.length));
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil((accounts.length - existing) / BATCH_SIZE);

    try {
      const values = batch.map((account) => ({
        name: account["Account Name"],
        industry: null,
        website: account["Website"] || null,
        phone: account["Phone"] || null,
        address: buildAddress(account),
        notes: null,
        division: null,
      }));

      await db.insert(companies).values(values);

      successCount += batch.length;
      console.log(
        `✓ Batch ${batchNum}/${totalBatches}: Imported ${batch.length} accounts (Total: ${successCount}/${accounts.length})`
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
  console.log(`✅ Successfully imported: ${successCount} accounts`);
  console.log(`❌ Failed: ${errorCount} accounts`);
  console.log(`📈 Success rate: ${((successCount / accounts.length) * 100).toFixed(1)}%`);

  console.log("\n" + "=".repeat(60));
  console.log("ℹ️  NEXT STEPS:");
  console.log("=".repeat(60));
  console.log("1. ✅ Companies imported - view them in the CRM!");
  console.log("2. 🏷️  Assign divisions to companies:");
  console.log("   • WJ Timber Treatments");
  console.log("   • WJ Fire Retardant Ltd");
  console.log("   • WJ Components");
  console.log("   • DeckWright");
  console.log("3. 📤 Upload more Zoho exports:");
  console.log("   • Contacts CSV");
  console.log("   • Opportunities CSV");
  console.log("   • Tasks, Meetings, Calls CSV");
  console.log("=".repeat(60) + "\n");

  return {
    total: accounts.length,
    success: successCount,
    failed: errorCount,
    skipped: skippedCount,
  };
}

// CLI execution
const filePath = process.argv[2] || "zoho-data/Accounts_2025_10_31.csv";

console.log(`📁 Importing from: ${filePath}\n`);

importAccountsBatch(filePath)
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
