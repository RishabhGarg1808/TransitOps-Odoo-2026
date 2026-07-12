import React from 'react';

export interface FilterField {
  name: string;
  label: string;
  type: 'text' | 'select' | 'date';
  placeholder?: string;
  options?: { label: string; value: string }[];
}

interface FilterBarProps {
  fields: FilterField[];
  filters: Record<string, string>;
  onFilterChange: (name: string, value: string) => void;
  onClearFilters?: () => void;
  title?: string;
  extraActions?: React.ReactNode;
}

export default function FilterBar({
  fields,
  filters,
  onFilterChange,
  onClearFilters,
  title = 'Filters',
  extraActions,
}: FilterBarProps) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <h4 className="text-base font-semibold text-gray-800">{title}</h4>
        <div className="flex items-center gap-2">
          {onClearFilters && (
            <button
              onClick={onClearFilters}
              className="text-sm font-medium text-blue-600 hover:text-blue-800 transition"
            >
              Clear All
            </button>
          )}
          {extraActions}
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {fields.map((field) => (
          <div key={field.name} className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {field.label}
            </label>
            {field.type === 'text' && (
              <input
                type="text"
                value={filters[field.name] || ''}
                onChange={(e) => onFilterChange(field.name, e.target.value)}
                placeholder={field.placeholder || `Search ${field.label}...`}
                className="w-full text-sm px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-gray-50/50 hover:bg-gray-50 transition"
              />
            )}
            {field.type === 'select' && (
              <select
                value={filters[field.name] || ''}
                onChange={(e) => onFilterChange(field.name, e.target.value)}
                className="w-full text-sm px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-gray-50/50 hover:bg-gray-50 transition appearance-none"
                style={{
                  backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236B7280'><path stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/></svg>")`,
                  backgroundPosition: 'right 12px center',
                  backgroundSize: '16px',
                  backgroundRepeat: 'no-repeat',
                  paddingRight: '36px'
                }}
              >
                <option value="">All {field.label}s</option>
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            {field.type === 'date' && (
              <input
                type="date"
                value={filters[field.name] || ''}
                onChange={(e) => onFilterChange(field.name, e.target.value)}
                className="w-full text-sm px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-gray-50/50 hover:bg-gray-50 transition"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
