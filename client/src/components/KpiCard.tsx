import React from 'react';

interface KpiCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'indigo' | 'purple' | 'slate';
  description?: string;
  trend?: {
    value: string | number;
    isPositive: boolean;
  };
  loading?: boolean;
}

export default function KpiCard({
  title,
  value,
  icon,
  color = 'blue',
  description,
  trend,
  loading = false,
}: KpiCardProps) {
  const colorMap = {
    blue: {
      bg: 'bg-blue-50 dark:bg-blue-900/10',
      text: 'text-blue-600 dark:text-blue-400',
      border: 'border-blue-100 dark:border-blue-900/30',
      iconBg: 'bg-blue-500/10',
    },
    green: {
      bg: 'bg-emerald-50 dark:bg-emerald-900/10',
      text: 'text-emerald-600 dark:text-emerald-400',
      border: 'border-emerald-100 dark:border-emerald-900/30',
      iconBg: 'bg-emerald-500/10',
    },
    yellow: {
      bg: 'bg-amber-50 dark:bg-amber-900/10',
      text: 'text-amber-600 dark:text-amber-400',
      border: 'border-amber-100 dark:border-amber-900/30',
      iconBg: 'bg-amber-500/10',
    },
    red: {
      bg: 'bg-rose-50 dark:bg-rose-900/10',
      text: 'text-rose-600 dark:text-rose-400',
      border: 'border-rose-100 dark:border-rose-900/30',
      iconBg: 'bg-rose-500/10',
    },
    indigo: {
      bg: 'bg-indigo-50 dark:bg-indigo-900/10',
      text: 'text-indigo-600 dark:text-indigo-400',
      border: 'border-indigo-100 dark:border-indigo-900/30',
      iconBg: 'bg-indigo-500/10',
    },
    purple: {
      bg: 'bg-purple-50 dark:bg-purple-900/10',
      text: 'text-purple-600 dark:text-purple-400',
      border: 'border-purple-100 dark:border-purple-900/30',
      iconBg: 'bg-purple-500/10',
    },
    slate: {
      bg: 'bg-slate-50 dark:bg-slate-900/10',
      text: 'text-slate-600 dark:text-slate-400',
      border: 'border-slate-100 dark:border-slate-900/30',
      iconBg: 'bg-slate-500/10',
    },
  };

  const selectedColor = colorMap[color] || colorMap.blue;

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 animate-pulse">
        <div className="flex justify-between items-start mb-4">
          <div className="h-4 bg-gray-200 rounded w-24"></div>
          <div className="h-8 bg-gray-200 rounded-full w-8"></div>
        </div>
        <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
        <div className="h-3 bg-gray-200 rounded w-32"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300 relative overflow-hidden group">
      {/* Background soft glow decoration */}
      <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full ${selectedColor.iconBg} blur-xl group-hover:scale-125 transition-transform duration-300`}></div>
      
      <div className="flex justify-between items-start relative z-10">
        <div>
          <p className="text-sm font-medium text-gray-500 tracking-wide uppercase">{title}</p>
          <h3 className="text-3xl font-extrabold text-gray-900 mt-2 tracking-tight">
            {value}
          </h3>
        </div>
        {icon && (
          <div className={`p-3 rounded-xl ${selectedColor.text} ${selectedColor.iconBg} transition-transform group-hover:scale-110 duration-300`}>
            {icon}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between relative z-10">
        {trend ? (
          <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${
            trend.isPositive 
              ? 'bg-emerald-50 text-emerald-700' 
              : 'bg-rose-50 text-rose-700'
          }`}>
            {trend.isPositive ? '↑' : '↓'} {trend.value}
          </span>
        ) : (
          <span />
        )}
        {description && (
          <span className="text-xs text-gray-400 font-medium">
            {description}
          </span>
        )}
      </div>
    </div>
  );
}
