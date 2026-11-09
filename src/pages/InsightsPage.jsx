import InsightsReport from '../components/InsightsReport';

export default function InsightsPage({
  data,
  columns,
  profile,
  fileName,
}) {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#20242C]">Automated Insights & Report</h1>
        <p className="text-xs text-[#667085] mt-1">
          Algorithmic data narrative, Pareto concentration analysis, anomaly alerts, and printable executive summary for {fileName}.
        </p>
      </div>

      <InsightsReport
        data={data}
        columns={columns}
        profile={profile}
        fileName={fileName}
      />
    </div>
  );
}
