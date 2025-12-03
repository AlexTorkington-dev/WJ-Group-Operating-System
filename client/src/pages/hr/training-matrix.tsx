import { useState } from "react";
import { PageHeader, PageSection } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { 
  GraduationCap, 
  Calendar as CalendarIcon, 
  Check, 
  AlertCircle, 
  Minus,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import type { 
  TrainingCategoryWithCourses, 
  HrEmployeeWithTraining, 
  TrainingCourse 
} from "@shared/schema";

type TrainingStatus = "completed" | "required" | "not_required";

interface TrainingMatrixData {
  categories: TrainingCategoryWithCourses[];
  employees: HrEmployeeWithTraining[];
}

interface CellData {
  status: TrainingStatus;
  date: Date | null;
}

function getCellData(
  employee: HrEmployeeWithTraining, 
  courseId: string, 
  field: 'trainingDoc' | 'ssow' | 'riskAssessment'
): CellData {
  const record = employee.trainingRecords?.find(r => r.courseId === courseId);
  if (!record) return { status: "not_required", date: null };
  
  const statusField = `${field}Status` as keyof typeof record;
  const dateField = `${field}Date` as keyof typeof record;
  
  const status = record[statusField] as string || "not_required";
  const date = record[dateField] as Date | null;
  
  return { 
    status: status as TrainingStatus,
    date 
  };
}

function StatusCell({ 
  data, 
  onClick,
  testId
}: { 
  data: CellData;
  onClick: () => void;
  testId: string;
}) {
  if (data.status === "completed" && data.date) {
    return (
      <button
        onClick={onClick}
        className="w-full h-8 flex items-center justify-center bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium rounded hover-elevate cursor-pointer"
        data-testid={testId}
      >
        {format(new Date(data.date), "dd/MM/yy")}
      </button>
    );
  }
  
  if (data.status === "required") {
    return (
      <button
        onClick={onClick}
        className="w-full h-8 flex items-center justify-center bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-bold rounded hover-elevate cursor-pointer"
        data-testid={testId}
      >
        R
      </button>
    );
  }
  
  return (
    <button
      onClick={onClick}
      className="w-full h-8 flex items-center justify-center bg-muted/30 text-muted-foreground text-xs rounded hover-elevate cursor-pointer"
      data-testid={testId}
    >
      <Minus className="h-3 w-3" />
    </button>
  );
}

function EditCellDialog({
  open,
  onOpenChange,
  employeeName,
  courseName,
  fieldLabel,
  currentData,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeName: string;
  courseName: string;
  fieldLabel: string;
  currentData: CellData;
  onSave: (status: TrainingStatus, date: Date | null) => void;
}) {
  const [status, setStatus] = useState<TrainingStatus>(currentData.status);
  const [date, setDate] = useState<Date | undefined>(
    currentData.date ? new Date(currentData.date) : undefined
  );
  const [calendarOpen, setCalendarOpen] = useState(false);

  const handleSave = () => {
    onSave(status, status === "completed" ? (date || null) : null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]" data-testid="dialog-edit-cell">
        <DialogHeader>
          <DialogTitle>Edit Training Record</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              <strong>Employee:</strong> {employeeName}
            </p>
            <p className="text-sm text-muted-foreground">
              <strong>Course:</strong> {courseName}
            </p>
            <p className="text-sm text-muted-foreground">
              <strong>Field:</strong> {fieldLabel}
            </p>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Status</label>
            <Select 
              value={status} 
              onValueChange={(v) => setStatus(v as TrainingStatus)}
            >
              <SelectTrigger data-testid="select-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="required">Required (R)</SelectItem>
                <SelectItem value="not_required">Not Required</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {status === "completed" && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Completion Date</label>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                    data-testid="button-select-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => {
                      setDate(d);
                      setCalendarOpen(false);
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} data-testid="button-save-cell">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function TrainingMatrix() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editContext, setEditContext] = useState<{
    employee: HrEmployeeWithTraining;
    course: TrainingCourse;
    field: 'trainingDoc' | 'ssow' | 'riskAssessment';
    fieldLabel: string;
    data: CellData;
  } | null>(null);

  const { data: matrixData, isLoading, error, refetch } = useQuery<TrainingMatrixData>({
    queryKey: ['/api/hr/training-matrix'],
  });

  const updateCellMutation = useMutation({
    mutationFn: async (params: {
      employeeId: string;
      courseId: string;
      field: string;
      status: string;
      date: Date | null;
    }) => {
      return apiRequest('PUT', '/api/hr/training-records/cell', params);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/hr/training-matrix'] });
      toast({
        title: "Training record updated",
        description: "The training status has been saved.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating record",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCellClick = (
    employee: HrEmployeeWithTraining,
    course: TrainingCourse,
    field: 'trainingDoc' | 'ssow' | 'riskAssessment',
    fieldLabel: string
  ) => {
    const data = getCellData(employee, course.id, field);
    setEditContext({ employee, course, field, fieldLabel, data });
    setEditDialogOpen(true);
  };

  const handleSaveCell = (status: TrainingStatus, date: Date | null) => {
    if (!editContext) return;
    
    updateCellMutation.mutate({
      employeeId: editContext.employee.id,
      courseId: editContext.course.id,
      field: editContext.field,
      status,
      date,
    });
  };

  const categories = matrixData?.categories || [];
  const employees = matrixData?.employees || [];

  const filteredEmployees = employees.filter(emp => 
    emp.fullName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCategories = selectedCategory === "all" 
    ? categories 
    : categories.filter(cat => cat.id === selectedCategory);

  const allCourses = filteredCategories.flatMap(cat => cat.courses || []);

  const stats = {
    totalEmployees: employees.length,
    totalCourses: categories.reduce((acc, cat) => acc + (cat.courses?.length || 0), 0),
    trainingDue: employees.reduce((acc, emp) => {
      const required = emp.trainingRecords?.filter(r => 
        r.trainingDocStatus === 'required' || 
        r.ssowStatus === 'required' || 
        r.riskAssessmentStatus === 'required'
      ).length || 0;
      return acc + required;
    }, 0),
    completedRecords: employees.reduce((acc, emp) => {
      const completed = emp.trainingRecords?.filter(r => 
        r.trainingDocStatus === 'completed' || 
        r.ssowStatus === 'completed' || 
        r.riskAssessmentStatus === 'completed'
      ).length || 0;
      return acc + completed;
    }, 0),
  };

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Training Matrix"
          description="Employee training records and certifications"
          icon={<GraduationCap className="h-5 w-5 text-primary" />}
          testId="training-matrix-header"
        />
        <Card className="p-8">
          <div className="flex flex-col items-center justify-center text-center">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h3 className="text-lg font-medium mb-1">Error Loading Training Matrix</h3>
            <p className="text-muted-foreground">{(error as Error).message}</p>
            <Button onClick={() => refetch()} className="mt-4">
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="training-matrix-page">
      <PageHeader
        title="Training Matrix"
        description="Employee training records and certifications"
        icon={<GraduationCap className="h-5 w-5 text-primary" />}
        testId="training-matrix-header"
      />

      <PageSection title="Summary">
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-4" data-testid="training-stats">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                <span className="text-sm text-muted-foreground">Employees</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.totalEmployees}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-purple-500"></div>
                <span className="text-sm text-muted-foreground">Courses</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.totalCourses}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-amber-500"></div>
                <span className="text-sm text-muted-foreground">Training Due</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.trainingDue}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span className="text-sm text-muted-foreground">Completed</span>
              </div>
              <p className="text-2xl font-bold mt-1">{stats.completedRecords}</p>
            </CardContent>
          </Card>
        </div>
      </PageSection>

      <PageSection title="Training Matrix">
        <Card>
          <CardHeader className="border-b pb-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Employee Training Records
              </CardTitle>
              <div className="flex flex-wrap gap-2 items-center">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search employees..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 w-48"
                    data-testid="input-search-employees"
                  />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-48" data-testid="select-category">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" size="icon" onClick={() => refetch()}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-max" data-testid="table-training-matrix">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="sticky left-0 z-10 bg-muted/70 px-3 py-2 text-left text-sm font-medium border-r min-w-[150px]">
                        Employee
                      </th>
                      {filteredCategories.map(category => (
                        category.courses?.map(course => (
                          <th 
                            key={course.id} 
                            colSpan={3}
                            className="px-1 py-2 text-center text-xs font-medium border-r border-b bg-muted/40"
                          >
                            <div className="flex flex-col items-center">
                              <Badge variant="secondary" className="text-xs mb-1">
                                {category.name}
                              </Badge>
                              <span className="font-semibold">{course.name}</span>
                            </div>
                          </th>
                        ))
                      ))}
                    </tr>
                    <tr className="border-b bg-muted/20">
                      <th className="sticky left-0 z-10 bg-muted/60 px-3 py-1 text-left text-xs font-normal text-muted-foreground border-r">
                        Name
                      </th>
                      {allCourses.map(course => (
                        <>
                          <th key={`${course.id}-td`} className="px-1 py-1 text-center text-[10px] font-normal text-muted-foreground w-16">TD</th>
                          <th key={`${course.id}-ssow`} className="px-1 py-1 text-center text-[10px] font-normal text-muted-foreground w-16">SSoW</th>
                          <th key={`${course.id}-ra`} className="px-1 py-1 text-center text-[10px] font-normal text-muted-foreground border-r w-16">RA</th>
                        </>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEmployees.length === 0 ? (
                      <tr>
                        <td colSpan={1 + allCourses.length * 3} className="px-4 py-8 text-center text-muted-foreground">
                          {searchTerm ? "No employees match your search" : "No employees found. Please add employees to the training matrix."}
                        </td>
                      </tr>
                    ) : (
                      filteredEmployees.map((employee, idx) => (
                        <tr 
                          key={employee.id} 
                          className={`border-b hover:bg-muted/20 ${idx % 2 === 0 ? 'bg-white dark:bg-background' : 'bg-muted/10'}`}
                          data-testid={`row-employee-${employee.id}`}
                        >
                          <td className="sticky left-0 z-10 bg-inherit px-3 py-2 text-sm font-medium border-r min-w-[150px]">
                            <div className="flex items-center gap-2">
                              <div className="h-7 w-7 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-600 text-xs font-bold">
                                {employee.fullName.split(' ').map(n => n[0]).join('').slice(0,2)}
                              </div>
                              <span className="truncate">{employee.fullName}</span>
                            </div>
                          </td>
                          {allCourses.map(course => (
                            <>
                              <td key={`${employee.id}-${course.id}-td`} className="px-1 py-1 w-16">
                                <StatusCell 
                                  data={getCellData(employee, course.id, 'trainingDoc')}
                                  onClick={() => handleCellClick(employee, course, 'trainingDoc', 'Training Doc')}
                                  testId={`cell-${employee.id}-${course.id}-td`}
                                />
                              </td>
                              <td key={`${employee.id}-${course.id}-ssow`} className="px-1 py-1 w-16">
                                <StatusCell 
                                  data={getCellData(employee, course.id, 'ssow')}
                                  onClick={() => handleCellClick(employee, course, 'ssow', 'SSoW')}
                                  testId={`cell-${employee.id}-${course.id}-ssow`}
                                />
                              </td>
                              <td key={`${employee.id}-${course.id}-ra`} className="px-1 py-1 border-r w-16">
                                <StatusCell 
                                  data={getCellData(employee, course.id, 'riskAssessment')}
                                  onClick={() => handleCellClick(employee, course, 'riskAssessment', 'Risk Assessment')}
                                  testId={`cell-${employee.id}-${course.id}-ra`}
                                />
                              </td>
                            </>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </PageSection>

      <PageSection title="Legend">
        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-2">
                <div className="h-6 w-16 flex items-center justify-center bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium rounded">
                  01/01/25
                </div>
                <span className="text-sm text-muted-foreground">Completed (with date)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-6 w-16 flex items-center justify-center bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-bold rounded">
                  R
                </div>
                <span className="text-sm text-muted-foreground">Required (not completed)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-6 w-16 flex items-center justify-center bg-muted/30 text-muted-foreground text-xs rounded">
                  <Minus className="h-3 w-3" />
                </div>
                <span className="text-sm text-muted-foreground">Not Required</span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                <strong>TD</strong> = Training Doc | <strong>SSoW</strong> = Safe System of Work | <strong>RA</strong> = Risk Assessment
              </p>
            </div>
          </CardContent>
        </Card>
      </PageSection>

      {editContext && (
        <EditCellDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          employeeName={editContext.employee.fullName}
          courseName={editContext.course.name}
          fieldLabel={editContext.fieldLabel}
          currentData={editContext.data}
          onSave={handleSaveCell}
        />
      )}
    </div>
  );
}
