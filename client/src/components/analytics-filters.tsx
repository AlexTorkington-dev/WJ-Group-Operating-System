import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import type { AnalyticsFilters } from "@/hooks/useAnalyticsFilters";

const MONTHS = [
  { value: "0", label: "January" },
  { value: "1", label: "February" },
  { value: "2", label: "March" },
  { value: "3", label: "April" },
  { value: "4", label: "May" },
  { value: "5", label: "June" },
  { value: "6", label: "July" },
  { value: "7", label: "August" },
  { value: "8", label: "September" },
  { value: "9", label: "October" },
  { value: "10", label: "November" },
  { value: "11", label: "December" },
];

interface AnalyticsFiltersProps {
  filters: AnalyticsFilters;
  setSelectedYear: (year: string) => void;
  setSelectedMonth: (month: string) => void;
  setSelectedUser: (user: string) => void;
  clearFilters: () => void;
  hasActiveFilters: boolean;
  availableYears: number[];
  users?: Array<{ id: string; firstName: string; lastName: string }>;
  disabled?: boolean;
}

export function AnalyticsFiltersComponent({
  filters,
  setSelectedYear,
  setSelectedMonth,
  setSelectedUser,
  clearFilters,
  hasActiveFilters,
  availableYears,
  users,
  disabled = false,
}: AnalyticsFiltersProps) {
  const sortedUsers = users?.slice().sort((a, b) => {
    const nameA = `${a.firstName} ${a.lastName}`.toLowerCase();
    const nameB = `${b.firstName} ${b.lastName}`.toLowerCase();
    return nameA.localeCompare(nameB);
  });

  return (
    <div className="mb-6 flex flex-wrap items-center gap-4">
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium">Salesperson:</label>
        <Select value={filters.selectedUser} onValueChange={setSelectedUser} disabled={disabled}>
          <SelectTrigger className="w-[200px]" data-testid="select-user">
            <SelectValue placeholder="All salespeople" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All salespeople</SelectItem>
            {sortedUsers?.map(user => (
              <SelectItem key={user.id} value={user.id}>
                {user.firstName} {user.lastName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-sm font-medium">Year:</label>
        <Select value={filters.selectedYear} onValueChange={setSelectedYear} disabled={disabled}>
          <SelectTrigger className="w-[140px]" data-testid="select-year">
            <SelectValue placeholder="All years" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All years</SelectItem>
            {availableYears.map(year => (
              <SelectItem key={year} value={year.toString()}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-sm font-medium">Month:</label>
        <Select value={filters.selectedMonth} onValueChange={setSelectedMonth} disabled={disabled}>
          <SelectTrigger className="w-[140px]" data-testid="select-month">
            <SelectValue placeholder="All months" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All months</SelectItem>
            {MONTHS.map(month => (
              <SelectItem key={month.value} value={month.value}>
                {month.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {hasActiveFilters && (
        <Button 
          variant="outline" 
          size="sm" 
          onClick={clearFilters}
          disabled={disabled}
          data-testid="button-clear-filters"
        >
          <X className="h-4 w-4 mr-1" />
          Clear Filters
        </Button>
      )}
    </div>
  );
}
