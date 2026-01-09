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
  numeric,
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

// ============================================
// WJ COMPONENTS - TRUSS COSTING SYSTEM
// ============================================

// Component Timber Products - timber sizes with dimensions and costs
export const componentTimberProducts = pgTable("component_timber_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stockReference: varchar("stock_reference", { length: 50 }).notNull().unique(),
  description: varchar("description", { length: 255 }).notNull(),
  costPricePence: integer("cost_price_pence").notNull().default(0), // Cost per metre in pence (legacy)
  pricePerCubicMetrePence: integer("price_per_cubic_metre_pence").default(0), // Price per m³ in pence (e.g. £550/m³ = 55000)
  category: varchar("category", { length: 50 }).default("timber"), // timber, other
  nominalWidth: integer("nominal_width"), // mm
  nominalHeight: integer("nominal_height"), // mm
  actualWidth: integer("actual_width"), // mm - finished size
  actualHeight: integer("actual_height"), // mm - finished size
  useDET: boolean("use_det").default(false), // Whether this timber uses DET machine
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("component_timber_products_stock_ref_idx").on(table.stockReference),
]);

export const insertComponentTimberProductSchema = createInsertSchema(componentTimberProducts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertComponentTimberProduct = z.infer<typeof insertComponentTimberProductSchema>;
export type ComponentTimberProduct = typeof componentTimberProducts.$inferSelect;

// Component Nail Plates - nail plate sizes and costs
export const componentNailPlates = pgTable("component_nail_plates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stockReference: varchar("stock_reference", { length: 50 }).notNull().unique(),
  description: varchar("description", { length: 255 }).notNull(),
  plateSize: varchar("plate_size", { length: 50 }).notNull(), // e.g., "168 X 150"
  width: integer("width"), // mm
  height: integer("height"), // mm
  costPricePence: integer("cost_price_pence").notNull().default(0), // Cost per plate in pence (fraction stored as decimal * 10000)
  boxQuantity: integer("box_quantity"), // How many in a box
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("component_nail_plates_stock_ref_idx").on(table.stockReference),
  index("component_nail_plates_size_idx").on(table.plateSize),
]);

