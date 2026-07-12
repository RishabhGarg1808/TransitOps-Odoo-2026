import React from 'react';

interface BarData {
  label: string;
  value: number;
  color?: string;
  displayValue?: string;
  isNegative?: boolean;
}

interface HorizontalBarProps {
  data: BarData[];
  maxValue?: number;
  showNegativeScale?: boolean;
}

export const HorizontalBar: React.FC<HorizontalBarProps> = ({ data, maxValue, showNegativeScale }) => {
  const maxAbsValue = maxValue ?? Math.max(
    ...data.map(d => Math.abs(d.value)),
    0.001
  );

  return (
    <div className="flex flex-col space-y-4">
      {data.map((item, i) => {
        const percentage = Math.min((Math.abs(item.value) / maxAbsValue) * 100, 100);
        const isNegative = item.value < 0 || item.isNegative;
        const colorClass = item.color || (isNegative ? 'bg-rose-500' : 'bg-emerald-500');

        return (
          <div key={i} className="flex flex-col sm:flex-row sm:items-center text-sm group">
            <div className="w-24 truncate text-gray-700 dark:text-gray-300 mb-1 sm:mb-0 shrink-0 font-medium" title={item.label}>
              {item.label}
            </div>
            <div className="flex-1 flex items-center h-5 relative bg-gray-100 dark:bg-slate-700/50 rounded mx-2 overflow-hidden">
              {showNegativeScale ? (
                <>
                  <div className="w-1/2 h-full flex justify-end">
                    {isNegative && (
                      <div
                        className={`h-full ${colorClass} transition-all duration-700`}
                        style={{ width: `${percentage}%` }}
                      />
                    )}
                  </div>
                  <div className="w-px h-full bg-gray-300 dark:bg-gray-600 z-10" />
                  <div className="w-1/2 h-full flex justify-start">
                    {!isNegative && (
                      <div
                        className={`h-full ${colorClass} transition-all duration-700`}
                        style={{ width: `${percentage}%` }}
                      />
                    )}
                  </div>
                </>
              ) : (
                <div
                  className={`h-full ${colorClass} transition-all duration-700`}
                  style={{ width: `${percentage}%` }}
                />
              )}
            </div>
            <div className={`w-24 text-right shrink-0 font-semibold ${item.color ? (item.value >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400') : (isNegative ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400')}`}>
              {item.displayValue ?? item.value}
            </div>
          </div>
        );
      })}
    </div>
  );
};
