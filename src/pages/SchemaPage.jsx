import { useState, useMemo } from 'react';
import {
  Database,
  Download,
  Copy,
  Check,
  Key,
  Hash,
  Type,
  Calendar,
  ToggleLeft,
  Search,
  BarChart2,
} from 'lucide-react';
import { exportToCsv } from '../services/csvExporter.js';
import { formatNumber, formatBytes } from '../utils/formatters.js';

export default function SchemaPage({
  data = [],
  columns = [],
  columnProfiles = [],
  metadata = {},
  onSelectColumnForChart,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [copiedFormat, setCopiedFormat] = useState(null);

  // Compute schema metrics
  const schemaSummary = useMemo(() => {
    let numeric = 0;
    let text = 0;
    let date = 0;
    let boolean = 0;
    let pkCandidates = 0;

    columnProfiles.forEach((p) => {
      if (p.type === 'numeric') numeric++;
      else if (p.type === 'date') date++;
      else if (p.type === 'boolean') boolean++;
      else text++;

      // Primary key candidate: 100% unique and 0 missing
      if (p.emptyCount === 0 && p.uniquenessPercentage === 100) {
        pkCandidates++;
      }
    });

    return {
      numeric,
      text,
      date,
      boolean,
      pkCandidates,
    };
  }, [columnProfiles]);

  // Filtered column profiles
  const filteredProfiles = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return columnProfiles.filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(q);
      const matchType = selectedType === 'all' || p.type === selectedType;
      return matchSearch && matchType;
    });
  }, [columnProfiles, searchQuery, selectedType]);

  const handleCopy = (format) => {
    let textToCopy = '';
    if (format === 'comma') {
      textToCopy = columns.join(', ');
    } else if (format === 'json') {
      textToCopy = JSON.stringify(columns, null, 2);
    } else if (format === 'sql') {
      const sqlCols = columnProfiles.map((p) => {
        let sqlType = 'VARCHAR(255)';
        if (p.type === 'numeric') sqlType = 'NUMERIC';
        if (p.type === 'date') sqlType = 'TIMESTAMP';
        if (p.type === 'boolean') sqlType = 'BOOLEAN';
        return `  "${p.name}" ${sqlType}`;
      });
      textToCopy = `CREATE TABLE "${metadata?.fileName?.replace(/[^a-zA-Z0-9_]/g, '_') || 'dataset'}" (\n${sqlCols.join(',\n')}\n);`;
    }

    navigator.clipboard.writeText(textToCopy);
    setCopiedFormat(format);
    setTimeout(() => setCopiedFormat(null), 2500);
  };

  const handleExportDictionary = () => {
    const dictRows = columnProfiles.map((p, idx) => ({
      position: idx + 1,
      column_name: p.name,
      inferred_type: p.type,
      total_rows: data.length,
      null_count: p.emptyCount,
      missing_percentage: p.missingPercentage.toFixed(2),
      distinct_count: p.uniqueCount,
      uniqueness_percentage: p.uniquenessPercentage.toFixed(2),
      is_primary_key_candidate: p.emptyCount === 0 && p.uniquenessPercentage === 100 ? 'YES' : 'NO',
      sample_values: (p.topValues || []).slice(0, 3).map((v) => v.value).join('; '),
    }));

    exportToCsv(
      dictRows,
      [
        'position',
        'column_name',
        'inferred_type',
        'total_rows',
        'null_count',
        'missing_percentage',
        'distinct_count',
        'uniqueness_percentage',
        'is_primary_key_candidate',
        'sample_values',
      ],
      'datalens-data-dictionary.csv'
    );
  };

  const getTypeBadge = (type) => {
    switch (type) {
      case 'numeric':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700 border border-blue-200">
            <Hash className="h-3 w-3" />
            Numeric
          </span>
        );
      case 'date':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
            <Calendar className="h-3 w-3" />
            Date
          </span>
        );
      case 'boolean':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-1.5 py-0.5 text-[11px] font-medium text-purple-700 border border-purple-200">
            <ToggleLeft className="h-3 w-3" />
            Boolean
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded bg-[#F1F3F5] px-1.5 py-0.5 text-[11px] font-medium text-[#20242C] border border-[#E3E6EB]">
            <Type className="h-3 w-3 text-[#667085]" />
            Text
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Context Header */}
      <div className="border-b border-[#E3E6EB] pb-3">
        <h2 className="text-lg font-semibold tracking-tight text-[#20242C]">
          Schema & Data Dictionary
        </h2>
        <p className="mt-0.5 text-xs text-[#667085]">
          {metadata?.fileName || 'dataset.csv'} · Comprehensive schema architecture, storage profiling, and constraint verification.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3">
          <span className="text-[11px] font-medium text-[#89919F] block">Total Attributes</span>
          <span className="mt-1 text-xl font-semibold font-mono text-[#20242C] block">
            {columns.length}
          </span>
          <span className="text-[10px] text-[#89919F]">
            Across {formatNumber(data.length, 0)} records
          </span>
        </div>

        <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3">
          <span className="text-[11px] font-medium text-[#89919F] block">Numeric Columns</span>
          <span className="mt-1 text-xl font-semibold font-mono text-blue-700 block">
            {schemaSummary.numeric}
          </span>
          <span className="text-[10px] text-[#89919F]">Calculable quantitative</span>
        </div>

        <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3">
          <span className="text-[11px] font-medium text-[#89919F] block">Text / Categorical</span>
          <span className="mt-1 text-xl font-semibold font-mono text-[#20242C] block">
            {schemaSummary.text}
          </span>
          <span className="text-[10px] text-[#89919F]">Categorical dimensions</span>
        </div>

        <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3">
          <span className="text-[11px] font-medium text-[#89919F] block">Temporal / Dates</span>
          <span className="mt-1 text-xl font-semibold font-mono text-emerald-700 block">
            {schemaSummary.date}
          </span>
          <span className="text-[10px] text-[#89919F]">Time-series dimensions</span>
        </div>

        <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3">
          <span className="text-[11px] font-medium text-[#89919F] block">PK Candidates</span>
          <span className="mt-1 text-xl font-semibold font-mono text-[#B98220] block">
            {schemaSummary.pkCandidates}
          </span>
          <span className="text-[10px] text-[#89919F]">100% unique & non-null</span>
        </div>

        <div className="rounded border border-[#E3E6EB] bg-[#FFFFFF] p-3">
          <span className="text-[11px] font-medium text-[#89919F] block">Memory Size</span>
          <span className="mt-1 text-xl font-semibold font-mono text-[#20242C] block">
            {formatBytes(metadata?.fileSize || data.length * columns.length * 8)}
          </span>
          <span className="text-[10px] text-[#89919F]">Estimated memory</span>
        </div>
      </div>

      {/* Toolbar & Copy Shortcuts */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded border border-[#E3E6EB] bg-[#FFFFFF] p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#89919F]" />
            <input
              type="text"
              placeholder="Search column names..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-7 w-full rounded border border-[#E3E6EB] bg-[#FFFFFF] pl-7 pr-2 text-xs text-[#20242C] placeholder-[#89919F] focus:border-[#B98220] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1">
            {['all', 'numeric', 'text', 'date', 'boolean'].map((type) => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`rounded px-2 py-1 text-xs font-medium capitalize transition-colors ${
                  selectedType === type
                    ? 'bg-[#F1F3F5] text-[#20242C] font-semibold'
                    : 'text-[#667085] hover:bg-[#F7F8FA] hover:text-[#20242C]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Copy / Export actions */}
        <div className="flex items-center gap-1.5 text-xs">
          <button
            onClick={() => handleCopy('comma')}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] transition-colors"
            title="Copy column list as comma-separated values"
          >
            {copiedFormat === 'comma' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3 text-[#89919F]" />}
            <span>CSV cols</span>
          </button>

          <button
            onClick={() => handleCopy('json')}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] transition-colors"
            title="Copy column list as JSON array"
          >
            {copiedFormat === 'json' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3 text-[#89919F]" />}
            <span>JSON</span>
          </button>

          <button
            onClick={() => handleCopy('sql')}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] transition-colors"
            title="Copy as CREATE TABLE SQL DDL statement"
          >
            {copiedFormat === 'sql' ? <Check className="h-3 w-3 text-emerald-600" /> : <Database className="h-3 w-3 text-[#89919F]" />}
            <span>SQL DDL</span>
          </button>

          <button
            onClick={handleExportDictionary}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] transition-colors"
          >
            <Download className="h-3 w-3 text-[#89919F]" />
            <span>Export Dictionary</span>
          </button>
        </div>
      </div>

      {/* Data Dictionary Table */}
      <div className="overflow-hidden rounded border border-[#E3E6EB] bg-[#FFFFFF]">
        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-[#E3E6EB] bg-[#F7F8FA] text-[#667085]">
              <tr>
                <th className="w-10 px-2.5 py-2 font-medium text-center border-r border-[#E3E6EB] text-[#89919F]">
                  #
                </th>
                <th className="px-3 py-2 font-medium text-[#20242C] border-r border-[#E3E6EB]">
                  Attribute Name
                </th>
                <th className="w-28 px-3 py-2 font-medium text-[#667085] border-r border-[#E3E6EB]">
                  Inferred Type
                </th>
                <th className="w-28 px-3 py-2 font-medium text-[#667085] border-r border-[#E3E6EB]">
                  Key Status
                </th>
                <th className="w-32 px-3 py-2 text-right font-medium text-[#667085] border-r border-[#E3E6EB]">
                  Distinct Values
                </th>
                <th className="w-36 px-3 py-2 font-medium text-[#667085] border-r border-[#E3E6EB]">
                  Nullity Rate
                </th>
                <th className="px-3 py-2 font-medium text-[#667085]">
                  Distinct Value Samples
                </th>
                <th className="w-16 px-2 py-2 text-right font-medium text-[#667085]" />
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E3E6EB] text-[#20242C]">
              {filteredProfiles.map((p, idx) => {
                const isPkCandidate = p.emptyCount === 0 && p.uniquenessPercentage === 100;
                return (
                  <tr key={p.name} className="hover:bg-[#F7F8FA]/70 transition-colors">
                    {/* Index */}
                    <td className="px-2.5 py-2 text-center font-mono text-[11px] text-[#89919F] border-r border-[#E3E6EB]">
                      {idx + 1}
                    </td>

                    {/* Column Name */}
                    <td className="px-3 py-2 font-mono text-xs font-semibold text-[#20242C] border-r border-[#E3E6EB]">
                      {p.name}
                    </td>

                    {/* Type */}
                    <td className="px-3 py-2 border-r border-[#E3E6EB]">
                      {getTypeBadge(p.type)}
                    </td>

                    {/* Key status */}
                    <td className="px-3 py-2 border-r border-[#E3E6EB]">
                      {isPkCandidate ? (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#B98220] border border-amber-200">
                          <Key className="h-3 w-3" />
                          PK Candidate
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#89919F]">Standard</span>
                      )}
                    </td>

                    {/* Distinct Count */}
                    <td className="px-3 py-2 text-right font-mono text-xs border-r border-[#E3E6EB] tabular-nums">
                      <span className="font-semibold text-[#20242C]">{formatNumber(p.uniqueCount, 0)}</span>{' '}
                      <span className="text-[10px] text-[#89919F]">({p.uniquenessPercentage.toFixed(0)}%)</span>
                    </td>

                    {/* Nullity Rate */}
                    <td className="px-3 py-2 border-r border-[#E3E6EB]">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className={p.emptyCount > 0 ? 'text-amber-700 font-medium' : 'text-[#89919F]'}>
                            {p.missingPercentage.toFixed(1)}%
                          </span>
                          <span className="text-[10px] text-[#89919F]">
                            {formatNumber(p.emptyCount, 0)} nulls
                          </span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-[#F1F3F5]">
                          <div
                            className={`h-full rounded-full ${p.emptyCount > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                            style={{ width: `${Math.min(100, p.missingPercentage)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Sample values */}
                    <td className="px-3 py-2 border-r border-[#E3E6EB]">
                      <div className="flex flex-wrap gap-1">
                        {(p.topValues || []).slice(0, 3).map((tv, vIdx) => (
                          <span
                            key={vIdx}
                            className="inline-flex items-center rounded border border-[#E3E6EB] bg-[#F7F8FA] px-1.5 py-0.2 text-[10px] font-mono text-[#20242C] truncate max-w-[140px]"
                            title={tv.value}
                          >
                            {tv.value || <em className="text-[#89919F]">(empty)</em>}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Quick chart action */}
                    <td className="px-2 py-2 text-right">
                      {p.type === 'numeric' && onSelectColumnForChart && (
                        <button
                          onClick={() => onSelectColumnForChart(p.name)}
                          className="inline-flex items-center gap-0.5 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-1.5 py-0.5 text-[10px] font-medium text-[#20242C] hover:bg-[#F7F8FA] transition-colors"
                          title="Plot column in Chart Builder"
                        >
                          <BarChart2 className="h-3 w-3 text-[#667085]" />
                          <span>Chart</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