export const insertComponentNailPlateSchema = createInsertSchema(componentNailPlates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertComponentNailPlate = z.infer<typeof insertComponentNailPlateSchema>;
export type ComponentNailPlate = typeof componentNailPlates.$inferSelect;

// Component Machines - machine processes with timings and labour costs
export const componentMachines = pgTable("component_machines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  operationTimeSeconds: integer("operation_time_seconds").notNull(), // Base time per operation
  costPerMinutePence: integer("cost_per_minute_pence").notNull().default(30), // Labour cost per minute in pence
  setupTimeMinutes: integer("setup_time_minutes").default(1), // Setup time for the machine
  triggerCondition: text("trigger_condition"), // When this machine is used
  calculationMethod: text("calculation_method"), // How time is calculated
  sortOrder: integer("sort_order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertComponentMachineSchema = createInsertSchema(componentMachines).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertComponentMachine = z.infer<typeof insertComponentMachineSchema>;
export type ComponentMachine = typeof componentMachines.$inferSelect;

// Available timber lengths for costing calculations
export const componentTimberLengths = pgTable("component_timber_lengths", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  lengthMm: integer("length_mm").notNull().unique(), // e.g., 1800, 2100, 2400, etc.
  lengthMetres: real("length_metres").notNull(), // e.g., 1.8, 2.1, 2.4
  isActive: boolean("is_active").default(true),
});

export const insertComponentTimberLengthSchema = createInsertSchema(componentTimberLengths).omit({
  id: true,
});

export type InsertComponentTimberLength = z.infer<typeof insertComponentTimberLengthSchema>;
export type ComponentTimberLength = typeof componentTimberLengths.$inferSelect;

// Truss Costings - saved costing calculations
export const trussCostings = pgTable("truss_costings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  costingNumber: varchar("costing_number", { length: 50 }).notNull().unique(), // e.g., WJ-TC-24-0001
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  
  // Customer/project details (optional)
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  projectReference: varchar("project_reference", { length: 100 }),
  
  // Truss specifications
  maxSparLengthMm: integer("max_spar_length_mm"),
  maxNominalWidth: integer("max_nominal_width"), // mm
  isNotched: boolean("is_notched").default(false),
  notchCount: integer("notch_count").default(0),
  isMitred: boolean("is_mitred").default(false),
  mitreOperationCount: integer("mitre_operation_count").default(0),
  hasDrilledHoles: boolean("has_drilled_holes").default(false),
  drilledHoleCount: integer("drilled_hole_count").default(0),
  hasNonStandardNotches: boolean("has_non_standard_notches").default(false),
  
  // Press details
  pressType: varchar("press_type", { length: 50 }), // Click Press, Hydraulic, etc.
  plateCount: integer("plate_count").default(0),
  pressCount: integer("press_count").default(1),
  pressOutputPerHour: integer("press_output_per_hour").default(15),
  pressMenCount: integer("press_men_count").default(1),
  
  // Batch and quantity
  batchQuantity: integer("batch_quantity").default(100),
  
  // Calculated costs (all in pence)
  materialCostPence: integer("material_cost_pence").default(0),
  machineShopCostPence: integer("machine_shop_cost_pence").default(0),
  pressingCostPence: integer("pressing_cost_pence").default(0),
  deliveryCostPence: integer("delivery_cost_pence").default(0),
  totalManufacturedCostPence: integer("total_manufactured_cost_pence").default(0),
  
  // Pricing
  targetGrossMargin: real("target_gross_margin").default(0.3), // 30%
  actualGrossMargin: real("actual_gross_margin"),
  sellPricePence: integer("sell_price_pence").default(0),
  
  // Timing calculations
  totalMachineTimeSeconds: integer("total_machine_time_seconds").default(0),
  totalPressingTimeMinutes: integer("total_pressing_time_minutes").default(0),
  
  // Status
  status: varchar("status", { length: 50 }).default("draft"), // draft, finalized, archived
  
  // Audit
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("truss_costings_company_id_idx").on(table.companyId),
  index("truss_costings_status_idx").on(table.status),
  index("truss_costings_costing_number_idx").on(table.costingNumber),
]);

export const insertTrussCostingSchema = createInsertSchema(trussCostings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTrussCosting = z.infer<typeof insertTrussCostingSchema>;
export type TrussCosting = typeof trussCostings.$inferSelect;

// Truss Costing Drawings - uploaded drawings for costings
export const trussCostingDrawings = pgTable("truss_costing_drawings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  trussCostingId: varchar("truss_costing_id").notNull().references(() => trussCostings.id, { onDelete: 'cascade' }),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileUrl: varchar("file_url", { length: 500 }).notNull(),
  fileSize: integer("file_size").notNull(),
  fileType: varchar("file_type", { length: 100 }),
  uploadedById: varchar("uploaded_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("truss_costing_drawings_costing_id_idx").on(table.trussCostingId),
]);

export const insertTrussCostingDrawingSchema = createInsertSchema(trussCostingDrawings).omit({
  id: true,
  createdAt: true,
});

export type InsertTrussCostingDrawing = z.infer<typeof insertTrussCostingDrawingSchema>;
export type TrussCostingDrawing = typeof trussCostingDrawings.$inferSelect;

// Truss Costing Timber Items - timber parts on a costing
export const trussCostingTimberItems = pgTable("truss_costing_timber_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  trussCostingId: varchar("truss_costing_id").notNull().references(() => trussCostings.id, { onDelete: 'cascade' }),
  timberProductId: varchar("timber_product_id").references(() => componentTimberProducts.id, { onDelete: 'set null' }),
  
  itemType: varchar("item_type", { length: 50 }).notNull(), // top_spar, bottom_spar, brace, noggin
  itemNumber: integer("item_number").default(1), // For multiple noggins (1-7)
  
  quantity: integer("quantity").notNull().default(1),
  lengthMm: integer("length_mm").notNull(), // Required length
  costedLengthMm: integer("costed_length_mm"), // Calculated length after wastage
  
  // Timber dimensions (copied from product or custom)
  timberDimension: varchar("timber_dimension", { length: 50 }), // e.g., "36 x 75"
  thicknessMm: integer("thickness_mm"),
  widthMm: integer("width_mm"),
  
  // Cost calculation
  unitCostPence: integer("unit_cost_pence").default(0),
  totalCostPence: integer("total_cost_pence").default(0),
  
  // Off-cut tracking for noggins
  usesOffcut: boolean("uses_offcut").default(false),
  offcutLengthMm: integer("offcut_length_mm"),
  
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("truss_costing_timber_items_costing_id_idx").on(table.trussCostingId),
]);

export const insertTrussCostingTimberItemSchema = createInsertSchema(trussCostingTimberItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTrussCostingTimberItem = z.infer<typeof insertTrussCostingTimberItemSchema>;
export type TrussCostingTimberItem = typeof trussCostingTimberItems.$inferSelect;

// Truss Costing Nail Plates - nail plates on a costing
export const trussCostingNailPlates = pgTable("truss_costing_nail_plates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  trussCostingId: varchar("truss_costing_id").notNull().references(() => trussCostings.id, { onDelete: 'cascade' }),
  nailPlateId: varchar("nail_plate_id").references(() => componentNailPlates.id, { onDelete: 'set null' }),
  
  plateNumber: integer("plate_number").default(1), // Position (1-9)
  quantity: integer("quantity").notNull().default(1),
  
  // Plate details (copied from product or custom)
  plateSize: varchar("plate_size", { length: 50 }),
  
  // Cost calculation
  unitCostPence: integer("unit_cost_pence").default(0),
  totalCostPence: integer("total_cost_pence").default(0),
  
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("truss_costing_nail_plates_costing_id_idx").on(table.trussCostingId),
]);

export const insertTrussCostingNailPlateSchema = createInsertSchema(trussCostingNailPlates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTrussCostingNailPlate = z.infer<typeof insertTrussCostingNailPlateSchema>;
export type TrussCostingNailPlate = typeof trussCostingNailPlates.$inferSelect;

// Truss Costing Machine Operations - which machines are used
export const trussCostingMachineOps = pgTable("truss_costing_machine_ops", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  trussCostingId: varchar("truss_costing_id").notNull().references(() => trussCostings.id, { onDelete: 'cascade' }),
  machineId: varchar("machine_id").references(() => componentMachines.id, { onDelete: 'set null' }),
  
  machineName: varchar("machine_name", { length: 100 }).notNull(),
  isInUse: boolean("is_in_use").default(false),
  partsCount: integer("parts_count").default(0),
  timePerOperationSeconds: integer("time_per_operation_seconds").default(0),
  totalTimeSeconds: integer("total_time_seconds").default(0),
  costPence: integer("cost_pence").default(0),
  
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("truss_costing_machine_ops_costing_id_idx").on(table.trussCostingId),
]);

export const insertTrussCostingMachineOpSchema = createInsertSchema(trussCostingMachineOps).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTrussCostingMachineOp = z.infer<typeof insertTrussCostingMachineOpSchema>;
export type TrussCostingMachineOp = typeof trussCostingMachineOps.$inferSelect;

// Relations for WJ Components costing system
export const trussCostingsRelations = relations(trussCostings, ({ one, many }) => ({
  company: one(companies, {
    fields: [trussCostings.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [trussCostings.contactId],
    references: [contacts.id],
  }),
  createdBy: one(users, {
    fields: [trussCostings.createdById],
    references: [users.id],
  }),
  drawings: many(trussCostingDrawings),
  timberItems: many(trussCostingTimberItems),
  nailPlates: many(trussCostingNailPlates),
  machineOps: many(trussCostingMachineOps),
}));

export const trussCostingDrawingsRelations = relations(trussCostingDrawings, ({ one }) => ({
  trussCosting: one(trussCostings, {
    fields: [trussCostingDrawings.trussCostingId],
    references: [trussCostings.id],
  }),
  uploadedBy: one(users, {
    fields: [trussCostingDrawings.uploadedById],
    references: [users.id],
  }),
}));

export const trussCostingTimberItemsRelations = relations(trussCostingTimberItems, ({ one }) => ({
  trussCosting: one(trussCostings, {
    fields: [trussCostingTimberItems.trussCostingId],
    references: [trussCostings.id],
  }),
  timberProduct: one(componentTimberProducts, {
    fields: [trussCostingTimberItems.timberProductId],
    references: [componentTimberProducts.id],
  }),
}));

export const trussCostingNailPlatesRelations = relations(trussCostingNailPlates, ({ one }) => ({
  trussCosting: one(trussCostings, {
    fields: [trussCostingNailPlates.trussCostingId],
    references: [trussCostings.id],
  }),
  nailPlate: one(componentNailPlates, {
    fields: [trussCostingNailPlates.nailPlateId],
    references: [componentNailPlates.id],
  }),
}));

export const trussCostingMachineOpsRelations = relations(trussCostingMachineOps, ({ one }) => ({
  trussCosting: one(trussCostings, {
    fields: [trussCostingMachineOps.trussCostingId],
    references: [trussCostings.id],
  }),
  machine: one(componentMachines, {
    fields: [trussCostingMachineOps.machineId],
    references: [componentMachines.id],
  }),
}));

// Full truss costing with all related data
export interface TrussCostingWithRelations extends TrussCosting {
  company?: Company | null;
  contact?: Contact | null;
  createdBy?: User | null;
  drawings?: TrussCostingDrawing[];
  timberItems?: TrussCostingTimberItem[];
  nailPlates?: TrussCostingNailPlate[];
  machineOps?: TrussCostingMachineOp[];
}

// ============================================
// I-BEAM COSTING SYSTEM
// ============================================

// I-Beam Rail Products - rails with dimensions and cost per m³
export const componentIBeamRails = pgTable("component_ibeam_rails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stockReference: varchar("stock_reference", { length: 50 }).notNull().unique(),
  description: varchar("description", { length: 255 }).notNull(),
  widthMm: integer("width_mm").notNull(), // Rail width in mm (e.g., 20, 30, 46, 60)
  heightMm: integer("height_mm").notNull(), // Rail height in mm (e.g., 30, 46, 60)
  gaugeMm: numeric("gauge_mm", { precision: 10, scale: 3 }), // Gauge/thickness in mm
  costPricePerM3Pence: integer("cost_price_per_m3_pence").notNull().default(0), // Cost per m³ in pence (e.g., 407 = £4.07/m³)
  stockLengthM: numeric("stock_length_m", { precision: 5, scale: 2 }).default("3.6"), // Standard stock length in metres
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("component_ibeam_rails_stock_ref_idx").on(table.stockReference),
  index("component_ibeam_rails_dimensions_idx").on(table.widthMm, table.heightMm),
]);

export const insertComponentIBeamRailSchema = createInsertSchema(componentIBeamRails).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertComponentIBeamRail = z.infer<typeof insertComponentIBeamRailSchema>;
export type ComponentIBeamRail = typeof componentIBeamRails.$inferSelect;

// OSB Board Products - OSB sheets with dimensions and cost per board
export const componentOsbBoards = pgTable("component_osb_boards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stockReference: varchar("stock_reference", { length: 50 }).notNull().unique(),
  description: varchar("description", { length: 255 }).notNull(),
  thicknessMm: integer("thickness_mm").notNull(), // OSB thickness in mm (e.g., 9, 11, 15, 18)
  sheetLengthMm: integer("sheet_length_mm").notNull().default(2440), // Standard sheet length in mm
  sheetWidthMm: integer("sheet_width_mm").notNull().default(1220), // Standard sheet width in mm
  costPricePence: integer("cost_price_pence").notNull().default(0), // Cost per board in pence
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("component_osb_boards_stock_ref_idx").on(table.stockReference),
  index("component_osb_boards_thickness_idx").on(table.thicknessMm),
]);

