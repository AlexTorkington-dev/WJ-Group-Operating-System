import { db } from "./db";
import { deals, dealStageHistory } from "@shared/schema";
import { sql } from "drizzle-orm";

async function backfillStageHistory() {
  console.log("Starting stage history backfill...");
  
  // Clear existing stage history
  console.log("Clearing existing stage history...");
  await db.execute(sql`TRUNCATE TABLE deal_stage_history`);
  console.log("Stage history cleared.\n");
  
  const allDeals = await db.select().from(deals);
  
  console.log(`Found ${allDeals.length} deals to backfill`);
  
  const historyRecords = allDeals.map(deal => {
    // Use updatedAt for advanced stages (quoted, won, lost)
    // Use createdAt for initial stages (leads, qualified)
    const isAdvancedStage = ['quoted', 'closed_won', 'closed_lost'].includes(deal.stage);
    const changedAt = isAdvancedStage && deal.updatedAt 
      ? deal.updatedAt 
      : (deal.createdAt || new Date());
      
    return {
      dealId: deal.id,
      stage: deal.stage,
      changedAt: changedAt,
      changedById: deal.ownerId,
    };
  });
  
  if (historyRecords.length > 0) {
    const batchSize = 500;
    for (let i = 0; i < historyRecords.length; i += batchSize) {
      const batch = historyRecords.slice(i, i + batchSize);
      await db.insert(dealStageHistory).values(batch);
      console.log(`Inserted batch ${Math.floor(i / batchSize) + 1} (${batch.length} records)`);
    }
  }
  
  console.log(`Backfill complete! Inserted ${historyRecords.length} stage history records`);
}

backfillStageHistory()
  .then(() => {
    console.log("Done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Error during backfill:", error);
    process.exit(1);
  });
