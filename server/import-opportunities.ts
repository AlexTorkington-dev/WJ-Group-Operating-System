import { db } from "./db";
import { deals, companies, contacts } from "@shared/schema";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";
import { sql } from "drizzle-orm";

interface ZohoOpportunity {
  "Record Id": string;
  "Opportunity Owner.id": string;
  "Opportunity Owner": string;
  "Amount": string;
  "Opportunity Name": string;
  "Account Name.id": string;
  "Account Name": string;
  "Stage": string;
  "Type": string;
  "Lead Source": string;
  "Contact Name.id": string;
  "Contact Name": string;
  "Created By.id": string;
  "Created By": string;
  "Modified By.id": string;
  "Modified By": string;
  "Created Time": string;
  "Modified Time": string;
  "Last Activity Time": string;
  "Lead Conversion Time": string;
  "Sales Cycle Duration": string;
  "Overall Sales Duration": string;
  "Description": string;
  "Tag": string;
  "Forecast Category": string;
  "County": string;
  "Address 1": string;
  "Address 2": string;
  "PostCode": string;
  "City": string;
  "Created Date": string;
  "Status": string;
  "Price": string;
  "Days in Stage": string;
  "WJ Business": string;
  "Items": string;
  [key: string]: string;
}

// Map Zoho owner name to CRM user ID
function mapOwner(ownerName: string): string | null {
  if (!ownerName) return null;
  
  const name = ownerName.trim();
  const ownerMap: Record<string, string> = {
    "Zac Yeats": "zac-yeats-001",
    "Adis Talic": "adis-talic-001",
    "Nick Hopper": "nick-hopper-001",
    "Shaun Gadsby": "shaun-gadsby-001",
    "Alex Torkington": "46023535",
    "Luke Stocks": "luke-stocks-001",
    "Coby Taylor": "coby-taylor-001",
    "Aimi Cowlam": "aimi-cowlam-001",
  };
  
  return ownerMap[name] || null;
}

// Map Zoho "WJ Business" to WJ CRM divisions (excluding WJ Components)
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
    // Skip WJ Components deals
    return "SKIP";
  }
  
  return null;
}

// Map Zoho stage/status to WJ CRM stage
function mapStage(zohoStage: string, status: string): string {
  const stage = zohoStage.toLowerCase();
  const stat = status.toLowerCase();
  
  // Check status first for clear wins/losses
  if (stat.includes("closed") && stat.includes("won")) {
    return "closed_won";
  }
  if (stat.includes("closed") && stat.includes("lost")) {
    return "closed_lost";
  }
  if (stat.includes("inactive")) {
    return "closed_lost";
  }
  
  // Map stage
  if (stage.includes("quoted") || stage.includes("proposal")) {
    return "quoted";
  }
  if (stage.includes("delivered")) {
    return "closed_won";
  }
  if (stage.includes("closed won")) {
    return "closed_won";
  }
  if (stage.includes("closed lost")) {
    return "closed_lost";
  }
  if (stage.includes("qualified")) {
    return "qualified";
  }
  
  // Default to leads
  return "leads";
}

// Parse amount
function parseAmount(amount: string): number {
  if (!amount) return 0;
  const cleaned = amount.replace(/[^0-9.-]+/g, "");
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : Math.round(parsed);
}

