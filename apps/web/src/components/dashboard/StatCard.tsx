import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: React.ReactNode;
  variant?: "default" | "warning" | "success" | "info" | "danger";
}

export function StatCard({
  label,
  value,
  change,
  changeLabel,
  icon,
  variant = "default",
}: StatCardProps) {
  const variants = {
    default: "border-border",
    warning: "border-warning-light bg-warning-light/30",
    success: "border-success-light bg-success-light/30",
    info: "border-info-light bg-info-light/30",
    danger: "border-danger-light bg-danger-light/30",
  };

  const changeColors = {
    positive: "text-success",
    negative: "text-danger",
    neutral: "text-text-muted",
  };

  let changeDirection: "positive" | "negative" | "neutral" = "neutral";
  if (change !== undefined) {
    if (change > 0) changeDirection = "positive";
    else if (change < 0) changeDirection = "negative";
  }

  const icons = {
    positive: <TrendingUp className="h-3.5 w-3.5" />,
    negative: <TrendingDown className="h-3.5 w-3.5" />,
    neutral: <Minus className="h-3.5 w-3.5" />,
  };

  return (
    <div className={`rounded-xl border p-6 transition-colors ${variants[variant]}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-text-secondary">{label}</p>
          <p className="mt-2 text-3xl font-bold text-text-primary tabular-nums">{value}</p>
          {change !== undefined && (
            <div className="mt-2 flex items-center gap-1.5">
              <span className={`text-sm font-medium ${changeColors[changeDirection]}`}>
                {icons[changeDirection]}
                {Math.abs(change)}%
              </span>
              <span className="text-sm text-text-muted">{changeLabel || "vs last period"}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className="p-3 rounded-lg bg-white/50 border border-border">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}