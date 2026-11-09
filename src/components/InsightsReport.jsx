/**
 * DataLens AI - Automated Insights & Executive Summary Component
 * Displays automated narrative findings, KPI scorecards, Pareto dynamics,
 * anomaly alerts, and one-click print/markdown report export.
 */

import { useState, useMemo } from 'react';
import {
  Sparkles,
  Printer,
  Copy,
  Check,
  AlertTriangle,
  TrendingUp,
  PieChart,
  ShieldCheck,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { generateAutomatedInsights } from '../services/insightsEngine.js';

export default function InsightsReport({
  data = [],
  columns = [],
  profile = null,
  fileName = 'dataset.csv',
}) {
  const insights = useMemo(() => {
    return generateAutomatedInsights(data, columns, profile);
  }, [data, columns, profile]);

  const [copied, setCopied] = useState(false);
  const [filterCategory, setFilterCategory] = useState('all');

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(insights.executiveMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredFindings = filterCategory === 'all'
    ? insights.findings
    : insights.findings.filter((f) => f.category === filterCategory);

  const categoryIcons = {
    anomaly: AlertTriangle,
    pareto: PieChart,
    correlation: TrendingUp,
    hygiene: ShieldCheck,
    distribution: Info,
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E6EB] bg-[#FFFFFF] p-4 shadow-xs print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-[#B98220]/15 text-[#B98220]">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-sm font-semibold text-[#20242C]">Executive Briefing & Automated Insights</h2>
          </div>
          <p className="text-xs text-[#667085] mt-0.5">
            Algorithmic patterns, Pareto distributions, anomaly detections, and narrative synthesis for {fileName}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyMarkdown}
            className="flex items-center gap-1.5 rounded border border-[#E3E6EB] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#20242C] hover:bg-[#F7F8FA] transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-[#667085]" />}
            <span>{copied ? 'Copied' : 'Copy Report Markdown'}</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded bg-[#20242C] px-3 py-1.5 text-xs font-medium text-[#F7F8FA] hover:bg-[#323842] transition-colors"
          >
            <Printer className="h-3.5 w-3.5 text-[#B98220]" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {insights.kpis.map((kpi, idx) => (
          <div key={idx} className="rounded-lg border border-[#E3E6EB] bg-[#FFFFFF] p-3.5 shadow-xs">
            <span className="text-[11px] font-medium text-[#667085]">{kpi.label}</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-xl font-bold tracking-tight text-[#20242C]">{kpi.value}</span>
            </div>
            <p className="mt-1 text-[11px] text-[#89919F] truncate">{kpi.subtext}</p>
          </div>
        ))}
      </div>

      {/* Executive Narrative Callout */}
      <div className="rounded-lg border border-[#E3E6EB] bg-[#FFFFFF] p-4 shadow-xs">
        <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-[#20242C]">
          <CheckCircle2 className="h-4 w-4 text-[#B98220]" />
          <span>Executive Summary Narrative</span>
        </div>
        <p className="text-xs text-[#20242C] leading-relaxed bg-[#F7F8FA] p-3 rounded border border-[#E3E6EB]">
          {insights.narrative}
        </p>
      </div>

      {/* Findings Filters & Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#20242C]">
            Automated Findings ({insights.findings.length})
          </h3>

          <div className="flex items-center gap-1 text-[11px] print:hidden">
            {[
              { id: 'all', label: 'All' },
              { id: 'anomaly', label: 'Anomalies' },
              { id: 'pareto', label: 'Pareto' },
              { id: 'correlation', label: 'Correlations' },
              { id: 'hygiene', label: 'Hygiene' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterCategory(tab.id)}
                className={`rounded px-2.5 py-1 font-medium transition-colors ${
                  filterCategory === tab.id
                    ? 'bg-[#20242C] text-[#F7F8FA]'
                    : 'bg-[#FFFFFF] border border-[#E3E6EB] text-[#667085] hover:text-[#20242C]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredFindings.length === 0 ? (
          <div className="rounded-lg border border-[#E3E6EB] bg-[#FFFFFF] p-8 text-center text-xs text-[#89919F]">
            No findings detected under category &apos;{filterCategory}&apos;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredFindings.map((finding) => {
              const Icon = categoryIcons[finding.category] || Info;
              const severityClasses = {
                high: 'border-red-200 bg-red-50/40 text-red-700',
                medium: 'border-amber-200 bg-amber-50/40 text-amber-800',
                info: 'border-[#E3E6EB] bg-[#FFFFFF] text-[#20242C]',
                low: 'border-blue-200 bg-blue-50/40 text-blue-800',
              };

              return (
                <div
                  key={finding.id}
                  className={`rounded-lg border p-3.5 shadow-xs transition-shadow ${
                    severityClasses[finding.severity] || severityClasses.info
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="p-1 rounded bg-[#F7F8FA] border border-[#E3E6EB] shrink-0">
                      <Icon className="h-4 w-4 text-[#B98220]" />
                    </span>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-semibold text-[#20242C]">{finding.title}</h4>
                        <span className="rounded bg-[#F1F3F5] px-1.5 py-0.5 text-[10px] font-medium uppercase text-[#667085]">
                          {finding.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#667085] leading-relaxed">
                        {finding.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
