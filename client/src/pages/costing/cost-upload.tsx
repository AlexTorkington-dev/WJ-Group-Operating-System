import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader, PageSection } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Upload,
  FileSpreadsheet,
  CheckCircle,
  AlertTriangle,
  Download,
  Clock,
  RefreshCw,
  Info,
  X
} from "lucide-react";
import { format } from "date-fns";
import type { CostingCostHistoryWithRelations } from "@shared/schema";

function formatCurrency(pence: number | null | undefined): string {
  if (pence === null || pence === undefined) return "£0.00";
  return `£${(pence / 100).toFixed(2)}`;
}

interface UploadResult {
  message: string;
  created: number;
  updated: number;
  totalRows: number;
  errors: string[];
  hasMoreErrors: boolean;
}

export default function CostUploadPage() {
  const { toast } = useToast();
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);

  const { data: recentHistory, isLoading } = useQuery<CostingCostHistoryWithRelations[]>({
    queryKey: ["/api/costing/cost-history/recent"],
    queryFn: async () => {
      const response = await fetch("/api/costing/cost-history/recent?limit=20", { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch recent history");
      return response.json();
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      
      const response = await fetch("/api/costing/upload-costs", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Upload failed");
      }
      
      return response.json() as Promise<UploadResult>;
    },
    onSuccess: (data) => {
      setUploadResult(data);
      toast({
        title: "Upload complete",
        description: `Created ${data.created} new products, updated ${data.updated} existing`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/costing"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type === "text/csv" || file.name.endsWith(".csv")) {
        uploadMutation.mutate(file);
      } else {
        toast({
          title: "Invalid file type",
          description: "Please upload a CSV file",
          variant: "destructive",
        });
      }
    }
  }, [uploadMutation, toast]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      uploadMutation.mutate(files[0]);
    }
    e.target.value = "";
  };

  const downloadTemplate = () => {
    const template = `sku,name,category,unit,cost,material_cost,labour_cost,transport_cost,overhead_cost,date,notes
TIMBER001,Treated Softwood 47x100mm,timber,m3,150.00,120.00,15.00,10.00,5.00,2024-01-15,Q1 pricing update
METAL001,Steel L-Bracket 50mm,metal,each,2.50,2.00,0.25,0.15,0.10,2024-01-15,Supplier price increase`;
    
    const blob = new Blob([template], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cost_upload_template.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        title="Cost Upload"
        description="Bulk upload product costs from CSV files"
      />

      <PageSection>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Upload Costs
                </CardTitle>
                <CardDescription>
                  Upload a CSV file to update product costs in bulk
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                    isDragActive 
                      ? "border-primary bg-primary/5" 
                      : "border-muted-foreground/25 hover:border-muted-foreground/50"
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  data-testid="upload-dropzone"
                >
                  {uploadMutation.isPending ? (
                    <div className="flex flex-col items-center gap-4">
                      <RefreshCw className="w-12 h-12 animate-spin text-primary" />
                      <p className="text-lg font-medium">Uploading...</p>
                      <p className="text-sm text-muted-foreground">Processing your file</p>
                    </div>
                  ) : (
                    <>
                      <FileSpreadsheet className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                      <p className="text-lg font-medium mb-2">
                        Drag and drop your CSV file here
                      </p>
                      <p className="text-sm text-muted-foreground mb-4">
                        or click to browse
                      </p>
                      <input
                        type="file"
                        accept=".csv"
                        onChange={handleFileSelect}
                        className="hidden"
                        id="file-upload"
                        data-testid="input-file"
                      />
                      <label htmlFor="file-upload">
                        <Button variant="outline" className="cursor-pointer" asChild>
                          <span>Select File</span>
                        </Button>
                      </label>
                    </>
                  )}
                </div>

                <div className="mt-6">
                  <Button 
                    variant="outline" 
                    onClick={downloadTemplate}
                    className="w-full"
                    data-testid="button-download-template"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download CSV Template
                  </Button>
                </div>
              </CardContent>
            </Card>

            {uploadResult && (
              <Alert className={uploadResult.errors.length > 0 ? "border-amber-500" : "border-green-500"}>
                {uploadResult.errors.length > 0 ? (
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                ) : (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                )}
                <AlertTitle>Upload Results</AlertTitle>
                <AlertDescription>
                  <div className="mt-2 space-y-2">
                    <div className="flex gap-4 text-sm">
                      <span><strong>{uploadResult.totalRows}</strong> rows processed</span>
                      <span><strong>{uploadResult.created}</strong> new products</span>
                      <span><strong>{uploadResult.updated}</strong> updated</span>
                    </div>
                    
                    {uploadResult.errors.length > 0 && (
                      <div className="mt-4">
                        <p className="font-medium text-amber-600 mb-2">Errors:</p>
                        <ul className="text-sm space-y-1">
                          {uploadResult.errors.map((error, i) => (
                            <li key={i} className="text-muted-foreground">{error}</li>
                          ))}
                        </ul>
                        {uploadResult.hasMoreErrors && (
                          <p className="text-sm text-muted-foreground mt-2">...and more errors</p>
                        )}
                      </div>
                    )}
                    
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setUploadResult(null)}
                      className="mt-2"
                    >
                      <X className="w-4 h-4 mr-1" /> Dismiss
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="w-5 h-5" />
                  CSV Format
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-4">
                <div>
                  <p className="font-medium mb-2">Required columns:</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li><code className="bg-muted px-1 rounded">sku</code> - Unique product SKU</li>
                    <li><code className="bg-muted px-1 rounded">cost</code> - Total cost in pounds (e.g., 15.50)</li>
                  </ul>
                </div>
                
                <div>
                  <p className="font-medium mb-2">Optional columns:</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li><code className="bg-muted px-1 rounded">name</code> - Product name (uses SKU if not provided)</li>
                    <li><code className="bg-muted px-1 rounded">category</code> - Product category</li>
                    <li><code className="bg-muted px-1 rounded">unit</code> - Unit of measure (each, m2, kg, etc.)</li>
                    <li><code className="bg-muted px-1 rounded">material_cost</code> - Material component in pounds</li>
                    <li><code className="bg-muted px-1 rounded">labour_cost</code> - Labour component in pounds</li>
                    <li><code className="bg-muted px-1 rounded">transport_cost</code> - Transport component in pounds</li>
                    <li><code className="bg-muted px-1 rounded">overhead_cost</code> - Overhead component in pounds</li>
                    <li><code className="bg-muted px-1 rounded">date</code> - Effective date (YYYY-MM-DD)</li>
                    <li><code className="bg-muted px-1 rounded">notes</code> - Notes about the change</li>
                  </ul>
                </div>

                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-muted-foreground">
                    New products are automatically created if the SKU doesn't exist.
                    All margins are recalculated after upload.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Recent Cost Updates
              </CardTitle>
              <CardDescription>
                Latest cost changes across all products
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(10)].map((_, i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : !recentHistory || recentHistory.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No recent cost updates</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {recentHistory.map((history) => (
                    <div 
                      key={history.id}
                      className="p-3 rounded-lg border"
                      data-testid={`recent-${history.id}`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium">{history.product?.name || "Unknown Product"}</span>
                        <span className="text-sm text-muted-foreground">
                          {history.dateEffective ? format(new Date(history.dateEffective), "dd MMM yyyy") : "N/A"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{history.product?.sku}</span>
                        <span className="font-medium">{formatCurrency(history.totalCostPence)}</span>
                      </div>
                      {history.changeReason && (
                        <div className="text-xs text-muted-foreground mt-2">{history.changeReason}</div>
                      )}
                      {history.uploadedBy && (
                        <div className="text-xs text-muted-foreground mt-1">
                          by {history.uploadedBy.firstName} {history.uploadedBy.lastName}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </PageSection>
    </div>
  );
}
