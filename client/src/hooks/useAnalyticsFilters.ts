import { useLocation } from "wouter";
import { useMemo } from "react";

export interface AnalyticsFilters {
  selectedYear: string;
  selectedMonth: string;
  selectedUser: string;
}

export function useAnalyticsFilters() {
  const [location, setLocation] = useLocation();
  
  // Parse search params from current location
  const searchParams = useMemo(() => {
    const search = location.split('?')[1] || '';
    return new URLSearchParams(search);
  }, [location]);
  
  const filters: AnalyticsFilters = useMemo(() => ({
    selectedYear: searchParams.get("year") || "all",
    selectedMonth: searchParams.get("month") || "all",
    selectedUser: searchParams.get("user") || "all",
  }), [searchParams]);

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
    
    const currentPath = location.split('?')[0];
    const newSearch = newParams.toString();
    setLocation(newSearch ? `${currentPath}?${newSearch}` : currentPath);
  };

  const setSelectedYear = (year: string) => updateFilters({ selectedYear: year });
  const setSelectedMonth = (month: string) => updateFilters({ selectedMonth: month });
  const setSelectedUser = (user: string) => updateFilters({ selectedUser: user });
  
  const clearFilters = () => {
    const currentPath = location.split('?')[0];
    setLocation(currentPath);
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
