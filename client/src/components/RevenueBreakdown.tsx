import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchVehicleReports } from '../api/reports.js';

interface RevenueBreakdownProps {
  useMock: boolean;
}

// TODO: Agent A replace lines 366-413 in DashboardPage.tsx with <RevenueBreakdown useMock={useMock} />

export default function RevenueBreakdown({ useMock }: RevenueBreakdownProps) {
  const { data = [], isLoading } = useQuery({
    queryKey: ['fleetUtilization', useMock],
    queryFn: () => fetchVehicleReports({}, useMock),
  });

  const { segments, totalAvg } = useMemo(() => {
    if (!data || data.length === 0) return { segments: [], totalAvg: 0 };

    const typeMap = new Map<string, { totalRoi: number; count: number }>();
    let totalRoiSum = 0;
    
    data.forEach((item: any) => {
      totalRoiSum += item.roi;
      
      const entry = typeMap.get(item.type) || { totalRoi: 0, count: 0 };
      entry.totalRoi += item.roi;
      entry.count += 1;
      typeMap.set(item.type, entry);
    });

    const segments = Array.from(typeMap.entries()).map(([type, stats]) => ({
      type,
      avgRoi: stats.totalRoi / stats.count,
    })).sort((a, b) => b.avgRoi - a.avgRoi); // Sort by highest ROI first

    return {
      segments,
      totalAvg: totalRoiSum / data.length
    };
  }, [data]);

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex items-center justify-center h-full min-h-[300px]">
        <div className="text-gray-400">Loading ROI data...</div>
      </div>
    );
  }

  // Predefined colors for dynamic types
  const colors = [
    { text: 'text-blue-600', bg: 'bg-blue-600' },
    { text: 'text-indigo-600', bg: 'bg-indigo-600' },
    { text: 'text-emerald-600', bg: 'bg-emerald-600' },
    { text: 'text-amber-600', bg: 'bg-amber-600' },
    { text: 'text-purple-600', bg: 'bg-purple-600' }
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col justify-between h-full">
      <div>
        <h3 className="text-md font-bold text-gray-900 mb-4">Financial ROI Analytics</h3>
        <p className="text-xs text-gray-500 mb-6">Comparative view of return on investment across segments.</p>
      </div>
      
      <div className="space-y-4">
        {segments.map((segment, index) => {
          const color = colors[index % colors.length];
          // Calculate width percentage relative to max (capped at 100)
          const width = Math.min(100, Math.max(0, segment.avgRoi * 3)); // Arbitrary scaling for visual effect
          return (
            <div key={segment.type}>
              <div className="flex justify-between text-xs font-bold text-gray-600 mb-1">
                <span>{segment.type} Segment</span>
                <span className={color.text}>{segment.avgRoi.toFixed(1)}% ROI</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3">
                <div className={`${color.bg} h-3 rounded-full`} style={{ width: `${width}%` }} />
              </div>
            </div>
          );
        })}

        {segments.length > 0 && (
          <div>
            <div className="flex justify-between text-xs font-bold text-gray-600 mb-1">
              <span>Total Fleet Avg</span>
              <span className="text-gray-800">{totalAvg.toFixed(1)}% ROI</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3">
              <div className="bg-gray-800 h-3 rounded-full" style={{ width: `${Math.min(100, Math.max(0, totalAvg * 3))}%` }} />
            </div>
          </div>
        )}
        
        {segments.length === 0 && (
          <div className="text-sm text-gray-500 text-center py-4">No data available</div>
        )}
      </div>
    </div>
  );
}
