import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface VehicleReportRow {
  registration_number: string;
  name: string;
  type: string;
  odometer: number;
  status: string;
  acquisition_cost: number;
  revenue?: number;
  fuelCost: number;
  maintenanceCost: number;
  otherExpenses: number;
  totalOperationalCost: number;
  fuelEfficiency: number;
  roi: number;
  tripsCount: number;
}

export function exportFleetReportPdf(
  data: VehicleReportRow[],
  filters?: Record<string, string>
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // ── Header bar ────────────────────────────────────────────
  doc.setFillColor(30, 41, 59); // slate-800
  doc.rect(0, 0, 297, 22, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('TransitOps — Fleet Utilization Report', 14, 14);

  const now = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated: ${now}`, 283, 14, { align: 'right' });

  let yOffset = 30;

  // ── Active filters ────────────────────────────────────────
  const activeFilters = filters
    ? Object.entries(filters).filter(([, v]) => v)
    : [];
  if (activeFilters.length > 0) {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Filters: ${activeFilters.map(([k, v]) => `${k}: ${v}`).join('  |  ')}`,
      14,
      yOffset
    );
    yOffset += 7;
  }

  // ── KPI summary boxes ─────────────────────────────────────
  const totalVehicles = data.length;
  const totalRevenue = data.reduce((s, r) => s + (r.revenue ?? 0), 0);
  const totalCost = data.reduce((s, r) => s + r.totalOperationalCost, 0);
  const avgRoi =
    totalVehicles > 0
      ? (data.reduce((s, r) => s + r.roi, 0) / totalVehicles).toFixed(1)
      : '0.0';

  const fmt = (n: number) =>
    `Rs.${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const kpis = [
    { label: 'Vehicles', value: String(totalVehicles) },
    { label: 'Total Revenue', value: fmt(totalRevenue) },
    { label: 'Total Op. Cost', value: fmt(totalCost) },
    { label: 'Avg ROI', value: `${avgRoi}%` },
  ];

  const kpiBoxW = 60;
  kpis.forEach((kpi, i) => {
    const x = 14 + i * (kpiBoxW + 4);
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(x, yOffset, kpiBoxW, 14, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(kpi.value, x + kpiBoxW / 2, yOffset + 9, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + kpiBoxW / 2, yOffset + 13.5, { align: 'center' });
  });

  yOffset += 22;

  // ── Data table ────────────────────────────────────────────
  autoTable(doc, {
    startY: yOffset,
    head: [[
      'Reg. No.', 'Name', 'Type', 'Status', 'Odometer',
      'Trips', 'Fuel', 'Maint.', 'Other', 'Total Cost',
      'Fuel Eff.', 'Revenue', 'ROI %',
    ]],
    body: data.map((r) => [
      r.registration_number,
      r.name,
      r.type,
      r.status,
      `${r.odometer.toLocaleString('en-IN')} km`,
      r.tripsCount,
      fmt(r.fuelCost),
      fmt(r.maintenanceCost),
      fmt(r.otherExpenses),
      fmt(r.totalOperationalCost),
      r.fuelEfficiency > 0 ? `${r.fuelEfficiency} km/L` : '-',
      fmt(r.revenue ?? 0),
      `${r.roi}%`,
    ]),
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      overflow: 'linebreak',
      textColor: [30, 41, 59] as [number, number, number],
    },
    headStyles: {
      fillColor: [30, 41, 59] as [number, number, number],
      textColor: [255, 255, 255] as [number, number, number],
      fontStyle: 'bold',
      fontSize: 7,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252] as [number, number, number],
    },
    columnStyles: {
      0: { cellWidth: 24 },
      1: { cellWidth: 26 },
      2: { cellWidth: 18 },
      3: { cellWidth: 18 },
      4: { cellWidth: 22 },
      5: { cellWidth: 11, halign: 'center' as const },
      6: { cellWidth: 20, halign: 'right' as const },
      7: { cellWidth: 20, halign: 'right' as const },
      8: { cellWidth: 16, halign: 'right' as const },
      9: { cellWidth: 22, halign: 'right' as const },
      10: { cellWidth: 18, halign: 'right' as const },
      11: { cellWidth: 20, halign: 'right' as const },
      12: { cellWidth: 14, halign: 'right' as const },
    },
    margin: { left: 14, right: 14 },
    didParseCell: (hookData) => {
      // Color-code ROI column
      if (hookData.column.index === 12 && hookData.section === 'body') {
        const val = parseFloat(String(hookData.cell.raw));
        if (!isNaN(val)) {
          if (val < 0) {
            hookData.cell.styles.textColor = [220, 38, 38] as [number, number, number];
            hookData.cell.styles.fontStyle = 'bold';
          } else if (val > 0) {
            hookData.cell.styles.textColor = [22, 163, 74] as [number, number, number];
            hookData.cell.styles.fontStyle = 'bold';
          }
        }
      }
      // Color-code Status column
      if (hookData.column.index === 3 && hookData.section === 'body') {
        const status = String(hookData.cell.raw);
        if (status === 'Available')
          hookData.cell.styles.textColor = [22, 163, 74] as [number, number, number];
        else if (status === 'OnTrip')
          hookData.cell.styles.textColor = [37, 99, 235] as [number, number, number];
        else if (status === 'InShop')
          hookData.cell.styles.textColor = [217, 119, 6] as [number, number, number];
        else if (status === 'Retired')
          hookData.cell.styles.textColor = [100, 116, 139] as [number, number, number];
      }
    },
  });

  // ── Per-page footer ───────────────────────────────────────
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} of ${pageCount}  |  TransitOps Fleet Management`,
      148.5,
      205,
      { align: 'center' }
    );
  }

  doc.save(
    `TransitOps_Fleet_Report_${new Date().toISOString().split('T')[0]}.pdf`
  );
}
