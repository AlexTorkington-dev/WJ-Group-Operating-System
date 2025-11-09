import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertCompanySchema,
  insertContactSchema,
  insertDealSchema,
  insertActivitySchema,
  insertOrderSchema,
  insertQualityIssueSchema,
  insertSalesFunnelEntrySchema,
  insertFireSalesFunnelEntrySchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User routes
  app.get('/api/users', isAuthenticated, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get('/api/users/with-deals', isAuthenticated, async (req, res) => {
    try {
      const users = await storage.getUsersWithDeals();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users with deals:", error);
      res.status(500).json({ message: "Failed to fetch users with deals" });
    }
  });

  // Company routes
  app.get('/api/companies', isAuthenticated, async (req, res) => {
    try {
      const companies = await storage.getAllCompanies();
      res.json(companies);
    } catch (error) {
      console.error("Error fetching companies:", error);
      res.status(500).json({ message: "Failed to fetch companies" });
    }
  });

  app.get('/api/companies/:id', isAuthenticated, async (req, res) => {
    try {
      const company = await storage.getCompany(req.params.id);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      console.error("Error fetching company:", error);
      res.status(500).json({ message: "Failed to fetch company" });
    }
  });

  app.post('/api/companies', isAuthenticated, async (req: any, res) => {
    try {
      const validated = insertCompanySchema.parse(req.body);
      const userId = req.user.claims.sub;
      const company = await storage.createCompany({
        ...validated,
        createdById: userId,
      });
      res.json(company);
    } catch (error: any) {
      console.error("Error creating company:", error);
      res.status(400).json({ message: error.message || "Failed to create company" });
    }
  });

  app.put('/api/companies/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertCompanySchema.partial().parse(req.body);
      const company = await storage.updateCompany(req.params.id, validated);
      res.json(company);
    } catch (error: any) {
      console.error("Error updating company:", error);
      if (error.message === "Company not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update company" });
    }
  });

  app.delete('/api/companies/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteCompany(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting company:", error);
      if (error.message === "Company not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete company" });
    }
  });

  // Contact routes
  app.get('/api/contacts', isAuthenticated, async (req, res) => {
    try {
      const contacts = await storage.getAllContacts();
      res.json(contacts);
    } catch (error) {
      console.error("Error fetching contacts:", error);
      res.status(500).json({ message: "Failed to fetch contacts" });
    }
  });

  app.get('/api/contacts/:id', isAuthenticated, async (req, res) => {
    try {
      const contact = await storage.getContact(req.params.id);
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }
      res.json(contact);
    } catch (error) {
      console.error("Error fetching contact:", error);
      res.status(500).json({ message: "Failed to fetch contact" });
    }
  });

  app.post('/api/contacts', isAuthenticated, async (req: any, res) => {
    try {
      const validated = insertContactSchema.parse(req.body);
      const userId = req.user.claims.sub;
      const contact = await storage.createContact({
        ...validated,
        createdById: userId,
      });
      res.json(contact);
    } catch (error: any) {
      console.error("Error creating contact:", error);
      res.status(400).json({ message: error.message || "Failed to create contact" });
    }
  });

  app.put('/api/contacts/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertContactSchema.partial().parse(req.body);
      const contact = await storage.updateContact(req.params.id, validated);
      res.json(contact);
    } catch (error: any) {
      console.error("Error updating contact:", error);
      if (error.message === "Contact not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update contact" });
    }
  });

  app.delete('/api/contacts/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteContact(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting contact:", error);
      if (error.message === "Contact not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete contact" });
    }
  });

  // Deal routes
  app.get('/api/deals', isAuthenticated, async (req, res) => {
    try {
      const deals = await storage.getAllDeals();
      res.json(deals);
    } catch (error) {
      console.error("Error fetching deals:", error);
      res.status(500).json({ message: "Failed to fetch deals" });
    }
  });

  app.get('/api/deals/recent', isAuthenticated, async (req, res) => {
    try {
      const deals = await storage.getRecentDeals(5);
      res.json(deals);
    } catch (error) {
      console.error("Error fetching recent deals:", error);
      res.status(500).json({ message: "Failed to fetch recent deals" });
    }
  });

  app.get('/api/deals/:id', isAuthenticated, async (req, res) => {
    try {
      const deal = await storage.getDeal(req.params.id);
      if (!deal) {
        return res.status(404).json({ message: "Deal not found" });
      }
      res.json(deal);
    } catch (error) {
      console.error("Error fetching deal:", error);
      res.status(500).json({ message: "Failed to fetch deal" });
    }
  });

  app.post('/api/deals', isAuthenticated, async (req, res) => {
    try {
      const validated = insertDealSchema.parse(req.body);
      const deal = await storage.createDeal(validated);
      res.json(deal);
    } catch (error: any) {
      console.error("Error creating deal:", error);
      res.status(400).json({ message: error.message || "Failed to create deal" });
    }
  });

  app.put('/api/deals/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertDealSchema.partial().parse(req.body);
      const deal = await storage.updateDeal(req.params.id, validated);
      res.json(deal);
    } catch (error: any) {
      console.error("Error updating deal:", error);
      if (error.message === "Deal not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update deal" });
    }
  });

  app.delete('/api/deals/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteDeal(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting deal:", error);
      if (error.message === "Deal not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete deal" });
    }
  });

  // Activity routes
  app.get('/api/activities', isAuthenticated, async (req, res) => {
    try {
      const activities = await storage.getAllActivities();
      res.json(activities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ message: "Failed to fetch activities" });
    }
  });

  app.get('/api/activities/recent', isAuthenticated, async (req, res) => {
    try {
      const activities = await storage.getRecentActivities(5);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching recent activities:", error);
      res.status(500).json({ message: "Failed to fetch recent activities" });
    }
  });

  app.get('/api/activities/:id', isAuthenticated, async (req, res) => {
    try {
      const activity = await storage.getActivity(req.params.id);
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      res.json(activity);
    } catch (error) {
      console.error("Error fetching activity:", error);
      res.status(500).json({ message: "Failed to fetch activity" });
    }
  });

  app.post('/api/activities', isAuthenticated, async (req, res) => {
    try {
      const validated = insertActivitySchema.parse(req.body);
      const activity = await storage.createActivity(validated);
      res.json(activity);
    } catch (error: any) {
      console.error("Error creating activity:", error);
      res.status(400).json({ message: error.message || "Failed to create activity" });
    }
  });

  app.put('/api/activities/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertActivitySchema.partial().parse(req.body);
      const activity = await storage.updateActivity(req.params.id, validated);
      res.json(activity);
    } catch (error: any) {
      console.error("Error updating activity:", error);
      if (error.message === "Activity not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update activity" });
    }
  });

  app.delete('/api/activities/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteActivity(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting activity:", error);
      if (error.message === "Activity not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete activity" });
    }
  });

  // Order routes (Sales Funnel)
  app.get('/api/orders', isAuthenticated, async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get('/api/orders/:id', isAuthenticated, async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.post('/api/orders', isAuthenticated, async (req, res) => {
    try {
      const validated = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(validated);
      res.json(order);
    } catch (error: any) {
      console.error("Error creating order:", error);
      res.status(400).json({ message: error.message || "Failed to create order" });
    }
  });

  app.put('/api/orders/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertOrderSchema.partial().parse(req.body);
      const order = await storage.updateOrder(req.params.id, validated);
      res.json(order);
    } catch (error: any) {
      console.error("Error updating order:", error);
      if (error.message === "Order not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update order" });
    }
  });

  app.delete('/api/orders/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteOrder(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting order:", error);
      if (error.message === "Order not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete order" });
    }
  });

  // Quality Issue routes
  app.get('/api/quality-issues', isAuthenticated, async (req, res) => {
    try {
      const issues = await storage.getAllQualityIssues();
      res.json(issues);
    } catch (error) {
      console.error("Error fetching quality issues:", error);
      res.status(500).json({ message: "Failed to fetch quality issues" });
    }
  });

  app.get('/api/quality-issues/recent', isAuthenticated, async (req, res) => {
    try {
      const issues = await storage.getRecentQualityIssues(5);
      res.json(issues);
    } catch (error) {
      console.error("Error fetching recent quality issues:", error);
      res.status(500).json({ message: "Failed to fetch recent quality issues" });
    }
  });

  app.get('/api/quality-issues/:id', isAuthenticated, async (req, res) => {
    try {
      const issue = await storage.getQualityIssue(req.params.id);
      if (!issue) {
        return res.status(404).json({ message: "Quality issue not found" });
      }
      res.json(issue);
    } catch (error) {
      console.error("Error fetching quality issue:", error);
      res.status(500).json({ message: "Failed to fetch quality issue" });
    }
  });

  app.post('/api/quality-issues', isAuthenticated, async (req, res) => {
    try {
      const validated = insertQualityIssueSchema.parse(req.body);
      const issue = await storage.createQualityIssue(validated);
      res.json(issue);
    } catch (error: any) {
      console.error("Error creating quality issue:", error);
      res.status(400).json({ message: error.message || "Failed to create quality issue" });
    }
  });

  app.put('/api/quality-issues/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertQualityIssueSchema.partial().parse(req.body);
      const issue = await storage.updateQualityIssue(req.params.id, validated);
      res.json(issue);
    } catch (error: any) {
      console.error("Error updating quality issue:", error);
      if (error.message === "Quality issue not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update quality issue" });
    }
  });

  app.delete('/api/quality-issues/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteQualityIssue(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting quality issue:", error);
      if (error.message === "Quality issue not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete quality issue" });
    }
  });

  // Sales Funnel Entry routes
  app.get('/api/sales-funnel-entries', isAuthenticated, async (req, res) => {
    try {
      const entries = await storage.getAllSalesFunnelEntries();
      res.json(entries);
    } catch (error) {
      console.error("Error fetching sales funnel entries:", error);
      res.status(500).json({ message: "Failed to fetch sales funnel entries" });
    }
  });

  app.get('/api/sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      const entry = await storage.getSalesFunnelEntry(req.params.id);
      if (!entry) {
        return res.status(404).json({ message: "Sales funnel entry not found" });
      }
      res.json(entry);
    } catch (error) {
      console.error("Error fetching sales funnel entry:", error);
      res.status(500).json({ message: "Failed to fetch sales funnel entry" });
    }
  });

  app.post('/api/sales-funnel-entries', isAuthenticated, async (req: any, res) => {
    try {
      const validated = insertSalesFunnelEntrySchema.parse(req.body);
      const userId = req.user.claims.sub;
      const entry = await storage.createSalesFunnelEntry({
        ...validated as any,
        createdById: userId,
      });
      res.json(entry);
    } catch (error: any) {
      console.error("Error creating sales funnel entry:", error);
      res.status(400).json({ message: error.message || "Failed to create sales funnel entry" });
    }
  });

  app.put('/api/sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      console.log("=== PUT /api/sales-funnel-entries/:id ===");
      console.log("Request body:", req.body);
      const validated = insertSalesFunnelEntrySchema.partial().parse(req.body);
      console.log("Validated data:", validated);
      
      // Auto-calculate marginPounds if value or marginPercent is being updated
      if ('value' in validated || 'marginPercent' in validated) {
        console.log("Recalculating marginPounds...");
        // Fetch current entry to get missing values
        const current = await storage.getSalesFunnelEntry(req.params.id);
        if (!current) {
          return res.status(404).json({ message: "Sales funnel entry not found" });
        }
        console.log("Current entry - value:", current.value, "marginPercent:", current.marginPercent, "marginPounds:", current.marginPounds);
        
        const value = validated.value !== undefined ? validated.value : current.value;
        const marginPercent = validated.marginPercent !== undefined ? validated.marginPercent : current.marginPercent;
        console.log("Calculation inputs - value:", value, "marginPercent:", marginPercent);
        
        // Recalculate marginPounds
        validated.marginPounds = Math.round(value * (marginPercent || 0) / 100);
        console.log("Recalculated marginPounds:", validated.marginPounds);
      }
      
      const entry = await storage.updateSalesFunnelEntry(req.params.id, validated);
      console.log("Updated entry returned:", entry);
      res.json(entry);
    } catch (error: any) {
      console.error("Error updating sales funnel entry:", error);
      if (error.message === "Sales funnel entry not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update sales funnel entry" });
    }
  });

  app.delete('/api/sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteSalesFunnelEntry(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting sales funnel entry:", error);
      if (error.message === "Sales funnel entry not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete sales funnel entry" });
    }
  });

  app.post('/api/sales-funnel-entries/:id/link-to-deal', isAuthenticated, async (req, res) => {
    try {
      console.log("=== Link to Deal Route Called ===");
      console.log("Entry ID:", req.params.id);
      console.log("Request body:", req.body);
      const { dealId } = req.body;
      if (!dealId) {
        console.log("ERROR: dealId is missing");
        return res.status(400).json({ message: "dealId is required" });
      }
      console.log("Calling storage.linkSalesFunnelEntryToDeal...");
      const result = await storage.linkSalesFunnelEntryToDeal(req.params.id, dealId);
      console.log("Link successful! Result:", result);
      res.json(result);
    } catch (error: any) {
      console.error("Error linking sales funnel entry to deal:", error);
      res.status(400).json({ message: error.message || "Failed to link sales funnel entry to deal" });
    }
  });

  // Fire Sales Funnel Entry routes
  app.get('/api/fire-sales-funnel-entries', isAuthenticated, async (req, res) => {
    try {
      const entries = await storage.getAllFireSalesFunnelEntries();
      res.json(entries);
    } catch (error) {
      console.error("Error fetching fire sales funnel entries:", error);
      res.status(500).json({ message: "Failed to fetch fire sales funnel entries" });
    }
  });

  app.get('/api/fire-sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      const entry = await storage.getFireSalesFunnelEntry(req.params.id);
      if (!entry) {
        return res.status(404).json({ message: "Fire sales funnel entry not found" });
      }
      res.json(entry);
    } catch (error) {
      console.error("Error fetching fire sales funnel entry:", error);
      res.status(500).json({ message: "Failed to fetch fire sales funnel entry" });
    }
  });

  app.post('/api/fire-sales-funnel-entries', isAuthenticated, async (req: any, res) => {
    try {
      const validated = insertFireSalesFunnelEntrySchema.parse(req.body);
      const userId = req.user.claims.sub;
      const entry = await storage.createFireSalesFunnelEntry({
        ...validated as any,
        createdById: userId,
      });
      res.json(entry);
    } catch (error: any) {
      console.error("Error creating fire sales funnel entry:", error);
      res.status(400).json({ message: error.message || "Failed to create fire sales funnel entry" });
    }
  });

  app.put('/api/fire-sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      const validated = insertFireSalesFunnelEntrySchema.partial().parse(req.body);
      
      // Auto-calculate marginPounds if value or marginPercent is being updated
      if ('value' in validated || 'marginPercent' in validated) {
        const current = await storage.getFireSalesFunnelEntry(req.params.id);
        if (!current) {
          return res.status(404).json({ message: "Fire sales funnel entry not found" });
        }
        
        const value = validated.value !== undefined ? validated.value : current.value;
        const marginPercent = validated.marginPercent !== undefined ? validated.marginPercent : current.marginPercent;
        validated.marginPounds = Math.round(value * (marginPercent || 0) / 100);
      }
      
      const entry = await storage.updateFireSalesFunnelEntry(req.params.id, validated);
      res.json(entry);
    } catch (error: any) {
      console.error("Error updating fire sales funnel entry:", error);
      if (error.message === "Fire sales funnel entry not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(400).json({ message: error.message || "Failed to update fire sales funnel entry" });
    }
  });

  app.delete('/api/fire-sales-funnel-entries/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteFireSalesFunnelEntry(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting fire sales funnel entry:", error);
      if (error.message === "Fire sales funnel entry not found") {
        return res.status(404).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to delete fire sales funnel entry" });
    }
  });

  app.post('/api/fire-sales-funnel-entries/:id/link-to-deal', isAuthenticated, async (req, res) => {
    try {
      const { dealId } = req.body;
      if (!dealId) {
        return res.status(400).json({ message: "dealId is required" });
      }
      const result = await storage.linkFireSalesFunnelEntryToDeal(req.params.id, dealId);
      res.json(result);
    } catch (error: any) {
      console.error("Error linking fire sales funnel entry to deal:", error);
      res.status(400).json({ message: error.message || "Failed to link fire sales funnel entry to deal" });
    }
  });

  // Dashboard stats
  app.get('/api/dashboard/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Analytics - weekly activity data
  app.get('/api/analytics', isAuthenticated, async (req, res) => {
    try {
      const userId = req.query.userId as string | undefined;
      const analytics = await storage.getAnalytics(userId || null);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