export const insertComponentOsbBoardSchema = createInsertSchema(componentOsbBoards).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertComponentOsbBoard = z.infer<typeof insertComponentOsbBoardSchema>;
export type ComponentOsbBoard = typeof componentOsbBoards.$inferSelect;

// Resin Products - resin pricing for I-beam assembly
export const componentResinProducts = pgTable("component_resin_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stockReference: varchar("stock_reference", { length: 50 }).notNull().unique(),
  description: varchar("description", { length: 255 }).notNull(),
  costPricePerUnitPence: integer("cost_price_per_unit_pence").notNull().default(19), // Cost per unit/application in pence (e.g., £0.19)
  unitType: varchar("unit_type", { length: 50 }).default("application"), // application, litre, etc.
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertComponentResinProductSchema = createInsertSchema(componentResinProducts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertComponentResinProduct = z.infer<typeof insertComponentResinProductSchema>;
export type ComponentResinProduct = typeof componentResinProducts.$inferSelect;

// I-Beam Labour Rates - hourly rates for different operations
export const componentIBeamLabourRates = pgTable("component_ibeam_labour_rates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  operationType: varchar("operation_type", { length: 50 }).notNull().unique(), // setup, stapling, cuts, osb_cnc, stacking, sorting
  description: varchar("description", { length: 255 }).notNull(),
  ratePerHourPence: integer("rate_per_hour_pence").notNull().default(1500), // £15/hour = 1500 pence
  defaultMinutesPerUnit: numeric("default_minutes_per_unit", { precision: 5, scale: 2 }).default("1.0"), // Default time per operation
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertComponentIBeamLabourRateSchema = createInsertSchema(componentIBeamLabourRates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertComponentIBeamLabourRate = z.infer<typeof insertComponentIBeamLabourRateSchema>;
export type ComponentIBeamLabourRate = typeof componentIBeamLabourRates.$inferSelect;

// I-Beam Costings - main costing header table
export const ibeamCostings = pgTable("ibeam_costings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  costingNumber: varchar("costing_number", { length: 50 }).notNull().unique(), // e.g., WJ-IB-24-0001
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  
  // Customer/project details (optional)
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  projectReference: varchar("project_reference", { length: 100 }),
  
  // Kit options
  isWallKit: boolean("is_wall_kit").default(false), // Wall kit Y/N
  totalLengthKitMm: integer("total_length_kit_mm"), // Total length for kit
  scrapPercentage: numeric("scrap_percentage", { precision: 5, scale: 2 }).default("5.0"), // Scrap % (default 5%)
  numberOfBeams: integer("number_of_beams").default(1),
  
  // Batch details
  batchQuantity: integer("batch_quantity").notNull().default(100),
  
  // Margin
  targetGrossMargin: numeric("target_gross_margin", { precision: 5, scale: 2 }).notNull().default("40.0"), // Default 40%
  
  // Cost totals (stored in pence)
  totalMaterialCostPence: integer("total_material_cost_pence").default(0),
  totalLabourCostPence: integer("total_labour_cost_pence").default(0),
  totalCostPence: integer("total_cost_pence").default(0),
  sellingPricePence: integer("selling_price_pence").default(0),
  
  // Audit fields
  status: varchar("status", { length: 20 }).default("draft"), // draft, completed, archived
  createdById: varchar("created_by_id").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("ibeam_costings_number_idx").on(table.costingNumber),
  index("ibeam_costings_company_idx").on(table.companyId),
  index("ibeam_costings_status_idx").on(table.status),
]);

export const insertIBeamCostingSchema = createInsertSchema(ibeamCostings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertIBeamCosting = z.infer<typeof insertIBeamCostingSchema>;
export type IBeamCosting = typeof ibeamCostings.$inferSelect;

// I-Beam Costing Rail Items - rails used in a costing
export const ibeamCostingRailItems = pgTable("ibeam_costing_rail_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ibeamCostingId: varchar("ibeam_costing_id").notNull().references(() => ibeamCostings.id, { onDelete: 'cascade' }),
  railType: varchar("rail_type", { length: 20 }).notNull(), // top_rail, bottom_rail
  railProductId: varchar("rail_product_id").references(() => componentIBeamRails.id, { onDelete: 'set null' }),
  lengthMm: integer("length_mm").notNull(),
  widthMm: integer("width_mm"),
  heightMm: integer("height_mm"),
  gaugeMm: numeric("gauge_mm", { precision: 10, scale: 3 }),
  quantity: integer("quantity").notNull().default(1),
  volumeM3: numeric("volume_m3", { precision: 10, scale: 6 }), // Calculated volume
  costPence: integer("cost_pence").default(0), // Line cost in pence
  sortOrder: integer("sort_order").default(0),
});

export const insertIBeamCostingRailItemSchema = createInsertSchema(ibeamCostingRailItems).omit({
  id: true,
});

export type InsertIBeamCostingRailItem = z.infer<typeof insertIBeamCostingRailItemSchema>;
export type IBeamCostingRailItem = typeof ibeamCostingRailItems.$inferSelect;

// I-Beam Costing OSB Items - OSB boards used in a costing
export const ibeamCostingOsbItems = pgTable("ibeam_costing_osb_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ibeamCostingId: varchar("ibeam_costing_id").notNull().references(() => ibeamCostings.id, { onDelete: 'cascade' }),
  osbBoardId: varchar("osb_board_id").references(() => componentOsbBoards.id, { onDelete: 'set null' }),
  itemLabel: varchar("item_label", { length: 20 }).default("OSB 1"), // OSB 1, OSB 2, etc.
  lengthMm: integer("length_mm").notNull(),
  widthMm: integer("width_mm").notNull(),
  depthMm: integer("depth_mm"), // Same as thickness
  quantity: integer("quantity").notNull().default(1),
  // Nesting calculations
  lengthCutsPerBoard: integer("length_cuts_per_board").default(1), // L-No. from Excel
  widthCutsPerBoard: integer("width_cuts_per_board").default(1), // W-No. from Excel
  totalPiecesNeeded: integer("total_pieces_needed").default(1),
  netBoardsRequired: numeric("net_boards_required", { precision: 8, scale: 2 }).default("1"), // Net Total
  costPence: integer("cost_pence").default(0), // Line cost in pence
  sortOrder: integer("sort_order").default(0),
});

export const insertIBeamCostingOsbItemSchema = createInsertSchema(ibeamCostingOsbItems).omit({
  id: true,
});

export type InsertIBeamCostingOsbItem = z.infer<typeof insertIBeamCostingOsbItemSchema>;
export type IBeamCostingOsbItem = typeof ibeamCostingOsbItems.$inferSelect;

// I-Beam Costing Labour - labour breakdown for a costing
export const ibeamCostingLabour = pgTable("ibeam_costing_labour", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ibeamCostingId: varchar("ibeam_costing_id").notNull().references(() => ibeamCostings.id, { onDelete: 'cascade' }),
  labourType: varchar("labour_type", { length: 50 }).notNull(), // setup, stapling, cuts, osb_cnc, stacking, sorting
  description: varchar("description", { length: 255 }),
  hoursRequired: numeric("hours_required", { precision: 8, scale: 4 }).default("0"),
  ratePerHourPence: integer("rate_per_hour_pence").default(1500),
  costPence: integer("cost_pence").default(0),
  sortOrder: integer("sort_order").default(0),
});

export const insertIBeamCostingLabourSchema = createInsertSchema(ibeamCostingLabour).omit({
  id: true,
});

export type InsertIBeamCostingLabour = z.infer<typeof insertIBeamCostingLabourSchema>;
export type IBeamCostingLabour = typeof ibeamCostingLabour.$inferSelect;

// I-Beam Costing Resin - resin cost for a costing
export const ibeamCostingResin = pgTable("ibeam_costing_resin", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ibeamCostingId: varchar("ibeam_costing_id").notNull().references(() => ibeamCostings.id, { onDelete: 'cascade' }),
  resinProductId: varchar("resin_product_id").references(() => componentResinProducts.id, { onDelete: 'set null' }),
  quantity: integer("quantity").notNull().default(1),
  costPerUnitPence: integer("cost_per_unit_pence").default(19),
  totalCostPence: integer("total_cost_pence").default(0),
});

