import { useLocation } from "wouter";
import { useState, useEffect } from "react";

export interface AnalyticsFilters {
  selectedYear: string;
  selectedMonth: string;
  selectedUser: string;
}

function parseFiltersFromSearch(search: string): AnalyticsFilters {
  const params = new URLSearchParams(search);
  return {
    selectedYear: params.get("year") || "all",
    selectedMonth: params.get("month") || "all",
    selectedUser: params.get("user") || "all",
  };
}

export function useAnalyticsFilters() {
  const [, setLocation] = useLocation();
  
  // Track URL changes by storing search params in state
  const [filters, setFilters] = useState<AnalyticsFilters>(() => 
    parseFiltersFromSearch(window.location.search)
  );
  
  // Listen for popstate events (back/forward navigation)
  useEffect(() => {
    const handlePopState = () => {
      setFilters(parseFiltersFromSearch(window.location.search));
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const updateFilters = (newFilters: Partial<AnalyticsFilters>) => {
    // Read current filters from window.location to ensure we have the latest state
    const currentFilters = parseFiltersFromSearch(window.location.search);
    const updatedFilters = { ...currentFilters, ...newFilters };
    
    // Build new query string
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
    const newUrl = newSearch ? `${currentPath}?${newSearch}` : currentPath;
    
    // Update wouter's location
    setLocation(newUrl);
    
    // Update local state to trigger re-render
    setFilters(updatedFilters);
  };

  const setSelectedYear = (year: string) => updateFilters({ selectedYear: year });
  const setSelectedMonth = (month: string) => updateFilters({ selectedMonth: month });
  const setSelectedUser = (user: string) => updateFilters({ selectedUser: user });
  
  const clearFilters = () => {
    const currentPath = window.location.pathname;
    setLocation(currentPath);
    setFilters({ selectedYear: "all", selectedMonth: "all", selectedUser: "all" });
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
