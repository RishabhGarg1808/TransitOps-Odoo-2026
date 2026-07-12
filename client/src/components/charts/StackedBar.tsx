import React from 'react';

interface MonthlyData {
  month: string;
  fuel: number;
  maintenance: number;
  other: number;
}

interface StackedBarProps {
  data: MonthlyData[];
  height?: number;
}

export const StackedBar: React.FC<StackedBarProps> = ({ data, height = 200 }) => {
  const maxTotal = Math.max(...data.map(d => d.fuel + d.maintenance + d.other), 1);

  return (
    <div className="flex items-end space-x-2 w-full pt-6" style={{ height }}>
      {data.map((item, i) => {
        const total = item.fuel + item.maintenance + item.other;
        const fuelPct = (item.fuel / maxTotal) * 100;
        const maintPct = (item.maintenance / maxTotal) * 100;
        const otherPct = (item.other / maxTotal) * 100;

        return (
          <div key={i} className="flex flex-col items-center flex-1 h-full justify-end group relative">
            <div className="absolute -top-8 opacity-0 group-hover:opacity-100 bg-slate-800 text-white text-xs rounded px-2 py-1 transition-opacity z-10 pointer-events-none whitespace-nowrap">
              ₹{total.toLocaleString('en-IN')}
            </div>
            <div className="w-full max-w-[40px] flex flex-col justify-end rounded-t overflow-hidden border border-transparent group-hover:border-slate-300 dark:group-hover:border-slate-600 transition-all">
              <div style={{ height: `${otherPct}%` }} className="bg-slate-400 dark:bg-slate-500 w-full transition-all duration-700" title={`Other: ₹${item.other.toLocaleString('en-IN')}`} />
              <div style={{ height: `${maintPct}%` }} className="bg-amber-400 dark:bg-amber-500 w-full transition-all duration-700" title={`Maint: ₹${item.maintenance.toLocaleString('en-IN')}`} />
              <div style={{ height: `${fuelPct}%` }} className="bg-blue-500 dark:bg-blue-600 w-full transition-all duration-700" title={`Fuel: ₹${item.fuel.toLocaleString('en-IN')}`} />
            </div>
            <div className="mt-2 text-xs text-gray-600 dark:text-gray-400 rotate-45 sm:rotate-0 origin-left">
              {item.month}
            </div>
          </div>
        );
      })}
    </div>
  );
};
