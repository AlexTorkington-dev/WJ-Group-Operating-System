import {
  users,
  companies,
  contacts,
  deals,
  dealDocuments,
  dealStageHistory,
  activities,
  orders,
  qualityIssues,
  salesFunnelEntries,
  fireSalesFunnelEntries,
  companyFiles,
  passwordResetTokens,
  products,
  priceLists,
  priceListItems,
  quotes,
  quoteLineItems,
  quoteHistory,
  componentTimberProducts,
  componentNailPlates,
  componentMachines,
  componentTimberLengths,
  trussCostings,
  trussCostingTimberItems,
  trussCostingNailPlates,
  trussCostingMachineOps,
  trussCostingDrawings,
  transportVehicles,
  transportDrivers,
  transportJourneys,
  transportMaintenance,
  type User,
  type UpsertUser,
  type Company,
  type InsertCompany,
  type Contact,
  type InsertContact,
  type Deal,
  type InsertDeal,
  type InsertDealDocument,
  type DealDocument,
  type DealStageHistory,
  type InsertDealStageHistory,
  type Activity,
  type InsertActivity,
  type Order,
  type InsertOrder,
  type QualityIssue,
  type InsertQualityIssue,
  type SalesFunnelEntry,
  type InsertSalesFunnelEntry,
  type FireSalesFunnelEntry,
  type InsertFireSalesFunnelEntry,
  type CompanyFile,
  type InsertCompanyFile,
  type PasswordResetToken,
  type Product,
  type InsertProduct,
  type PriceList,
  type InsertPriceList,
  type PriceListItem,
  type InsertPriceListItem,
  type Quote,
  type InsertQuote,
  type QuoteLineItem,
  type InsertQuoteLineItem,
  type QuoteHistory,
  type InsertQuoteHistory,
  type QuoteWithRelations,
  type ComponentTimberProduct,
  type InsertComponentTimberProduct,
  type ComponentNailPlate,
  type InsertComponentNailPlate,
  type ComponentMachine,
  type InsertComponentMachine,
  type ComponentTimberLength,
  type TrussCosting,
  type InsertTrussCosting,
  type TrussCostingTimberItem,
  type InsertTrussCostingTimberItem,
  type TrussCostingNailPlate,
  type InsertTrussCostingNailPlate,
  type TrussCostingMachineOp,
  type InsertTrussCostingMachineOp,
  type TrussCostingDrawing,
  type InsertTrussCostingDrawing,
  type TrussCostingWithRelations,
  componentIBeamRails,
  componentOsbBoards,
  componentResinProducts,
  componentIBeamLabourRates,
  ibeamCostings,
  ibeamCostingRailItems,
  ibeamCostingOsbItems,
  ibeamCostingLabour,
  ibeamCostingResin,
  ibeamCostingDrawings,
  type ComponentIBeamRail,
  type ComponentOsbBoard,
  type ComponentResinProduct,
  type ComponentIBeamLabourRate,
  type IBeamCosting,
  type InsertIBeamCosting,
  type IBeamCostingRailItem,
  type InsertIBeamCostingRailItem,
  type IBeamCostingOsbItem,
  type InsertIBeamCostingOsbItem,
  type IBeamCostingLabour,
  type InsertIBeamCostingLabour,
  type IBeamCostingResin,
  type InsertIBeamCostingResin,
  type IBeamCostingDrawing,
  type InsertIBeamCostingDrawing,
  type IBeamCostingWithRelations,
  type TransportVehicle,
  type InsertTransportVehicle,
  type TransportDriver,
  type InsertTransportDriver,
  type TransportJourney,
  type InsertTransportJourney,
  type TransportJourneyWithRelations,
  type TransportMaintenance,
  type InsertTransportMaintenance,
  type TransportMaintenanceWithRelations,
  trainingCategories,
  trainingCourses,
  hrEmployees,
  employeeTrainingRecords,
  type TrainingCategory,
  type InsertTrainingCategory,
  type TrainingCourse,
  type InsertTrainingCourse,
  type HrEmployee,
  type InsertHrEmployee,
  type EmployeeTrainingRecord,
  type InsertEmployeeTrainingRecord,
  type TrainingCategoryWithCourses,
  type HrEmployeeWithTraining,
  costingProducts,
  costingCostHistory,
  costingCustomerPricing,
  type CostingProduct,
  type InsertCostingProduct,
  type CostingCostHistory,
  type InsertCostingCostHistory,
  type CostingCostHistoryWithRelations,
  type CostingCustomerPricing,
  type InsertCostingCustomerPricing,
  type CostingCustomerPricingWithRelations,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, and, gte, lte, sql, or, isNull } from "drizzle-orm";
