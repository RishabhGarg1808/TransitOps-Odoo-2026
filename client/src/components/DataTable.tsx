import React, { useState, useMemo } from 'react';

export interface ColumnDef<T> {
  header: string;
  accessor: keyof T | ((row: T) => React.ReactNode);
  sortKey?: keyof T;
  className?: string;
}

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  rowsPerPage?: number;
}

export default function DataTable<T>({
  columns,
  data,
  loading = false,
  emptyMessage = 'No data matches the selected criteria.',
  rowsPerPage = 10,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<keyof T | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);

  const handleSort = (key?: keyof T) => {
    if (!key) return;
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const sorted = [...data].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
      }
      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      if (aStr < bStr) return sortOrder === 'asc' ? -1 : 1;
      if (aStr > bStr) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [data, sortKey, sortOrder]);

  const totalPages = Math.ceil(sortedData.length / rowsPerPage) || 1;

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return sortedData.slice(startIndex, startIndex + rowsPerPage);
  }, [sortedData, currentPage, rowsPerPage]);

  const renderCell = (row: T, col: ColumnDef<T>) => {
    if (typeof col.accessor === 'function') {
      return col.accessor(row);
    }
    return String(row[col.accessor] ?? '');
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/75 border-b border-gray-100">
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  onClick={() => handleSort(col.sortKey)}
                  className={`px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider ${
                    col.sortKey ? 'cursor-pointer select-none hover:bg-gray-100/80 transition' : ''
                  } ${col.className || ''}`}
                >
                  <div className="flex items-center gap-1.5">
                    {col.header}
                    {col.sortKey && sortKey === col.sortKey && (
                      <span className="text-gray-400 font-normal">
                        {sortOrder === 'asc' ? '▲' : '▼'}
                      </span>
                    )}
                    {col.sortKey && sortKey !== col.sortKey && (
                      <span className="text-gray-300 font-normal opacity-0 hover:opacity-100 transition-opacity">
                        ▲
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 3 }).map((_, rIdx) => (
                <tr key={rIdx} className="animate-pulse">
                  {columns.map((_, cIdx) => (
                    <td key={cIdx} className="px-6 py-4">
                      <div className="h-4 bg-gray-100 rounded w-full"></div>
                    </td>
                  ))}
                </tr>
              ))
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center text-gray-500 font-medium">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-gray-50/50 transition duration-150">
                  {columns.map((col, cIdx) => (
                    <td key={cIdx} className={`px-6 py-4 text-sm text-gray-700 font-medium ${col.className || ''}`}>
                      {renderCell(row, col)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/20">
          <div className="text-xs font-semibold text-gray-500">
            Showing {(currentPage - 1) * rowsPerPage + 1} to{' '}
            {Math.min(currentPage * rowsPerPage, sortedData.length)} of{' '}
            {sortedData.length} entries
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-1 px-2.5 rounded-lg border border-gray-200 text-xs font-semibold bg-white hover:bg-gray-50 disabled:opacity-50 disabled:pointer-events-none transition"
            >
              First
            </button>
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1 px-2.5 rounded-lg border border-gray-200 text-xs font-semibold bg-white hover:bg-gray-50 disabled:opacity-50 disabled:pointer-events-none transition"
            >
              Previous
            </button>
            <span className="px-3 text-xs font-bold text-gray-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1 px-2.5 rounded-lg border border-gray-200 text-xs font-semibold bg-white hover:bg-gray-50 disabled:opacity-50 disabled:pointer-events-none transition"
            >
              Next
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="p-1 px-2.5 rounded-lg border border-gray-200 text-xs font-semibold bg-white hover:bg-gray-50 disabled:opacity-50 disabled:pointer-events-none transition"
            >
              Last
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
