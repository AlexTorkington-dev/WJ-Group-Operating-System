import { db } from "./db";
import { deals, dealStageHistory } from "@shared/schema";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";
import { sql, eq } from "drizzle-orm";

interface ZohoOpportunity {
  "Opportunity Name": string;
  "Account Name": string;
  "Created Time": string;
  "Modified Time": string;
  "Created Date": string;
  "WJ Business": string;
  [key: string]: string;
}

function parseZohoDate(dateStr: string): Date | null {
  if (!dateStr || dateStr.trim() === "") return null;
  
  try {
    // Handle format: "2021-04-06 18:19:49"
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return null;
    return date;
  } catch (error) {
    return null;
  }
}

function mapDivision(wjBusiness: string): string | null {
  if (!wjBusiness) return null;
  
  const business = wjBusiness.toLowerCase().trim();
  
  if (business.includes("deckwright")) {
    return "DeckWright";
  } else if (business.includes("firewright") || business.includes("fire")) {
    return "WJ Fire Retardant Ltd";
  } else if (business.includes("timber treatment")) {
    return "WJ Timber Treatments";
  } else if (business.includes("component")) {
    return "SKIP";
  }
  
  return null;
}

export async function fixDealTimestamps(filePath: string) {
  console.log("🔧 Fixing deal timestamps from Zoho CSV...\n");

  // Parse CSV
  const fileContent = readFileSync(filePath, "utf-8");
  const opportunities = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as ZohoOpportunity[];

  console.log(`📊 Found ${opportunities.length} opportunities in CSV`);

  // Get all existing deals
  const existingDeals = await db.select({
    id: deals.id,
    title: deals.title,
    division: deals.division,
  }).from(deals);

  console.log(`📦 Found ${existingDeals.length} deals in database\n`);

  // Create mapping: title + division -> deal ID
  const dealMap = new Map<string, string>();
  existingDeals.forEach((deal) => {
    const key = `${deal.title}|${deal.division || ""}`;
    dealMap.set(key, deal.id);
  });

  let updatedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  console.log("🔄 Updating timestamps...\n");

  for (const opp of opportunities) {
    try {
      const division = mapDivision(opp["WJ Business"]);
      
      // Skip WJ Components
      if (division === "SKIP") {
        skippedCount++;
        continue;
      }

      const title = opp["Opportunity Name"] || "Untitled Opportunity";
      const key = `${title}|${division || ""}`;
      const dealId = dealMap.get(key);

      if (!dealId) {
        skippedCount++;
        continue;
      }

      const createdAt = parseZohoDate(opp["Created Time"]);
      const updatedAt = parseZohoDate(opp["Modified Time"]);

      if (!createdAt) {
        console.warn(`⚠️  No valid Created Time for: ${title}`);
        skippedCount++;
        continue;
      }

      // Update the deal with correct timestamps
      await db
        .update(deals)
        .set({
          createdAt: createdAt,
          updatedAt: updatedAt || createdAt,
        })
        .where(eq(deals.id, dealId));

      updatedCount++;

      if (updatedCount % 100 === 0) {
        console.log(`✓ Updated ${updatedCount} deals...`);
      }
    } catch (error) {
      errorCount++;
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`✗ Error updating ${opp["Opportunity Name"]}: ${errorMsg}`);
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("📊 UPDATE SUMMARY");
  console.log("=".repeat(60));
  console.log(`✅ Successfully updated: ${updatedCount} deals`);
  console.log(`⏭️  Skipped: ${skippedCount} deals`);
  console.log(`❌ Failed: ${errorCount} deals`);
  console.log("=".repeat(60) + "\n");

  return {
    updated: updatedCount,
    skipped: skippedCount,
    failed: errorCount,
  };
}

// CLI execution
const filePath = process.argv[2] || "attached_assets/Opportunities_2025_10_31_1761921715973.csv";

console.log(`📁 Processing: ${filePath}\n`);

fixDealTimestamps(filePath)
  .then(async (result) => {
    if (result.failed === 0) {
      console.log("🎉 Timestamp fix completed successfully!");
      console.log("\n📋 NEXT STEP: Re-run stage history backfill with:");
      console.log("   tsx server/backfill-stage-history.ts\n");
      process.exit(0);
    } else {
      console.log("⚠️  Timestamp fix completed with some errors.\n");
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error("\n💥 Timestamp fix failed:", error);
    process.exit(1);
  });