export const insertIBeamCostingResinSchema = createInsertSchema(ibeamCostingResin).omit({
  id: true,
});

export type InsertIBeamCostingResin = z.infer<typeof insertIBeamCostingResinSchema>;
export type IBeamCostingResin = typeof ibeamCostingResin.$inferSelect;

// I-Beam Costing Drawings - uploaded drawings for a costing
export const ibeamCostingDrawings = pgTable("ibeam_costing_drawings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ibeamCostingId: varchar("ibeam_costing_id").notNull().references(() => ibeamCostings.id, { onDelete: 'cascade' }),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileType: varchar("file_type", { length: 50 }).notNull(),
  fileSize: integer("file_size"),
  storagePath: varchar("storage_path", { length: 500 }).notNull(),
  uploadedById: varchar("uploaded_by_id").references(() => users.id, { onDelete: 'set null' }),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

export const insertIBeamCostingDrawingSchema = createInsertSchema(ibeamCostingDrawings).omit({
  id: true,
  uploadedAt: true,
});

export type InsertIBeamCostingDrawing = z.infer<typeof insertIBeamCostingDrawingSchema>;
export type IBeamCostingDrawing = typeof ibeamCostingDrawings.$inferSelect;

// I-Beam Costing Relations
export const ibeamCostingsRelations = relations(ibeamCostings, ({ one, many }) => ({
  company: one(companies, {
    fields: [ibeamCostings.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [ibeamCostings.contactId],
    references: [contacts.id],
  }),
  createdBy: one(users, {
    fields: [ibeamCostings.createdById],
    references: [users.id],
  }),
  railItems: many(ibeamCostingRailItems),
  osbItems: many(ibeamCostingOsbItems),
  labourItems: many(ibeamCostingLabour),
  resinItems: many(ibeamCostingResin),
  drawings: many(ibeamCostingDrawings),
}));

export const ibeamCostingRailItemsRelations = relations(ibeamCostingRailItems, ({ one }) => ({
  ibeamCosting: one(ibeamCostings, {
    fields: [ibeamCostingRailItems.ibeamCostingId],
    references: [ibeamCostings.id],
  }),
  railProduct: one(componentIBeamRails, {
    fields: [ibeamCostingRailItems.railProductId],
    references: [componentIBeamRails.id],
  }),
}));

export const ibeamCostingOsbItemsRelations = relations(ibeamCostingOsbItems, ({ one }) => ({
  ibeamCosting: one(ibeamCostings, {
    fields: [ibeamCostingOsbItems.ibeamCostingId],
    references: [ibeamCostings.id],
  }),
  osbBoard: one(componentOsbBoards, {
    fields: [ibeamCostingOsbItems.osbBoardId],
    references: [componentOsbBoards.id],
  }),
}));

export const ibeamCostingLabourRelations = relations(ibeamCostingLabour, ({ one }) => ({
  ibeamCosting: one(ibeamCostings, {
    fields: [ibeamCostingLabour.ibeamCostingId],
    references: [ibeamCostings.id],
  }),
}));

export const ibeamCostingResinRelations = relations(ibeamCostingResin, ({ one }) => ({
  ibeamCosting: one(ibeamCostings, {
    fields: [ibeamCostingResin.ibeamCostingId],
    references: [ibeamCostings.id],
  }),
  resinProduct: one(componentResinProducts, {
    fields: [ibeamCostingResin.resinProductId],
    references: [componentResinProducts.id],
  }),
}));

export const ibeamCostingDrawingsRelations = relations(ibeamCostingDrawings, ({ one }) => ({
  ibeamCosting: one(ibeamCostings, {
    fields: [ibeamCostingDrawings.ibeamCostingId],
    references: [ibeamCostings.id],
  }),
  uploadedBy: one(users, {
    fields: [ibeamCostingDrawings.uploadedById],
    references: [users.id],
  }),
}));

// Full I-beam costing with all related data
export interface IBeamCostingWithRelations extends IBeamCosting {
  company?: Company | null;
  contact?: Contact | null;
  createdBy?: User | null;
  railItems?: IBeamCostingRailItem[];
  osbItems?: IBeamCostingOsbItem[];
  labourItems?: IBeamCostingLabour[];
  resinItems?: IBeamCostingResin[];
  drawings?: IBeamCostingDrawing[];
}

// ============================================
// TRANSPORT PLANNING SYSTEM
// ============================================

// Vehicle types for the fleet
export const vehicleTypes = [
  "articulated",
  "flatbed_trailer",
  "curtain_sider",
  "18t_truck",
  "flatbed_van"
] as const;

export type VehicleType = typeof vehicleTypes[number];

// Average speeds by vehicle type (mph) for journey time calculations
export const vehicleAverageSpeeds: Record<VehicleType, number> = {
  articulated: 40,
  flatbed_trailer: 45,
  curtain_sider: 45,
  "18t_truck": 45,
  flatbed_van: 50
};

// Transport Vehicles - the fleet
export const transportVehicles = pgTable("transport_vehicles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  registration: varchar("registration", { length: 20 }).notNull().unique(),
  vehicleType: varchar("vehicle_type", { length: 50 }).notNull(), // articulated, flatbed_trailer, curtain_sider, 18t_truck, flatbed_van
  make: varchar("make", { length: 100 }),
  model: varchar("model", { length: 100 }),
  year: integer("year"),
  capacity: varchar("capacity", { length: 100 }), // e.g., "26 tonne", "3.5 tonne"
  notes: text("notes"),
  
  // MOT and service dates
  motDueDate: timestamp("mot_due_date"),
  serviceDueDate: timestamp("service_due_date"),
  insuranceDueDate: timestamp("insurance_due_date"),
  taxDueDate: timestamp("tax_due_date"),
  
  // Status
  status: varchar("status", { length: 50 }).default("available"), // available, in_use, maintenance, off_road
  isActive: boolean("is_active").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("transport_vehicles_registration_idx").on(table.registration),
  index("transport_vehicles_type_idx").on(table.vehicleType),
  index("transport_vehicles_status_idx").on(table.status),
]);

export const insertTransportVehicleSchema = createInsertSchema(transportVehicles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTransportVehicle = z.infer<typeof insertTransportVehicleSchema>;
export type TransportVehicle = typeof transportVehicles.$inferSelect;

// Transport Drivers
export const transportDrivers = pgTable("transport_drivers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  licenseNumber: varchar("license_number", { length: 50 }),
  licenseType: varchar("license_type", { length: 50 }), // e.g., "C+E", "C", "B"
  licenseExpiry: timestamp("license_expiry"),
  
  // CPC (Driver Certificate of Professional Competence)
  cpcExpiry: timestamp("cpc_expiry"),
  
  // Tacho card
  tachoCardNumber: varchar("tacho_card_number", { length: 50 }),
  tachoCardExpiry: timestamp("tacho_card_expiry"),
  
  notes: text("notes"),
  
  // Status
  status: varchar("status", { length: 50 }).default("available"), // available, on_journey, off_duty, sick, holiday
  isActive: boolean("is_active").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("transport_drivers_name_idx").on(table.firstName, table.lastName),
  index("transport_drivers_status_idx").on(table.status),
]);

export const insertTransportDriverSchema = createInsertSchema(transportDrivers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTransportDriver = z.infer<typeof insertTransportDriverSchema>;
export type TransportDriver = typeof transportDrivers.$inferSelect;

// Transport Journeys - planned and completed trips
export const transportJourneys = pgTable("transport_journeys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Journey details
  date: timestamp("date").notNull(),
  customer: varchar("customer", { length: 255 }).notNull(),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  
  // Route
  originPostcode: varchar("origin_postcode", { length: 20 }).notNull(),
  destinationPostcode: varchar("destination_postcode", { length: 20 }).notNull(),
  miles: real("miles").notNull(),
  
  // Estimated and actual times (in minutes)
  estimatedTimeMinutes: integer("estimated_time_minutes"),
  actualTimeMinutes: integer("actual_time_minutes"),
  
  // Departure and arrival
  scheduledDeparture: timestamp("scheduled_departure"),
  actualDeparture: timestamp("actual_departure"),
  scheduledArrival: timestamp("scheduled_arrival"),
  actualArrival: timestamp("actual_arrival"),
  
  // Load details
  loadType: varchar("load_type", { length: 50 }), // full, part
  loadQuantity: integer("load_quantity"),
  loadDescription: text("load_description"),
  
  // Assignments
  vehicleId: varchar("vehicle_id").references(() => transportVehicles.id, { onDelete: 'set null' }),
  driverId: varchar("driver_id").references(() => transportDrivers.id, { onDelete: 'set null' }),
  
  // Status
  status: varchar("status", { length: 50 }).default("scheduled"), // scheduled, in_progress, completed, cancelled
  notes: text("notes"),
  
  // For grouping related journeys
  groupId: varchar("group_id", { length: 100 }),
  
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("transport_journeys_date_idx").on(table.date),
  index("transport_journeys_vehicle_idx").on(table.vehicleId),
  index("transport_journeys_driver_idx").on(table.driverId),
  index("transport_journeys_status_idx").on(table.status),
  index("transport_journeys_group_idx").on(table.groupId),
]);

export const insertTransportJourneySchema = createInsertSchema(transportJourneys).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTransportJourney = z.infer<typeof insertTransportJourneySchema>;
export type TransportJourney = typeof transportJourneys.$inferSelect;

// Transport Maintenance - servicing, repairs, MOTs
export const maintenanceTypes = ["service", "mot", "repair", "inspection", "other"] as const;
export type MaintenanceType = typeof maintenanceTypes[number];

export const transportMaintenance = pgTable("transport_maintenance", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleId: varchar("vehicle_id").notNull().references(() => transportVehicles.id, { onDelete: 'cascade' }),
  
  maintenanceType: varchar("maintenance_type", { length: 50 }).notNull(), // service, mot, repair, inspection, other
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  
  // Scheduling
  scheduledDate: timestamp("scheduled_date").notNull(),
  completedDate: timestamp("completed_date"),
  nextDueDate: timestamp("next_due_date"),
  
  // Cost tracking (in pence)
  estimatedCostPence: integer("estimated_cost_pence"),
  actualCostPence: integer("actual_cost_pence"),
  
  // Provider
  provider: varchar("provider", { length: 255 }), // garage/service center name
  invoiceReference: varchar("invoice_reference", { length: 100 }),
  
  // Status
  status: varchar("status", { length: 50 }).default("scheduled"), // scheduled, in_progress, completed, cancelled, overdue
  notes: text("notes"),
  
  // Mileage tracking
  mileageAtService: integer("mileage_at_service"),
  nextServiceMileage: integer("next_service_mileage"),
  
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("transport_maintenance_vehicle_idx").on(table.vehicleId),
  index("transport_maintenance_type_idx").on(table.maintenanceType),
  index("transport_maintenance_date_idx").on(table.scheduledDate),
  index("transport_maintenance_status_idx").on(table.status),
]);