import { sub } from "date-fns";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, user: Partial<UpsertUser>): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getUsersWithDeals(): Promise<User[]>;

  // Password reset token operations
  createPasswordResetToken(token: Omit<PasswordResetToken, 'id' | 'createdAt'>): Promise<PasswordResetToken>;
  getPasswordResetTokenByToken(token: string): Promise<PasswordResetToken | undefined>;
  getAllPasswordResetTokens(): Promise<PasswordResetToken[]>;
  deletePasswordResetToken(id: string): Promise<void>;
  deletePasswordResetTokensByUserId(userId: string): Promise<void>;

  // Company operations
  getAllCompanies(): Promise<Company[]>;
  getCompany(id: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, company: Partial<InsertCompany>): Promise<Company>;
  deleteCompany(id: string): Promise<void>;
  getCompanyWithDetails(id: string): Promise<{
    company: Company;
    contacts: Contact[];
    deals: Deal[];
    activities: Activity[];
    files: CompanyFile[];
  } | undefined>;

  // Company File operations
  getCompanyFiles(companyId: string): Promise<CompanyFile[]>;
  getCompanyFile(id: string): Promise<CompanyFile | undefined>;
  createCompanyFile(file: InsertCompanyFile): Promise<CompanyFile>;
  deleteCompanyFile(id: string): Promise<void>;

  // Contact operations
  getAllContacts(): Promise<Contact[]>;
  getContact(id: string): Promise<Contact | undefined>;
  createContact(contact: InsertContact): Promise<Contact>;
  updateContact(id: string, contact: Partial<InsertContact>): Promise<Contact>;
  deleteContact(id: string): Promise<void>;

  // Deal operations
  getAllDeals(): Promise<Deal[]>;
  getDeal(id: string): Promise<Deal | undefined>;
  createDeal(deal: InsertDeal): Promise<Deal>;
  updateDeal(id: string, deal: Partial<InsertDeal>): Promise<Deal>;
  deleteDeal(id: string): Promise<void>;
  getRecentDeals(limit?: number): Promise<Deal[]>;

  // Deal Document operations
  getDealDocuments(dealId: string): Promise<DealDocument[]>;
  getDealDocument(id: string): Promise<DealDocument | undefined>;
  createDealDocument(document: InsertDealDocument): Promise<DealDocument>;
  deleteDealDocument(id: string): Promise<void>;

  // Deal Stage History operations
  getDealStageHistory(dealId: string): Promise<Array<DealStageHistory & { changedBy?: User | null }>>;

  // Activity operations
  getAllActivities(): Promise<Activity[]>;
  getActivity(id: string): Promise<Activity | undefined>;
  createActivity(activity: InsertActivity): Promise<Activity>;
  updateActivity(id: string, activity: Partial<InsertActivity>): Promise<Activity>;
  deleteActivity(id: string): Promise<void>;
  getRecentActivities(limit?: number): Promise<Activity[]>;
  getActivitiesThisWeek(): Promise<number>;

  // Order operations
  getAllOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, order: Partial<InsertOrder>): Promise<Order>;
  deleteOrder(id: string): Promise<void>;

  // Quality Issue operations
  getAllQualityIssues(): Promise<QualityIssue[]>;
  getQualityIssue(id: string): Promise<QualityIssue | undefined>;
  createQualityIssue(issue: InsertQualityIssue): Promise<QualityIssue>;
  updateQualityIssue(id: string, issue: Partial<InsertQualityIssue>): Promise<QualityIssue>;
  deleteQualityIssue(id: string): Promise<void>;
  getRecentQualityIssues(limit?: number): Promise<QualityIssue[]>;
  getOpenQualityIssuesCount(): Promise<number>;

  // Sales Funnel Entry operations
  getAllSalesFunnelEntries(): Promise<Array<SalesFunnelEntry & { deal?: Deal | null }>>;
  getSalesFunnelEntry(id: string): Promise<SalesFunnelEntry | undefined>;
  createSalesFunnelEntry(entry: InsertSalesFunnelEntry): Promise<SalesFunnelEntry>;
  updateSalesFunnelEntry(id: string, entry: Partial<InsertSalesFunnelEntry>): Promise<SalesFunnelEntry>;
  deleteSalesFunnelEntry(id: string): Promise<void>;
  linkSalesFunnelEntryToDeal(entryId: string, dealId: string): Promise<{ entry: SalesFunnelEntry; deal: Deal }>;

  // Fire Sales Funnel Entry operations
  getAllFireSalesFunnelEntries(): Promise<Array<FireSalesFunnelEntry & { deal?: Deal | null; company?: Company | null }>>;
  getFireSalesFunnelEntry(id: string): Promise<FireSalesFunnelEntry | undefined>;
  createFireSalesFunnelEntry(entry: InsertFireSalesFunnelEntry): Promise<FireSalesFunnelEntry>;
  updateFireSalesFunnelEntry(id: string, entry: Partial<InsertFireSalesFunnelEntry>): Promise<FireSalesFunnelEntry>;
  deleteFireSalesFunnelEntry(id: string): Promise<void>;
  linkFireSalesFunnelEntryToDeal(entryId: string, dealId: string): Promise<{ entry: FireSalesFunnelEntry; deal: Deal }>;

  // Dashboard stats
  getDashboardStats(): Promise<{
    totalContacts: number;
    totalCompanies: number;
    openDeals: number;
    openDealValue: number;
    activitiesThisWeek: number;
    openQualityIssues: number;
    dealsByDivision: Array<{ division: string | null; count: number; value: number }>;
    dealsByOwner: Array<{ ownerId: string | null; ownerName: string | null; count: number; value: number }>;
    dealsWonThisMonth: { count: number; value: number };
    dealsLostThisMonth: { count: number; value: number };
  }>;

  // Analytics
  getAnalytics(): Promise<{
    weeklyData: Array<{
      weekStart: string;
      userId: string;
      userName: string;
      callCount: number;
      meetingCount: number;
    }>;
    weeklyOpportunities: Array<{
      weekStart: string;
      openedCount: number;
      quotedCount: number;
      closedWonCount: number;
      closedLostCount: number;
    }>;
  }>;

  // Activity/Revenue Analytics
  getActivityRevenueAnalytics(params: {
    companyId?: string;
    from?: Date;
    to?: Date;
    granularity?: 'day' | 'week' | 'month';
    includeMargin?: boolean;
  }): Promise<import("@shared/schema").AnalyticsResponse>;

  // Product operations
  getAllProducts(division?: string): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;

  // Price List operations
  getAllPriceLists(division?: string): Promise<PriceList[]>;
  getPriceList(id: string): Promise<PriceList | undefined>;
  getPriceListWithItems(id: string): Promise<{ priceList: PriceList; items: (PriceListItem & { product: Product })[] } | undefined>;
  getDefaultPriceList(division: string): Promise<PriceList | undefined>;
  createPriceList(priceList: InsertPriceList): Promise<PriceList>;
  updatePriceList(id: string, priceList: Partial<InsertPriceList>): Promise<PriceList>;
  deletePriceList(id: string): Promise<void>;

  // Price List Item operations
  getPriceListItems(priceListId: string): Promise<(PriceListItem & { product: Product })[]>;
  createPriceListItem(item: InsertPriceListItem): Promise<PriceListItem>;
  updatePriceListItem(id: string, item: Partial<InsertPriceListItem>): Promise<PriceListItem>;
  deletePriceListItem(id: string): Promise<void>;

  // Quote operations
  getAllQuotes(filters?: { division?: string; status?: string; companyId?: string }): Promise<QuoteWithRelations[]>;
  getQuote(id: string): Promise<QuoteWithRelations | undefined>;
  getQuoteByNumber(quoteNumber: string): Promise<Quote | undefined>;
  getQuotesByDealId(dealId: string): Promise<QuoteWithRelations[]>;
  createQuote(quote: InsertQuote): Promise<Quote>;
  updateQuote(id: string, quote: Partial<InsertQuote>): Promise<Quote>;
  deleteQuote(id: string): Promise<void>;
  getNextQuoteNumber(division: string): Promise<string>;

  // Quote Line Item operations
  getQuoteLineItems(quoteId: string): Promise<QuoteLineItem[]>;
  createQuoteLineItem(item: InsertQuoteLineItem): Promise<QuoteLineItem>;
  updateQuoteLineItem(id: string, item: Partial<InsertQuoteLineItem>): Promise<QuoteLineItem>;
  deleteQuoteLineItem(id: string): Promise<void>;
  deleteQuoteLineItems(quoteId: string): Promise<void>;

  // Quote History operations
  getQuoteHistory(quoteId: string): Promise<QuoteHistory[]>;
  createQuoteHistory(history: InsertQuoteHistory): Promise<QuoteHistory>;

  // WJ Components - Timber Products operations
  getActiveTimberProducts(): Promise<ComponentTimberProduct[]>;
  getTimberProduct(id: string): Promise<ComponentTimberProduct | undefined>;

  // WJ Components - Nail Plates operations
  getActiveNailPlates(): Promise<ComponentNailPlate[]>;
  getNailPlate(id: string): Promise<ComponentNailPlate | undefined>;

  // WJ Components - Machines operations
  getActiveMachines(): Promise<ComponentMachine[]>;
  getMachine(id: string): Promise<ComponentMachine | undefined>;

  // WJ Components - Timber Lengths operations
  getTimberLengths(): Promise<ComponentTimberLength[]>;

  // WJ Components - Truss Costings operations
  getAllTrussCostings(params?: { limit?: number; offset?: number }): Promise<{ costings: TrussCostingWithRelations[]; total: number }>;
  getTrussCosting(id: string): Promise<TrussCostingWithRelations | undefined>;
  createTrussCosting(costing: InsertTrussCosting): Promise<TrussCosting>;
  updateTrussCosting(id: string, costing: Partial<InsertTrussCosting>): Promise<TrussCosting>;
  deleteTrussCosting(id: string): Promise<void>;
  getNextTrussCostingNumber(): Promise<string>;

  // WJ Components - Truss Costing Timber Items operations
  getTrussCostingTimberItems(costingId: string): Promise<TrussCostingTimberItem[]>;
  createTrussCostingTimberItem(item: InsertTrussCostingTimberItem): Promise<TrussCostingTimberItem>;
  deleteTrussCostingTimberItems(costingId: string): Promise<void>;

  // WJ Components - Truss Costing Nail Plates operations
  getTrussCostingNailPlates(costingId: string): Promise<TrussCostingNailPlate[]>;
  createTrussCostingNailPlate(item: InsertTrussCostingNailPlate): Promise<TrussCostingNailPlate>;
  deleteTrussCostingNailPlates(costingId: string): Promise<void>;

  // WJ Components - Truss Costing Machine Ops operations
  getTrussCostingMachineOps(costingId: string): Promise<TrussCostingMachineOp[]>;
  createTrussCostingMachineOp(item: InsertTrussCostingMachineOp): Promise<TrussCostingMachineOp>;
  deleteTrussCostingMachineOps(costingId: string): Promise<void>;

  // WJ Components - Truss Costing Drawings operations
  getTrussCostingDrawings(trussCostingId: string): Promise<TrussCostingDrawing[]>;
  getTrussCostingDrawing(id: string): Promise<TrussCostingDrawing | undefined>;
  createTrussCostingDrawing(drawing: InsertTrussCostingDrawing): Promise<TrussCostingDrawing>;
  deleteTrussCostingDrawing(id: string): Promise<void>;

  // WJ Components - I-Beam Rails operations
  getActiveIBeamRails(): Promise<ComponentIBeamRail[]>;
  getIBeamRail(id: string): Promise<ComponentIBeamRail | undefined>;

  // WJ Components - OSB Boards operations
  getActiveOsbBoards(): Promise<ComponentOsbBoard[]>;
  getOsbBoard(id: string): Promise<ComponentOsbBoard | undefined>;

  // WJ Components - Resin Products operations
  getActiveResinProducts(): Promise<ComponentResinProduct[]>;
  getResinProduct(id: string): Promise<ComponentResinProduct | undefined>;

  // WJ Components - I-Beam Labour Rates operations
  getActiveIBeamLabourRates(): Promise<ComponentIBeamLabourRate[]>;

  // WJ Components - I-Beam Costings operations
  getAllIBeamCostings(params?: { limit?: number; offset?: number }): Promise<{ costings: IBeamCostingWithRelations[]; total: number }>;
  getIBeamCosting(id: string): Promise<IBeamCostingWithRelations | undefined>;
  createIBeamCosting(costing: InsertIBeamCosting): Promise<IBeamCosting>;
  updateIBeamCosting(id: string, costing: Partial<InsertIBeamCosting>): Promise<IBeamCosting>;
  deleteIBeamCosting(id: string): Promise<void>;
  getNextIBeamCostingNumber(): Promise<string>;

  // WJ Components - I-Beam Costing Rail Items operations
  getIBeamCostingRailItems(costingId: string): Promise<IBeamCostingRailItem[]>;
  createIBeamCostingRailItem(item: InsertIBeamCostingRailItem): Promise<IBeamCostingRailItem>;
  deleteIBeamCostingRailItems(costingId: string): Promise<void>;

  // WJ Components - I-Beam Costing OSB Items operations
  getIBeamCostingOsbItems(costingId: string): Promise<IBeamCostingOsbItem[]>;
  createIBeamCostingOsbItem(item: InsertIBeamCostingOsbItem): Promise<IBeamCostingOsbItem>;
  deleteIBeamCostingOsbItems(costingId: string): Promise<void>;

  // WJ Components - I-Beam Costing Labour operations
  getIBeamCostingLabour(costingId: string): Promise<IBeamCostingLabour[]>;
  createIBeamCostingLabour(item: InsertIBeamCostingLabour): Promise<IBeamCostingLabour>;
  deleteIBeamCostingLabour(costingId: string): Promise<void>;

  // WJ Components - I-Beam Costing Resin operations
  getIBeamCostingResin(costingId: string): Promise<IBeamCostingResin[]>;
  createIBeamCostingResin(item: InsertIBeamCostingResin): Promise<IBeamCostingResin>;
  deleteIBeamCostingResin(costingId: string): Promise<void>;

  // WJ Components - I-Beam Costing Drawings operations
  getIBeamCostingDrawings(ibeamCostingId: string): Promise<IBeamCostingDrawing[]>;
  getIBeamCostingDrawing(id: string): Promise<IBeamCostingDrawing | undefined>;
  createIBeamCostingDrawing(drawing: InsertIBeamCostingDrawing): Promise<IBeamCostingDrawing>;
  deleteIBeamCostingDrawing(id: string): Promise<void>;

  // Costing Portal - Products operations
  getAllCostingProducts(params?: { category?: string; activeOnly?: boolean }): Promise<CostingProduct[]>;
  getCostingProduct(id: string): Promise<CostingProduct | undefined>;
  getCostingProductBySku(sku: string): Promise<CostingProduct | undefined>;
  createCostingProduct(product: InsertCostingProduct): Promise<CostingProduct>;
  updateCostingProduct(id: string, product: Partial<InsertCostingProduct>): Promise<CostingProduct>;
  deleteCostingProduct(id: string): Promise<void>;

  // Costing Portal - Cost History operations
  getCostingCostHistory(productId: string): Promise<CostingCostHistoryWithRelations[]>;
  getLatestCostForProduct(productId: string): Promise<CostingCostHistory | undefined>;
  createCostingCostHistory(history: InsertCostingCostHistory): Promise<CostingCostHistory>;
  getRecentCostUpdates(limit?: number): Promise<CostingCostHistoryWithRelations[]>;

  // Costing Portal - Customer Pricing operations
  getAllCustomerPricing(params?: { companyId?: string; productId?: string; status?: string; activeOnly?: boolean }): Promise<CostingCustomerPricingWithRelations[]>;
  getCustomerPricing(id: string): Promise<CostingCustomerPricingWithRelations | undefined>;
  createCustomerPricing(pricing: InsertCostingCustomerPricing): Promise<CostingCustomerPricing>;
  updateCustomerPricing(id: string, pricing: Partial<InsertCostingCustomerPricing>): Promise<CostingCustomerPricing>;
  deleteCustomerPricing(id: string): Promise<void>;
  
  // Costing Portal - Margin Alerts
  getPricingAlerts(): Promise<CostingCustomerPricingWithRelations[]>;
  recalculateAllMargins(): Promise<{ updated: number; alerts: number }>;
  recalculateCustomerPricingMargin(pricingId: string): Promise<CostingCustomerPricing>;

  // Costing Portal - Dashboard Stats
  getCostingDashboardStats(): Promise<{
    totalProducts: number;
    activeCustomerPricing: number;
    alertsCount: { soft: number; hard: number };
    avgMarginPercent: number;
    recentCostChanges: number;
    marginByCategory: Array<{ category: string; avgMargin: number; count: number }>;
    customersWithAlerts: Array<{ companyId: string; companyName: string; alertCount: number }>;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Try to upsert by id first, then by email if that fails
    try {
      const [user] = await db
        .insert(users)
        .values(userData)
        .onConflictDoUpdate({
          target: users.id,
          set: {
            email: userData.email,
            firstName: userData.firstName,
            lastName: userData.lastName,
            profileImageUrl: userData.profileImageUrl,
            role: userData.role,
            updatedAt: new Date(),
          },
        })
        .returning();
      return user;
    } catch (error: any) {
      // If there's an email conflict, try updating by email
      if (error.message?.includes('users_email_unique')) {
        const [user] = await db
          .insert(users)
          .values(userData)
          .onConflictDoUpdate({
            target: users.email,
            set: {
              id: userData.id,
              firstName: userData.firstName,
              lastName: userData.lastName,
              profileImageUrl: userData.profileImageUrl,
              role: userData.role,
              updatedAt: new Date(),
            },
          })
          .returning();
        return user;
      }
      throw error;
    }
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.createdAt);
  }

  async getUsersWithDeals(): Promise<User[]> {
    const usersWithDeals = await db
      .selectDistinct({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .innerJoin(deals, eq(users.id, deals.ownerId))
      .orderBy(users.firstName, users.lastName);
    
    return usersWithDeals;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async updateUser(id: string, userData: Partial<UpsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    if (!user) {
      throw new Error("User not found");
    }
    return user;
  }

  // Password reset token operations
  async createPasswordResetToken(tokenData: Omit<PasswordResetToken, 'id' | 'createdAt'>): Promise<PasswordResetToken> {
    const [token] = await db
      .insert(passwordResetTokens)
      .values(tokenData)
      .returning();
    return token;
  }

  async getPasswordResetTokenByToken(token: string): Promise<PasswordResetToken | undefined> {
    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token));
    return resetToken;
  }

  async getAllPasswordResetTokens(): Promise<PasswordResetToken[]> {
    return await db.select().from(passwordResetTokens);
  }

  async deletePasswordResetToken(id: string): Promise<void> {
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.id, id));
  }

  async deletePasswordResetTokensByUserId(userId: string): Promise<void> {
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
  }

  // Company operations
  async getAllCompanies(): Promise<Company[]> {
    return await db.select().from(companies).orderBy(desc(companies.createdAt));
  }

  async getCompany(id: string): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    return company;
  }

  async createCompany(companyData: InsertCompany): Promise<Company> {
    const [company] = await db.insert(companies).values(companyData).returning();
    return company;
  }

  async updateCompany(id: string, companyData: Partial<InsertCompany>): Promise<Company> {
    const [company] = await db
      .update(companies)
      .set({ ...companyData, updatedAt: new Date() })
      .where(eq(companies.id, id))
      .returning();
    if (!company) {
      throw new Error("Company not found");
    }
    return company;
  }

  async deleteCompany(id: string): Promise<void> {
    const result = await db.delete(companies).where(eq(companies.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Company not found");
    }
  }

  async getCompanyWithDetails(id: string): Promise<{
    company: Company;
    contacts: Contact[];
    deals: Deal[];
    activities: Activity[];
    files: CompanyFile[];
  } | undefined> {
    const company = await this.getCompany(id);
    if (!company) {
      return undefined;
    }

    const [companyContacts, companyDeals, directActivities, contactActivities, companyFilesData] = await Promise.all([
      db.select().from(contacts).where(eq(contacts.companyId, id)).orderBy(desc(contacts.createdAt)),
      db.select().from(deals).where(eq(deals.companyId, id)).orderBy(desc(deals.createdAt)),
      // Activities linked directly to the company
      db.select().from(activities).where(eq(activities.companyId, id)).orderBy(desc(activities.activityDate)),
      // Activities linked to contacts who work for this company
      db.select({
        id: activities.id,
        type: activities.type,
        title: activities.title,
        description: activities.description,
        activityDate: activities.activityDate,
        companyId: activities.companyId,
        contactId: activities.contactId,
        dealId: activities.dealId,
        userId: activities.userId,
        createdAt: activities.createdAt,
        updatedAt: activities.updatedAt,
      })
      .from(activities)
      .innerJoin(contacts, eq(activities.contactId, contacts.id))
      .where(eq(contacts.companyId, id))
      .orderBy(desc(activities.activityDate)),
      db.select().from(companyFiles).where(eq(companyFiles.companyId, id)).orderBy(desc(companyFiles.createdAt)),
    ]);

    // Merge and deduplicate activities (in case an activity has both company and contact link)
    const activityMap = new Map<string, Activity>();
    [...directActivities, ...contactActivities].forEach(activity => {
      activityMap.set(activity.id, activity);
    });
    const companyActivities = Array.from(activityMap.values())
      .sort((a, b) => new Date(b.activityDate).getTime() - new Date(a.activityDate).getTime());

    return {
      company,
      contacts: companyContacts,
      deals: companyDeals,
      activities: companyActivities,
      files: companyFilesData,
    };
  }

  // Company File operations
  async getCompanyFiles(companyId: string): Promise<CompanyFile[]> {
    return await db.select().from(companyFiles).where(eq(companyFiles.companyId, companyId)).orderBy(desc(companyFiles.createdAt));
  }

  async getCompanyFile(id: string): Promise<CompanyFile | undefined> {
    const [file] = await db.select().from(companyFiles).where(eq(companyFiles.id, id));
    return file;
  }

  async createCompanyFile(fileData: InsertCompanyFile): Promise<CompanyFile> {
    const [file] = await db.insert(companyFiles).values(fileData).returning();
    return file;
  }

  async deleteCompanyFile(id: string): Promise<void> {
    const result = await db.delete(companyFiles).where(eq(companyFiles.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Company file not found");
    }
  }

  // Contact operations
  async getAllContacts(): Promise<Contact[]> {
    return await db.select().from(contacts).orderBy(desc(contacts.createdAt));
  }

  async getContact(id: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.id, id));
    return contact;
  }

  async createContact(contactData: InsertContact): Promise<Contact> {
    const [contact] = await db.insert(contacts).values(contactData).returning();
    return contact;
  }

  async updateContact(id: string, contactData: Partial<InsertContact>): Promise<Contact> {
    const [contact] = await db
      .update(contacts)
      .set({ ...contactData, updatedAt: new Date() })
      .where(eq(contacts.id, id))
      .returning();
    if (!contact) {
      throw new Error("Contact not found");
    }
    return contact;
  }

  async deleteContact(id: string): Promise<void> {
    const result = await db.delete(contacts).where(eq(contacts.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Contact not found");
    }
  }

  // Deal operations
  async getAllDeals(): Promise<Deal[]> {
    return await db.select().from(deals).orderBy(desc(deals.createdAt));
  }

  async getDeal(id: string): Promise<Deal | undefined> {
    const [deal] = await db.select().from(deals).where(eq(deals.id, id));
    return deal;
  }

  async createDeal(dealData: InsertDeal): Promise<Deal> {
    const [deal] = await db.insert(deals).values(dealData).returning();
    
    await db.insert(dealStageHistory).values({
      dealId: deal.id,
      stage: deal.stage,
      changedById: dealData.ownerId,
    });
    
    return deal;
  }

  async updateDeal(id: string, dealData: Partial<InsertDeal>): Promise<Deal> {
    const oldDeal = await this.getDeal(id);
    if (!oldDeal) {
      throw new Error("Deal not found");
    }
    
    const [deal] = await db
      .update(deals)
      .set({ ...dealData, updatedAt: new Date() })
      .where(eq(deals.id, id))
      .returning();
    
    if (dealData.stage && dealData.stage !== oldDeal.stage) {
      await db.insert(dealStageHistory).values({
        dealId: deal.id,
        stage: deal.stage,
        changedById: dealData.ownerId || oldDeal.ownerId,
      });
    }
    
    return deal;
  }

  async deleteDeal(id: string): Promise<void> {
    const result = await db.delete(deals).where(eq(deals.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Deal not found");
    }
  }

  async getRecentDeals(limit: number = 5): Promise<Deal[]> {
    return await db.select().from(deals).orderBy(desc(deals.createdAt)).limit(limit);
  }

  // Deal Document operations
  async getDealDocuments(dealId: string): Promise<DealDocument[]> {
    return await db.select().from(dealDocuments).where(eq(dealDocuments.dealId, dealId)).orderBy(desc(dealDocuments.uploadedAt));
  }

  async getDealDocument(id: string): Promise<DealDocument | undefined> {
    const [document] = await db.select().from(dealDocuments).where(eq(dealDocuments.id, id));
    return document;
  }

  async createDealDocument(documentData: InsertDealDocument): Promise<DealDocument> {
    const [document] = await db.insert(dealDocuments).values(documentData).returning();
    return document;
  }

  async deleteDealDocument(id: string): Promise<void> {
    const result = await db.delete(dealDocuments).where(eq(dealDocuments.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Document not found");
    }
  }

  async getDealStageHistory(dealId: string): Promise<Array<DealStageHistory & { changedBy?: User | null }>> {
    const history = await db
      .select({
        id: dealStageHistory.id,
        dealId: dealStageHistory.dealId,
        stage: dealStageHistory.stage,
        changedAt: dealStageHistory.changedAt,
        changedById: dealStageHistory.changedById,
        changedBy: users,
      })
      .from(dealStageHistory)
      .leftJoin(users, eq(dealStageHistory.changedById, users.id))
      .where(eq(dealStageHistory.dealId, dealId))
      .orderBy(asc(dealStageHistory.changedAt));
    
    return history.map(h => ({
      id: h.id,
      dealId: h.dealId,
      stage: h.stage,
      changedAt: h.changedAt,
      changedById: h.changedById,
      changedBy: h.changedBy,
    }));
  }

  // Activity operations
  async getAllActivities(): Promise<Activity[]> {
    return await db.select().from(activities).orderBy(desc(activities.activityDate));
  }

  async getActivity(id: string): Promise<Activity | undefined> {
    const [activity] = await db.select().from(activities).where(eq(activities.id, id));
    return activity;
  }

  async createActivity(activityData: InsertActivity): Promise<Activity> {
    // Auto-resolve companyId from contactId if not provided
    let finalData = { ...activityData };
    
    if (activityData.contactId && !activityData.companyId) {
      const contact = await db.select().from(contacts).where(eq(contacts.id, activityData.contactId)).limit(1);
      if (contact[0]?.companyId) {
        finalData.companyId = contact[0].companyId;
      }
    }
    
    // Validate that contact and company are aligned (prevent mismatch)
    if (finalData.contactId && finalData.companyId) {
      const contact = await db.select().from(contacts).where(eq(contacts.id, finalData.contactId)).limit(1);
      if (contact[0] && contact[0].companyId && contact[0].companyId !== finalData.companyId) {
        throw new Error(`Contact belongs to a different company. Cannot link activity to both.`);
      }
    }
    
    const [activity] = await db.insert(activities).values(finalData).returning();
    return activity;
  }

  async updateActivity(id: string, activityData: Partial<InsertActivity>): Promise<Activity> {
    // Get current activity to merge with updates
    const [currentActivity] = await db.select().from(activities).where(eq(activities.id, id));
    if (!currentActivity) {
      throw new Error("Activity not found");
    }
    
    // Merge current data with updates
    let finalData = { ...activityData };
    const mergedContactId = finalData.contactId !== undefined ? finalData.contactId : currentActivity.contactId;
    const mergedCompanyId = finalData.companyId !== undefined ? finalData.companyId : currentActivity.companyId;
    
    // Auto-resolve companyId from contactId if contactId changed but companyId didn't
    if (finalData.contactId && finalData.contactId !== currentActivity.contactId && !finalData.companyId) {
      const contact = await db.select().from(contacts).where(eq(contacts.id, finalData.contactId)).limit(1);
      if (contact[0]?.companyId) {
        finalData.companyId = contact[0].companyId;
      }
    }
    
    // Validate that contact and company are aligned (prevent mismatch)
    if (mergedContactId && (finalData.companyId !== undefined ? finalData.companyId : mergedCompanyId)) {
      const contact = await db.select().from(contacts).where(eq(contacts.id, mergedContactId)).limit(1);
      const targetCompanyId = finalData.companyId !== undefined ? finalData.companyId : mergedCompanyId;
      if (contact[0] && contact[0].companyId && contact[0].companyId !== targetCompanyId) {
        throw new Error(`Contact belongs to a different company. Cannot link activity to both.`);
      }
    }
    
    const [activity] = await db
      .update(activities)
      .set({ ...finalData, updatedAt: new Date() })
      .where(eq(activities.id, id))
      .returning();
    if (!activity) {
      throw new Error("Activity not found");
    }
    return activity;
  }

  async deleteActivity(id: string): Promise<void> {
    const result = await db.delete(activities).where(eq(activities.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Activity not found");
    }
  }

  async getRecentActivities(limit: number = 5): Promise<Activity[]> {
    return await db.select().from(activities).orderBy(desc(activities.activityDate)).limit(limit);
  }

  async getActivitiesThisWeek(): Promise<number> {
    const weekAgo = sub(new Date(), { weeks: 1 });
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(activities)
      .where(gte(activities.activityDate, weekAgo));
    return Number(result[0]?.count || 0);
  }

  // Order operations
  async getAllOrders(): Promise<Order[]> {
    return await db.select().from(orders).orderBy(desc(orders.createdAt));
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async createOrder(orderData: InsertOrder): Promise<Order> {
    const [order] = await db.insert(orders).values(orderData).returning();
    return order;
  }

  async updateOrder(id: string, orderData: Partial<InsertOrder>): Promise<Order> {
    const [order] = await db
      .update(orders)
      .set({ ...orderData, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    if (!order) {
      throw new Error("Order not found");
    }
    return order;
  }

  async deleteOrder(id: string): Promise<void> {
    const result = await db.delete(orders).where(eq(orders.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Order not found");
    }
  }

  // Quality Issue operations
  async getAllQualityIssues(): Promise<QualityIssue[]> {
    return await db.select().from(qualityIssues).orderBy(desc(qualityIssues.createdAt));
  }

  async getQualityIssue(id: string): Promise<QualityIssue | undefined> {
    const [issue] = await db.select().from(qualityIssues).where(eq(qualityIssues.id, id));
    return issue;
  }

  async createQualityIssue(issueData: InsertQualityIssue): Promise<QualityIssue> {
    const [issue] = await db.insert(qualityIssues).values(issueData).returning();
    return issue;
  }

  async updateQualityIssue(id: string, issueData: Partial<InsertQualityIssue>): Promise<QualityIssue> {
    const [issue] = await db
      .update(qualityIssues)
      .set({ ...issueData, updatedAt: new Date() })
      .where(eq(qualityIssues.id, id))
      .returning();
    if (!issue) {
      throw new Error("Quality issue not found");
    }
    return issue;
  }

  async deleteQualityIssue(id: string): Promise<void> {
    const result = await db.delete(qualityIssues).where(eq(qualityIssues.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Quality issue not found");
    }
  }

  async getRecentQualityIssues(limit: number = 5): Promise<QualityIssue[]> {
    return await db.select().from(qualityIssues).orderBy(desc(qualityIssues.createdAt)).limit(limit);
  }

  async getOpenQualityIssuesCount(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(qualityIssues)
      .where(eq(qualityIssues.status, "open"));
    return Number(result[0]?.count || 0);
  }

  // Sales Funnel Entry operations
  async getAllSalesFunnelEntries(): Promise<Array<SalesFunnelEntry & { deal?: Deal | null; company?: Company | null }>> {
    return await db.query.salesFunnelEntries.findMany({
      with: {
        deal: true,
        company: true,
      },
      orderBy: (entries, { asc }) => [asc(entries.monthYear), asc(entries.division)],
    });
  }

  async getSalesFunnelEntry(id: string): Promise<SalesFunnelEntry | undefined> {
    const [entry] = await db.select().from(salesFunnelEntries).where(eq(salesFunnelEntries.id, id));
    return entry;
  }

  async createSalesFunnelEntry(entryData: InsertSalesFunnelEntry): Promise<SalesFunnelEntry> {
    const [entry] = await db.insert(salesFunnelEntries).values(entryData).returning();
    return entry;
  }

  async updateSalesFunnelEntry(id: string, entryData: Partial<InsertSalesFunnelEntry>): Promise<SalesFunnelEntry> {
    const [entry] = await db
      .update(salesFunnelEntries)
      .set({ ...entryData, updatedAt: new Date() })
      .where(eq(salesFunnelEntries.id, id))
      .returning();
    if (!entry) {
      throw new Error("Sales funnel entry not found");
    }
    return entry;
  }

  async deleteSalesFunnelEntry(id: string): Promise<void> {
    const result = await db.delete(salesFunnelEntries).where(eq(salesFunnelEntries.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Sales funnel entry not found");
    }
  }

  async linkSalesFunnelEntryToDeal(entryId: string, dealId: string): Promise<{ entry: SalesFunnelEntry; deal: Deal }> {
    // Update the funnel entry to link to the deal
    const [entry] = await db
      .update(salesFunnelEntries)
      .set({ dealId, updatedAt: new Date() })
      .where(eq(salesFunnelEntries.id, entryId))
      .returning();
    
    if (!entry) {
      throw new Error("Sales funnel entry not found");
    }

    // Update the deal to closed_won
    const [deal] = await db
      .update(deals)
      .set({ stage: "closed_won", updatedAt: new Date() })
      .where(eq(deals.id, dealId))
      .returning();
    
    if (!deal) {
      throw new Error("Deal not found");
    }

    // Add stage history for the deal
    await db.insert(dealStageHistory).values({
      dealId: deal.id,
      stage: "closed_won",
      changedById: entry.createdById,
    });

    return { entry, deal };
  }

  // Fire Sales Funnel Entry operations
  async getAllFireSalesFunnelEntries(): Promise<Array<FireSalesFunnelEntry & { deal?: Deal | null; company?: Company | null }>> {
    return await db.query.fireSalesFunnelEntries.findMany({
      with: {
        deal: true,
        company: true,
      },
      orderBy: (entries, { asc }) => [asc(entries.monthYear)],
    });
  }

  async getFireSalesFunnelEntry(id: string): Promise<FireSalesFunnelEntry | undefined> {
    const [entry] = await db.select().from(fireSalesFunnelEntries).where(eq(fireSalesFunnelEntries.id, id));
    return entry;
  }

  async createFireSalesFunnelEntry(entryData: InsertFireSalesFunnelEntry): Promise<FireSalesFunnelEntry> {
    const [entry] = await db.insert(fireSalesFunnelEntries).values(entryData).returning();
    return entry;
  }

  async updateFireSalesFunnelEntry(id: string, entryData: Partial<InsertFireSalesFunnelEntry>): Promise<FireSalesFunnelEntry> {
    const [entry] = await db
      .update(fireSalesFunnelEntries)
      .set({ ...entryData, updatedAt: new Date() })
      .where(eq(fireSalesFunnelEntries.id, id))
      .returning();
    if (!entry) {
      throw new Error("Fire sales funnel entry not found");
    }
    return entry;
  }

  async deleteFireSalesFunnelEntry(id: string): Promise<void> {
    const result = await db.delete(fireSalesFunnelEntries).where(eq(fireSalesFunnelEntries.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Fire sales funnel entry not found");
    }
  }

  async linkFireSalesFunnelEntryToDeal(entryId: string, dealId: string): Promise<{ entry: FireSalesFunnelEntry; deal: Deal }> {
    // Update the funnel entry to link to the deal
    const [entry] = await db
      .update(fireSalesFunnelEntries)
      .set({ dealId, updatedAt: new Date() })
      .where(eq(fireSalesFunnelEntries.id, entryId))
      .returning();
    
    if (!entry) {
      throw new Error("Fire sales funnel entry not found");
    }

    // Update the deal to closed_won
    const [deal] = await db
      .update(deals)
      .set({ stage: "closed_won", updatedAt: new Date() })
      .where(eq(deals.id, dealId))
      .returning();
    
    if (!deal) {
      throw new Error("Deal not found");
    }

    // Add stage history for the deal
    await db.insert(dealStageHistory).values({
      dealId: deal.id,
      stage: "closed_won",
      changedById: entry.createdById,
    });

    return { entry, deal };
  }

  // Dashboard stats
  async getDashboardStats(): Promise<{
    totalContacts: number;
    totalCompanies: number;
    openDeals: number;
    openDealValue: number;
    activitiesThisWeek: number;
    openQualityIssues: number;
    dealsByDivision: Array<{ division: string | null; count: number; value: number }>;
    dealsByOwner: Array<{ ownerId: string | null; ownerName: string | null; count: number; value: number }>;
    dealsWonThisMonth: { count: number; value: number };
    dealsLostThisMonth: { count: number; value: number };
  }> {
    const [contactsCount] = await db.select({ count: sql<number>`count(*)` }).from(contacts);
    const [companiesCount] = await db.select({ count: sql<number>`count(*)` }).from(companies);
    
    // Only count open deals (not closed_won or closed_lost)
    const [openDealsData] = await db.select({ 
      count: sql<number>`count(*)`,
      totalValue: sql<number>`coalesce(sum(${deals.value}), 0)`
    })
    .from(deals)
    .where(sql`${deals.stage} NOT IN ('closed_won', 'closed_lost')`);

    const weekAgo = sub(new Date(), { weeks: 1 });
    const [activitiesCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(activities)
      .where(gte(activities.activityDate, weekAgo));

    const [issuesCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(qualityIssues)
      .where(eq(qualityIssues.status, "open"));

    // Get open deals by division
    const divisionStats = await db
      .select({
        division: deals.division,
        count: sql<number>`count(*)`,
        value: sql<number>`coalesce(sum(${deals.value}), 0)`,
      })
      .from(deals)
      .where(sql`${deals.stage} NOT IN ('closed_won', 'closed_lost')`)
      .groupBy(deals.division);

    // Get open deals by owner with user names
    const ownerStats = await db
      .select({
        ownerId: deals.ownerId,
        ownerName: sql<string>`concat(${users.firstName}, ' ', ${users.lastName})`,
        count: sql<number>`count(*)`,
        value: sql<number>`coalesce(sum(${deals.value}), 0)`,
      })
      .from(deals)
      .leftJoin(users, eq(deals.ownerId, users.id))
      .where(sql`${deals.stage} NOT IN ('closed_won', 'closed_lost')`)
      .groupBy(deals.ownerId, users.firstName, users.lastName);

    // Get deals won this month - use dealStageHistory to track when deals actually closed
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    // Find deals that transitioned to closed_won this month
    const [wonThisMonth] = await db
      .select({
        count: sql<number>`count(DISTINCT ${deals.id})`,
        value: sql<number>`coalesce(sum(DISTINCT ${deals.value}), 0)`,
      })
      .from(deals)
      .innerJoin(dealStageHistory, eq(deals.id, dealStageHistory.dealId))
      .where(sql`${dealStageHistory.stage} = 'closed_won' AND ${dealStageHistory.changedAt} >= ${startOfMonth}`);

    // Find deals that transitioned to closed_lost this month
    const [lostThisMonth] = await db
      .select({
        count: sql<number>`count(DISTINCT ${deals.id})`,
        value: sql<number>`coalesce(sum(DISTINCT ${deals.value}), 0)`,
      })
      .from(deals)
      .innerJoin(dealStageHistory, eq(deals.id, dealStageHistory.dealId))
      .where(sql`${dealStageHistory.stage} = 'closed_lost' AND ${dealStageHistory.changedAt} >= ${startOfMonth}`);

    return {
      totalContacts: Number(contactsCount?.count || 0),
      totalCompanies: Number(companiesCount?.count || 0),
      openDeals: Number(openDealsData?.count || 0),
      openDealValue: Number(openDealsData?.totalValue || 0),
      activitiesThisWeek: Number(activitiesCount?.count || 0),
      openQualityIssues: Number(issuesCount?.count || 0),
      dealsByDivision: divisionStats.map((stat) => ({
        division: stat.division,
        count: Number(stat.count || 0),
        value: Number(stat.value || 0),
      })),
      dealsByOwner: ownerStats.map((stat) => ({
        ownerId: stat.ownerId,
        ownerName: stat.ownerName,
        count: Number(stat.count || 0),
        value: Number(stat.value || 0),
      })),
      dealsWonThisMonth: {
        count: Number(wonThisMonth?.count || 0),
        value: Number(wonThisMonth?.value || 0),
      },
      dealsLostThisMonth: {
        count: Number(lostThisMonth?.count || 0),
        value: Number(lostThisMonth?.value || 0),
      },
    };
  }

  async getAnalytics(userId?: string | null): Promise<{
    weeklyData: Array<{
      weekStart: string;
      userId: string;
      userName: string;
      callCount: number;
      meetingCount: number;
    }>;
    weeklyOpportunities: Array<{
      weekStart: string;
      openedCount: number;
      quotedCount: number;
      closedWonCount: number;
      closedLostCount: number;
    }>;
  }> {
    // Build where clauses for user filtering
    const userWhere = userId ? eq(activities.userId, userId) : undefined;
    const dealUserWhere = userId ? eq(deals.ownerId, userId) : undefined;
    const historyUserWhere = userId ? eq(dealStageHistory.changedById, userId) : undefined;

    const weeklyData = await db
      .select({
        weekStart: sql<string>`to_char(date_trunc('week', ${activities.activityDate}), 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
        userId: activities.userId,
        userName: sql<string>`concat(${users.firstName}, ' ', ${users.lastName})`,
        callCount: sql<number>`count(*) filter (where ${activities.type} = 'call')`,
        meetingCount: sql<number>`count(*) filter (where ${activities.type} = 'meeting')`,
      })
      .from(activities)
      .leftJoin(users, eq(activities.userId, users.id))
      .where(userWhere)
      .groupBy(
        sql`date_trunc('week', ${activities.activityDate})`,
        activities.userId,
        users.firstName,
        users.lastName
      )
      .orderBy(sql`date_trunc('week', ${activities.activityDate})`);

    // "Opened" counts all deals created by week (regardless of stage)
    const openedDeals = await db
      .select({
        weekStart: sql<string>`to_char(date_trunc('week', ${deals.createdAt}), 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
        count: sql<number>`count(*)`,
      })
      .from(deals)
      .where(dealUserWhere)
      .groupBy(sql`date_trunc('week', ${deals.createdAt})`)
      .orderBy(sql`date_trunc('week', ${deals.createdAt})`);

    // Other metrics use stage history for transitions
    const stageHistory = await db
      .select({
        weekStart: sql<string>`to_char(date_trunc('week', ${dealStageHistory.changedAt}), 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
        stage: dealStageHistory.stage,
        count: sql<number>`count(*)`,
      })
      .from(dealStageHistory)
      .where(historyUserWhere)
      .groupBy(
        sql`date_trunc('week', ${dealStageHistory.changedAt})`,
        dealStageHistory.stage
      )
      .orderBy(sql`date_trunc('week', ${dealStageHistory.changedAt})`);

    const allWeeks = new Set<string>();
    openedDeals.forEach(d => allWeeks.add(d.weekStart));
    stageHistory.forEach(d => allWeeks.add(d.weekStart));

    const openedMap = new Map<string, number>();
    openedDeals.forEach(record => {
      openedMap.set(record.weekStart, Number(record.count || 0));
    });

    const quotedMap = new Map<string, number>();
    const closedWonMap = new Map<string, number>();
    const closedLostMap = new Map<string, number>();

    stageHistory.forEach(record => {
      const count = Number(record.count || 0);
      const week = record.weekStart;
      
      switch (record.stage) {
        case 'quoted':
          quotedMap.set(week, (quotedMap.get(week) || 0) + count);
          break;
        case 'closed_won':
          closedWonMap.set(week, (closedWonMap.get(week) || 0) + count);
          break;
        case 'closed_lost':
          closedLostMap.set(week, (closedLostMap.get(week) || 0) + count);
          break;
      }
    });

    const weeklyOpportunitiesData = Array.from(allWeeks).sort().map(week => ({
      weekStart: week,
      openedCount: openedMap.get(week) || 0,
      quotedCount: quotedMap.get(week) || 0,
      closedWonCount: closedWonMap.get(week) || 0,
      closedLostCount: closedLostMap.get(week) || 0,
    }));

    return {
      weeklyData: weeklyData.map((row) => ({
        weekStart: row.weekStart,
        userId: row.userId || '',
        userName: row.userName || 'Unknown',
        callCount: Number(row.callCount || 0),
        meetingCount: Number(row.meetingCount || 0),
      })),
      weeklyOpportunities: weeklyOpportunitiesData.map((row) => ({
        weekStart: row.weekStart,
        openedCount: Number(row.openedCount || 0),
        quotedCount: Number(row.quotedCount || 0),
        closedWonCount: Number(row.closedWonCount || 0),
        closedLostCount: Number(row.closedLostCount || 0),
      })),
    };
  }

  async getActivityRevenueAnalytics(params: {
    companyId?: string;
    from?: Date;
    to?: Date;
    granularity?: 'day' | 'week' | 'month';
    includeMargin?: boolean;
  }): Promise<import("@shared/schema").AnalyticsResponse> {
    const { format: formatDate, startOfDay, endOfDay, startOfMonth, endOfMonth, parseISO } = await import("date-fns");
    
    // Set defaults: 90 days ago to today, month granularity
    const to = params.to || new Date();
    const from = params.from || sub(to, { days: 90 });
    const granularity = params.granularity || 'month';
    const includeMargin = params.includeMargin ?? true;
    const isCompanyScope = !!params.companyId;

    // Build date truncation expression based on granularity
    const dateTrunc = (dateField: any) => {
      switch (granularity) {
        case 'day':
          return sql`date_trunc('day', ${dateField})`;
        case 'week':
          return sql`date_trunc('week', ${dateField})`;
        case 'month':
        default:
          return sql`date_trunc('month', ${dateField})`;
      }
    };

    const formatBucketLabel = (isoDate: string) => {
      const date = parseISO(isoDate);
      switch (granularity) {
        case 'day':
          return formatDate(date, 'MMM d, yyyy');
        case 'week':
          return formatDate(date, "'Week of' MMM d, yyyy");
        case 'month':
        default:
          return formatDate(date, 'MMM yyyy');
      }
    };

    // 1. Query activity data (calls + meetings only)
    const activityWhere = [
      gte(activities.activityDate, from),
      sql`${activities.activityDate} <= ${to}`,
      sql`${activities.type} IN ('call', 'meeting')`,
      ...(isCompanyScope && params.companyId ? [eq(activities.companyId, params.companyId)] : []),
    ];

    const activityData = await db
      .select({
        companyId: activities.companyId,
        companyName: companies.name,
        division: companies.division,
        bucket: sql<string>`to_char(${dateTrunc(activities.activityDate)}, 'YYYY-MM-DD"T00:00:00Z"')`,
        callCount: sql<number>`count(*) filter (where ${activities.type} = 'call')`,
        meetingCount: sql<number>`count(*) filter (where ${activities.type} = 'meeting')`,
      })
      .from(activities)
      .leftJoin(companies, eq(activities.companyId, companies.id))
      .where(and(...activityWhere))
      .groupBy(
        activities.companyId,
        companies.name,
        companies.division,
        sql`date_trunc('${sql.raw(granularity)}', ${activities.activityDate})`
      )
      .orderBy(sql`date_trunc('${sql.raw(granularity)}', ${activities.activityDate})`);

    // 2. Query revenue data from closed_won deals (already in pounds)
    const dealWhere = [
      gte(deals.createdAt, from),
      sql`${deals.createdAt} <= ${to}`,
      eq(deals.stage, 'closed_won'),
      ...(isCompanyScope && params.companyId ? [eq(deals.companyId, params.companyId)] : []),
    ];

    const dealsRevenue = await db
      .select({
        companyId: deals.companyId,
        companyName: companies.name,
        division: companies.division,
        bucket: sql<string>`to_char(${dateTrunc(deals.createdAt)}, 'YYYY-MM-DD"T00:00:00Z"')`,
        closedWonPounds: sql<number>`coalesce(sum(${deals.value}), 0)`,
      })
      .from(deals)
      .leftJoin(companies, eq(deals.companyId, companies.id))
      .where(and(...dealWhere))
      .groupBy(
        deals.companyId,
        companies.name,
        companies.division,
        sql`date_trunc('${sql.raw(granularity)}', ${deals.createdAt})`
      );

    // 3. Query sales funnel revenue (convert pence to pounds)
    const funnelWhere = [
      gte(salesFunnelEntries.createdAt, from),
      sql`${salesFunnelEntries.createdAt} <= ${to}`,
      ...(isCompanyScope && params.companyId ? [eq(salesFunnelEntries.companyId, params.companyId)] : []),
    ];

    const funnelRevenue = await db
      .select({
        companyId: salesFunnelEntries.companyId,
        companyName: companies.name,
        division: companies.division,
        bucket: sql<string>`to_char(${dateTrunc(salesFunnelEntries.createdAt)}, 'YYYY-MM-DD"T00:00:00Z"')`,
        funnelPounds: sql<number>`coalesce(sum(${salesFunnelEntries.value}) / 100.0, 0)`,
        marginPounds: includeMargin ? sql<number>`coalesce(sum(${salesFunnelEntries.marginPounds}) / 100.0, 0)` : sql<number>`0`,
      })
      .from(salesFunnelEntries)
      .leftJoin(companies, eq(salesFunnelEntries.companyId, companies.id))
      .where(and(...funnelWhere))
      .groupBy(
        salesFunnelEntries.companyId,
        companies.name,
        companies.division,
        sql`date_trunc('${sql.raw(granularity)}', ${salesFunnelEntries.createdAt})`
      );

    // 4. Query fire funnel revenue (convert pence to pounds)
    const fireFunnelWhere = [
      gte(fireSalesFunnelEntries.createdAt, from),
      sql`${fireSalesFunnelEntries.createdAt} <= ${to}`,
      ...(isCompanyScope && params.companyId ? [eq(fireSalesFunnelEntries.companyId, params.companyId)] : []),
    ];

    const fireFunnelRevenue = await db
      .select({
        companyId: fireSalesFunnelEntries.companyId,
        companyName: companies.name,
        division: companies.division,
        bucket: sql<string>`to_char(${dateTrunc(fireSalesFunnelEntries.createdAt)}, 'YYYY-MM-DD"T00:00:00Z"')`,
        fireFunnelPounds: sql<number>`coalesce(sum(${fireSalesFunnelEntries.value}) / 100.0, 0)`,
        marginPounds: includeMargin ? sql<number>`coalesce(sum(${fireSalesFunnelEntries.marginPounds}) / 100.0, 0)` : sql<number>`0`,
      })
      .from(fireSalesFunnelEntries)
      .leftJoin(companies, eq(fireSalesFunnelEntries.companyId, companies.id))
      .where(and(...fireFunnelWhere))
      .groupBy(
        fireSalesFunnelEntries.companyId,
        companies.name,
        companies.division,
        sql`date_trunc('${sql.raw(granularity)}', ${fireSalesFunnelEntries.createdAt})`
      );

    // 5. Aggregate all data by company and bucket
    type BucketKey = string;
    type CompanyKey = string;
    type AggregatedBucket = {
      bucket: string;
      calls: number;
      meetings: number;
      closedWonPounds: number;
      funnelPounds: number;
      fireFunnelPounds: number;
      marginPounds: number;
    };
    type CompanyData = {
      companyId: string;
      companyName: string;
      division: string | null;
      buckets: Map<BucketKey, AggregatedBucket>;
    };

    const companyMap = new Map<CompanyKey, CompanyData>();
    const allBuckets = new Set<string>();

    // Helper to get or create company data
    const getCompanyData = (companyId: string | null, name: string | null, division: string | null): CompanyData => {
      const id = companyId || 'unknown';
      if (!companyMap.has(id)) {
        companyMap.set(id, {
          companyId: id,
          companyName: name || 'Unknown Company',
          division,
          buckets: new Map(),
        });
      }
      return companyMap.get(id)!;
    };

    // Helper to get or create bucket
    const getBucket = (company: CompanyData, bucket: string): AggregatedBucket => {
      allBuckets.add(bucket);
      if (!company.buckets.has(bucket)) {
        company.buckets.set(bucket, {
          bucket,
          calls: 0,
          meetings: 0,
          closedWonPounds: 0,
          funnelPounds: 0,
          fireFunnelPounds: 0,
          marginPounds: 0,
        });
      }
      return company.buckets.get(bucket)!;
    };

    // Aggregate activity data
    activityData.forEach((row) => {
      const company = getCompanyData(row.companyId, row.companyName, row.division);
      const bucket = getBucket(company, row.bucket);
      bucket.calls += Number(row.callCount || 0);
      bucket.meetings += Number(row.meetingCount || 0);
    });

    // Aggregate deal revenue
    dealsRevenue.forEach((row) => {
      const company = getCompanyData(row.companyId, row.companyName, row.division);
      const bucket = getBucket(company, row.bucket);
      bucket.closedWonPounds += Number(row.closedWonPounds || 0);
    });

    // Aggregate sales funnel revenue
    funnelRevenue.forEach((row) => {
      const company = getCompanyData(row.companyId, row.companyName, row.division);
      const bucket = getBucket(company, row.bucket);
      bucket.funnelPounds += Number(row.funnelPounds || 0);
      if (includeMargin) {
        bucket.marginPounds += Number(row.marginPounds || 0);
      }
    });

    // Aggregate fire funnel revenue
    fireFunnelRevenue.forEach((row) => {
      const company = getCompanyData(row.companyId, row.companyName, row.division);
      const bucket = getBucket(company, row.bucket);
      bucket.fireFunnelPounds += Number(row.fireFunnelPounds || 0);
      if (includeMargin) {
        bucket.marginPounds += Number(row.marginPounds || 0);
      }
    });

    // 6. Build trends array sorted by bucket
    const sortedBuckets = Array.from(allBuckets).sort();
    const trends: import("@shared/schema").MonthlyTrend[] = sortedBuckets.map((bucket, idx) => {
      let totalCalls = 0;
      let totalMeetings = 0;
      let totalClosedWon = 0;
      let totalFunnel = 0;
      let totalFireFunnel = 0;
      let totalMargin = 0;

      companyMap.forEach((company) => {
        const bucketData = company.buckets.get(bucket);
        if (bucketData) {
          totalCalls += bucketData.calls;
          totalMeetings += bucketData.meetings;
          totalClosedWon += bucketData.closedWonPounds;
          totalFunnel += bucketData.funnelPounds;
          totalFireFunnel += bucketData.fireFunnelPounds;
          totalMargin += bucketData.marginPounds;
        }
      });

      const bucketDate = parseISO(bucket);
      const bucketEnd = granularity === 'month' ? endOfMonth(bucketDate) : granularity === 'day' ? endOfDay(bucketDate) : bucketDate;

      return {
        bucketStart: bucket,
        bucketEnd: bucketEnd.toISOString().split('T')[0] + 'T00:00:00Z',
        label: formatBucketLabel(bucket),
        calls: totalCalls,
        meetings: totalMeetings,
        interactions: totalCalls + totalMeetings,
        closedWonPounds: totalClosedWon,
        funnelPounds: totalFunnel,
        fireFunnelPounds: totalFireFunnel,
        totalRevenuePounds: totalClosedWon + totalFunnel + totalFireFunnel,
        ...(includeMargin && { marginPounds: totalMargin }),
        ...(includeMargin && { marginPercent: (totalClosedWon + totalFunnel + totalFireFunnel) > 0 ? (totalMargin / (totalClosedWon + totalFunnel + totalFireFunnel)) * 100 : 0 }),
      };
    });

    // 7. Calculate totals for ActivityMetrics and RevenueMetrics
    const totalCalls = trends.reduce((sum, t) => sum + t.calls, 0);
    const totalMeetings = trends.reduce((sum, t) => sum + t.meetings, 0);
    const totalInteractions = totalCalls + totalMeetings;
    const totalClosedWon = trends.reduce((sum, t) => sum + t.closedWonPounds, 0);
    const totalFunnel = trends.reduce((sum, t) => sum + t.funnelPounds, 0);
    const totalFireFunnel = trends.reduce((sum, t) => sum + t.fireFunnelPounds, 0);
    const totalRevenue = totalClosedWon + totalFunnel + totalFireFunnel;
    const totalMargin = trends.reduce((sum, t) => sum + (t.marginPounds || 0), 0);

    const latestBucketDelta = trends.length >= 2 
      ? (trends[trends.length - 1].interactions - trends[trends.length - 2].interactions)
      : 0;

    const activity: import("@shared/schema").ActivityMetrics = {
      totalCalls,
      totalMeetings,
      totalInteractions,
      averagePerBucket: trends.length > 0 ? totalInteractions / trends.length : 0,
      latestBucketDelta,
    };

    const revenue: import("@shared/schema").RevenueMetrics = {
      closedWonPounds: totalClosedWon,
      funnelPounds: totalFunnel,
      fireFunnelPounds: totalFireFunnel,
      totalRevenuePounds: totalRevenue,
      ...(includeMargin && { marginPounds: totalMargin }),
      ...(includeMargin && { marginPercent: totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0 }),
      averagePerBucket: trends.length > 0 ? totalRevenue / trends.length : 0,
    };

    // 8. For organization-wide, build comparison data with percentiles
    let comparisonMeta: import("@shared/schema").ComparisonMeta | undefined;
    let comparison: import("@shared/schema").CompanyAnalyticsSummary[] | undefined;

    if (!isCompanyScope) {
      // Build company summaries
      const companySummaries: Array<{
        companyId: string;
        companyName: string;
        division: string | null;
        interactions: number;
        revenue: number;
        margin: number;
      }> = Array.from(companyMap.values()).map((company) => {
        let interactions = 0;
        let revenue = 0;
        let margin = 0;
        company.buckets.forEach((bucket) => {
          interactions += bucket.calls + bucket.meetings;
          revenue += bucket.closedWonPounds + bucket.funnelPounds + bucket.fireFunnelPounds;
          margin += bucket.marginPounds;
        });
        return {
          companyId: company.companyId,
          companyName: company.companyName,
          division: company.division,
          interactions,
          revenue,
          margin,
        };
      }).filter((c) => c.companyId !== 'unknown'); // Exclude unknown companies

      // Calculate percentiles
      const calculatePercentile = (values: number[], rank: number): number => {
        if (values.length === 0) return 0;
        const sorted = [...values].sort((a, b) => a - b);
        const idx = Math.floor((rank / 100) * (sorted.length - 1));
        return sorted[idx] || 0;
      };

      const getPercentileRank = (value: number, values: number[]): number => {
        if (values.length === 0) return 0;
        const sorted = [...values].sort((a, b) => a - b);
        const rank = sorted.filter((v) => v < value).length;
        return (rank / sorted.length) * 100;
      };

      const activityValues = companySummaries.map((c) => c.interactions);
      const revenueValues = companySummaries.map((c) => c.revenue);

      const activityP25 = calculatePercentile(activityValues, 25);
      const activityP50 = calculatePercentile(activityValues, 50);
      const activityP75 = calculatePercentile(activityValues, 75);
      const revenueP25 = calculatePercentile(revenueValues, 25);
      const revenueP50 = calculatePercentile(revenueValues, 50);
      const revenueP75 = calculatePercentile(revenueValues, 75);

      comparisonMeta = {
        totalCompanies: companySummaries.length,
        activityThresholds: { p25: activityP25, p50: activityP50, p75: activityP75 },
        revenueThresholds: { p25: revenueP25, p50: revenueP50, p75: revenueP75 },
      };

      comparison = companySummaries.map((c) => {
        const activityRank = getPercentileRank(c.interactions, activityValues);
        const revenueRank = getPercentileRank(c.revenue, revenueValues);

        const activityBand: 'lagging' | 'average' | 'leading' =
          c.interactions >= activityP75 ? 'leading' : c.interactions <= activityP25 ? 'lagging' : 'average';
        const revenueBand: 'lagging' | 'average' | 'leading' =
          c.revenue >= revenueP75 ? 'leading' : c.revenue <= revenueP25 ? 'lagging' : 'average';

        // Low-revenue threshold: companies below this are not generating meaningful revenue
        const LOW_REVENUE_THRESHOLD = 250;
        const MIN_ACTIVITY_THRESHOLD = 3; // Require at least 3 interactions to be considered "meaningful activity"

        // Efficiency-based classification with explicit low-revenue guard
        // Companies with meaningful activity but very low revenue are always time-wasting
        // Use Math.max to ensure we only flag companies with actual multiple interactions (not single-touch)
        const classification: 'efficient' | 'engaged' | 'time-wasting' | 'balanced' =
          c.revenue <= LOW_REVENUE_THRESHOLD && c.interactions > Math.max(activityP50, MIN_ACTIVITY_THRESHOLD) ? 'time-wasting' :  // Explicit guard: low revenue + meaningful activity = time-wasting
          revenueBand === 'leading' && activityBand === 'lagging' ? 'efficient' :                                                  // Best: low activity + high revenue
          revenueBand === 'leading' && activityBand === 'leading' ? 'engaged' :                                                    // Good: high activity + high revenue
          revenueBand === 'lagging' && activityBand === 'leading' ? 'time-wasting' :                                               // Bad: high activity + low revenue
          'balanced';

        return {
          companyId: c.companyId,
          companyName: c.companyName,
          division: c.division,
          callCount: Array.from(companyMap.get(c.companyId)?.buckets.values() || []).reduce((sum, b) => sum + b.calls, 0),
          meetingCount: Array.from(companyMap.get(c.companyId)?.buckets.values() || []).reduce((sum, b) => sum + b.meetings, 0),
          interactionCount: c.interactions,
          totalRevenuePounds: c.revenue,
          ...(includeMargin && { marginPounds: c.margin }),
          activityToRevenueRatio: c.interactions > 0 ? c.revenue / c.interactions : 0,
          activityPercentile: {
            percentileRank: activityRank,
            percentileBand: activityBand,
            threshold25: activityP25,
            threshold50: activityP50,
            threshold75: activityP75,
          },
          revenuePercentile: {
            percentileRank: revenueRank,
            percentileBand: revenueBand,
            threshold25: revenueP25,
            threshold50: revenueP50,
            threshold75: revenueP75,
          },
          classification,
        };
      }).sort((a, b) => b.totalRevenuePounds - a.totalRevenuePounds);
    }

    // 9. Build and return response
    return {
      scope: isCompanyScope ? 'company' : 'organization',
      range: {
        from: from.toISOString().split('T')[0],
        to: to.toISOString().split('T')[0],
        granularity,
      },
      activity,
      revenue,
      trends,
      comparisonMeta,
      comparison,
    };
  }

  // ============================================
  // QUOTING SYSTEM IMPLEMENTATIONS
  // ============================================

  // Product operations
  async getAllProducts(division?: string): Promise<Product[]> {
    if (division) {
      return await db.select().from(products).where(eq(products.division, division)).orderBy(products.name);
    }
    return await db.select().from(products).orderBy(products.name);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [created] = await db.insert(products).values(product).returning();
    return created;
  }

  async updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product> {
    const [updated] = await db.update(products).set({ ...product, updatedAt: new Date() }).where(eq(products.id, id)).returning();
    return updated;
  }

  async deleteProduct(id: string): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  // Price List operations
  async getAllPriceLists(division?: string): Promise<PriceList[]> {
    if (division) {
      return await db.select().from(priceLists).where(eq(priceLists.division, division)).orderBy(desc(priceLists.effectiveFrom));
    }
    return await db.select().from(priceLists).orderBy(desc(priceLists.effectiveFrom));
  }

  async getPriceList(id: string): Promise<PriceList | undefined> {
    const [priceList] = await db.select().from(priceLists).where(eq(priceLists.id, id));
    return priceList;
  }

  async getPriceListWithItems(id: string): Promise<{ priceList: PriceList; items: (PriceListItem & { product: Product })[] } | undefined> {
    const [priceList] = await db.select().from(priceLists).where(eq(priceLists.id, id));
    if (!priceList) return undefined;

    const items = await db
      .select({
        id: priceListItems.id,
        priceListId: priceListItems.priceListId,
        productId: priceListItems.productId,
        unitPrice: priceListItems.unitPrice,
        minQuantity: priceListItems.minQuantity,
        maxQuantity: priceListItems.maxQuantity,
        createdAt: priceListItems.createdAt,
        updatedAt: priceListItems.updatedAt,
        product: products,
      })
      .from(priceListItems)
      .leftJoin(products, eq(priceListItems.productId, products.id))
      .where(eq(priceListItems.priceListId, id));

    return {
      priceList,
      items: items.map(item => ({
        ...item,
        product: item.product as Product,
      })),
    };
  }

  async getDefaultPriceList(division: string): Promise<PriceList | undefined> {
    const now = new Date();
    const [priceList] = await db
      .select()
      .from(priceLists)
      .where(
        and(
          eq(priceLists.division, division),
          eq(priceLists.isDefault, true)
        )
      );
    return priceList;
  }

  async createPriceList(priceList: InsertPriceList): Promise<PriceList> {
    const [created] = await db.insert(priceLists).values(priceList).returning();
    return created;
  }

  async updatePriceList(id: string, priceList: Partial<InsertPriceList>): Promise<PriceList> {
    const [updated] = await db.update(priceLists).set({ ...priceList, updatedAt: new Date() }).where(eq(priceLists.id, id)).returning();
    return updated;
  }

  async deletePriceList(id: string): Promise<void> {
    await db.delete(priceLists).where(eq(priceLists.id, id));
  }

  // Price List Item operations
  async getPriceListItems(priceListId: string): Promise<(PriceListItem & { product: Product })[]> {
    const items = await db
      .select({
        id: priceListItems.id,
        priceListId: priceListItems.priceListId,
        productId: priceListItems.productId,
        unitPrice: priceListItems.unitPrice,
        minQuantity: priceListItems.minQuantity,
        maxQuantity: priceListItems.maxQuantity,
        createdAt: priceListItems.createdAt,
        updatedAt: priceListItems.updatedAt,
        product: products,
      })
      .from(priceListItems)
      .leftJoin(products, eq(priceListItems.productId, products.id))
      .where(eq(priceListItems.priceListId, priceListId));

    return items.map(item => ({
      ...item,
      product: item.product as Product,
    }));
  }

  async createPriceListItem(item: InsertPriceListItem): Promise<PriceListItem> {
    const [created] = await db.insert(priceListItems).values(item).returning();
    return created;
  }

  async updatePriceListItem(id: string, item: Partial<InsertPriceListItem>): Promise<PriceListItem> {
    const [updated] = await db.update(priceListItems).set({ ...item, updatedAt: new Date() }).where(eq(priceListItems.id, id)).returning();
    return updated;
  }

  async deletePriceListItem(id: string): Promise<void> {
    await db.delete(priceListItems).where(eq(priceListItems.id, id));
  }

  // Quote operations
  async getAllQuotes(filters?: { division?: string; status?: string; companyId?: string }): Promise<QuoteWithRelations[]> {
    let query = db
      .select({
        quote: quotes,
        company: companies,
        contact: contacts,
        deal: deals,
        createdBy: users,
      })
      .from(quotes)
      .leftJoin(companies, eq(quotes.companyId, companies.id))
      .leftJoin(contacts, eq(quotes.contactId, contacts.id))
      .leftJoin(deals, eq(quotes.dealId, deals.id))
      .leftJoin(users, eq(quotes.createdById, users.id));

    const conditions = [];
    if (filters?.division) {
      conditions.push(eq(quotes.division, filters.division));
    }
    if (filters?.status) {
      conditions.push(eq(quotes.status, filters.status));
    }
    if (filters?.companyId) {
      conditions.push(eq(quotes.companyId, filters.companyId));
    }

    const results = conditions.length > 0
      ? await query.where(and(...conditions)).orderBy(desc(quotes.createdAt))
      : await query.orderBy(desc(quotes.createdAt));

    return results.map(r => ({
      ...r.quote,
      company: r.company,
      contact: r.contact,
      deal: r.deal,
      createdBy: r.createdBy,
    }));
  }

  async getQuote(id: string): Promise<QuoteWithRelations | undefined> {
    const [result] = await db
      .select({
        quote: quotes,
        company: companies,
        contact: contacts,
        deal: deals,
        createdBy: users,
      })
      .from(quotes)
      .leftJoin(companies, eq(quotes.companyId, companies.id))
      .leftJoin(contacts, eq(quotes.contactId, contacts.id))
      .leftJoin(deals, eq(quotes.dealId, deals.id))
      .leftJoin(users, eq(quotes.createdById, users.id))
      .where(eq(quotes.id, id));

    if (!result) return undefined;

    const lineItems = await this.getQuoteLineItems(id);

    return {
      ...result.quote,
      company: result.company,
      contact: result.contact,
      deal: result.deal,
      createdBy: result.createdBy,
      lineItems,
    };
  }

  async getQuoteByNumber(quoteNumber: string): Promise<Quote | undefined> {
    const [quote] = await db.select().from(quotes).where(eq(quotes.quoteNumber, quoteNumber));
    return quote;
  }

  async getQuotesByDealId(dealId: string): Promise<QuoteWithRelations[]> {
    const results = await db
      .select({
        quote: quotes,
        company: companies,
        contact: contacts,
        deal: deals,
        createdBy: users,
      })
      .from(quotes)
      .leftJoin(companies, eq(quotes.companyId, companies.id))
      .leftJoin(contacts, eq(quotes.contactId, contacts.id))
      .leftJoin(deals, eq(quotes.dealId, deals.id))
      .leftJoin(users, eq(quotes.createdById, users.id))
      .where(eq(quotes.dealId, dealId))
      .orderBy(desc(quotes.createdAt));

    return results.map(r => ({
      ...r.quote,
      company: r.company,
      contact: r.contact,
      deal: r.deal,
      createdBy: r.createdBy,
    }));
  }

  async createQuote(quote: InsertQuote): Promise<Quote> {
    const [created] = await db.insert(quotes).values(quote).returning();
    return created;
  }

  async updateQuote(id: string, quote: Partial<InsertQuote>): Promise<Quote> {
    const [updated] = await db.update(quotes).set({ ...quote, updatedAt: new Date() }).where(eq(quotes.id, id)).returning();
    return updated;
  }

  async deleteQuote(id: string): Promise<void> {
    await db.delete(quotes).where(eq(quotes.id, id));
  }

  async getNextQuoteNumber(division: string): Promise<string> {
    const prefix = division.substring(0, 3).toUpperCase();
    const year = new Date().getFullYear().toString().slice(-2);
    
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(quotes)
      .where(
        and(
          eq(quotes.division, division),
          sql`EXTRACT(YEAR FROM ${quotes.createdAt}) = EXTRACT(YEAR FROM CURRENT_DATE)`
        )
      );
    
    const nextNum = (result?.count || 0) + 1;
    return `${prefix}-${year}-${nextNum.toString().padStart(4, '0')}`;
  }

  // Quote Line Item operations
  async getQuoteLineItems(quoteId: string): Promise<QuoteLineItem[]> {
    return await db
      .select()
      .from(quoteLineItems)
      .where(eq(quoteLineItems.quoteId, quoteId))
      .orderBy(quoteLineItems.sortOrder);
  }

  async createQuoteLineItem(item: InsertQuoteLineItem): Promise<QuoteLineItem> {
    const [created] = await db.insert(quoteLineItems).values(item).returning();
    return created;
  }

  async updateQuoteLineItem(id: string, item: Partial<InsertQuoteLineItem>): Promise<QuoteLineItem> {
    const [updated] = await db.update(quoteLineItems).set({ ...item, updatedAt: new Date() }).where(eq(quoteLineItems.id, id)).returning();
    return updated;
  }

  async deleteQuoteLineItem(id: string): Promise<void> {
    await db.delete(quoteLineItems).where(eq(quoteLineItems.id, id));
  }

  async deleteQuoteLineItems(quoteId: string): Promise<void> {
    await db.delete(quoteLineItems).where(eq(quoteLineItems.quoteId, quoteId));
  }

  // Quote History operations
  async getQuoteHistory(quoteId: string): Promise<QuoteHistory[]> {
    return await db
      .select()
      .from(quoteHistory)
      .where(eq(quoteHistory.quoteId, quoteId))
      .orderBy(desc(quoteHistory.performedAt));
  }

  async createQuoteHistory(history: InsertQuoteHistory): Promise<QuoteHistory> {
    const [created] = await db.insert(quoteHistory).values(history).returning();
    return created;
  }

  // WJ Components - Timber Products operations
  async getActiveTimberProducts(): Promise<ComponentTimberProduct[]> {
    return await db
      .select()
      .from(componentTimberProducts)
      .where(
        or(
          eq(componentTimberProducts.isActive, true),
          isNull(componentTimberProducts.isActive)
        )
      )

      .orderBy(componentTimberProducts.stockReference);
  }

  async getTimberProduct(id: string): Promise<ComponentTimberProduct | undefined> {
    const [product] = await db
      .select()
      .from(componentTimberProducts)
      .where(eq(componentTimberProducts.id, id));
    return product;
  }

  // WJ Components - Nail Plates operations
  async getActiveNailPlates(): Promise<ComponentNailPlate[]> {
    return await db
      .select()
      .from(componentNailPlates)
      .where(
        or(
          eq(componentNailPlates.isActive, true),
          isNull(componentNailPlates.isActive)
        )
      )

      .orderBy(componentNailPlates.plateSize);
  }

  async getNailPlate(id: string): Promise<ComponentNailPlate | undefined> {
    const [plate] = await db
      .select()
      .from(componentNailPlates)
      .where(eq(componentNailPlates.id, id));
    return plate;
  }

  // WJ Components - Machines operations
  async getActiveMachines(): Promise<ComponentMachine[]> {
    return await db
      .select()
      .from(componentMachines)
      .where(
        or(
          eq(componentMachines.isActive, true),
          isNull(componentMachines.isActive)
        )
      )

      .orderBy(componentMachines.sortOrder);
  }

  async getMachine(id: string): Promise<ComponentMachine | undefined> {
    const [machine] = await db
      .select()
      .from(componentMachines)
      .where(eq(componentMachines.id, id));
    return machine;
  }

  // WJ Components - Timber Lengths operations
  async getTimberLengths(): Promise<ComponentTimberLength[]> {
    return await db
      .select()
      .from(componentTimberLengths)
      .where(eq(componentTimberLengths.isActive, true))
      .orderBy(componentTimberLengths.lengthMm);
  }

  // WJ Components - Truss Costings operations
  async getAllTrussCostings(params?: { limit?: number; offset?: number }): Promise<{ costings: TrussCostingWithRelations[]; total: number }> {
    const limit = params?.limit || 50;
    const offset = params?.offset || 0;

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(trussCostings);
    
    const total = Number(countResult?.count || 0);

    const results = await db
      .select({
        costing: trussCostings,
        company: companies,
        contact: contacts,
        createdBy: users,
      })
      .from(trussCostings)
      .leftJoin(companies, eq(trussCostings.companyId, companies.id))
      .leftJoin(contacts, eq(trussCostings.contactId, contacts.id))
      .leftJoin(users, eq(trussCostings.createdById, users.id))
      .orderBy(desc(trussCostings.createdAt))
      .limit(limit)
      .offset(offset);

    const costings = results.map(r => ({
      ...r.costing,
      company: r.company,
      contact: r.contact,
      createdBy: r.createdBy,
    }));

    return { costings, total };
  }

  async getTrussCosting(id: string): Promise<TrussCostingWithRelations | undefined> {
    const [result] = await db
      .select({
        costing: trussCostings,
        company: companies,
        contact: contacts,
        createdBy: users,
      })
      .from(trussCostings)
      .leftJoin(companies, eq(trussCostings.companyId, companies.id))
      .leftJoin(contacts, eq(trussCostings.contactId, contacts.id))
      .leftJoin(users, eq(trussCostings.createdById, users.id))
      .where(eq(trussCostings.id, id));

    if (!result) return undefined;

    const [timberItems, nailPlates, machineOps, drawings] = await Promise.all([
      this.getTrussCostingTimberItems(id),
      this.getTrussCostingNailPlates(id),
      this.getTrussCostingMachineOps(id),
      db.select().from(trussCostingDrawings).where(eq(trussCostingDrawings.trussCostingId, id)),
    ]);

    return {
      ...result.costing,
      company: result.company,
      contact: result.contact,
      createdBy: result.createdBy,
      timberItems,
      nailPlates,
      machineOps,
      drawings,
    };
  }

  async createTrussCosting(costing: InsertTrussCosting): Promise<TrussCosting> {
    const [created] = await db.insert(trussCostings).values(costing).returning();
    return created;
  }

  async updateTrussCosting(id: string, costing: Partial<InsertTrussCosting>): Promise<TrussCosting> {
    const [updated] = await db
      .update(trussCostings)
      .set({ ...costing, updatedAt: new Date() })
      .where(eq(trussCostings.id, id))
      .returning();
    if (!updated) throw new Error("Truss costing not found");
    return updated;
  }

  async deleteTrussCosting(id: string): Promise<void> {
    const result = await db.delete(trussCostings).where(eq(trussCostings.id, id)).returning();
    if (result.length === 0) throw new Error("Truss costing not found");
  }

  async getNextTrussCostingNumber(): Promise<string> {
    const year = new Date().getFullYear().toString().slice(-2);
    
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(trussCostings)
      .where(sql`EXTRACT(YEAR FROM ${trussCostings.createdAt}) = EXTRACT(YEAR FROM CURRENT_DATE)`);
    
    const nextNum = Number(result?.count || 0) + 1;
    return `WJ-TC-${year}-${nextNum.toString().padStart(4, '0')}`;
  }

  // WJ Components - Truss Costing Timber Items operations
  async getTrussCostingTimberItems(costingId: string): Promise<TrussCostingTimberItem[]> {
    return await db
      .select()
      .from(trussCostingTimberItems)
      .where(eq(trussCostingTimberItems.trussCostingId, costingId))
      .orderBy(trussCostingTimberItems.sortOrder);
  }

  async createTrussCostingTimberItem(item: InsertTrussCostingTimberItem): Promise<TrussCostingTimberItem> {
    const [created] = await db.insert(trussCostingTimberItems).values(item).returning();
    return created;
  }

  async deleteTrussCostingTimberItems(costingId: string): Promise<void> {
    await db.delete(trussCostingTimberItems).where(eq(trussCostingTimberItems.trussCostingId, costingId));
  }

  // WJ Components - Truss Costing Nail Plates operations
  async getTrussCostingNailPlates(costingId: string): Promise<TrussCostingNailPlate[]> {
    return await db
      .select()
      .from(trussCostingNailPlates)
      .where(eq(trussCostingNailPlates.trussCostingId, costingId))
      .orderBy(trussCostingNailPlates.sortOrder);
  }

  async createTrussCostingNailPlate(item: InsertTrussCostingNailPlate): Promise<TrussCostingNailPlate> {
    const [created] = await db.insert(trussCostingNailPlates).values(item).returning();
    return created;
  }

  async deleteTrussCostingNailPlates(costingId: string): Promise<void> {
    await db.delete(trussCostingNailPlates).where(eq(trussCostingNailPlates.trussCostingId, costingId));
  }

  // WJ Components - Truss Costing Machine Ops operations
  async getTrussCostingMachineOps(costingId: string): Promise<TrussCostingMachineOp[]> {
    return await db
      .select()
      .from(trussCostingMachineOps)
      .where(eq(trussCostingMachineOps.trussCostingId, costingId))
      .orderBy(trussCostingMachineOps.sortOrder);
  }

  async createTrussCostingMachineOp(item: InsertTrussCostingMachineOp): Promise<TrussCostingMachineOp> {
    const [created] = await db.insert(trussCostingMachineOps).values(item).returning();
    return created;
  }

  async deleteTrussCostingMachineOps(costingId: string): Promise<void> {
    await db.delete(trussCostingMachineOps).where(eq(trussCostingMachineOps.trussCostingId, costingId));
  }

  // WJ Components - Truss Costing Drawings operations
  async getTrussCostingDrawings(trussCostingId: string): Promise<TrussCostingDrawing[]> {
    return await db
      .select()
      .from(trussCostingDrawings)
      .where(eq(trussCostingDrawings.trussCostingId, trussCostingId))
      .orderBy(desc(trussCostingDrawings.createdAt));
  }

  async getTrussCostingDrawing(id: string): Promise<TrussCostingDrawing | undefined> {
    const [drawing] = await db.select().from(trussCostingDrawings).where(eq(trussCostingDrawings.id, id));
    return drawing;
  }

  async createTrussCostingDrawing(drawing: InsertTrussCostingDrawing): Promise<TrussCostingDrawing> {
    const [created] = await db.insert(trussCostingDrawings).values(drawing).returning();
    return created;
  }

  async deleteTrussCostingDrawing(id: string): Promise<void> {
    const result = await db.delete(trussCostingDrawings).where(eq(trussCostingDrawings.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Drawing not found");
    }
  }

  // WJ Components - I-Beam Rails operations
  async getActiveIBeamRails(): Promise<ComponentIBeamRail[]> {
    return await db
      .select()
      .from(componentIBeamRails)
      .where(eq(componentIBeamRails.isActive, true))
      .orderBy(componentIBeamRails.widthMm, componentIBeamRails.heightMm);
  }

  async getIBeamRail(id: string): Promise<ComponentIBeamRail | undefined> {
    const [rail] = await db
      .select()
      .from(componentIBeamRails)
      .where(eq(componentIBeamRails.id, id));
    return rail;
  }

  // WJ Components - OSB Boards operations
  async getActiveOsbBoards(): Promise<ComponentOsbBoard[]> {
    return await db
      .select()
      .from(componentOsbBoards)
      .where(eq(componentOsbBoards.isActive, true))
      .orderBy(componentOsbBoards.thicknessMm);
  }

  async getOsbBoard(id: string): Promise<ComponentOsbBoard | undefined> {
    const [board] = await db
      .select()
      .from(componentOsbBoards)
      .where(eq(componentOsbBoards.id, id));
    return board;
  }

  // WJ Components - Resin Products operations
  async getActiveResinProducts(): Promise<ComponentResinProduct[]> {
    return await db
      .select()
      .from(componentResinProducts)
      .where(eq(componentResinProducts.isActive, true));
  }

  async getResinProduct(id: string): Promise<ComponentResinProduct | undefined> {
    const [product] = await db
      .select()
      .from(componentResinProducts)
      .where(eq(componentResinProducts.id, id));
    return product;
  }

  // WJ Components - I-Beam Labour Rates operations
  async getActiveIBeamLabourRates(): Promise<ComponentIBeamLabourRate[]> {
    return await db
      .select()
      .from(componentIBeamLabourRates)
      .where(eq(componentIBeamLabourRates.isActive, true));
  }

  // WJ Components - I-Beam Costings operations
  async getAllIBeamCostings(params?: { limit?: number; offset?: number }): Promise<{ costings: IBeamCostingWithRelations[]; total: number }> {
    const limit = params?.limit || 50;
    const offset = params?.offset || 0;

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(ibeamCostings);
    
    const total = Number(countResult?.count || 0);

    const results = await db
      .select({
        costing: ibeamCostings,
        company: companies,
        contact: contacts,
        createdBy: users,
      })
      .from(ibeamCostings)
      .leftJoin(companies, eq(ibeamCostings.companyId, companies.id))
      .leftJoin(contacts, eq(ibeamCostings.contactId, contacts.id))
      .leftJoin(users, eq(ibeamCostings.createdById, users.id))
      .orderBy(desc(ibeamCostings.createdAt))
      .limit(limit)
      .offset(offset);

    const costings = results.map(r => ({
      ...r.costing,
      company: r.company,
      contact: r.contact,
      createdBy: r.createdBy,
    }));

    return { costings, total };
  }

  async getIBeamCosting(id: string): Promise<IBeamCostingWithRelations | undefined> {
    const [result] = await db
      .select({
        costing: ibeamCostings,
        company: companies,
        contact: contacts,
        createdBy: users,
      })
      .from(ibeamCostings)
      .leftJoin(companies, eq(ibeamCostings.companyId, companies.id))
      .leftJoin(contacts, eq(ibeamCostings.contactId, contacts.id))
      .leftJoin(users, eq(ibeamCostings.createdById, users.id))
      .where(eq(ibeamCostings.id, id));

    if (!result) return undefined;

    const [railItems, osbItems, labourItems, resinItems, drawings] = await Promise.all([
      this.getIBeamCostingRailItems(id),
      this.getIBeamCostingOsbItems(id),
      this.getIBeamCostingLabour(id),
      this.getIBeamCostingResin(id),
      db.select().from(ibeamCostingDrawings).where(eq(ibeamCostingDrawings.ibeamCostingId, id)),
    ]);

    return {
      ...result.costing,
      company: result.company,
      contact: result.contact,
      createdBy: result.createdBy,
      railItems,
      osbItems,
      labourItems,
      resinItems,
      drawings,
    };
  }

  async createIBeamCosting(costing: InsertIBeamCosting): Promise<IBeamCosting> {
    const [created] = await db.insert(ibeamCostings).values(costing).returning();
    return created;
  }

  async updateIBeamCosting(id: string, costing: Partial<InsertIBeamCosting>): Promise<IBeamCosting> {
    const [updated] = await db
      .update(ibeamCostings)
      .set({ ...costing, updatedAt: new Date() })
      .where(eq(ibeamCostings.id, id))
      .returning();
    if (!updated) throw new Error("I-Beam costing not found");
    return updated;
  }

  async deleteIBeamCosting(id: string): Promise<void> {
    const result = await db.delete(ibeamCostings).where(eq(ibeamCostings.id, id)).returning();
    if (result.length === 0) throw new Error("I-Beam costing not found");
  }

  async getNextIBeamCostingNumber(): Promise<string> {
    const year = new Date().getFullYear().toString().slice(-2);
    
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(ibeamCostings)
      .where(sql`EXTRACT(YEAR FROM ${ibeamCostings.createdAt}) = EXTRACT(YEAR FROM CURRENT_DATE)`);
    
    const nextNum = Number(result?.count || 0) + 1;
    return `WJ-IB-${year}-${nextNum.toString().padStart(4, '0')}`;
  }

  // WJ Components - I-Beam Costing Rail Items operations
  async getIBeamCostingRailItems(costingId: string): Promise<IBeamCostingRailItem[]> {
    return await db
      .select()
      .from(ibeamCostingRailItems)
      .where(eq(ibeamCostingRailItems.ibeamCostingId, costingId))
      .orderBy(ibeamCostingRailItems.sortOrder);
  }

  async createIBeamCostingRailItem(item: InsertIBeamCostingRailItem): Promise<IBeamCostingRailItem> {
    const [created] = await db.insert(ibeamCostingRailItems).values(item).returning();
    return created;
  }

  async deleteIBeamCostingRailItems(costingId: string): Promise<void> {
    await db.delete(ibeamCostingRailItems).where(eq(ibeamCostingRailItems.ibeamCostingId, costingId));
  }

  // WJ Components - I-Beam Costing OSB Items operations
  async getIBeamCostingOsbItems(costingId: string): Promise<IBeamCostingOsbItem[]> {
    return await db
      .select()
      .from(ibeamCostingOsbItems)
      .where(eq(ibeamCostingOsbItems.ibeamCostingId, costingId))
      .orderBy(ibeamCostingOsbItems.sortOrder);
  }

  async createIBeamCostingOsbItem(item: InsertIBeamCostingOsbItem): Promise<IBeamCostingOsbItem> {
    const [created] = await db.insert(ibeamCostingOsbItems).values(item).returning();
    return created;
  }

  async deleteIBeamCostingOsbItems(costingId: string): Promise<void> {
    await db.delete(ibeamCostingOsbItems).where(eq(ibeamCostingOsbItems.ibeamCostingId, costingId));
  }

  // WJ Components - I-Beam Costing Labour operations
  async getIBeamCostingLabour(costingId: string): Promise<IBeamCostingLabour[]> {
    return await db
      .select()
      .from(ibeamCostingLabour)
      .where(eq(ibeamCostingLabour.ibeamCostingId, costingId))
      .orderBy(ibeamCostingLabour.sortOrder);
  }

  async createIBeamCostingLabour(item: InsertIBeamCostingLabour): Promise<IBeamCostingLabour> {
    const [created] = await db.insert(ibeamCostingLabour).values(item).returning();
    return created;
  }

  async deleteIBeamCostingLabour(costingId: string): Promise<void> {
    await db.delete(ibeamCostingLabour).where(eq(ibeamCostingLabour.ibeamCostingId, costingId));
  }

  // WJ Components - I-Beam Costing Resin operations
  async getIBeamCostingResin(costingId: string): Promise<IBeamCostingResin[]> {
    return await db
      .select()
      .from(ibeamCostingResin)
      .where(eq(ibeamCostingResin.ibeamCostingId, costingId));
  }

  async createIBeamCostingResin(item: InsertIBeamCostingResin): Promise<IBeamCostingResin> {
    const [created] = await db.insert(ibeamCostingResin).values(item).returning();
    return created;
  }

  async deleteIBeamCostingResin(costingId: string): Promise<void> {
    await db.delete(ibeamCostingResin).where(eq(ibeamCostingResin.ibeamCostingId, costingId));
  }

  // WJ Components - I-Beam Costing Drawings operations
  async getIBeamCostingDrawings(ibeamCostingId: string): Promise<IBeamCostingDrawing[]> {
    return await db
      .select()
      .from(ibeamCostingDrawings)
      .where(eq(ibeamCostingDrawings.ibeamCostingId, ibeamCostingId))
      .orderBy(desc(ibeamCostingDrawings.uploadedAt));
  }

  async getIBeamCostingDrawing(id: string): Promise<IBeamCostingDrawing | undefined> {
    const [drawing] = await db.select().from(ibeamCostingDrawings).where(eq(ibeamCostingDrawings.id, id));
    return drawing;
  }

  async createIBeamCostingDrawing(drawing: InsertIBeamCostingDrawing): Promise<IBeamCostingDrawing> {
    const [created] = await db.insert(ibeamCostingDrawings).values(drawing).returning();
    return created;
  }

  async deleteIBeamCostingDrawing(id: string): Promise<void> {
    const result = await db.delete(ibeamCostingDrawings).where(eq(ibeamCostingDrawings.id, id)).returning();
    if (result.length === 0) {
      throw new Error("Drawing not found");
    }
  }

  // ============================================
  // TRANSPORT PLANNING OPERATIONS
  // ============================================

  // Transport Vehicles operations
  async getTransportVehicles(): Promise<TransportVehicle[]> {
    return await db.select().from(transportVehicles).orderBy(transportVehicles.registration);
  }

  async getTransportVehicle(id: string): Promise<TransportVehicle | undefined> {
    const [vehicle] = await db.select().from(transportVehicles).where(eq(transportVehicles.id, id));
    return vehicle;
  }

  async createTransportVehicle(vehicle: InsertTransportVehicle): Promise<TransportVehicle> {
    const [created] = await db.insert(transportVehicles).values(vehicle).returning();
    return created;
  }

  async updateTransportVehicle(id: string, vehicle: Partial<InsertTransportVehicle>): Promise<TransportVehicle | undefined> {
    const [updated] = await db
      .update(transportVehicles)
      .set({ ...vehicle, updatedAt: new Date() })
      .where(eq(transportVehicles.id, id))
      .returning();
    return updated;
  }

  async deleteTransportVehicle(id: string): Promise<void> {
    await db.delete(transportVehicles).where(eq(transportVehicles.id, id));
  }

  // Transport Drivers operations
  async getTransportDrivers(): Promise<TransportDriver[]> {
    return await db.select().from(transportDrivers).orderBy(transportDrivers.firstName, transportDrivers.lastName);
  }

  async getTransportDriver(id: string): Promise<TransportDriver | undefined> {
    const [driver] = await db.select().from(transportDrivers).where(eq(transportDrivers.id, id));
    return driver;
  }

  async createTransportDriver(driver: InsertTransportDriver): Promise<TransportDriver> {
    const [created] = await db.insert(transportDrivers).values(driver).returning();
    return created;
  }

  async updateTransportDriver(id: string, driver: Partial<InsertTransportDriver>): Promise<TransportDriver | undefined> {
    const [updated] = await db
      .update(transportDrivers)
      .set({ ...driver, updatedAt: new Date() })
      .where(eq(transportDrivers.id, id))
      .returning();
    return updated;
  }

  async deleteTransportDriver(id: string): Promise<void> {
    await db.delete(transportDrivers).where(eq(transportDrivers.id, id));
  }

  // Transport Journeys operations
  async getTransportJourneys(filters?: {
    date?: Date;
    vehicleId?: string;
    driverId?: string;
    status?: string;
  }): Promise<TransportJourneyWithRelations[]> {
    let conditions = [];
    
    if (filters?.vehicleId) {
      conditions.push(eq(transportJourneys.vehicleId, filters.vehicleId));
    }
    if (filters?.driverId) {
      conditions.push(eq(transportJourneys.driverId, filters.driverId));
    }
    if (filters?.status) {
      conditions.push(eq(transportJourneys.status, filters.status));
    }
    if (filters?.date) {
      const startOfDay = new Date(filters.date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(filters.date);
      endOfDay.setHours(23, 59, 59, 999);
      conditions.push(gte(transportJourneys.date, startOfDay));
      conditions.push(lte(transportJourneys.date, endOfDay));
    }

    const journeys = await db
      .select()
      .from(transportJourneys)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(transportJourneys.date));

    // Get related vehicles and drivers
    const journeysWithRelations: TransportJourneyWithRelations[] = [];
    for (const journey of journeys) {
      const vehicle = journey.vehicleId ? await this.getTransportVehicle(journey.vehicleId) : null;
      const driver = journey.driverId ? await this.getTransportDriver(journey.driverId) : null;
      const company = journey.companyId ? await this.getCompany(journey.companyId) : null;
      journeysWithRelations.push({ ...journey, vehicle, driver, company });
    }

    return journeysWithRelations;
  }

  async getTransportJourney(id: string): Promise<TransportJourneyWithRelations | undefined> {
    const [journey] = await db.select().from(transportJourneys).where(eq(transportJourneys.id, id));
    if (!journey) return undefined;
    
    const vehicle = journey.vehicleId ? await this.getTransportVehicle(journey.vehicleId) : null;
    const driver = journey.driverId ? await this.getTransportDriver(journey.driverId) : null;
    const company = journey.companyId ? await this.getCompany(journey.companyId) : null;
    
    return { ...journey, vehicle, driver, company };
  }

  async createTransportJourney(journey: InsertTransportJourney): Promise<TransportJourney> {
    const [created] = await db.insert(transportJourneys).values(journey).returning();
    return created;
  }

  async updateTransportJourney(id: string, journey: Partial<InsertTransportJourney>): Promise<TransportJourney | undefined> {
    const [updated] = await db
      .update(transportJourneys)
      .set({ ...journey, updatedAt: new Date() })
      .where(eq(transportJourneys.id, id))
      .returning();
    return updated;
  }

  async deleteTransportJourney(id: string): Promise<void> {
    await db.delete(transportJourneys).where(eq(transportJourneys.id, id));
  }

  // Transport Maintenance operations
  async getTransportMaintenance(filters?: {
    vehicleId?: string;
    maintenanceType?: string;
    status?: string;
    upcoming?: boolean;
  }): Promise<TransportMaintenanceWithRelations[]> {
    let conditions = [];
    
    if (filters?.vehicleId) {
      conditions.push(eq(transportMaintenance.vehicleId, filters.vehicleId));
    }
    if (filters?.maintenanceType) {
      conditions.push(eq(transportMaintenance.maintenanceType, filters.maintenanceType));
    }
    if (filters?.status) {
      conditions.push(eq(transportMaintenance.status, filters.status));
    }
    if (filters?.upcoming) {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      conditions.push(lte(transportMaintenance.scheduledDate, thirtyDaysFromNow));
      conditions.push(eq(transportMaintenance.status, 'scheduled'));
    }

    const records = await db
      .select()
      .from(transportMaintenance)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(transportMaintenance.scheduledDate);

    // Get related vehicles
    const recordsWithRelations: TransportMaintenanceWithRelations[] = [];
    for (const record of records) {
      const vehicle = await this.getTransportVehicle(record.vehicleId);
      recordsWithRelations.push({ ...record, vehicle });
    }

    return recordsWithRelations;
  }

  async getTransportMaintenanceRecord(id: string): Promise<TransportMaintenanceWithRelations | undefined> {
    const [record] = await db.select().from(transportMaintenance).where(eq(transportMaintenance.id, id));
    if (!record) return undefined;
    
    const vehicle = await this.getTransportVehicle(record.vehicleId);
    return { ...record, vehicle };
  }

  async createTransportMaintenance(record: InsertTransportMaintenance): Promise<TransportMaintenance> {
    const [created] = await db.insert(transportMaintenance).values(record).returning();
    return created;
  }

  async updateTransportMaintenance(id: string, record: Partial<InsertTransportMaintenance>): Promise<TransportMaintenance | undefined> {
    const [updated] = await db
      .update(transportMaintenance)
      .set({ ...record, updatedAt: new Date() })
      .where(eq(transportMaintenance.id, id))
      .returning();
    return updated;
  }

  async deleteTransportMaintenance(id: string): Promise<void> {
    await db.delete(transportMaintenance).where(eq(transportMaintenance.id, id));
  }

  // Transport Schedule - get all journeys and maintenance for a date range
  async getTransportSchedule(startDate: Date, endDate: Date): Promise<{
    journeys: TransportJourneyWithRelations[];
    maintenance: TransportMaintenanceWithRelations[];
  }> {
    // Get journeys in range
    const journeys = await db
      .select()
      .from(transportJourneys)
      .where(and(
        gte(transportJourneys.date, startDate),
        lte(transportJourneys.date, endDate)
      ))
      .orderBy(transportJourneys.date);

    const journeysWithRelations: TransportJourneyWithRelations[] = [];
    for (const journey of journeys) {
      const vehicle = journey.vehicleId ? await this.getTransportVehicle(journey.vehicleId) : null;
      const driver = journey.driverId ? await this.getTransportDriver(journey.driverId) : null;
      const company = journey.companyId ? await this.getCompany(journey.companyId) : null;
      journeysWithRelations.push({ ...journey, vehicle, driver, company });
    }

    // Get maintenance in range
    const maintenanceRecords = await db
      .select()
      .from(transportMaintenance)
      .where(and(
        gte(transportMaintenance.scheduledDate, startDate),
        lte(transportMaintenance.scheduledDate, endDate)
      ))
      .orderBy(transportMaintenance.scheduledDate);

    const maintenanceWithRelations: TransportMaintenanceWithRelations[] = [];
    for (const record of maintenanceRecords) {
      const vehicle = await this.getTransportVehicle(record.vehicleId);
      maintenanceWithRelations.push({ ...record, vehicle });
    }

    return {
      journeys: journeysWithRelations,
      maintenance: maintenanceWithRelations,
    };
  }

  // Transport Stats for dashboard
  async getTransportStats(): Promise<{
    totalVehicles: number;
    availableVehicles: number;
    totalDrivers: number;
    availableDrivers: number;
    todayJourneys: number;
    weekJourneys: number;
    upcomingMaintenance: number;
    overdueMaintenance: number;
  }> {
    const vehicles = await this.getTransportVehicles();
    const drivers = await this.getTransportDrivers();
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const weekFromNow = new Date(today);
    weekFromNow.setDate(weekFromNow.getDate() + 7);

    // Today's journeys
    const todayJourneys = await db
      .select()
      .from(transportJourneys)
      .where(and(
        gte(transportJourneys.date, today),
        lte(transportJourneys.date, tomorrow)
      ));

    // This week's journeys
    const weekJourneys = await db
      .select()
      .from(transportJourneys)
      .where(and(
        gte(transportJourneys.date, today),
        lte(transportJourneys.date, weekFromNow)
      ));

    // Upcoming maintenance (next 30 days)
    const thirtyDaysFromNow = new Date(today);
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    
    const upcomingMaintenance = await db
      .select()
      .from(transportMaintenance)
      .where(and(
        gte(transportMaintenance.scheduledDate, today),
        lte(transportMaintenance.scheduledDate, thirtyDaysFromNow),
        eq(transportMaintenance.status, 'scheduled')
      ));

    // Overdue maintenance
    const overdueMaintenance = await db
      .select()
      .from(transportMaintenance)
      .where(and(
        lte(transportMaintenance.scheduledDate, today),
        eq(transportMaintenance.status, 'scheduled')
      ));

    return {
      totalVehicles: vehicles.length,
      availableVehicles: vehicles.filter(v => v.status === 'available' && v.isActive).length,
      totalDrivers: drivers.length,
      availableDrivers: drivers.filter(d => d.status === 'available' && d.isActive).length,
      todayJourneys: todayJourneys.length,
      weekJourneys: weekJourneys.length,
      upcomingMaintenance: upcomingMaintenance.length,
      overdueMaintenance: overdueMaintenance.length,
    };
  }

  // ============================================
  // HR MODULE - TRAINING MATRIX
  // ============================================

  // Training Categories
  async getTrainingCategories(): Promise<TrainingCategoryWithCourses[]> {
    const categories = await db
      .select()
      .from(trainingCategories)
      .orderBy(trainingCategories.displayOrder, trainingCategories.name);
    
    const result: TrainingCategoryWithCourses[] = [];
    for (const category of categories) {
      const courses = await db
        .select()
        .from(trainingCourses)
        .where(eq(trainingCourses.categoryId, category.id))
        .orderBy(trainingCourses.displayOrder, trainingCourses.name);
      result.push({ ...category, courses });
    }
    return result;
  }

  async createTrainingCategory(data: InsertTrainingCategory): Promise<TrainingCategory> {
    const [category] = await db.insert(trainingCategories).values(data).returning();
    return category;
  }

  // Training Courses
  async getTrainingCourses(categoryId?: string): Promise<TrainingCourse[]> {
    if (categoryId) {
      return db
        .select()
        .from(trainingCourses)
        .where(eq(trainingCourses.categoryId, categoryId))
        .orderBy(trainingCourses.displayOrder, trainingCourses.name);
    }
    return db
      .select()
      .from(trainingCourses)
      .orderBy(trainingCourses.displayOrder, trainingCourses.name);
  }

  async createTrainingCourse(data: InsertTrainingCourse): Promise<TrainingCourse> {
    const [course] = await db.insert(trainingCourses).values(data).returning();
    return course;
  }

  // HR Employees
  async getHrEmployees(activeOnly?: boolean): Promise<HrEmployee[]> {
    if (activeOnly !== undefined) {
      return db
        .select()
        .from(hrEmployees)
        .where(eq(hrEmployees.isActive, activeOnly))
        .orderBy(hrEmployees.fullName);
    }
    return db.select().from(hrEmployees).orderBy(hrEmployees.fullName);
  }

  async createHrEmployee(data: InsertHrEmployee): Promise<HrEmployee> {
    const [employee] = await db.insert(hrEmployees).values(data).returning();
    return employee;
  }

  async updateHrEmployee(id: string, data: Partial<InsertHrEmployee>): Promise<HrEmployee | null> {
    const [employee] = await db
      .update(hrEmployees)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(hrEmployees.id, id))
      .returning();
    return employee || null;
  }

  // Training Records
  async getTrainingRecords(filters?: { employeeId?: string; courseId?: string }): Promise<EmployeeTrainingRecord[]> {
    let query = db.select().from(employeeTrainingRecords);
    
    if (filters?.employeeId && filters?.courseId) {
      query = query.where(and(
        eq(employeeTrainingRecords.employeeId, filters.employeeId),
        eq(employeeTrainingRecords.courseId, filters.courseId)
      )) as any;
    } else if (filters?.employeeId) {
      query = query.where(eq(employeeTrainingRecords.employeeId, filters.employeeId)) as any;
    } else if (filters?.courseId) {
      query = query.where(eq(employeeTrainingRecords.courseId, filters.courseId)) as any;
    }
    
    return query;
  }

  async upsertTrainingRecord(data: InsertEmployeeTrainingRecord): Promise<EmployeeTrainingRecord> {
    // Check if record exists
    const existing = await db
      .select()
      .from(employeeTrainingRecords)
      .where(and(
        eq(employeeTrainingRecords.employeeId, data.employeeId),
        eq(employeeTrainingRecords.courseId, data.courseId)
      ))
      .limit(1);
    
    if (existing.length > 0) {
      const [updated] = await db
        .update(employeeTrainingRecords)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(employeeTrainingRecords.id, existing[0].id))
        .returning();
      return updated;
    }
    
    const [record] = await db.insert(employeeTrainingRecords).values(data).returning();
    return record;
  }

  async updateTrainingRecord(id: string, data: Partial<InsertEmployeeTrainingRecord>): Promise<EmployeeTrainingRecord | null> {
    const [record] = await db
      .update(employeeTrainingRecords)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(employeeTrainingRecords.id, id))
      .returning();
    return record || null;
  }

  // Update a specific cell in the training matrix
  async updateTrainingCell(params: {
    employeeId: string;
    courseId: string;
    field: 'trainingDoc' | 'ssow' | 'riskAssessment';
    status: string;
    date: Date | null;
    updatedById?: string;
  }): Promise<EmployeeTrainingRecord> {
    const { employeeId, courseId, field, status, date, updatedById } = params;
    
    // Check if record exists
    const existing = await db
      .select()
      .from(employeeTrainingRecords)
      .where(and(
        eq(employeeTrainingRecords.employeeId, employeeId),
        eq(employeeTrainingRecords.courseId, courseId)
      ))
      .limit(1);
    
    // Build update data based on field
    const updateData: Partial<InsertEmployeeTrainingRecord> = {
      updatedById,
    };
    
    if (field === 'trainingDoc') {
      updateData.trainingDocStatus = status;
      updateData.trainingDocDate = date;
    } else if (field === 'ssow') {
      updateData.ssowStatus = status;
      updateData.ssowDate = date;
    } else if (field === 'riskAssessment') {
      updateData.riskAssessmentStatus = status;
      updateData.riskAssessmentDate = date;
    }
    
    if (existing.length > 0) {
      const [updated] = await db
        .update(employeeTrainingRecords)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(employeeTrainingRecords.id, existing[0].id))
        .returning();
      return updated;
    }
    
    // Create new record with default values for other fields
    const [record] = await db.insert(employeeTrainingRecords).values({
      employeeId,
      courseId,
      trainingDocStatus: field === 'trainingDoc' ? status : 'not_required',
      trainingDocDate: field === 'trainingDoc' ? date : null,
      ssowStatus: field === 'ssow' ? status : 'not_required',
      ssowDate: field === 'ssow' ? date : null,
      riskAssessmentStatus: field === 'riskAssessment' ? status : 'not_required',
      riskAssessmentDate: field === 'riskAssessment' ? date : null,
      updatedById,
    }).returning();
    
    return record;
  }

  // Get the full training matrix (employees with all training records)
  async getTrainingMatrix(): Promise<{
    categories: TrainingCategoryWithCourses[];
    employees: HrEmployeeWithTraining[];
  }> {
    const categories = await this.getTrainingCategories();
    const employees = await db.select().from(hrEmployees).orderBy(hrEmployees.fullName);
    
    const employeesWithTraining: HrEmployeeWithTraining[] = [];
    for (const employee of employees) {
      const records = await db
        .select()
        .from(employeeTrainingRecords)
        .where(eq(employeeTrainingRecords.employeeId, employee.id));
      employeesWithTraining.push({ ...employee, trainingRecords: records });
    }
    
    return {
      categories,
      employees: employeesWithTraining,
    };
  }

  // ============================================
  // COSTING PORTAL OPERATIONS
  // ============================================

  // Costing Portal - Products operations
  async getAllCostingProducts(params?: { category?: string; activeOnly?: boolean }): Promise<CostingProduct[]> {
    const conditions = [];
    if (params?.category) {
      conditions.push(eq(costingProducts.category, params.category));
    }
    if (params?.activeOnly !== false) {
      conditions.push(eq(costingProducts.isActive, true));
    }
    
    if (conditions.length > 0) {
      return await db.select().from(costingProducts).where(and(...conditions)).orderBy(costingProducts.name);
    }
    return await db.select().from(costingProducts).orderBy(costingProducts.name);
  }

  async getCostingProduct(id: string): Promise<CostingProduct | undefined> {
    const [product] = await db.select().from(costingProducts).where(eq(costingProducts.id, id));
    return product;
  }

  async getCostingProductBySku(sku: string): Promise<CostingProduct | undefined> {
    const [product] = await db.select().from(costingProducts).where(eq(costingProducts.sku, sku));
    return product;
  }

  async createCostingProduct(product: InsertCostingProduct): Promise<CostingProduct> {
    const [created] = await db.insert(costingProducts).values(product).returning();
    return created;
  }

  async updateCostingProduct(id: string, product: Partial<InsertCostingProduct>): Promise<CostingProduct> {
    const [updated] = await db
      .update(costingProducts)
      .set({ ...product, updatedAt: new Date() })
      .where(eq(costingProducts.id, id))
      .returning();
    return updated;
  }

  async deleteCostingProduct(id: string): Promise<void> {
    await db.delete(costingProducts).where(eq(costingProducts.id, id));
  }

  // Costing Portal - Cost History operations
  async getCostingCostHistory(productId: string): Promise<CostingCostHistoryWithRelations[]> {
    const history = await db
      .select()
      .from(costingCostHistory)
      .where(eq(costingCostHistory.productId, productId))
      .orderBy(desc(costingCostHistory.dateEffective));
    
    const result: CostingCostHistoryWithRelations[] = [];
    for (const h of history) {
      const product = await this.getCostingProduct(h.productId);
      const uploadedBy = h.uploadedById ? await this.getUser(h.uploadedById) : null;
      result.push({ ...h, product, uploadedBy });
    }
    return result;
  }

  async getLatestCostForProduct(productId: string): Promise<CostingCostHistory | undefined> {
    const [latest] = await db
      .select()
      .from(costingCostHistory)
      .where(eq(costingCostHistory.productId, productId))
      .orderBy(desc(costingCostHistory.dateEffective))
      .limit(1);
    return latest;
  }

  async createCostingCostHistory(history: InsertCostingCostHistory): Promise<CostingCostHistory> {
    const [created] = await db.insert(costingCostHistory).values(history).returning();
    
    // Also update the product's current cost
    await db
      .update(costingProducts)
      .set({ 
        currentCostPence: history.totalCostPence,
        baseCostComponentsPence: history.costStackPence,
        updatedAt: new Date() 
      })
      .where(eq(costingProducts.id, history.productId));
    
    return created;
  }

  async getRecentCostUpdates(limit: number = 10): Promise<CostingCostHistoryWithRelations[]> {
    const history = await db
      .select()
      .from(costingCostHistory)
      .orderBy(desc(costingCostHistory.createdAt))
      .limit(limit);
    
    const result: CostingCostHistoryWithRelations[] = [];
    for (const h of history) {
      const product = await this.getCostingProduct(h.productId);
      const uploadedBy = h.uploadedById ? await this.getUser(h.uploadedById) : null;
      result.push({ ...h, product, uploadedBy });
    }
    return result;
  }

  // Costing Portal - Customer Pricing operations
  async getAllCustomerPricing(params?: { companyId?: string; productId?: string; status?: string; activeOnly?: boolean }): Promise<CostingCustomerPricingWithRelations[]> {
    const conditions = [];
    if (params?.companyId) {
      conditions.push(eq(costingCustomerPricing.companyId, params.companyId));
    }
    if (params?.productId) {
      conditions.push(eq(costingCustomerPricing.productId, params.productId));
    }
    if (params?.status) {
      conditions.push(eq(costingCustomerPricing.status, params.status));
    }
    if (params?.activeOnly !== false) {
      conditions.push(eq(costingCustomerPricing.isActive, true));
    }

    let pricing;
    if (conditions.length > 0) {
      pricing = await db.select().from(costingCustomerPricing).where(and(...conditions)).orderBy(desc(costingCustomerPricing.createdAt));
    } else {
      pricing = await db.select().from(costingCustomerPricing).orderBy(desc(costingCustomerPricing.createdAt));
    }

    const result: CostingCustomerPricingWithRelations[] = [];
    for (const p of pricing) {
      const company = await this.getCompany(p.companyId);
      const product = await this.getCostingProduct(p.productId);
      const createdBy = p.createdById ? await this.getUser(p.createdById) : null;
      result.push({ ...p, company, product, createdBy });
    }
    return result;
  }

  async getCustomerPricing(id: string): Promise<CostingCustomerPricingWithRelations | undefined> {
    const [pricing] = await db.select().from(costingCustomerPricing).where(eq(costingCustomerPricing.id, id));
    if (!pricing) return undefined;
    
    const company = await this.getCompany(pricing.companyId);
    const product = await this.getCostingProduct(pricing.productId);
    const createdBy = pricing.createdById ? await this.getUser(pricing.createdById) : null;
    return { ...pricing, company, product, createdBy };
  }

  async createCustomerPricing(pricing: InsertCostingCustomerPricing): Promise<CostingCustomerPricing> {
    const [created] = await db.insert(costingCustomerPricing).values(pricing).returning();
    return created;
  }

  async updateCustomerPricing(id: string, pricing: Partial<InsertCostingCustomerPricing>): Promise<CostingCustomerPricing> {
    const [updated] = await db
      .update(costingCustomerPricing)
      .set({ ...pricing, updatedAt: new Date() })
      .where(eq(costingCustomerPricing.id, id))
      .returning();
    return updated;
  }

  async deleteCustomerPricing(id: string): Promise<void> {
    await db.delete(costingCustomerPricing).where(eq(costingCustomerPricing.id, id));
  }

  // Costing Portal - Margin Alerts
  async getPricingAlerts(): Promise<CostingCustomerPricingWithRelations[]> {
    const alerts = await db
      .select()
      .from(costingCustomerPricing)
      .where(and(
        eq(costingCustomerPricing.isActive, true),
        sql`${costingCustomerPricing.status} != 'ok'`
      ))
      .orderBy(costingCustomerPricing.status, desc(costingCustomerPricing.marginDriftPercent));
    
    const result: CostingCustomerPricingWithRelations[] = [];
    for (const p of alerts) {
      const company = await this.getCompany(p.companyId);
      const product = await this.getCostingProduct(p.productId);
      const createdBy = p.createdById ? await this.getUser(p.createdById) : null;
      result.push({ ...p, company, product, createdBy });
    }
    return result;
  }

  async recalculateAllMargins(): Promise<{ updated: number; alerts: number }> {
    const allPricing = await db
      .select()
      .from(costingCustomerPricing)
      .where(eq(costingCustomerPricing.isActive, true));
    
    let updated = 0;
    let alerts = 0;
    
    for (const pricing of allPricing) {
      const product = await this.getCostingProduct(pricing.productId);
      if (!product) continue;
      
      const currentCost = product.currentCostPence;
      const quotedPrice = pricing.quotedPricePence;
      
      // Calculate current margin: (price - cost) / price * 100
      const currentMargin = quotedPrice > 0 ? ((quotedPrice - currentCost) / quotedPrice) * 100 : 0;
      
      // Calculate margin drift
      const marginDrift = currentMargin - pricing.quotedMarginPercent;
      
      // Determine status
      let status: string = "ok";
      const targetMargin = pricing.targetMarginPercent;
      if (currentMargin <= 30) {
        status = "hard_alert";
        alerts++;
      } else if (currentMargin < targetMargin) {
        status = "soft_alert";
        alerts++;
      }
      
      // Calculate recommended price to restore target margin
      // required_price = current_cost / (1 - target_margin)
      const recommendedPrice = Math.round(currentCost / (1 - targetMargin / 100));
      
      await db
        .update(costingCustomerPricing)
        .set({
          currentMarginPercent: currentMargin,
          currentCostPence: currentCost,
          marginDriftPercent: marginDrift,
          recommendedPricePence: recommendedPrice,
          status,
          lastRecalcAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(costingCustomerPricing.id, pricing.id));
      
      updated++;
    }
    
    return { updated, alerts };
  }

  async recalculateCustomerPricingMargin(pricingId: string): Promise<CostingCustomerPricing> {
    const pricing = await this.getCustomerPricing(pricingId);
    if (!pricing) throw new Error("Pricing not found");
    
    const product = await this.getCostingProduct(pricing.productId);
    if (!product) throw new Error("Product not found");
    
    const currentCost = product.currentCostPence;
    const quotedPrice = pricing.quotedPricePence;
    
    // Calculate current margin
    const currentMargin = quotedPrice > 0 ? ((quotedPrice - currentCost) / quotedPrice) * 100 : 0;
    
    // Calculate margin drift
    const marginDrift = currentMargin - pricing.quotedMarginPercent;
    
    // Determine status
    let status: string = "ok";
    const targetMargin = pricing.targetMarginPercent;
    if (currentMargin <= 30) {
      status = "hard_alert";
    } else if (currentMargin < targetMargin) {
      status = "soft_alert";
    }
    
    // Calculate recommended price
    const recommendedPrice = Math.round(currentCost / (1 - targetMargin / 100));
    
    const [updated] = await db
      .update(costingCustomerPricing)
      .set({
        currentMarginPercent: currentMargin,
        currentCostPence: currentCost,
        marginDriftPercent: marginDrift,
        recommendedPricePence: recommendedPrice,
        status,
        lastRecalcAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(costingCustomerPricing.id, pricingId))
      .returning();
    
    return updated;
  }

  // Costing Portal - Dashboard Stats
  async getCostingDashboardStats(): Promise<{
    totalProducts: number;
    activeCustomerPricing: number;
    alertsCount: { soft: number; hard: number };
    avgMarginPercent: number;
    recentCostChanges: number;
    marginByCategory: Array<{ category: string; avgMargin: number; count: number }>;
    customersWithAlerts: Array<{ companyId: string; companyName: string; alertCount: number }>;
  }> {
    // Total products
    const productsResult = await db.select({ count: sql<number>`count(*)` }).from(costingProducts).where(eq(costingProducts.isActive, true));
    const totalProducts = Number(productsResult[0]?.count || 0);
    
    // Active customer pricing
    const pricingResult = await db.select({ count: sql<number>`count(*)` }).from(costingCustomerPricing).where(eq(costingCustomerPricing.isActive, true));
    const activeCustomerPricing = Number(pricingResult[0]?.count || 0);
    
    // Alert counts
    const softAlerts = await db.select({ count: sql<number>`count(*)` }).from(costingCustomerPricing).where(and(eq(costingCustomerPricing.isActive, true), eq(costingCustomerPricing.status, "soft_alert")));
    const hardAlerts = await db.select({ count: sql<number>`count(*)` }).from(costingCustomerPricing).where(and(eq(costingCustomerPricing.isActive, true), eq(costingCustomerPricing.status, "hard_alert")));
    
    // Average margin
    const avgMarginResult = await db.select({ avg: sql<number>`avg(${costingCustomerPricing.currentMarginPercent})` }).from(costingCustomerPricing).where(eq(costingCustomerPricing.isActive, true));
    const avgMarginPercent = Number(avgMarginResult[0]?.avg || 0);
    
    // Recent cost changes (last 30 days)
    const thirtyDaysAgo = sub(new Date(), { days: 30 });
    const recentChanges = await db.select({ count: sql<number>`count(*)` }).from(costingCostHistory).where(gte(costingCostHistory.createdAt, thirtyDaysAgo));
    const recentCostChanges = Number(recentChanges[0]?.count || 0);
    
    // Margin by category (join products with pricing)
    const marginByCategory: Array<{ category: string; avgMargin: number; count: number }> = [];
    const categories = await db.selectDistinct({ category: costingProducts.category }).from(costingProducts);
    for (const cat of categories) {
      if (!cat.category) continue;
      const productsInCat = await db.select({ id: costingProducts.id }).from(costingProducts).where(eq(costingProducts.category, cat.category));
      const productIds = productsInCat.map(p => p.id);
      if (productIds.length === 0) continue;
      
      let totalMargin = 0;
      let count = 0;
      for (const pid of productIds) {
        const pricings = await db.select().from(costingCustomerPricing).where(and(eq(costingCustomerPricing.productId, pid), eq(costingCustomerPricing.isActive, true)));
        for (const p of pricings) {
          if (p.currentMarginPercent !== null) {
            totalMargin += p.currentMarginPercent;
            count++;
          }
        }
      }
      if (count > 0) {
        marginByCategory.push({ category: cat.category, avgMargin: totalMargin / count, count });
      }
    }
    
    // Customers with alerts
    const customersWithAlerts: Array<{ companyId: string; companyName: string; alertCount: number }> = [];
    const alertsByCompany = await db
      .select({ 
        companyId: costingCustomerPricing.companyId, 
        count: sql<number>`count(*)` 
      })
      .from(costingCustomerPricing)
      .where(and(
        eq(costingCustomerPricing.isActive, true),
        sql`${costingCustomerPricing.status} != 'ok'`
      ))
      .groupBy(costingCustomerPricing.companyId);
    
    for (const alert of alertsByCompany) {
      const company = await this.getCompany(alert.companyId);
      if (company) {
        customersWithAlerts.push({
          companyId: alert.companyId,
          companyName: company.name,
          alertCount: Number(alert.count),
        });
      }
    }
    customersWithAlerts.sort((a, b) => b.alertCount - a.alertCount);
    
    return {
      totalProducts,
      activeCustomerPricing,
      alertsCount: { 
        soft: Number(softAlerts[0]?.count || 0), 
        hard: Number(hardAlerts[0]?.count || 0) 
      },
      avgMarginPercent,
      recentCostChanges,
      marginByCategory,
      customersWithAlerts: customersWithAlerts.slice(0, 10), // Top 10
    };
  }
}

export const storage = new DatabaseStorage();
