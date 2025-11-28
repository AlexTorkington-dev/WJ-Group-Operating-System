import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SparklineProps {
  data: number[];
  color: string;
}

function Sparkline({ data, color }: SparklineProps) {
  if (!data || data.length === 0) return null;
  
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 100 - ((value - min) / range) * 100;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg viewBox="0 0 100 100" className="w-20 h-12 opacity-30" preserveAspectRatio="none">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="3"
        points={points}
      />
    </svg>
  );
}

interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  variant: 'blue' | 'green' | 'orange' | 'red';
  loading?: boolean;
  sparklineData?: number[];
  testId?: string;
}

const variantStyles = {
  blue: {
    bg: 'bg-[#009FE3]',
    text: 'text-white',
    sparkline: '#ffffff',
  },
  green: {
    bg: 'bg-[#2FAC66]',
    text: 'text-white',
    sparkline: '#ffffff',
  },
  orange: {
    bg: 'bg-[#F28C00]',
    text: 'text-white',
    sparkline: '#ffffff',
  },
  red: {
    bg: 'bg-[#DB2128]',
    text: 'text-white',
    sparkline: '#ffffff',
  },
};

export function StatCard({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  variant,
  loading,
  sparklineData,
  testId,
}: StatCardProps) {
  const styles = variantStyles[variant];
  const isPositive = change && change > 0;
  const isNegative = change && change < 0;

  return (
    <Card className={cn("relative overflow-hidden border-0 shadow-md", styles.bg)} data-testid={testId}>
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            {loading ? (
              <>
                <Skeleton className="h-8 w-24 bg-white/20 mb-2" />
                <Skeleton className="h-4 w-16 bg-white/20" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-1">
                  <span className={cn("text-2xl font-bold", styles.text)} data-testid={`${testId}-value`}>
                    {value}
                  </span>
                  {change !== undefined && (
                    <span className={cn(
                      "flex items-center text-xs font-medium px-1.5 py-0.5 rounded",
                      isPositive ? "bg-white/20 text-white" : isNegative ? "bg-white/20 text-white" : "bg-white/20 text-white"
                    )}>
                      {isPositive ? (
                        <TrendingUp className="h-3 w-3 mr-0.5" />
                      ) : isNegative ? (
                        <TrendingDown className="h-3 w-3 mr-0.5" />
                      ) : null}
                      {isPositive ? '+' : ''}{change}%
                    </span>
                  )}
                </div>
                <p className={cn("text-sm font-medium opacity-90", styles.text)}>
                  {title}
                </p>
                {changeLabel && (
                  <p className={cn("text-xs opacity-70 mt-1", styles.text)}>
                    {changeLabel}
                  </p>
                )}
              </>
            )}
          </div>
          
          <div className="flex flex-col items-end gap-2">
            <div className={cn("p-2 rounded-lg bg-white/10", styles.text)}>
              <Icon className="h-5 w-5" />
            </div>
            {sparklineData && sparklineData.length > 0 && (
              <Sparkline data={sparklineData} color={styles.sparkline} />
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