export const insertTransportMaintenanceSchema = createInsertSchema(transportMaintenance).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTransportMaintenance = z.infer<typeof insertTransportMaintenanceSchema>;
export type TransportMaintenance = typeof transportMaintenance.$inferSelect;

// Relations for Transport Planning
export const transportVehiclesRelations = relations(transportVehicles, ({ many }) => ({
  journeys: many(transportJourneys),
  maintenance: many(transportMaintenance),
}));

export const transportDriversRelations = relations(transportDrivers, ({ many }) => ({
  journeys: many(transportJourneys),
}));

export const transportJourneysRelations = relations(transportJourneys, ({ one }) => ({
  vehicle: one(transportVehicles, {
    fields: [transportJourneys.vehicleId],
    references: [transportVehicles.id],
  }),
  driver: one(transportDrivers, {
    fields: [transportJourneys.driverId],
    references: [transportDrivers.id],
  }),
  company: one(companies, {
    fields: [transportJourneys.companyId],
    references: [companies.id],
  }),
  createdBy: one(users, {
    fields: [transportJourneys.createdById],
    references: [users.id],
  }),
}));

export const transportMaintenanceRelations = relations(transportMaintenance, ({ one }) => ({
  vehicle: one(transportVehicles, {
    fields: [transportMaintenance.vehicleId],
    references: [transportVehicles.id],
  }),
  createdBy: one(users, {
    fields: [transportMaintenance.createdById],
    references: [users.id],
  }),
}));

