import { db } from "./db";
import { companies } from "@shared/schema";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";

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

// Main import function
export async function importAccounts(filePath: string) {
  console.log("🚀 Starting Zoho Accounts import...\n");

  // Parse CSV
  const fileContent = readFileSync(filePath, "utf-8");
  const accounts = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as ZohoAccount[];

  console.log(`📊 Found ${accounts.length} accounts to import\n`);

  let successCount = 0;
  let errorCount = 0;
  const errors: Array<{ account: string; error: string }> = [];

  for (let i = 0; i < accounts.length; i++) {
    const account = accounts[i];
    const progress = `[${i + 1}/${accounts.length}]`;

    try {
      await db.insert(companies).values({
        name: account["Account Name"],
        industry: null, // No industry field in Zoho export
        website: account["Website"] || null,
        phone: account["Phone"] || null,
        address: buildAddress(account),
        notes: null,
        division: null, // Will need to be set manually
      });

      successCount++;
      if (successCount % 50 === 0) {
        console.log(`${progress} Imported ${successCount} accounts...`);
      }
    } catch (error) {
      errorCount++;
      const errorMsg = error instanceof Error ? error.message : String(error);
      errors.push({
        account: account["Account Name"],
        error: errorMsg,
      });
      console.error(`${progress} ✗ Failed: ${account["Account Name"]} - ${errorMsg}`);
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("📊 IMPORT SUMMARY");
  console.log("=".repeat(60));
  console.log(`✅ Successfully imported: ${successCount} accounts`);
  console.log(`❌ Failed: ${errorCount} accounts`);
  console.log(`📈 Success rate: ${((successCount / accounts.length) * 100).toFixed(1)}%`);

  if (errors.length > 0 && errors.length <= 10) {
    console.log("\n⚠️  Errors:");
    errors.forEach(({ account, error }) => {
      console.log(`  - ${account}: ${error}`);
    });
  } else if (errors.length > 10) {
    console.log(`\n⚠️  ${errors.length} errors occurred. First 10:`);
    errors.slice(0, 10).forEach(({ account, error }) => {
      console.log(`  - ${account}: ${error}`);
    });
  }

  console.log("\n" + "=".repeat(60));
  console.log("ℹ️  NEXT STEPS:");
  console.log("=".repeat(60));
  console.log("1. Review imported companies in the CRM");
  console.log("2. Assign divisions to each company:");
  console.log("   - WJ Timber Treatments");
  console.log("   - WJ Fire Retardant Ltd");
  console.log("   - WJ Components");
  console.log("   - DeckWright");
  console.log("3. Export and upload your Contacts, Opportunities, etc.");
  console.log("=".repeat(60) + "\n");

  return {
    total: accounts.length,
    success: successCount,
    failed: errorCount,
    errors,
  };
}

// CLI execution
const filePath = process.argv[2] || "zoho-data/Accounts_2025_10_31.csv";

console.log(`📁 Importing from: ${filePath}\n`);

importAccounts(filePath)
  .then((result) => {
    if (result.failed === 0) {
      console.log("🎉 Import completed successfully!\n");
      process.exit(0);
    } else {
      console.log("⚠️  Import completed with errors.\n");
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error("\n💥 Import failed:", error);
    process.exit(1);
  });
