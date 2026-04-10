import React from 'react';
import Card from './Card';

const MetricBox = ({ title, value, unit, icon, trend, trendValue }) => {
  const isPositive = trend === 'up';
  
  return (
    <Card className="flex flex-col justify-center h-full">
      <div className="flex justify-between items-start mb-2">
        <h4 className="text-[var(--text-muted)] text-sm font-semibold uppercase tracking-wider">{title}</h4>
        {icon && <div className="text-[var(--accent-radium)] bg-[rgba(52,211,153,0.1)] p-2 rounded-lg">{icon}</div>}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold text-[var(--text-main)]">{value}</span>
        {unit && <span className="text-sm font-medium text-[var(--text-muted)]">{unit}</span>}
      </div>
      {trend && (
        <div className="mt-3 flex items-center gap-1 text-xs font-medium">
          <span className={isPositive ? "text-emerald-400" : "text-rose-400"}>
            {isPositive ? '↑' : '↓'} {Math.abs(trendValue)}%
          </span>
          <span className="text-[var(--text-muted)]">vs last month</span>
        </div>
      )}
    </Card>
  );
};

export default MetricBox;