// Main import function with batch processing
export async function importOpportunitiesBatch(filePath: string) {
  console.log("🚀 Starting Zoho Opportunities import (batch mode)...\n");

  // Parse CSV
  const fileContent = readFileSync(filePath, "utf-8");
  const opportunities = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as ZohoOpportunity[];

  console.log(`📊 Found ${opportunities.length} opportunities to import`);

  // Check existing count
  const existingCount = await db.execute(sql`SELECT COUNT(*) as count FROM deals`);
  const existing = Number(existingCount.rows[0].count);
  console.log(`📦 ${existing} deals already in database`);

  if (existing >= opportunities.length) {
    console.log("\n✅ All opportunities already imported!");
    return {
      total: opportunities.length,
      success: existing,
      failed: 0,
    };
  }

  // Build company name → ID mapping
  console.log("🔗 Loading company mappings...");
  const allCompanies = await db.select({
    id: companies.id,
    name: companies.name,
  }).from(companies);

  const companyMap = new Map<string, string>();
  allCompanies.forEach((company) => {
    companyMap.set(company.name, company.id);
  });
  console.log(`   Found ${companyMap.size} companies for linking`);

  // Build contact name → ID mapping
  console.log("🔗 Loading contact mappings...");
  const allContacts = await db.execute(sql`
    SELECT id, CONCAT(first_name, ' ', last_name) as full_name 
    FROM contacts
  `);
  
  const contactMap = new Map<string, string>();
  allContacts.rows.forEach((row: any) => {
    contactMap.set(row.full_name, row.id);
  });
  console.log(`   Found ${contactMap.size} contacts for linking\n`);

  // Stats tracking
  const BATCH_SIZE = 100;
  let successCount = existing;
  let errorCount = 0;
  let linkedCompanyCount = 0;
  let linkedContactCount = 0;
  let divisionStats = {
    "DeckWright": 0,
    "WJ Fire Retardant Ltd": 0,
    "WJ Timber Treatments": 0,
    "No Division": 0,
  };
  let skippedComponentsCount = 0;

  console.log(`🔄 Importing in batches of ${BATCH_SIZE}...\n`);

  for (let i = existing; i < opportunities.length; i += BATCH_SIZE) {
    const batch = opportunities.slice(i, Math.min(i + BATCH_SIZE, opportunities.length));
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil((opportunities.length - existing) / BATCH_SIZE);

    try {
      const values = batch
        .map((opp) => {
          const division = mapDivision(opp["WJ Business"]);
          
          // Skip WJ Components deals
          if (division === "SKIP") {
            skippedComponentsCount++;
            return null;
          }
          
          const companyId = opp["Account Name"] 
            ? companyMap.get(opp["Account Name"]) || null
            : null;
          
          const contactId = opp["Contact Name"]
            ? contactMap.get(opp["Contact Name"]) || null
            : null;
          
          const ownerId = mapOwner(opp["Opportunity Owner"]);
          const stage = mapStage(opp["Stage"], opp["Status"]);
          const amount = parseAmount(opp["Amount"] || opp["Price"]);
          
          if (companyId) linkedCompanyCount++;
          if (contactId) linkedContactCount++;
          
          // Track division stats (only for non-skipped deals)
          if (division) {
            divisionStats[division as keyof typeof divisionStats]++;
          } else {
            divisionStats["No Division"]++;
          }

          return {
            title: opp["Opportunity Name"] || "Untitled Opportunity",
            value: amount,
            stage,
            division,
            companyId,
            contactId,
            ownerId,
            expectedCloseDate: null,
            notes: opp["Description"] || null,
          };
        })
        .filter((deal) => deal !== null);

      if (values.length > 0) {
        await db.insert(deals).values(values);
      }

      successCount += values.length;
      console.log(
        `✓ Batch ${batchNum}/${totalBatches}: Imported ${values.length} deals (Total: ${successCount}/${opportunities.length - skippedComponentsCount})`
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
  console.log(`✅ Successfully imported: ${successCount} deals`);
  console.log(`🔗 Linked to companies: ${linkedCompanyCount} deals`);
  console.log(`🔗 Linked to contacts: ${linkedContactCount} deals`);
  console.log(`⏭️  Skipped WJ Components: ${skippedComponentsCount} deals`);
  console.log(`❌ Failed: ${errorCount} deals`);
  console.log(`📈 Success rate: ${((successCount / (opportunities.length - skippedComponentsCount)) * 100).toFixed(1)}%`);

  console.log("\n" + "=".repeat(60));
  console.log("🏷️  DIVISION BREAKDOWN");
  console.log("=".repeat(60));
  console.log(`🌲 DeckWright: ${divisionStats["DeckWright"]} deals`);
  console.log(`🔥 WJ Fire Retardant Ltd: ${divisionStats["WJ Fire Retardant Ltd"]} deals`);
  console.log(`🪵 WJ Timber Treatments: ${divisionStats["WJ Timber Treatments"]} deals`);
  console.log(`❓ No Division: ${divisionStats["No Division"]} deals`);

  console.log("\n" + "=".repeat(60));
  console.log("ℹ️  NEXT STEPS:");
  console.log("=".repeat(60));
  console.log("1. ✅ Opportunities imported with automatic division assignment!");
  console.log("2. 🎯 View deals in the CRM - divisions are color-coded");
  console.log("3. 📤 Upload Tasks, Meetings, and Calls CSV for activities");
  console.log("4. 📊 Review pipeline and start using your CRM!");
  console.log("=".repeat(60) + "\n");

  return {
    total: opportunities.length,
    success: successCount,
    failed: errorCount,
    linked: { companies: linkedCompanyCount, contacts: linkedContactCount },
    divisions: divisionStats,
  };
}

// CLI execution
const filePath = process.argv[2] || "attached_assets/Opportunities_2025_10_31_1761921715973.csv";

console.log(`📁 Importing from: ${filePath}\n`);

importOpportunitiesBatch(filePath)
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
