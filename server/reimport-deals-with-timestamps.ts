import { db } from "./db";
import { deals, dealStageHistory, companies, contacts } from "@shared/schema";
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

function parseZohoDate(dateStr: string): Date | null {
  if (!dateStr || dateStr.trim() === "") return null;
  
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return null;
    return date;
  } catch (error) {
    return null;
  }
}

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

function mapStage(zohoStage: string, status: string): string {
  const stage = zohoStage.toLowerCase();
  const stat = status.toLowerCase();
  
  if (stat.includes("closed") && stat.includes("won")) {
    return "closed_won";
  }
  if (stat.includes("closed") && stat.includes("lost")) {
    return "closed_lost";
  }
  if (stat.includes("inactive")) {
    return "closed_lost";
  }
  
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
  
  return "leads";
}

function parseAmount(amount: string): number {
  if (!amount) return 0;
  const cleaned = amount.replace(/[^0-9.-]+/g, "");
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : Math.round(parsed);
}

export async function reimportDealsWithTimestamps(filePath: string) {
  console.log("🔄 COMPLETE RE-IMPORT WITH TIMESTAMPS\n");
  console.log("=" + "=".repeat(59));
  console.log("⚠️  WARNING: This will DELETE all existing deals!");
  console.log("=" + "=".repeat(59) + "\n");

  // Parse CSV
  const fileContent = readFileSync(filePath, "utf-8");
  const opportunities = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as ZohoOpportunity[];

  console.log(`📊 Found ${opportunities.length} opportunities in CSV\n`);

  // Step 1: Clear existing data
  console.log("🗑️  Step 1: Clearing existing data...");
  await db.execute(sql`TRUNCATE TABLE deal_stage_history CASCADE`);
  console.log("   ✓ Stage history cleared");
  await db.execute(sql`DELETE FROM deals`);
  console.log("   ✓ Deals cleared\n");

  // Step 2: Build mappings
  console.log("🔗 Step 2: Loading mappings...");
  
  // Get existing users
  const existingUsers = await db.execute(sql`SELECT id FROM users`);
  const validUserIds = new Set<string>();
  existingUsers.rows.forEach((row: any) => {
    validUserIds.add(row.id);
  });
  console.log(`   Found ${validUserIds.size} valid users`);
  
  const allCompanies = await db.select({
    id: companies.id,
    name: companies.name,
  }).from(companies);

  const companyMap = new Map<string, string>();
  allCompanies.forEach((company) => {
    companyMap.set(company.name, company.id);
  });
  console.log(`   Found ${companyMap.size} companies`);

  const allContacts = await db.execute(sql`
    SELECT id, CONCAT(first_name, ' ', last_name) as full_name 
    FROM contacts
  `);
  
  const contactMap = new Map<string, string>();
  allContacts.rows.forEach((row: any) => {
    contactMap.set(row.full_name, row.id);
  });
  console.log(`   Found ${contactMap.size} contacts\n`);

  // Step 3: Import with timestamps
  console.log("📥 Step 3: Importing deals with historical timestamps...\n");

  const BATCH_SIZE = 100;
  let successCount = 0;
  let errorCount = 0;
  let skippedComponents = 0;
  let skippedNoTimestamp = 0;
  let linkedCompanyCount = 0;
  let linkedContactCount = 0;
  let divisionStats = {
    "DeckWright": 0,
    "WJ Fire Retardant Ltd": 0,
    "WJ Timber Treatments": 0,
    "No Division": 0,
  };

  const dealRecords: any[] = [];

  for (const opp of opportunities) {
    const division = mapDivision(opp["WJ Business"]);
    
    // Skip WJ Components
    if (division === "SKIP") {
      skippedComponents++;
      continue;
    }

    // Parse timestamps
    const createdAt = parseZohoDate(opp["Created Time"]);
    const updatedAt = parseZohoDate(opp["Modified Time"]);

    // Skip if no created timestamp
    if (!createdAt) {
      skippedNoTimestamp++;
      continue;
    }

    const companyId = opp["Account Name"] 
      ? companyMap.get(opp["Account Name"]) || null
      : null;
    
    const contactId = opp["Contact Name"]
      ? contactMap.get(opp["Contact Name"]) || null
      : null;
    
    const mappedOwnerId = mapOwner(opp["Opportunity Owner"]);
    // Only use ownerId if it exists in the database
    const ownerId = mappedOwnerId && validUserIds.has(mappedOwnerId) ? mappedOwnerId : null;
    const stage = mapStage(opp["Stage"], opp["Status"]);
    const amount = parseAmount(opp["Amount"] || opp["Price"]);
    
    if (companyId) linkedCompanyCount++;
    if (contactId) linkedContactCount++;
    
    if (division) {
      divisionStats[division as keyof typeof divisionStats]++;
    } else {
      divisionStats["No Division"]++;
    }

    dealRecords.push({
      title: opp["Opportunity Name"] || "Untitled Opportunity",
      value: amount,
      stage,
      division,
      companyId,
      contactId,
      ownerId,
      expectedCloseDate: null,
      notes: opp["Description"] || null,
      createdAt: createdAt,
      updatedAt: updatedAt || createdAt,
    });
  }

  console.log(`📦 Prepared ${dealRecords.length} deals for import\n`);

  // Insert in batches
  for (let i = 0; i < dealRecords.length; i += BATCH_SIZE) {
    const batch = dealRecords.slice(i, Math.min(i + BATCH_SIZE, dealRecords.length));
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(dealRecords.length / BATCH_SIZE);

    try {
      await db.insert(deals).values(batch);
      successCount += batch.length;
      console.log(
        `✓ Batch ${batchNum}/${totalBatches}: Imported ${batch.length} deals (Total: ${successCount})`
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
  console.log(`⏭️  Skipped WJ Components: ${skippedComponents} deals`);
  console.log(`⏭️  Skipped (no timestamp): ${skippedNoTimestamp} deals`);
  console.log(`❌ Failed: ${errorCount} deals`);

  console.log("\n" + "=".repeat(60));
  console.log("🏷️  DIVISION BREAKDOWN");
  console.log("=".repeat(60));
  console.log(`🌲 DeckWright: ${divisionStats["DeckWright"]} deals`);
  console.log(`🔥 WJ Fire Retardant Ltd: ${divisionStats["WJ Fire Retardant Ltd"]} deals`);
  console.log(`🪵 WJ Timber Treatments: ${divisionStats["WJ Timber Treatments"]} deals`);
  console.log(`❓ No Division: ${divisionStats["No Division"]} deals`);

  console.log("\n" + "=".repeat(60));
  console.log("📋 NEXT STEP");
  console.log("=".repeat(60));
  console.log("Run: tsx server/backfill-stage-history.ts");
  console.log("This will populate stage history with correct timestamps");
  console.log("=".repeat(60) + "\n");

  return {
    total: opportunities.length,
    success: successCount,
    failed: errorCount,
    skipped: { components: skippedComponents, noTimestamp: skippedNoTimestamp },
    linked: { companies: linkedCompanyCount, contacts: linkedContactCount },
    divisions: divisionStats,
  };
}

// CLI execution
const filePath = process.argv[2] || "attached_assets/Opportunities_2025_10_31_1761921715973.csv";

console.log(`📁 Processing: ${filePath}\n`);

reimportDealsWithTimestamps(filePath)
  .then((result) => {
    if (result.failed === 0) {
      console.log("🎉 Re-import completed successfully!\n");
      process.exit(0);
    } else {
      console.log("⚠️  Re-import completed with some errors.\n");
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error("\n💥 Re-import failed:", error);
    process.exit(1);
  });