// Extended types with relations
export interface TransportJourneyWithRelations extends TransportJourney {
  vehicle?: TransportVehicle | null;
  driver?: TransportDriver | null;
  company?: Company | null;
}

export interface TransportMaintenanceWithRelations extends TransportMaintenance {
  vehicle?: TransportVehicle | null;
}

export interface TransportVehicleWithRelations extends TransportVehicle {
  journeys?: TransportJourney[];
  maintenance?: TransportMaintenance[];
}

// ============================================
// HR MODULE - TRAINING MATRIX
// ============================================

// Training categories (Machine Training, COSHH, Others)
export const trainingCategories = pgTable("training_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertTrainingCategorySchema = createInsertSchema(trainingCategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTrainingCategory = z.infer<typeof insertTrainingCategorySchema>;
export type TrainingCategory = typeof trainingCategories.$inferSelect;

// Training courses (Click Press, Mitek Press, OSB, etc.)
export const trainingCourses = pgTable("training_courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").notNull().references(() => trainingCategories.id, { onDelete: 'cascade' }),
  name: varchar("name", { length: 100 }).notNull(),
  hasTrainingDoc: boolean("has_training_doc").default(true),
  hasSsow: boolean("has_ssow").default(true), // Safe System of Work
  hasRiskAssessment: boolean("has_risk_assessment").default(true),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("training_courses_category_idx").on(table.categoryId),
]);

