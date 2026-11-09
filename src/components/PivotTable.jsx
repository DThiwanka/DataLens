import { useState, useMemo } from 'react';
import {
  TableCellsSplit,
  Download,
  Filter,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { buildPivotTable, PIVOT_AGGREGATORS } from '../services/dataPivot.js';
import { exportToCsv } from '../services/csvExporter.js';
import { formatNumber } from '../utils/formatters.js';

export default function PivotTable({
  data = [],
  filteredData = null,
  isFiltered = false,
  columns = [],
  columnProfiles = [],
}) {
  const numericColumns = useMemo(() => {
    return columnProfiles.filter((p) => p.type === 'numeric').map((p) => p.name);
  }, [columnProfiles]);

  const categoricalColumns = useMemo(() => {
    return columnProfiles.filter((p) => p.type !== 'numeric').map((p) => p.name);
  }, [columnProfiles]);

  // Initial field selections
  const [rowField, setRowField] = useState(
    categoricalColumns[0] || columns[0] || ''
  );
  const [colField, setColField] = useState(
    categoricalColumns.length > 1 ? categoricalColumns[1] : ''
  );
  const [valField, setValField] = useState(
    numericColumns[0] || columns[1] || columns[0] || ''
  );
  const [aggregator, setAggregator] = useState('sum');
  const [applyFilteredSubset, setApplyFilteredSubset] = useState(isFiltered);
  const [showHeatmap, setShowHeatmap] = useState(true);

  // Sync fallbacks directly during render without useEffect setState
  const effectiveRowField = columns.includes(rowField)
    ? rowField
    : categoricalColumns[0] || columns[0] || '';
  const effectiveColField = colField && columns.includes(colField) ? colField : '';
  const effectiveValField = columns.includes(valField)
    ? valField
    : numericColumns[0] || columns[0] || '';

  const activeDataset = applyFilteredSubset && filteredData && filteredData.length > 0
    ? filteredData
    : data;

  // Build the pivot matrix
  const pivot = useMemo(() => {
    return buildPivotTable(
      activeDataset,
      effectiveRowField,
      effectiveColField || null,
      effectiveValField,
      aggregator,
      100 // top limit
    );
  }, [activeDataset, effectiveRowField, effectiveColField, effectiveValField, aggregator]);

  // Export pivot matrix to clean CSV
  const handleExportPivot = () => {
    if (!pivot || pivot.rowKeys.length === 0) return;

    const exportRows = [];
    const headers = [effectiveRowField, ...pivot.colKeys];
    if (pivot.hasColumns) headers.push('Total');

    pivot.rowKeys.forEach((r) => {
      const rowObj = { [effectiveRowField]: r };
      pivot.colKeys.forEach((c) => {
        rowObj[c] = pivot.cells[r]?.[c] ?? '';
      });
      if (pivot.hasColumns) {
        rowObj['Total'] = pivot.rowTotals[r] ?? '';
      }
      exportRows.push(rowObj);
    });

    // Add Grand Total summary row
    const summaryRow = { [effectiveRowField]: 'Grand Total' };
    pivot.colKeys.forEach((c) => {
      summaryRow[c] = pivot.colTotals[c] ?? '';
    });
    if (pivot.hasColumns) {
      summaryRow['Total'] = pivot.grandTotal ?? '';
    }
    exportRows.push(summaryRow);

    exportToCsv(
      exportRows,
      headers,
      `datalens-pivot-${effectiveRowField}-${aggregator}-${effectiveValField}.csv`
    );
  };

  const swapDimensions = () => {
    if (!effectiveColField) return;
    const prevRow = effectiveRowField;
    const prevCol = effectiveColField;
    setRowField(prevCol);
    setColField(prevRow);
  };

  const getHeatmapBg = (val) => {
    if (!showHeatmap || val === null || val === undefined) return '';
    if (pivot.minCell === null || pivot.maxCell === null || pivot.minCell === pivot.maxCell) return '';
    const ratio = Math.max(0, Math.min(1, (val - pivot.minCell) / (pivot.maxCell - pivot.minCell)));
    if (ratio < 0.05) return '';
    return `rgba(185, 130, 32, ${Math.min(0.25, ratio * 0.25)})`;
  };

  return (
    <div className="space-y-4">
      {/* Pivot Configuration Bar */}
      <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3.5 space-y-3">
        <div className="flex items-center justify-between border-b border-[#E3E6EB] pb-2.5">
          <div className="flex items-center gap-2">
            <TableCellsSplit className="h-4 w-4 text-[#B98220]" />
            <h3 className="text-xs font-semibold text-[#20242C]">
              Pivot Table Configuration
            </h3>
          </div>
          <span className="text-[11px] font-mono text-[#89919F]">
            {activeDataset.length.toLocaleString()} rows evaluated
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Row Dimension */}
          <div>
            <label className="block text-[11px] font-medium text-[#89919F] mb-1">
              Rows (Dimension 1)
            </label>
            <select
              value={effectiveRowField}
              onChange={(e) => setRowField(e.target.value)}
              className="h-8 w-full rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2 text-xs text-[#20242C] focus:border-[#B98220] focus:outline-none"
            >
              {columns.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Column Dimension */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-medium text-[#89919F]">
                Columns (Optional)
              </label>
              {effectiveColField && (
                <button
                  onClick={swapDimensions}
                  className="text-[10px] text-[#B98220] hover:underline flex items-center gap-0.5"
                  title="Swap row & column dimensions"
                >
                  <span>Swap</span>
                  <ArrowRight className="h-2.5 w-2.5" />
                </button>
              )}
            </div>
            <select
              value={effectiveColField}
              onChange={(e) => setColField(e.target.value)}
              className="h-8 w-full rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2 text-xs text-[#20242C] focus:border-[#B98220] focus:outline-none"
            >
              <option value="">(None - 1D Table)</option>
              {columns.filter((c) => c !== effectiveRowField).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Metric Field */}
          <div>
            <label className="block text-[11px] font-medium text-[#89919F] mb-1">
              Metric (Values)
            </label>
            <select
              value={effectiveValField}
              onChange={(e) => setValField(e.target.value)}
              disabled={aggregator === 'count'}
              className="h-8 w-full rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2 text-xs text-[#20242C] focus:border-[#B98220] focus:outline-none disabled:opacity-40"
            >
              {numericColumns.length > 0 ? (
                numericColumns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))
              ) : (
                columns.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))
              )}
            </select>
          </div>

          {/* Aggregator Function */}
          <div>
            <label className="block text-[11px] font-medium text-[#89919F] mb-1">
              Aggregator
            </label>
            <select
              value={aggregator}
              onChange={(e) => setAggregator(e.target.value)}
              className="h-8 w-full rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2 text-xs text-[#20242C] focus:border-[#B98220] focus:outline-none font-medium"
            >
              {PIVOT_AGGREGATORS.map((agg) => (
                <option key={agg.value} value={agg.value}>{agg.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Secondary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E6EB] pt-2.5 text-xs text-[#667085]">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showHeatmap}
                onChange={(e) => setShowHeatmap(e.target.checked)}
                className="rounded border-[#E3E6EB] text-[#B98220] focus:ring-0"
              />
              <span>Heatmap cell shading</span>
            </label>

            {isFiltered && (
              <label className="flex items-center gap-1.5 cursor-pointer text-[#B98220] font-medium">
                <input
                  type="checkbox"
                  checked={applyFilteredSubset}
                  onChange={(e) => setApplyFilteredSubset(e.target.checked)}
                  className="rounded border-[#E3E6EB] text-[#B98220] focus:ring-0"
                />
                <Filter className="h-3 w-3" />
                <span>Apply active filters ({activeDataset.length.toLocaleString()} rows)</span>
              </label>
            )}
          </div>

          <button
            onClick={handleExportPivot}
            disabled={!pivot || pivot.rowKeys.length === 0}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] hover:border-[#D1D5DB] disabled:opacity-40 transition-colors"
          >
            <Download className="h-3 w-3 text-[#89919F]" />
            <span>Export Pivot CSV</span>
          </button>
        </div>
      </div>

      {/* Cross-Tabulation Grid */}
      <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] overflow-hidden">
        <div className="p-3 border-b border-[#E3E6EB] flex items-center justify-between bg-[#F7F8FA]">
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-[#667085]" />
            <h4 className="text-xs font-semibold text-[#20242C]">
              {aggregator.toUpperCase()} of {aggregator === 'count' ? 'Records' : effectiveValField}
            </h4>
            <span className="text-xs text-[#89919F]">
              grouped by <strong>{effectiveRowField}</strong> {effectiveColField ? `× ${effectiveColField}` : ''}
            </span>
          </div>

          <span className="text-[11px] font-mono text-[#89919F]">
            {pivot.rowKeys.length} rows × {pivot.colKeys.length} cols
          </span>
        </div>

        {pivot.rowKeys.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#89919F]">
            No records available for the selected pivot criteria.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[580px]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[#E3E6EB] bg-[#FFFFFF] text-[#667085]">
                <tr>
                  <th className="px-3.5 py-2 font-medium text-[#20242C] border-r border-[#E3E6EB] bg-[#F7F8FA] min-w-[160px]">
                    {effectiveRowField}
                  </th>
                  {pivot.colKeys.map((c) => (
                    <th
                      key={c}
                      className="px-3 py-2 text-right font-medium text-[#20242C] border-r border-[#E3E6EB] last:border-r-0 min-w-[110px]"
                    >
                      <span className="truncate block font-mono text-[11px]">{c}</span>
                    </th>
                  ))}
                  {pivot.hasColumns && (
                    <th className="px-3 py-2 text-right font-semibold text-[#20242C] bg-[#F7F8FA] min-w-[120px]">
                      Row Total
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E3E6EB] text-[#20242C]">
                {pivot.rowKeys.map((r) => (
                  <tr key={r} className="hover:bg-[#F7F8FA]/70 transition-colors">
                    {/* Row Header */}
                    <td className="px-3.5 py-2 font-mono text-xs font-medium text-[#20242C] border-r border-[#E3E6EB] bg-[#FFFFFF] truncate max-w-[220px]">
                      {r}
                    </td>

                    {/* Cell values */}
                    {pivot.colKeys.map((c) => {
                      const val = pivot.cells[r]?.[c];
                      const isEmpty = val === null || val === undefined;
                      const bg = getHeatmapBg(val);

                      return (
                        <td
                          key={c}
                          style={bg ? { backgroundColor: bg } : undefined}
                          className="px-3 py-2 text-right font-mono text-xs border-r border-[#E3E6EB] last:border-r-0 tabular-nums"
                        >
                          {isEmpty ? (
                            <span className="text-[#89919F]/50">—</span>
                          ) : (
                            <span className="font-medium text-[#20242C]">
                              {formatNumber(val)}
                            </span>
                          )}
                        </td>
                      );
                    })}

                    {/* Row Total */}
                    {pivot.hasColumns && (
                      <td className="px-3 py-2 text-right font-mono text-xs font-semibold text-[#20242C] bg-[#F7F8FA]/60 tabular-nums">
                        {pivot.rowTotals[r] !== null ? formatNumber(pivot.rowTotals[r]) : '—'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>

              {/* Grand Total Footer */}
              <tfoot className="border-t-2 border-[#E3E6EB] bg-[#F7F8FA] font-semibold text-[#20242C]">
                <tr>
                  <td className="px-3.5 py-2.5 font-medium border-r border-[#E3E6EB]">
                    Grand Total
                  </td>
                  {pivot.colKeys.map((c) => (
                    <td
                      key={c}
                      className="px-3 py-2.5 text-right font-mono text-xs border-r border-[#E3E6EB] last:border-r-0 tabular-nums"
                    >
                      {pivot.colTotals[c] !== null ? formatNumber(pivot.colTotals[c]) : '—'}
                    </td>
                  ))}
                  {pivot.hasColumns && (
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-bold text-[#B98220] bg-amber-50/50 tabular-nums">
                      {pivot.grandTotal !== null ? formatNumber(pivot.grandTotal) : '—'}
                    </td>
                  )}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
