import React from 'react';
import Card from './Card';

const MetricBox = ({ title, value, unit, icon, trend, trendValue }) => {
  const isPositive = trend === 'up';
  
  return (
    <Card className="flex flex-col justify-center h-full">
      <div className="flex justify-between items-start mb-4">
        {title && <h3 className="text-base font-bold text-[var(--green-darkest)] m-0 flex items-center gap-2 tracking-tight">
          <div className="w-1.5 h-4 bg-[var(--green-primary)] rounded-full"></div>
          {title}
        </h3>}
        {icon && <div className="text-[var(--green-primary)] bg-[var(--green-mint)] p-2.5 rounded-xl shadow-sm">{icon}</div>}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-extrabold text-[var(--green-darkest)] tracking-tight">{value}</span>
        {unit && <span className="text-xs font-bold text-[var(--color-text-muted)] opacity-60 uppercase">{unit}</span>}
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-1.5 text-xs font-bold">
          <span className={isPositive ? "text-[var(--green-primary)]" : "text-rose-500"}>
            {isPositive ? '↑' : '↓'} {Math.abs(trendValue)}%
          </span>
          <span className="text-[var(--color-text-muted)] opacity-70">than last month</span>
        </div>
      )}
    </Card>
  );
};

export default MetricBox;
