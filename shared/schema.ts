import { sql, relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  real,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  passwordHash: varchar("password_hash"),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").notNull().default("user"),
  lastLoginAt: timestamp("last_login_at"),
  failedLoginAttempts: integer("failed_login_attempts").default(0),
  accountLockedUntil: timestamp("account_locked_until"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Password reset tokens table
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: varchar("token", { length: 255 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("password_reset_tokens_user_id_idx").on(table.userId),
  index("password_reset_tokens_token_idx").on(table.token),
]);

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;

// Companies table
export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  industry: varchar("industry", { length: 100 }),
  website: varchar("website", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  address: text("address"),
  notes: text("notes"),
  division: varchar("division", { length: 100 }),
  currentYearSpend: integer("current_year_spend").default(0),
  yearlySpending: jsonb("yearly_spending"),
  productsTreated: text("products_treated").array(),
  productsAntiSlipped: text("products_anti_slipped").array(),
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;

// Company files table - for attaching documents like price lists, contracts, etc.
export const companyFiles = pgTable("company_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: 'cascade' }),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileUrl: varchar("file_url", { length: 500 }).notNull(),
  fileSize: integer("file_size").notNull(),
  fileType: varchar("file_type", { length: 100 }),
  uploadedById: varchar("uploaded_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("company_files_company_id_idx").on(table.companyId),
  index("company_files_uploaded_by_id_idx").on(table.uploadedById),
]);

export const insertCompanyFileSchema = createInsertSchema(companyFiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCompanyFile = z.infer<typeof insertCompanyFileSchema>;
export type CompanyFile = typeof companyFiles.$inferSelect;

// Contacts table
export const contacts = pgTable("contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  position: varchar("position", { length: 100 }),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  division: varchar("division", { length: 100 }),
  notes: text("notes"),
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contacts.$inferSelect;

// Deals table
export const deals = pgTable("deals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 255 }).notNull(),
  value: integer("value").notNull().default(0),
  stage: varchar("stage", { length: 50 }).notNull().default("leads"),
  division: varchar("division", { length: 100 }),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  ownerId: varchar("owner_id").references(() => users.id),
  expectedCloseDate: timestamp("expected_close_date"),
  notes: text("notes"),
  quotationFileName: varchar("quotation_file_name", { length: 255 }),
  quotationFileUrl: varchar("quotation_file_url", { length: 500 }),
  quotationFileSize: integer("quotation_file_size"),
  quotationFileType: varchar("quotation_file_type", { length: 100 }),
  quotationUploadedAt: timestamp("quotation_uploaded_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertDealSchema = createInsertSchema(deals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertDeal = z.infer<typeof insertDealSchema>;
export type Deal = typeof deals.$inferSelect;

// Deal Documents table - stores multiple documents per deal
export const dealDocuments = pgTable("deal_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  dealId: varchar("deal_id").notNull().references(() => deals.id, { onDelete: 'cascade' }),
  documentType: varchar("document_type", { length: 50 }).notNull(), // quotation, purchase-order, inspection, etc.
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileUrl: varchar("file_url", { length: 500 }).notNull(),
  fileSize: integer("file_size").notNull(),
  fileType: varchar("file_type", { length: 100 }),
  uploadedById: varchar("uploaded_by_id").references(() => users.id),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
}, (table) => [
  index("deal_documents_deal_id_idx").on(table.dealId),
]);

export const insertDealDocumentSchema = createInsertSchema(dealDocuments).omit({
  id: true,
  uploadedAt: true,
});

export type InsertDealDocument = z.infer<typeof insertDealDocumentSchema>;
export type DealDocument = typeof dealDocuments.$inferSelect;

// Deal Stage History table - tracks when deals move between stages
export const dealStageHistory = pgTable("deal_stage_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  dealId: varchar("deal_id").notNull().references(() => deals.id, { onDelete: 'cascade' }),
  stage: varchar("stage", { length: 50 }).notNull(),
  changedAt: timestamp("changed_at").notNull().defaultNow(),
  changedById: varchar("changed_by_id").references(() => users.id),
});

export const insertDealStageHistorySchema = createInsertSchema(dealStageHistory).omit({
  id: true,
  changedAt: true,
});

export type InsertDealStageHistory = z.infer<typeof insertDealStageHistorySchema>;
export type DealStageHistory = typeof dealStageHistory.$inferSelect;

// Activities table
export const activities = pgTable("activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: varchar("type", { length: 50 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  activityDate: timestamp("activity_date").notNull(),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  dealId: varchar("deal_id").references(() => deals.id, { onDelete: 'set null' }),
  userId: varchar("user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertActivitySchema = createInsertSchema(activities)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    companyId: z.string().min(1, "Company is required"),
    activityDate: z.coerce.date(),
  });

export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Activity = typeof activities.$inferSelect;

// Sales funnel orders table
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderNumber: varchar("order_number", { length: 100 }).notNull().unique(),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  dealId: varchar("deal_id").references(() => deals.id, { onDelete: 'set null' }),
  site: varchar("site", { length: 100 }).notNull(),
  division: varchar("division", { length: 100 }),
  value: integer("value").notNull().default(0),
  stage: varchar("stage", { length: 50 }).notNull().default("open_opportunity"),
  arrivalDate: timestamp("arrival_date"),
  onsiteStage: varchar("onsite_stage", { length: 100 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;

// Quality issues table
export const qualityIssues = pgTable("quality_issues", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  severity: varchar("severity", { length: 50 }).notNull().default("medium"),
  category: varchar("category", { length: 100 }),
  status: varchar("status", { length: 50 }).notNull().default("open"),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  site: varchar("site", { length: 100 }),
  reportedById: varchar("reported_by_id").references(() => users.id),
  assignedToId: varchar("assigned_to_id").references(() => users.id),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertQualityIssueSchema = createInsertSchema(qualityIssues).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertQualityIssue = z.infer<typeof insertQualityIssueSchema>;
export type QualityIssue = typeof qualityIssues.$inferSelect;

// Sales Funnel Entries table
export const salesFunnelEntries = pgTable("sales_funnel_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  division: varchar("division", { length: 50 }).notNull(), // 'DeckWright' or 'FR Treatment'
  customer: varchar("customer", { length: 255 }).notNull(),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  product: varchar("product", { length: 255 }),
  quantity: integer("quantity"),
  stage: varchar("stage", { length: 100 }).notNull(),
  value: integer("value").notNull().default(0),
  marginPercent: integer("margin_percent"),
  marginPounds: integer("margin_pounds"),
  dueOnSite: timestamp("due_on_site"),
  notes: text("notes"),
  monthYear: varchar("month_year", { length: 7 }).notNull(), // Format: 'YYYY-MM'
  
  // FR Treatment specific fields
  uptake: integer("uptake"),
  pricePerCube: integer("price_per_cube"),
  wjNumber: varchar("wj_number", { length: 100 }),
  customerRef: varchar("customer_ref", { length: 100 }),
  kiln: varchar("kiln", { length: 100 }),
  
  // DeckWright specific fields
  pricePerLinearMeter: integer("price_per_linear_meter"),
  treated: varchar("treated", { length: 50 }),
  treatmentPricePerM3: integer("treatment_price_per_m3"),
  jobNumber: varchar("job_number", { length: 100 }),
  customerOrderNumber: varchar("customer_order_number", { length: 100 }),
  
  // Link to deals table (optional)
  dealId: varchar("deal_id").references(() => deals.id, { onDelete: 'set null' }),
  
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertSalesFunnelEntrySchema = createInsertSchema(salesFunnelEntries).omit({
  id: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSalesFunnelEntry = z.infer<typeof insertSalesFunnelEntrySchema>;
export type SalesFunnelEntry = typeof salesFunnelEntries.$inferSelect;

export const salesFunnelEntriesRelations = relations(salesFunnelEntries, ({ one }) => ({
  company: one(companies, {
    fields: [salesFunnelEntries.companyId],
    references: [companies.id],
  }),
  deal: one(deals, {
    fields: [salesFunnelEntries.dealId],
    references: [deals.id],
  }),
  createdBy: one(users, {
    fields: [salesFunnelEntries.createdById],
    references: [users.id],
  }),
}));

// Fire Sales Funnel Entries table
export const fireSalesFunnelEntries = pgTable("fire_sales_funnel_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customer: varchar("customer", { length: 255 }).notNull(),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  species: varchar("species", { length: 100 }).notNull(),
  quantity: integer("quantity").notNull().default(0),
  uptake: integer("uptake"),
  pricePerCube: integer("price_per_cube").notNull().default(0),
  stage: varchar("stage", { length: 100 }).notNull(),
  value: integer("value").notNull().default(0),
  marginPercent: integer("margin_percent"),
  marginPounds: integer("margin_pounds"),
  dueOnSite: timestamp("due_on_site"),
  wjNumber: varchar("wj_number", { length: 100 }),
  customerRef: varchar("customer_ref", { length: 100 }),
  notes: text("notes"),
  monthYear: varchar("month_year", { length: 7 }).notNull(),
  
  dealId: varchar("deal_id").references(() => deals.id, { onDelete: 'set null' }),
  
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertFireSalesFunnelEntrySchema = createInsertSchema(fireSalesFunnelEntries).omit({
  id: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertFireSalesFunnelEntry = z.infer<typeof insertFireSalesFunnelEntrySchema>;
export type FireSalesFunnelEntry = typeof fireSalesFunnelEntries.$inferSelect;

export const fireSalesFunnelEntriesRelations = relations(fireSalesFunnelEntries, ({ one }) => ({
  company: one(companies, {
    fields: [fireSalesFunnelEntries.companyId],
    references: [companies.id],
  }),
  deal: one(deals, {
    fields: [fireSalesFunnelEntries.dealId],
    references: [deals.id],
  }),
  createdBy: one(users, {
    fields: [fireSalesFunnelEntries.createdById],
    references: [users.id],
  }),
}));

// Migrations ledger table to track completed migrations
export const migrations = pgTable("migrations", {
  id: varchar("id").primaryKey(),
  appliedAt: timestamp("applied_at").defaultNow(),
});

// Relations
export const companiesRelations = relations(companies, ({ many, one }) => ({
  contacts: many(contacts),
  deals: many(deals),
  activities: many(activities),
  orders: many(orders),
  qualityIssues: many(qualityIssues),
  createdBy: one(users, {
    fields: [companies.createdById],
    references: [users.id],
  }),
}));

export const contactsRelations = relations(contacts, ({ one, many }) => ({
  company: one(companies, {
    fields: [contacts.companyId],
    references: [companies.id],
  }),
  deals: many(deals),
  activities: many(activities),
  orders: many(orders),
  qualityIssues: many(qualityIssues),
  createdBy: one(users, {
    fields: [contacts.createdById],
    references: [users.id],
  }),
}));

export const dealsRelations = relations(deals, ({ one, many }) => ({
  company: one(companies, {
    fields: [deals.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [deals.contactId],
    references: [contacts.id],
  }),
  owner: one(users, {
    fields: [deals.ownerId],
    references: [users.id],
  }),
  activities: many(activities),
  orders: many(orders),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  company: one(companies, {
    fields: [activities.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [activities.contactId],
    references: [contacts.id],
  }),
  deal: one(deals, {
    fields: [activities.dealId],
    references: [deals.id],
  }),
  user: one(users, {
    fields: [activities.userId],
    references: [users.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  company: one(companies, {
    fields: [orders.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [orders.contactId],
    references: [contacts.id],
  }),
  deal: one(deals, {
    fields: [orders.dealId],
    references: [deals.id],
  }),
}));

export const qualityIssuesRelations = relations(qualityIssues, ({ one }) => ({
  company: one(companies, {
    fields: [qualityIssues.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [qualityIssues.contactId],
    references: [contacts.id],
  }),
  reportedBy: one(users, {
    fields: [qualityIssues.reportedById],
    references: [users.id],
  }),
  assignedTo: one(users, {
    fields: [qualityIssues.assignedToId],
    references: [users.id],
  }),
}));

// Analytics Types
export interface AnalyticsRequest {
  companyId?: string;
  from?: string; // ISO8601 date string
  to?: string; // ISO8601 date string
  granularity?: 'day' | 'week' | 'month';
  includeMargin?: boolean;
}

export interface ActivityMetrics {
  totalCalls: number;
  totalMeetings: number;
  totalInteractions: number; // calls + meetings
  averagePerBucket: number;
  latestBucketDelta: number; // change from previous bucket
}

export interface RevenueMetrics {
  closedWonPounds: number;
  funnelPounds: number;
  fireFunnelPounds: number;
  totalRevenuePounds: number;
  marginPounds?: number;
  marginPercent?: number;
  averagePerBucket: number;
}

export interface MonthlyTrend {
  bucketStart: string; // ISO date (e.g., "2025-01-01" for month granularity)
  bucketEnd: string; // ISO date
  label: string; // Human-readable (e.g., "Jan 2025")
  calls: number;
  meetings: number;
  interactions: number;
  closedWonPounds: number;
  funnelPounds: number;
  fireFunnelPounds: number;
  totalRevenuePounds: number;
  marginPounds?: number;
  marginPercent?: number;
}

export interface PercentileSummary {
  percentileRank: number; // 0-100
  percentileBand: 'lagging' | 'average' | 'leading';
  threshold25: number;
  threshold50: number;
  threshold75: number;
}

export interface CompanyAnalyticsSummary {
  companyId: string;
  companyName: string;
  division: string | null;
  callCount: number;
  meetingCount: number;
  interactionCount: number;
  totalRevenuePounds: number;
  marginPounds?: number;
  activityToRevenueRatio: number; // revenue per interaction
  activityPercentile: PercentileSummary;
  revenuePercentile: PercentileSummary;
  classification: 'efficient' | 'engaged' | 'time-wasting' | 'balanced'; 
  // efficient = low activity + high revenue (best ROI)
  // engaged = high activity + high revenue (good but less efficient)
  // time-wasting = high activity + low revenue (poor ROI)
  // balanced = all other combinations
}

export interface ComparisonMeta {
  totalCompanies: number;
  activityThresholds: {
    p25: number;
    p50: number;
    p75: number;
  };
  revenueThresholds: {
    p25: number;
    p50: number;
    p75: number;
  };
}

export interface AnalyticsResponse {
  scope: 'company' | 'organization';
  range: {
    from: string; // ISO date
    to: string; // ISO date
    granularity: 'day' | 'week' | 'month';
  };
  activity: ActivityMetrics;
  revenue: RevenueMetrics;
  trends: MonthlyTrend[];
  comparisonMeta?: ComparisonMeta;
  comparison?: CompanyAnalyticsSummary[]; // Only for organization-wide
}

// ============================================
// QUOTING SYSTEM TABLES
// ============================================

// Products table - catalogue of products/services per division
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  sku: varchar("sku", { length: 100 }),
  division: varchar("division", { length: 100 }).notNull(), // Components, Timber Treatments, DeckWright, FireWright
  category: varchar("category", { length: 100 }),
  unitOfMeasure: varchar("unit_of_measure", { length: 50 }).notNull().default("each"), // each, m2, m3, linear_m, kg, etc.
  basePrice: integer("base_price").notNull().default(0), // Price in pence
  requiresMeasurement: boolean("requires_measurement").default(false), // Whether this product needs custom measurement calculations
  measurementType: varchar("measurement_type", { length: 50 }), // area, volume, length, weight - for calculation purposes
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("products_division_idx").on(table.division),
  index("products_category_idx").on(table.category),
  index("products_sku_idx").on(table.sku),
]);

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

// Price Lists table - versioned pricing per division
export const priceLists = pgTable("price_lists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  division: varchar("division", { length: 100 }).notNull(),
  effectiveFrom: timestamp("effective_from").notNull(),
  effectiveTo: timestamp("effective_to"),
  isDefault: boolean("is_default").default(false),
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("price_lists_division_idx").on(table.division),
  index("price_lists_effective_from_idx").on(table.effectiveFrom),
]);

export const insertPriceListSchema = createInsertSchema(priceLists).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPriceList = z.infer<typeof insertPriceListSchema>;
export type PriceList = typeof priceLists.$inferSelect;

// Price List Items table - individual product prices within a price list
export const priceListItems = pgTable("price_list_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  priceListId: varchar("price_list_id").notNull().references(() => priceLists.id, { onDelete: 'cascade' }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: 'cascade' }),
  unitPrice: integer("unit_price").notNull(), // Price in pence
  minQuantity: integer("min_quantity").default(1),
  maxQuantity: integer("max_quantity"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("price_list_items_price_list_id_idx").on(table.priceListId),
  index("price_list_items_product_id_idx").on(table.productId),
]);

export const insertPriceListItemSchema = createInsertSchema(priceListItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPriceListItem = z.infer<typeof insertPriceListItemSchema>;
export type PriceListItem = typeof priceListItems.$inferSelect;

// Quotes table - main quote header
export const quotes = pgTable("quotes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteNumber: varchar("quote_number", { length: 50 }).notNull().unique(),
  division: varchar("division", { length: 100 }).notNull(),
  status: varchar("status", { length: 50 }).notNull().default("draft"), // draft, sent, accepted, declined, expired
  
  // Customer info - can be linked or standalone
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  dealId: varchar("deal_id").references(() => deals.id, { onDelete: 'set null' }),
  
  // Standalone customer info (used when not linked to existing company/contact)
  customerName: varchar("customer_name", { length: 255 }),
  customerEmail: varchar("customer_email", { length: 255 }),
  customerPhone: varchar("customer_phone", { length: 50 }),
  customerAddress: text("customer_address"),
  
  // Quote details
  title: varchar("title", { length: 255 }).notNull(),
  introduction: text("introduction"),
  terms: text("terms"),
  validUntil: timestamp("valid_until"),
  
  // Totals (stored in pence)
  subtotal: integer("subtotal").notNull().default(0),
  discountPercent: integer("discount_percent").default(0),
  discountAmount: integer("discount_amount").default(0),
  vatRate: integer("vat_rate").default(20), // Percentage (20 = 20%)
  vatAmount: integer("vat_amount").default(0),
  total: integer("total").notNull().default(0),
  
  // Metadata
  priceListId: varchar("price_list_id").references(() => priceLists.id, { onDelete: 'set null' }),
  createdById: varchar("created_by_id").references(() => users.id),
  sentAt: timestamp("sent_at"),
  acceptedAt: timestamp("accepted_at"),
  declinedAt: timestamp("declined_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("quotes_company_id_idx").on(table.companyId),
  index("quotes_contact_id_idx").on(table.contactId),
  index("quotes_deal_id_idx").on(table.dealId),
  index("quotes_division_idx").on(table.division),
  index("quotes_status_idx").on(table.status),
  index("quotes_quote_number_idx").on(table.quoteNumber),
]);

export const insertQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type Quote = typeof quotes.$inferSelect;

// Quote Line Items table - individual items on a quote
export const quoteLineItems = pgTable("quote_line_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteId: varchar("quote_id").notNull().references(() => quotes.id, { onDelete: 'cascade' }),
  productId: varchar("product_id").references(() => products.id, { onDelete: 'set null' }),
  
  // Item details (can be custom or from product)
  description: text("description").notNull(),
  unitOfMeasure: varchar("unit_of_measure", { length: 50 }).notNull().default("each"),
  quantity: real("quantity").notNull().default(1),
  unitPrice: integer("unit_price").notNull(), // Price in pence
  lineTotal: integer("line_total").notNull(), // quantity * unitPrice in pence
  
  // Measurement fields for custom calculations
  measurementType: varchar("measurement_type", { length: 50 }), // area, volume, length
  measurementValue: integer("measurement_value"), // Stored as integer (e.g., m2 * 100 for precision)
  measurementUnit: varchar("measurement_unit", { length: 20 }), // m2, m3, linear_m
  
  // Pricing source tracking
  pricingSource: varchar("pricing_source", { length: 20 }).notNull().default("manual"), // manual, price_list, calculated
  
  // Display order
  sortOrder: integer("sort_order").default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("quote_line_items_quote_id_idx").on(table.quoteId),
  index("quote_line_items_product_id_idx").on(table.productId),
]);

export const insertQuoteLineItemSchema = createInsertSchema(quoteLineItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertQuoteLineItem = z.infer<typeof insertQuoteLineItemSchema>;
export type QuoteLineItem = typeof quoteLineItems.$inferSelect;

// Quote History table - audit trail for quote changes
export const quoteHistory = pgTable("quote_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteId: varchar("quote_id").notNull().references(() => quotes.id, { onDelete: 'cascade' }),
  action: varchar("action", { length: 50 }).notNull(), // created, updated, sent, accepted, declined, expired
  previousStatus: varchar("previous_status", { length: 50 }),
  newStatus: varchar("new_status", { length: 50 }),
  changes: jsonb("changes"), // JSON object describing what changed
  performedById: varchar("performed_by_id").references(() => users.id),
  performedAt: timestamp("performed_at").defaultNow(),
}, (table) => [
  index("quote_history_quote_id_idx").on(table.quoteId),
]);

export const insertQuoteHistorySchema = createInsertSchema(quoteHistory).omit({
  id: true,
  performedAt: true,
});

export type InsertQuoteHistory = z.infer<typeof insertQuoteHistorySchema>;
export type QuoteHistory = typeof quoteHistory.$inferSelect;

// Relations for quoting system
export const quotesRelations = relations(quotes, ({ one, many }) => ({
  company: one(companies, {
    fields: [quotes.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [quotes.contactId],
    references: [contacts.id],
  }),
  deal: one(deals, {
    fields: [quotes.dealId],
    references: [deals.id],
  }),
  priceList: one(priceLists, {
    fields: [quotes.priceListId],
    references: [priceLists.id],
  }),
  createdBy: one(users, {
    fields: [quotes.createdById],
    references: [users.id],
  }),
  lineItems: many(quoteLineItems),
  history: many(quoteHistory),
}));

export const quoteLineItemsRelations = relations(quoteLineItems, ({ one }) => ({
  quote: one(quotes, {
    fields: [quoteLineItems.quoteId],
    references: [quotes.id],
  }),
  product: one(products, {
    fields: [quoteLineItems.productId],
    references: [products.id],
  }),
}));

export const productsRelations = relations(products, ({ many }) => ({
  priceListItems: many(priceListItems),
  quoteLineItems: many(quoteLineItems),
}));

export const priceListsRelations = relations(priceLists, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [priceLists.createdById],
    references: [users.id],
  }),
  items: many(priceListItems),
  quotes: many(quotes),
}));

export const priceListItemsRelations = relations(priceListItems, ({ one }) => ({
  priceList: one(priceLists, {
    fields: [priceListItems.priceListId],
    references: [priceLists.id],
  }),
  product: one(products, {
    fields: [priceListItems.productId],
    references: [products.id],
  }),
}));

// Quote with related data type for API responses
export interface QuoteWithRelations extends Quote {
  company?: Company | null;
  contact?: Contact | null;
  deal?: Deal | null;
  createdBy?: User | null;
  lineItems?: QuoteLineItem[];
}

export interface ProductWithPrice extends Product {
  currentPrice?: number; // From active price list
}
