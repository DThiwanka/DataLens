/**
 * DataLens AI - SQL Studio Component
 * Interactive client-side SQL console with schema drawer, starter templates,
 * timing metrics, and export/promotion workflows.
 */

import { useState, useMemo } from 'react';
import {
  Play,
  RotateCcw,
  Download,
  Copy,
  Check,
  Code,
  Table as TableIcon,
  ChevronLeft,
  ChevronRight,
  Database,
  ArrowRight,
  Terminal,
} from 'lucide-react';
import { executeQuery, getStarterQueries } from '../services/sqlEngine.js';
import { exportToCsv } from '../services/csvExporter.js';

export default function SqlStudio({
  data = [],
  columns = [],
  fileName = 'dataset.csv',
  onPromoteToActive,
}) {
  const starterQueries = useMemo(() => getStarterQueries(columns, data), [columns, data]);

  const defaultSql = useMemo(() => {
    return starterQueries[0]?.sql || `SELECT *\nFROM data\nLIMIT 25`;
  }, [starterQueries]);

  const [query, setQuery] = useState(defaultSql);
  const [queryResult, setQueryResult] = useState(null);
  const [error, setError] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  // Run the current query
  const handleExecute = () => {
    setIsExecuting(true);
    setError(null);

    // Use requestAnimationFrame for responsive UI update
    requestAnimationFrame(() => {
      try {
        const result = executeQuery(query, data, columns);
        setQueryResult(result);
        setCurrentPage(1);
      } catch (err) {
        setError(err.message || 'Error executing SQL query.');
        setQueryResult(null);
      } finally {
        setIsExecuting(false);
      }
    });
  };

  // Keyboard shortcut Ctrl+Enter / Cmd+Enter to execute
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleExecute();
    }
  };

  // Copy JSON to clipboard
  const handleCopyJson = () => {
    if (!queryResult || queryResult.data.length === 0) return;
    navigator.clipboard.writeText(JSON.stringify(queryResult.data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Export results to CSV
  const handleExportCsv = () => {
    if (!queryResult || queryResult.data.length === 0) return;
    exportToCsv(queryResult.data, queryResult.columns, 'datalens-sql-query-results.csv');
  };

  // Insert column name into editor
  const handleInsertColumn = (col) => {
    setQuery((prev) => `${prev} ${col}`);
  };

  // Paginated Results
  const totalRows = queryResult?.data?.length || 0;
  const totalPages = Math.max(1, Math.ceil(totalRows / rowsPerPage));
  const pageStart = (currentPage - 1) * rowsPerPage;
  const paginatedRows = queryResult?.data?.slice(pageStart, pageStart + rowsPerPage) || [];

  return (
    <div className="space-y-4">
      {/* Top Banner & Starter Templates */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E6EB] bg-[#FFFFFF] p-3 shadow-xs">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded bg-[#20242C] text-[#F7F8FA]">
            <Terminal className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-semibold text-[#20242C]">SQL Query Studio</h2>
            <p className="text-[11px] text-[#667085]">
              Query {fileName} records directly in memory using standard ANSI SQL syntax
            </p>
          </div>
        </div>

        {/* Quick Template Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[#89919F] font-medium mr-1">Starters:</span>
          {starterQueries.map((template, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQuery(template.sql);
                setError(null);
              }}
              title={template.description}
              className="rounded border border-[#E3E6EB] bg-[#F7F8FA] px-2 py-1 text-[11px] font-medium text-[#20242C] hover:border-[#B98220] hover:bg-[#FFFFFF] transition-colors"
            >
              {template.title}
            </button>
          ))}
        </div>
      </div>

      {/* Main Studio Grid: SQL Editor (Left) & Schema Reference (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Editor Area (3 cols) */}
        <div className="lg:col-span-3 space-y-2">
          <div className="relative rounded-lg border border-[#E3E6EB] bg-[#FFFFFF] shadow-xs overflow-hidden">
            {/* Editor Toolbar */}
            <div className="flex items-center justify-between border-b border-[#E3E6EB] bg-[#F7F8FA] px-3 py-2 text-xs">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#667085]">
                <Code className="h-3.5 w-3.5 text-[#B98220]" />
                <span>QUERY CONSOLE (FROM data)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#89919F] hidden sm:inline">
                  Press <kbd className="rounded border border-[#E3E6EB] bg-[#FFFFFF] px-1 py-0.5 text-[10px] font-mono">Ctrl+Enter</kbd> to run
                </span>
                <button
                  onClick={() => setQuery(defaultSql)}
                  className="rounded p-1 text-[#667085] hover:bg-[#E3E6EB] hover:text-[#20242C] transition-colors"
                  title="Reset to default SQL"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* SQL Textarea */}
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={7}
              placeholder="SELECT * FROM data WHERE Sales > 100 ORDER BY Sales DESC LIMIT 50"
              className="w-full resize-y bg-[#FFFFFF] p-3 font-mono text-xs text-[#20242C] outline-none border-none focus:ring-0 leading-relaxed"
              spellCheck={false}
            />

            {/* Action Bar */}
            <div className="flex items-center justify-between border-t border-[#E3E6EB] bg-[#F7F8FA] px-3 py-2 text-xs">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExecute}
                  disabled={isExecuting}
                  className="flex items-center gap-1.5 rounded bg-[#20242C] px-3.5 py-1.5 font-medium text-[#F7F8FA] hover:bg-[#323842] active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5 text-[#B98220]" />
                  <span>{isExecuting ? 'Executing...' : 'Run Query'}</span>
                </button>

                {queryResult && (
                  <div className="flex items-center gap-2 text-[11px] text-[#667085]">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>{queryResult.rowCount.toLocaleString()} row{queryResult.rowCount === 1 ? '' : 's'}</span>
                    <span>·</span>
                    <span>{queryResult.executionTimeMs} ms</span>
                  </div>
                )}
              </div>

              {queryResult && queryResult.rowCount > 0 && (
                <div className="flex items-center gap-1.5">
                  {onPromoteToActive && (
                    <button
                      onClick={() => onPromoteToActive(queryResult.data, queryResult.columns)}
                      className="flex items-center gap-1 rounded border border-[#B98220]/40 bg-amber-50/50 px-2.5 py-1 text-[11px] font-medium text-[#B98220] hover:bg-amber-100/60 transition-colors"
                      title="Use this query result as the active working dataset across DataLens"
                    >
                      <ArrowRight className="h-3 w-3" />
                      <span>Use as Active Dataset</span>
                    </button>
                  )}

                  <button
                    onClick={handleCopyJson}
                    className="flex items-center gap-1 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#667085] hover:text-[#20242C] hover:bg-[#F7F8FA] transition-colors"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? 'Copied' : 'JSON'}</span>
                  </button>

                  <button
                    onClick={handleExportCsv}
                    className="flex items-center gap-1 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#667085] hover:text-[#20242C] hover:bg-[#F7F8FA] transition-colors"
                  >
                    <Download className="h-3 w-3" />
                    <span>CSV</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <span className="font-semibold">Query Error:</span> {error}
            </div>
          )}
        </div>

        {/* Schema Column Reference (1 col) */}
        <div className="rounded-lg border border-[#E3E6EB] bg-[#FFFFFF] p-3 shadow-xs">
          <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-[#20242C]">
            <Database className="h-3.5 w-3.5 text-[#B98220]" />
            <span>Schema Reference ({columns.length})</span>
          </div>
          <p className="text-[11px] text-[#89919F] mb-2 leading-relaxed">
            Click any column to append to your query:
          </p>
          <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
            {columns.map((col) => (
              <button
                key={col}
                onClick={() => handleInsertColumn(col)}
                className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs font-mono text-[#667085] hover:bg-[#F7F8FA] hover:text-[#20242C] transition-colors"
              >
                <span className="truncate">{col}</span>
                <span className="text-[10px] text-[#89919F]">+</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Table */}
      {queryResult && (
        <div className="rounded-lg border border-[#E3E6EB] bg-[#FFFFFF] shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E3E6EB] bg-[#F7F8FA] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <TableIcon className="h-4 w-4 text-[#B98220]" />
              <span className="font-semibold text-[#20242C]">Query Results</span>
              <span className="rounded bg-[#E3E6EB] px-1.5 py-0.5 text-[10px] font-medium text-[#667085]">
                {queryResult.rowCount} rows · {queryResult.columns.length} cols
              </span>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-[11px] text-[#89919F]">
                  <span>Show</span>
                  <select
                    value={rowsPerPage}
                    onChange={(e) => {
                      setRowsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="rounded border border-[#E3E6EB] bg-[#FFFFFF] px-1 py-0.5 text-[10px] text-[#20242C]"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
                <span className="text-[11px] text-[#89919F]">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="rounded border border-[#E3E6EB] p-1 text-[#667085] hover:bg-[#FFFFFF] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="rounded border border-[#E3E6EB] p-1 text-[#667085] hover:bg-[#FFFFFF] disabled:opacity-40"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Table Data */}
          <div className="overflow-x-auto">
            {queryResult.data.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#89919F]">
                Query executed successfully, but returned 0 records matching the criteria.
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E3E6EB] bg-[#F7F8FA]/60 text-[11px] font-semibold text-[#667085]">
                    <th className="py-2 px-3 text-center w-12 text-[#89919F]">#</th>
                    {queryResult.columns.map((col) => (
                      <th key={col} className="py-2 px-3 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E6EB]">
                  {paginatedRows.map((row, rowIdx) => (
                    <tr key={rowIdx} className="hover:bg-[#F7F8FA] transition-colors">
                      <td className="py-2 px-3 text-center text-[10px] text-[#89919F] font-mono">
                        {pageStart + rowIdx + 1}
                      </td>
                      {queryResult.columns.map((col) => (
                        <td key={col} className="py-2 px-3 whitespace-nowrap text-[#20242C] font-mono text-[11px]">
                          {row[col] !== null && row[col] !== undefined ? String(row[col]) : (
                            <span className="text-[#89919F] italic font-sans">(null)</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
