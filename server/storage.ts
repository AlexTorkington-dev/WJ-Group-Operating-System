import {
  users,
  companies,
  contacts,
  deals,
  dealStageHistory,
  activities,
  orders,
  qualityIssues,
  salesFunnelEntries,
  fireSalesFunnelEntries,
  companyFiles,
  type User,
  type UpsertUser,
  type Company,
  type InsertCompany,
  type Contact,
  type InsertContact,
  type Deal,
  type InsertDeal,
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
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import { sub } from "date-fns";

export interface IStorage {
  // User operations for Replit Auth
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getUsersWithDeals(): Promise<User[]>;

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

    const [companyContacts, companyDeals, companyActivities, companyFilesData] = await Promise.all([
      db.select().from(contacts).where(eq(contacts.companyId, id)).orderBy(desc(contacts.createdAt)),
      db.select().from(deals).where(eq(deals.companyId, id)).orderBy(desc(deals.createdAt)),
      db.select().from(activities).where(eq(activities.companyId, id)).orderBy(desc(activities.activityDate)),
      db.select().from(companyFiles).where(eq(companyFiles.companyId, id)).orderBy(desc(companyFiles.createdAt)),
    ]);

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

  // Activity operations
  async getAllActivities(): Promise<Activity[]> {
    return await db.select().from(activities).orderBy(desc(activities.activityDate));
  }

  async getActivity(id: string): Promise<Activity | undefined> {
    const [activity] = await db.select().from(activities).where(eq(activities.id, id));
    return activity;
  }

  async createActivity(activityData: InsertActivity): Promise<Activity> {
    const [activity] = await db.insert(activities).values(activityData).returning();
    return activity;
  }

  async updateActivity(id: string, activityData: Partial<InsertActivity>): Promise<Activity> {
    const [activity] = await db
      .update(activities)
      .set({ ...activityData, updatedAt: new Date() })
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
}

export const storage = new DatabaseStorage();