export const insertTrainingCourseSchema = createInsertSchema(trainingCourses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTrainingCourse = z.infer<typeof insertTrainingCourseSchema>;
export type TrainingCourse = typeof trainingCourses.$inferSelect;

// HR Employees (factory workers in training matrix)
export const hrEmployees = pgTable("hr_employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  employeeNumber: varchar("employee_number", { length: 50 }),
  department: varchar("department", { length: 100 }),
  jobTitle: varchar("job_title", { length: 100 }),
  startDate: timestamp("start_date"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertHrEmployeeSchema = createInsertSchema(hrEmployees).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertHrEmployee = z.infer<typeof insertHrEmployeeSchema>;
export type HrEmployee = typeof hrEmployees.$inferSelect;

// Employee training records - tracks completion dates for each training item
// Status values: 'completed' (has date), 'required' (R), 'not_required' (null)
export const employeeTrainingRecords = pgTable("employee_training_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull().references(() => hrEmployees.id, { onDelete: 'cascade' }),
  courseId: varchar("course_id").notNull().references(() => trainingCourses.id, { onDelete: 'cascade' }),
  
  // Training Doc completion
  trainingDocStatus: varchar("training_doc_status", { length: 20 }).default("not_required"), // completed, required, not_required
  trainingDocDate: timestamp("training_doc_date"),
  
  // Safe System of Work completion
  ssowStatus: varchar("ssow_status", { length: 20 }).default("not_required"),
  ssowDate: timestamp("ssow_date"),
  
  // Risk Assessment completion
  riskAssessmentStatus: varchar("risk_assessment_status", { length: 20 }).default("not_required"),
  riskAssessmentDate: timestamp("risk_assessment_date"),
  
  notes: text("notes"),
  updatedById: varchar("updated_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("employee_training_employee_idx").on(table.employeeId),
  index("employee_training_course_idx").on(table.courseId),
]);

export const insertEmployeeTrainingRecordSchema = createInsertSchema(employeeTrainingRecords).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertEmployeeTrainingRecord = z.infer<typeof insertEmployeeTrainingRecordSchema>;
export type EmployeeTrainingRecord = typeof employeeTrainingRecords.$inferSelect;

// Relations for Training Matrix
export const trainingCategoriesRelations = relations(trainingCategories, ({ many }) => ({
  courses: many(trainingCourses),
}));

export const trainingCoursesRelations = relations(trainingCourses, ({ one, many }) => ({
  category: one(trainingCategories, {
    fields: [trainingCourses.categoryId],
    references: [trainingCategories.id],
  }),
  records: many(employeeTrainingRecords),
}));

export const hrEmployeesRelations = relations(hrEmployees, ({ many }) => ({
  trainingRecords: many(employeeTrainingRecords),
}));

export const employeeTrainingRecordsRelations = relations(employeeTrainingRecords, ({ one }) => ({
  employee: one(hrEmployees, {
    fields: [employeeTrainingRecords.employeeId],
    references: [hrEmployees.id],
  }),
  course: one(trainingCourses, {
    fields: [employeeTrainingRecords.courseId],
    references: [trainingCourses.id],
  }),
  updatedBy: one(users, {
    fields: [employeeTrainingRecords.updatedById],
    references: [users.id],
  }),
}));

// Extended types with relations
export interface TrainingCategoryWithCourses extends TrainingCategory {
  courses?: TrainingCourse[];
}

export interface TrainingCourseWithCategory extends TrainingCourse {
  category?: TrainingCategory;
}

export interface HrEmployeeWithTraining extends HrEmployee {
  trainingRecords?: EmployeeTrainingRecord[];
}

export interface EmployeeTrainingRecordWithRelations extends EmployeeTrainingRecord {
  employee?: HrEmployee;
  course?: TrainingCourse;
}

// ============================================
// COSTING PORTAL - MARGIN DRIFT & REPRICING
// ============================================

// Product categories for the costing portal
export const costingProductCategories = [
  "deckwright",
  "firewright", 
  "timber_treatment",
  "components",
  "cladding",
  "other"
] as const;
export type CostingProductCategory = typeof costingProductCategories[number];

// Units of measure
export const unitsOfMeasure = [
  "each",
  "m2",
  "m3",
  "linear_m",
  "kg",
  "litre",
  "pack",
  "pallet"
] as const;
export type UnitOfMeasure = typeof unitsOfMeasure[number];

// Pricing alert status
export const pricingAlertStatus = ["ok", "soft_alert", "hard_alert"] as const;
export type PricingAlertStatus = typeof pricingAlertStatus[number];

// Product Master - all products for costing (excluding truss/i-beam which have their own systems)
export const costingProducts = pgTable("costing_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sku: varchar("sku", { length: 50 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 50 }).notNull().default("other"),
  unitOfMeasure: varchar("unit_of_measure", { length: 20 }).notNull().default("each"),
  
  // Current cost breakdown stored as JSON
  // Example: { "material": 1000, "labour": 500, "overhead": 200, "total": 1700 }
  baseCostComponentsPence: jsonb("base_cost_components_pence").default({}),
  currentCostPence: integer("current_cost_pence").notNull().default(0),
  
  // Default target margin (can be overridden per customer)
  targetMarginPercent: real("target_margin_percent").notNull().default(35),
  
  // Supplier info
  supplier: varchar("supplier", { length: 255 }),
  supplierRef: varchar("supplier_ref", { length: 100 }),
  
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("costing_products_sku_idx").on(table.sku),
  index("costing_products_category_idx").on(table.category),
  index("costing_products_active_idx").on(table.isActive),
]);

export const insertCostingProductSchema = createInsertSchema(costingProducts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCostingProduct = z.infer<typeof insertCostingProductSchema>;
export type CostingProduct = typeof costingProducts.$inferSelect;

// Cost Input History - tracks cost changes over time for auditing and margin recalculation
export const costingCostHistory = pgTable("costing_cost_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => costingProducts.id, { onDelete: 'cascade' }),
  
  dateEffective: timestamp("date_effective").notNull().defaultNow(),
  
  // Cost stack at this point in time
  // Example: { "material": 1200, "labour": 500, "overhead": 200, "total": 1900 }
  costStackPence: jsonb("cost_stack_pence").notNull(),
  totalCostPence: integer("total_cost_pence").notNull(),
  
  // Change details
  previousCostPence: integer("previous_cost_pence"),
  changePercent: real("change_percent"),
  changeReason: text("change_reason"),
  
  uploadedById: varchar("uploaded_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("costing_cost_history_product_idx").on(table.productId),
  index("costing_cost_history_date_idx").on(table.dateEffective),
]);

export const insertCostingCostHistorySchema = createInsertSchema(costingCostHistory).omit({
  id: true,
  createdAt: true,
});

export type InsertCostingCostHistory = z.infer<typeof insertCostingCostHistorySchema>;
export type CostingCostHistory = typeof costingCostHistory.$inferSelect;

// Customer Product Pricing - customer-specific pricing with margin drift tracking
export const costingCustomerPricing = pgTable("costing_customer_pricing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: 'cascade' }),
  productId: varchar("product_id").notNull().references(() => costingProducts.id, { onDelete: 'cascade' }),
  
  // Pricing
  quotedPricePence: integer("quoted_price_pence").notNull(),
  quotedMarginPercent: real("quoted_margin_percent").notNull(), // Margin when price was set
  
  // Cost at time of quote (for comparison)
  costAtQuotePence: integer("cost_at_quote_pence").notNull(),
  costStackAtQuote: jsonb("cost_stack_at_quote").default({}),
  dateQuoted: timestamp("date_quoted").notNull().defaultNow(),
  
  // Customer-specific target margin (overrides product default)
  targetMarginPercent: real("target_margin_percent").notNull().default(35),
  
  // Current calculated values (updated on recalculation)
  currentMarginPercent: real("current_margin_percent"),
  currentCostPence: integer("current_cost_pence"),
  recommendedPricePence: integer("recommended_price_pence"), // Price needed to restore target margin
  marginDriftPercent: real("margin_drift_percent"), // How much margin has changed
  
  // Status for alerts
  status: varchar("status", { length: 20 }).notNull().default("ok"), // ok, soft_alert, hard_alert
  
  isActive: boolean("is_active").default(true),
  lastRecalcAt: timestamp("last_recalc_at"),
  
  // Notes
  notes: text("notes"),
  
  createdById: varchar("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("costing_customer_pricing_company_idx").on(table.companyId),
  index("costing_customer_pricing_product_idx").on(table.productId),
  index("costing_customer_pricing_status_idx").on(table.status),
  index("costing_customer_pricing_active_idx").on(table.isActive),
]);

export const insertCostingCustomerPricingSchema = createInsertSchema(costingCustomerPricing).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCostingCustomerPricing = z.infer<typeof insertCostingCustomerPricingSchema>;
export type CostingCustomerPricing = typeof costingCustomerPricing.$inferSelect;

// Relations for Costing Portal
export const costingProductsRelations = relations(costingProducts, ({ many }) => ({
  costHistory: many(costingCostHistory),
  customerPricing: many(costingCustomerPricing),
}));

export const costingCostHistoryRelations = relations(costingCostHistory, ({ one }) => ({
  product: one(costingProducts, {
    fields: [costingCostHistory.productId],
    references: [costingProducts.id],
  }),
  uploadedBy: one(users, {
    fields: [costingCostHistory.uploadedById],
    references: [users.id],
  }),
}));

export const costingCustomerPricingRelations = relations(costingCustomerPricing, ({ one }) => ({
  company: one(companies, {
    fields: [costingCustomerPricing.companyId],
    references: [companies.id],
  }),
  product: one(costingProducts, {
    fields: [costingCustomerPricing.productId],
    references: [costingProducts.id],
  }),
  createdBy: one(users, {
    fields: [costingCustomerPricing.createdById],
    references: [users.id],
  }),
}));

// Extended types with relations
export interface CostingProductWithHistory extends CostingProduct {
  costHistory?: CostingCostHistory[];
}

export interface CostingCostHistoryWithRelations extends CostingCostHistory {
  product?: CostingProduct;
  uploadedBy?: User | null;
}

export interface CostingCustomerPricingWithRelations extends CostingCustomerPricing {
  company?: Company;
  product?: CostingProduct;
  createdBy?: User | null;
}
