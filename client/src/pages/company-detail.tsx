import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Building2, Mail, Phone, MapPin, Globe, Users, Briefcase, Calendar, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import type { Company, Contact, Deal, Activity, CompanyFile } from "@shared/schema";
import { DivisionBadge } from "@/components/division-badge";

interface CompanyDetails {
  company: Company;
  contacts: Contact[];
  deals: Deal[];
  activities: Activity[];
  files: CompanyFile[];
}

export default function CompanyDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  const { data: details, isLoading } = useQuery<CompanyDetails>({
    queryKey: ["/api/companies", id, "details"],
    queryFn: async () => {
      const response = await fetch(`/api/companies/${id}/details`);
      if (!response.ok) {
        throw new Error("Failed to fetch company details");
      }
      return response.json();
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!details) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="text-muted-foreground">Company not found</p>
        <Button className="mt-4" onClick={() => setLocation("/companies")}>
          Back to Companies
        </Button>
      </div>
    );
  }

  const { company, contacts, deals, activities, files } = details;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation("/companies")}
          data-testid="button-back"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold" data-testid="heading-company-name">
            {company.name}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {company.industry || "No industry specified"}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-4">
          <CardTitle className="text-lg font-medium">Company Information</CardTitle>
          {company.division && <DivisionBadge division={company.division} />}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {company.phone && (
              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Phone</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-company-phone">
                    {company.phone}
                  </p>
                </div>
              </div>
            )}
            {company.address && (
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Address</p>
                  <p className="text-sm text-muted-foreground" data-testid="text-company-address">
                    {company.address}
                  </p>
                </div>
              </div>
            )}
            {company.website && (
              <div className="flex items-start gap-3">
                <Globe className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Website</p>
                  <a
                    href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                    data-testid="link-company-website"
                  >
                    {company.website}
                  </a>
                </div>
              </div>
            )}
          </div>
          {company.notes && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm font-medium mb-2">Notes</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid="text-company-notes">
                {company.notes}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="contacts" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="contacts" data-testid="tab-contacts">
            <Users className="h-4 w-4 mr-2" />
            Contacts ({contacts.length})
          </TabsTrigger>
          <TabsTrigger value="deals" data-testid="tab-deals">
            <Briefcase className="h-4 w-4 mr-2" />
            Deals ({deals.length})
          </TabsTrigger>
          <TabsTrigger value="activities" data-testid="tab-activities">
            <Calendar className="h-4 w-4 mr-2" />
            Activities ({activities.length})
          </TabsTrigger>
          <TabsTrigger value="files" data-testid="tab-files">
            <FileText className="h-4 w-4 mr-2" />
            Files ({files.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="space-y-4 mt-6">
          {contacts.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No contacts found for this company</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {contacts.map((contact: Contact) => (
                <Card key={contact.id} data-testid={`card-contact-${contact.id}`}>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {contact.firstName} {contact.lastName}
                    </CardTitle>
                    {contact.position && (
                      <p className="text-sm text-muted-foreground">{contact.position}</p>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {contact.email && (
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <a href={`mailto:${contact.email}`} className="text-primary hover:underline" data-testid={`link-contact-email-${contact.id}`}>
                          {contact.email}
                        </a>
                      </div>
                    )}
                    {contact.phone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span data-testid={`text-contact-phone-${contact.id}`}>{contact.phone}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="deals" className="space-y-4 mt-6">
          {deals.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No deals found for this company</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {deals.map((deal: Deal) => (
                <Card key={deal.id} data-testid={`card-deal-${deal.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between gap-1 space-y-0 pb-4">
                    <div className="flex-1">
                      <CardTitle className="text-base">{deal.title}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {deal.expectedCloseDate && `Expected close: ${format(new Date(deal.expectedCloseDate), "PPP")}`}
                      </p>
                    </div>
                    <Badge variant="outline">{deal.stage}</Badge>
                  </CardHeader>
                  <CardContent>
                    <p className="text-lg font-semibold" data-testid={`text-deal-value-${deal.id}`}>
                      £{(deal.value / 100).toLocaleString("en-GB", { minimumFractionDigits: 2 })}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="activities" className="space-y-4 mt-6">
          {activities.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No activities found for this company</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {activities.map((activity: Activity) => (
                <Card key={activity.id} data-testid={`card-activity-${activity.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between gap-1 space-y-0 pb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{activity.type}</Badge>
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(activity.activityDate), "PPP")}
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  {activity.description && (
                    <CardContent>
                      <p className="text-sm whitespace-pre-wrap">{activity.description}</p>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="files" className="space-y-4 mt-6">
          {files.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No files found for this company</p>
                <Button className="mt-4" data-testid="button-upload-file">
                  <FileText className="mr-2 h-4 w-4" />
                  Upload File
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {files.map((file: CompanyFile) => (
                <Card key={file.id} data-testid={`card-file-${file.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between gap-1 space-y-0 pb-2">
                    <div className="flex-1">
                      <CardTitle className="text-base">{file.fileName}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        Uploaded {file.createdAt && format(new Date(file.createdAt), "PPP")}
                      </p>
                    </div>
                    <Badge variant="secondary">
                      {(file.fileSize / 1024).toFixed(1)} KB
                    </Badge>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{file.fileType}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" data-testid={`button-download-${file.id}`}>
                        Download
                      </Button>
                      <Button size="sm" variant="destructive" data-testid={`button-delete-${file.id}`}>
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
