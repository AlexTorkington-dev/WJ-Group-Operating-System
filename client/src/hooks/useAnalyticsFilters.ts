import { useLocation } from "wouter";

export interface AnalyticsFilters {
  selectedYear: string;
  selectedMonth: string;
  selectedUser: string;
}

export function useAnalyticsFilters() {
  const [, setLocation] = useLocation();
  
  const params = new URLSearchParams(window.location.search);
  
  const filters: AnalyticsFilters = {
    selectedYear: params.get("year") || "all",
    selectedMonth: params.get("month") || "all",
    selectedUser: params.get("user") || "all",
  };

  const updateFilters = (newFilters: Partial<AnalyticsFilters>) => {
    const updatedFilters = { ...filters, ...newFilters };
    const newParams = new URLSearchParams();
    
    if (updatedFilters.selectedYear !== "all") {
      newParams.set("year", updatedFilters.selectedYear);
    }
    if (updatedFilters.selectedMonth !== "all") {
      newParams.set("month", updatedFilters.selectedMonth);
    }
    if (updatedFilters.selectedUser !== "all") {
      newParams.set("user", updatedFilters.selectedUser);
    }
    
    const currentPath = window.location.pathname;
    const newSearch = newParams.toString();
    setLocation(newSearch ? `${currentPath}?${newSearch}` : currentPath);
  };

  const setSelectedYear = (year: string) => updateFilters({ selectedYear: year });
  const setSelectedMonth = (month: string) => updateFilters({ selectedMonth: month });
  const setSelectedUser = (user: string) => updateFilters({ selectedUser: user });
  
  const clearFilters = () => {
    setLocation(window.location.pathname);
  };

  const hasActiveFilters = filters.selectedYear !== "all" || filters.selectedMonth !== "all" || filters.selectedUser !== "all";

  return {
    filters,
    setSelectedYear,
    setSelectedMonth,
    setSelectedUser,
    clearFilters,
    hasActiveFilters,
  };
}
