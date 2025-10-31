import { db } from "./db";
import { deals } from "@shared/schema";
import { sql } from "drizzle-orm";
import { parse } from "csv-parse/sync";
import { readFileSync } from "fs";

interface ZohoOpportunity {
  "Record Id": string;
  "Opportunity Name": string;
  "Stage": string;
  "Status": string;
  [key: string]: string;
}

// Map Zoho stage/status to correct WJ CRM stage
function mapStageCorrectly(zohoStage: string, status: string): string {
  const stage = zohoStage.toLowerCase().trim();
  const stat = status.toLowerCase().trim();
  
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
  
  // Map based on stage
  if (stage.includes("quoted")) {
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
  
  // Default to leads for everything else
  return "leads";
}

async function updateDealStages() {
  console.log("🔄 Updating all deal stages to match WJ sales process...\n");

  // Read the original CSV to get stage mappings
  const filePath = "attached_assets/Opportunities_2025_10_31_1761921715973.csv";
  const fileContent = readFileSync(filePath, "utf-8");
  const opportunities = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as ZohoOpportunity[];

  console.log(`📊 Found ${opportunities.length} opportunities in CSV`);

  // Get all current deals
  const allDeals = await db.execute(sql`
    SELECT id, title, stage 
    FROM deals 
    ORDER BY created_at ASC
  `);

  console.log(`📦 Found ${allDeals.rows.length} deals in database\n`);

  // Create a mapping from opportunity name to correct stage
  const stageMap = new Map<string, string>();
  opportunities.forEach((opp) => {
    const correctStage = mapStageCorrectly(opp["Stage"], opp["Status"]);
    stageMap.set(opp["Opportunity Name"], correctStage);
  });

  console.log("🔄 Updating deal stages...\n");

  let updatedCount = 0;
  const stageCounts = {
    leads: 0,
    qualified: 0,
    quoted: 0,
    closed_won: 0,
    closed_lost: 0,
  };

  for (const deal of allDeals.rows as any[]) {
    const correctStage = stageMap.get(deal.title);
    
    if (correctStage) {
      await db.execute(sql`
        UPDATE deals 
        SET stage = ${correctStage}
        WHERE id = ${deal.id}
      `);
      
      stageCounts[correctStage as keyof typeof stageCounts]++;
      updatedCount++;
      
      if (updatedCount % 100 === 0) {
        console.log(`  ✓ Updated ${updatedCount} deals...`);
      }
    }
  }

  console.log(`\n✅ Updated ${updatedCount} deals\n`);

  console.log("=".repeat(60));
  console.log("📊 FINAL STAGE DISTRIBUTION");
  console.log("=".repeat(60));
  console.log(`📋 Leads: ${stageCounts.leads} deals`);
  console.log(`✅ Qualified: ${stageCounts.qualified} deals`);
  console.log(`💰 Quoted: ${stageCounts.quoted} deals`);
  console.log(`🎉 Closed Won: ${stageCounts.closed_won} deals`);
  console.log(`❌ Closed Lost: ${stageCounts.closed_lost} deals`);
  console.log("=".repeat(60));

  return stageCounts;
}

// Run the update
updateDealStages()
  .then((stageCounts) => {
    console.log("\n🎉 Deal stages updated successfully!\n");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Update failed:", error);
    process.exit(1);
  });
