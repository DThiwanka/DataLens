import { useState, useMemo } from 'react';
import {
  Sigma,
  Download,
  AlertTriangle,
  ArrowUpDown,
  Search,
  Grid,
} from 'lucide-react';
import {
  computeDescriptiveStats,
  computeCorrelationMatrix,
} from '../services/dataStats.js';
import { exportToCsv } from '../services/csvExporter.js';
import { formatNumber } from '../utils/formatters.js';

export default function StatsMatrix({
  data = [],
  columnProfiles = [],
}) {
  const [activeSubTab, setActiveSubTab] = useState('summary'); // 'summary' | 'correlation'
  const [searchQuery, setSearchQuery] = useState('');
  const [sortCol, setSortCol] = useState('column');
  const [sortAsc, setSortAsc] = useState(true);
  const [hoveredPair, setHoveredPair] = useState(null);

  const numericColumns = useMemo(() => {
    return columnProfiles.filter((p) => p.type === 'numeric').map((p) => p.name);
  }, [columnProfiles]);

  // Compute stats
  const statsList = useMemo(() => {
    return computeDescriptiveStats(data, numericColumns);
  }, [data, numericColumns]);

  // Compute correlation
  const correlation = useMemo(() => {
    return computeCorrelationMatrix(data, numericColumns);
  }, [data, numericColumns]);

  // Filtered & Sorted stats list
  const filteredStats = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let res = statsList.filter((s) => s.column.toLowerCase().includes(q));

    res.sort((a, b) => {
      let valA = a[sortCol];
      let valB = b[sortCol];
      if (valA === null || valA === undefined) return 1;
      if (valB === null || valB === undefined) return -1;
      if (typeof valA === 'string') {
        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortAsc ? valA - valB : valB - valA;
    });

    return res;
  }, [statsList, searchQuery, sortCol, sortAsc]);

  const handleSort = (field) => {
    if (sortCol === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortCol(field);
      setSortAsc(false); // Default descending for numbers
    }
  };

  const handleExportStats = () => {
    if (statsList.length === 0) return;
    const headers = [
      'column',
      'count',
      'nullCount',
      'mean',
      'stdDev',
      'variance',
      'min',
      'q1',
      'median',
      'q3',
      'max',
      'iqr',
      'outlierCount',
      'skewness',
    ];
    exportToCsv(statsList, headers, 'datalens-descriptive-statistics.csv');
  };

  const getCorrelationColor = (r) => {
    if (r === 1) return 'bg-[#B98220]/25 text-[#20242C] font-semibold';
    if (r >= 0.7) return 'bg-emerald-100 text-emerald-900 font-medium';
    if (r >= 0.3) return 'bg-emerald-50 text-emerald-800';
    if (r > -0.3) return 'bg-gray-50 text-[#667085]';
    if (r > -0.7) return 'bg-rose-50 text-rose-800';
    return 'bg-rose-100 text-rose-900 font-medium';
  };

  const describeSkewness = (skew) => {
    if (skew === null || skew === undefined) return '—';
    if (Math.abs(skew) < 0.5) return 'Symmetric';
    if (skew > 0) return 'Right-skewed';
    return 'Left-skewed';
  };

  return (
    <div className="space-y-4">
      {/* Sub-tab Navigation & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded border border-[#E3E6EB] bg-[#FFFFFF] p-2.5">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setActiveSubTab('summary')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              activeSubTab === 'summary'
                ? 'bg-[#F1F3F5] text-[#20242C] font-semibold'
                : 'text-[#667085] hover:bg-[#F7F8FA] hover:text-[#20242C]'
            }`}
          >
            <Sigma className="h-3.5 w-3.5 text-[#B98220]" />
            <span>Descriptive Statistics ({numericColumns.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('correlation')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              activeSubTab === 'correlation'
                ? 'bg-[#F1F3F5] text-[#20242C] font-semibold'
                : 'text-[#667085] hover:bg-[#F7F8FA] hover:text-[#20242C]'
            }`}
          >
            <Grid className="h-3.5 w-3.5 text-[#667085]" />
            <span>Correlation Matrix ({numericColumns.length}×{numericColumns.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeSubTab === 'summary' && (
            <div className="relative w-48">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-[#89919F]" />
              <input
                type="text"
                placeholder="Search variables..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-7 w-full rounded border border-[#E3E6EB] bg-[#FFFFFF] pl-7 pr-2 text-xs text-[#20242C] placeholder-[#89919F] focus:border-[#B98220] focus:outline-none"
              />
            </div>
          )}

          <button
            onClick={handleExportStats}
            disabled={statsList.length === 0}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] hover:border-[#D1D5DB] disabled:opacity-40 transition-colors"
          >
            <Download className="h-3 w-3 text-[#89919F]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {numericColumns.length === 0 ? (
        <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-12 text-center text-xs text-[#89919F]">
          No numerical columns found in the active dataset. Quantitative statistics require numeric fields.
        </div>
      ) : activeSubTab === 'summary' ? (
        /* Summary Table */
        <div className="overflow-hidden rounded border border-[#E3E6EB] bg-[#FFFFFF]">
          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[#E3E6EB] bg-[#F7F8FA] text-[#667085]">
                <tr>
                  <th
                    onClick={() => handleSort('column')}
                    className="cursor-pointer px-3.5 py-2 font-medium text-[#20242C] border-r border-[#E3E6EB]"
                  >
                    <div className="flex items-center gap-1">
                      <span>Variable (Numeric)</span>
                      <ArrowUpDown className="h-3 w-3 text-[#89919F]" />
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('count')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#667085] border-r border-[#E3E6EB]"
                  >
                    Count
                  </th>
                  <th
                    onClick={() => handleSort('mean')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#20242C] border-r border-[#E3E6EB]"
                  >
                    Mean (μ)
                  </th>
                  <th
                    onClick={() => handleSort('stdDev')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#667085] border-r border-[#E3E6EB]"
                  >
                    Std Dev (σ)
                  </th>
                  <th
                    onClick={() => handleSort('min')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#667085] border-r border-[#E3E6EB]"
                  >
                    Min
                  </th>
                  <th
                    onClick={() => handleSort('q1')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#667085] border-r border-[#E3E6EB]"
                  >
                    25% (Q1)
                  </th>
                  <th
                    onClick={() => handleSort('median')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#20242C] border-r border-[#E3E6EB]"
                  >
                    Median (50%)
                  </th>
                  <th
                    onClick={() => handleSort('q3')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#667085] border-r border-[#E3E6EB]"
                  >
                    75% (Q3)
                  </th>
                  <th
                    onClick={() => handleSort('max')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#667085] border-r border-[#E3E6EB]"
                  >
                    Max
                  </th>
                  <th
                    onClick={() => handleSort('iqr')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#667085] border-r border-[#E3E6EB]"
                  >
                    IQR
                  </th>
                  <th
                    onClick={() => handleSort('outlierCount')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-amber-700 border-r border-[#E3E6EB]"
                  >
                    Outliers
                  </th>
                  <th
                    onClick={() => handleSort('skewness')}
                    className="cursor-pointer px-3 py-2 text-right font-medium text-[#667085]"
                  >
                    Skewness
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E3E6EB] text-[#20242C]">
                {filteredStats.map((s) => (
                  <tr key={s.column} className="hover:bg-[#F7F8FA]/70 transition-colors">
                    {/* Column Name */}
                    <td className="px-3.5 py-2 font-mono text-xs font-semibold text-[#20242C] border-r border-[#E3E6EB] truncate max-w-[200px]">
                      {s.column}
                    </td>

                    {/* Count */}
                    <td className="px-3 py-2 text-right font-mono text-xs text-[#667085] border-r border-[#E3E6EB] tabular-nums">
                      {formatNumber(s.count, 0)}
                    </td>

                    {/* Mean */}
                    <td className="px-3 py-2 text-right font-mono text-xs font-semibold text-[#B98220] border-r border-[#E3E6EB] tabular-nums">
                      {s.mean !== null ? formatNumber(s.mean) : '—'}
                    </td>

                    {/* Std Dev */}
                    <td className="px-3 py-2 text-right font-mono text-xs text-[#667085] border-r border-[#E3E6EB] tabular-nums">
                      {s.stdDev !== null ? formatNumber(s.stdDev) : '—'}
                    </td>

                    {/* Min */}
                    <td className="px-3 py-2 text-right font-mono text-xs text-[#667085] border-r border-[#E3E6EB] tabular-nums">
                      {s.min !== null ? formatNumber(s.min) : '—'}
                    </td>

                    {/* Q1 */}
                    <td className="px-3 py-2 text-right font-mono text-xs text-[#89919F] border-r border-[#E3E6EB] tabular-nums">
                      {s.q1 !== null ? formatNumber(s.q1) : '—'}
                    </td>

                    {/* Median */}
                    <td className="px-3 py-2 text-right font-mono text-xs font-semibold text-[#20242C] border-r border-[#E3E6EB] tabular-nums">
                      {s.median !== null ? formatNumber(s.median) : '—'}
                    </td>

                    {/* Q3 */}
                    <td className="px-3 py-2 text-right font-mono text-xs text-[#89919F] border-r border-[#E3E6EB] tabular-nums">
                      {s.q3 !== null ? formatNumber(s.q3) : '—'}
                    </td>

                    {/* Max */}
                    <td className="px-3 py-2 text-right font-mono text-xs text-[#667085] border-r border-[#E3E6EB] tabular-nums">
                      {s.max !== null ? formatNumber(s.max) : '—'}
                    </td>

                    {/* IQR */}
                    <td className="px-3 py-2 text-right font-mono text-xs text-[#89919F] border-r border-[#E3E6EB] tabular-nums">
                      {s.iqr !== null ? formatNumber(s.iqr) : '—'}
                    </td>

                    {/* Outliers */}
                    <td className="px-3 py-2 text-right font-mono text-xs border-r border-[#E3E6EB] tabular-nums">
                      {s.outlierCount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                          <AlertTriangle className="h-3 w-3" />
                          <span>{s.outlierCount}</span>
                          <span className="text-[10px] text-[#89919F]">({s.outlierPct.toFixed(1)}%)</span>
                        </span>
                      ) : (
                        <span className="text-[#89919F]">0</span>
                      )}
                    </td>

                    {/* Skewness */}
                    <td className="px-3 py-2 text-right font-mono text-xs text-[#667085] tabular-nums" title={describeSkewness(s.skewness)}>
                      {s.skewness !== null ? Number(s.skewness.toFixed(2)) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Pearson Correlation Matrix Heatmap */
        <div className="space-y-3">
          <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E3E6EB] pb-2 mb-3">
              <div>
                <h4 className="text-xs font-semibold text-[#20242C]">
                  Pearson Pairwise Correlation Matrix
                </h4>
                <p className="text-[11px] text-[#89919F]">
                  Coefficients range from -1.0 (inverse correlation) to +1.0 (positive correlation).
                </p>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-2 text-[10px] font-mono text-[#667085]">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded bg-rose-100 border border-rose-200" />
                  Negative
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded bg-gray-100 border border-gray-200" />
                  Neutral
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded bg-emerald-100 border border-emerald-200" />
                  Positive
                </span>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[560px]">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="px-3 py-2 font-medium text-left border-r border-[#E3E6EB] bg-[#F7F8FA] min-w-[140px] text-[#20242C]">
                      Attribute
                    </th>
                    {correlation.columns.map((c) => (
                      <th
                        key={c}
                        className="px-2 py-2 text-center font-mono text-[11px] font-medium text-[#20242C] border-r border-[#E3E6EB] last:border-r-0 min-w-[90px]"
                      >
                        <span className="truncate block max-w-[100px]" title={c}>{c}</span>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E3E6EB]">
                  {correlation.columns.map((rowCol) => (
                    <tr key={rowCol} className="hover:bg-gray-50/50">
                      <td className="px-3 py-2 font-mono text-xs font-semibold text-[#20242C] border-r border-[#E3E6EB] bg-[#F7F8FA] truncate max-w-[180px]">
                        {rowCol}
                      </td>

                      {correlation.columns.map((colCol) => {
                        const r = correlation.matrix[rowCol]?.[colCol] ?? 0;
                        const isHovered = hoveredPair &&
                          ((hoveredPair.r === rowCol && hoveredPair.c === colCol) ||
                           (hoveredPair.r === colCol && hoveredPair.c === rowCol));

                        return (
                          <td
                            key={colCol}
                            onMouseEnter={() => setHoveredPair({ r: rowCol, c: colCol, val: r })}
                            onMouseLeave={() => setHoveredPair(null)}
                            className={`px-2 py-2 text-center font-mono text-xs border-r border-[#E3E6EB] last:border-r-0 transition-colors cursor-default ${
                              getCorrelationColor(r)
                            } ${isHovered ? 'ring-2 ring-[#B98220] z-10' : ''}`}
                            title={`r(${rowCol}, ${colCol}) = ${r}`}
                          >
                            {r.toFixed(2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {hoveredPair && (
              <div className="mt-3 rounded bg-[#F7F8FA] border border-[#E3E6EB] p-2 flex items-center justify-between text-xs">
                <span>
                  Correlation between <strong>{hoveredPair.r}</strong> and <strong>{hoveredPair.c}</strong>:
                </span>
                <span className="font-mono font-semibold text-[#20242C]">
                  r = {hoveredPair.val} ({hoveredPair.val > 0.5 ? 'Strong Positive' : hoveredPair.val < -0.5 ? 'Strong Negative' : 'Moderate / Weak'})
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
