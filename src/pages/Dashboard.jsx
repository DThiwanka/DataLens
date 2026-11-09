import {
  Table2,
  BarChart2,
  Wand2,
  TableCellsSplit,
  Sigma,
  Database,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Layers,
  Terminal,
  Sparkles,
} from 'lucide-react';
import ColumnProfile from '../components/ColumnProfile';
import { formatNumber, formatBytes } from '../utils/formatters.js';

export default function Dashboard({
  profile,
  onNavigateToTab,
  onSelectColumnForChart,
}) {
  if (!profile) return null;

  const {
    rowCount,
    columnCount,
    missingCells,
    missingRate,
    duplicateRows,
    healthScore,
    typeDistribution,
    columnProfiles,
    metadata,
  } = profile;

  const getHealthBadge = (score) => {
    if (score >= 90) return { label: 'High quality', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (score >= 75) return { label: 'Good', color: 'text-blue-700 bg-blue-50 border-blue-200' };
    if (score >= 50) return { label: 'Moderate', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    return { label: 'Needs attention', color: 'text-red-700 bg-red-50 border-red-200' };
  };

  const healthBadge = getHealthBadge(healthScore);

  // Derive quick data health insights
  const columnsWithMissing = columnProfiles.filter((p) => p.emptyCount > 0);
  const potentialKeys = columnProfiles.filter((p) => p.emptyCount === 0 && p.uniquenessPercentage === 100);

  const workspaceTools = [
    {
      id: 'explorer',
      title: 'Data Explorer',
      description: 'Query, multi-column filter, natural sort, and paginate raw records.',
      icon: Table2,
      stat: `${formatNumber(rowCount, 0)} records`,
    },
    {
      id: 'sql',
      title: 'SQL Studio',
      description: 'Execute in-browser ANSI SQL queries with joins, aggregates, and grouping.',
      icon: Terminal,
      stat: 'ANSI SQL',
    },
    {
      id: 'pivot',
      title: 'Pivot Table',
      description: 'Multi-dimensional cross-tabulation, aggregation, and subtotal matrices.',
      icon: TableCellsSplit,
      stat: `${columnCount} dimensions`,
    },
    {
      id: 'charts',
      title: 'Chart Builder',
      description: 'Visual distributions, time-series, bar comparisons, and aggregates.',
      icon: BarChart2,
      stat: `${typeDistribution.numeric} numeric`,
    },
    {
      id: 'statistics',
      title: 'Statistics & Correlation',
      description: 'Descriptive stats, quartiles, IQR outliers, and Pearson correlation heatmap.',
      icon: Sigma,
      stat: `${typeDistribution.numeric} variables`,
    },
    {
      id: 'insights',
      title: 'Automated Insights',
      description: 'Executive narrative, Pareto distributions, anomaly alerts, and printable report.',
      icon: Sparkles,
      stat: 'AI Report',
    },
    {
      id: 'schema',
      title: 'Schema & Dictionary',
      description: 'Inferred types, primary key candidates, and SQL DDL / JSON exports.',
      icon: Database,
      stat: `${columnCount} attributes`,
    },
    {
      id: 'cleaning',
      title: 'Cleaning Studio',
      description: 'Deduplication, feature formulas, imputation, and column formatting.',
      icon: Wand2,
      stat: missingCells > 0 ? `${formatNumber(missingCells, 0)} nulls` : 'Clean',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Header & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E3E6EB] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-[#20242C]">
              {metadata?.fileName || 'Active Dataset'}
            </h2>
            <span className="rounded border border-[#E3E6EB] bg-[#F1F3F5] px-1.5 py-0.5 text-[11px] font-mono text-[#667085]">
              {metadata?.delimiter === '\t' ? 'TSV' : 'CSV'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#667085]">
            {metadata?.fileName || 'dataset.csv'} · {metadata?.fileSize ? formatBytes(metadata.fileSize) : 'in-memory'} · {formatNumber(rowCount, 0)} rows · {columnCount} columns
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigateToTab('explorer')}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-3 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] hover:border-[#D1D5DB] transition-colors"
          >
            <Table2 className="h-3.5 w-3.5 text-[#667085]" />
            <span>Explore data</span>
          </button>

          <button
            onClick={() => onNavigateToTab('pivot')}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-3 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] hover:border-[#D1D5DB] transition-colors"
          >
            <TableCellsSplit className="h-3.5 w-3.5 text-[#667085]" />
            <span>Pivot table</span>
          </button>

          <button
            onClick={() => onNavigateToTab('charts')}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-3 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] hover:border-[#D1D5DB] transition-colors"
          >
            <BarChart2 className="h-3.5 w-3.5 text-[#667085]" />
            <span>Create chart</span>
          </button>

          {(missingCells > 0 || duplicateRows > 0) && (
            <button
              onClick={() => onNavigateToTab('cleaning')}
              className="inline-flex h-8 items-center gap-1.5 rounded bg-[#B98220] px-3 text-xs font-medium text-white hover:bg-[#9D6D17] transition-colors shadow-xs"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Clean data</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Analytical Summary Bar */}
      <div className="overflow-hidden rounded border border-[#E3E6EB] bg-[#FFFFFF]">
        <div className="grid grid-cols-2 divide-y divide-[#E3E6EB] sm:grid-cols-4 sm:divide-y-0 sm:divide-x divide-[#E3E6EB]">
          {/* Metric 1: Rows */}
          <div className="p-3.5">
            <span className="text-[11px] font-medium text-[#89919F] block">Total records</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl font-semibold tracking-tight text-[#20242C] font-mono">
                {formatNumber(rowCount, 0)}
              </span>
              <span className="text-xs text-[#89919F]">rows</span>
            </div>
            <span className="text-[11px] text-[#667085] mt-0.5 block">
              In-browser active dataset
            </span>
          </div>

          {/* Metric 2: Columns */}
          <div className="p-3.5">
            <span className="text-[11px] font-medium text-[#89919F] block">Schema breakdown</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl font-semibold tracking-tight text-[#20242C] font-mono">
                {columnCount}
              </span>
              <span className="text-xs text-[#89919F]">columns</span>
            </div>
            <span className="text-[11px] text-[#667085] mt-0.5 block">
              {typeDistribution.numeric} numeric · {typeDistribution.text} text {typeDistribution.date ? `· ${typeDistribution.date} date` : ''}
            </span>
          </div>

          {/* Metric 3: Data Quality & Missing */}
          <div className="p-3.5">
            <span className="text-[11px] font-medium text-[#89919F] block">Completeness</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl font-semibold tracking-tight text-[#20242C] font-mono">
                {(100 - missingRate).toFixed(1)}%
              </span>
              {missingCells > 0 && (
                <span className="text-[11px] font-mono text-amber-700">
                  ({formatNumber(missingCells, 0)} empty)
                </span>
              )}
            </div>
            <span className="text-[11px] text-[#667085] mt-0.5 block">
              {duplicateRows > 0 ? `${duplicateRows} duplicate rows` : '0 duplicates'}
            </span>
          </div>

          {/* Metric 4: Health Score */}
          <div className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#89919F]">Quality index</span>
              <span className={`inline-flex items-center rounded border px-1.5 py-0.2 text-[10px] font-medium ${healthBadge.color}`}>
                {healthBadge.label}
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-xl font-semibold tracking-tight text-[#20242C] font-mono">
                {healthScore}
              </span>
              <span className="text-xs text-[#89919F]">/ 100</span>
            </div>
            <span className="text-[11px] text-[#667085] mt-0.5 block">
              Calculated from active profiles
            </span>
          </div>
        </div>
      </div>

      {/* Workspace Quick-Access Tools Grid */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#20242C]">
            Workspace Modules
          </h3>
          <span className="text-[11px] text-[#89919F]">
            Select a specialized tool to work with this dataset
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {workspaceTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                onClick={() => onNavigateToTab(tool.id)}
                className="group flex flex-col justify-between rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3.5 text-left transition-all hover:border-[#B98220]/60 hover:bg-[#F7F8FA]"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded bg-[#F1F3F5] text-[#20242C] group-hover:bg-amber-50 group-hover:text-[#B98220] transition-colors">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-semibold text-[#20242C]">
                        {tool.title}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-[#89919F] bg-[#F1F3F5] px-1.5 py-0.2 rounded">
                      {tool.stat}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#667085] leading-relaxed">
                    {tool.description}
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-[#B98220] group-hover:text-[#9D6D17]">
                  <span>Open workspace</span>
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dataset Health & Structural Insights Banner */}
      <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between border-b border-[#E3E6EB] pb-2">
          <div className="flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-[#667085]" />
            <h4 className="text-xs font-semibold text-[#20242C]">
              Structural Integrity & Key Findings
            </h4>
          </div>
          <span className="text-[11px] font-mono text-[#89919F]">
            Automatic automated audit
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          {/* Item 1: Missing data */}
          <div className="rounded bg-[#F7F8FA] border border-[#E3E6EB] p-2.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#89919F]">Missing Values</span>
              {missingCells > 0 ? (
                <span className="text-amber-700 font-medium font-mono text-[11px]">
                  {formatNumber(missingCells, 0)} cells
                </span>
              ) : (
                <span className="text-emerald-700 font-medium text-[11px] flex items-center gap-0.5">
                  <CheckCircle2 className="h-3 w-3" /> 100% Complete
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#667085]">
              {columnsWithMissing.length > 0
                ? `${columnsWithMissing.length} of ${columnCount} columns have empty entries.`
                : 'Zero empty or blank values detected across any column.'}
            </p>
          </div>

          {/* Item 2: Duplicates */}
          <div className="rounded bg-[#F7F8FA] border border-[#E3E6EB] p-2.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#89919F]">Row Uniqueness</span>
              {duplicateRows > 0 ? (
                <span className="text-amber-700 font-medium font-mono text-[11px] flex items-center gap-0.5">
                  <AlertTriangle className="h-3 w-3" /> {duplicateRows} duplicates
                </span>
              ) : (
                <span className="text-emerald-700 font-medium text-[11px] flex items-center gap-0.5">
                  <CheckCircle2 className="h-3 w-3" /> Unique Records
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#667085]">
              {duplicateRows > 0
                ? 'Identical duplicate records found. Can be removed in Cleaning Studio.'
                : 'No duplicated identical records found.'}
            </p>
          </div>

          {/* Item 3: Key Candidates */}
          <div className="rounded bg-[#F7F8FA] border border-[#E3E6EB] p-2.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#89919F]">Primary Key Candidates</span>
              <span className="font-mono font-medium text-[#20242C] text-[11px]">
                {potentialKeys.length} found
              </span>
            </div>
            <p className="text-[11px] text-[#667085] truncate">
              {potentialKeys.length > 0
                ? potentialKeys.map((k) => k.name).join(', ')
                : 'No single column is 100% unique & non-null.'}
            </p>
          </div>
        </div>
      </div>

      {/* Structured Column Schema & Quality Inspector */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#20242C]">Column Schema & Profiling</h3>
            <p className="text-xs text-[#89919F]">
              Inferred types, missing rates, and value distributions across {columnProfiles.length} columns.
            </p>
          </div>
          <button
            onClick={() => onNavigateToTab('schema')}
            className="text-xs font-medium text-[#B98220] hover:underline"
          >
            Open Data Dictionary →
          </button>
        </div>

        <ColumnProfile
          profiles={columnProfiles}
          onSelectColumnForChart={onSelectColumnForChart}
        />
      </div>
    </div>
  );
}
