import { useLocation } from "wouter";

const ANALYTICS_ROUTES = ["/activity-analytics", "/opportunities-analytics"];

export function useAnalyticsNavigation() {
  const [location] = useLocation();
  
  const normalizePath = (path: string): string => {
    // Strip query string and hash to get just the pathname
    return path.split('?')[0].split('#')[0];
  };
  
  const isAnalyticsRoute = (path: string) => {
    const normalizedPath = normalizePath(path);
    return ANALYTICS_ROUTES.includes(normalizedPath);
  };
  
  const getAnalyticsHref = (targetPath: string): string => {
    const currentIsAnalytics = isAnalyticsRoute(location);
    const targetIsAnalytics = isAnalyticsRoute(targetPath);
    
    if (currentIsAnalytics && targetIsAnalytics) {
      // Extract search params from location (reactive) instead of window.location
      const search = location.includes('?') ? location.slice(location.indexOf('?')) : '';
      return targetPath + search;
    }
    
    return targetPath;
  };
  
  return { getAnalyticsHref, isAnalyticsRoute };
}
