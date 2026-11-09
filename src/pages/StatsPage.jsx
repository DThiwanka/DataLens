import StatsMatrix from '../components/StatsMatrix';

export default function StatsPage({
  data = [],
  columnProfiles = [],
  fileName = 'dataset.csv',
}) {
  return (
    <div className="space-y-4">
      {/* Context Header */}
      <div className="border-b border-[#E3E6EB] pb-3">
        <h2 className="text-lg font-semibold tracking-tight text-[#20242C]">
          Statistical Matrix & Correlation
        </h2>
        <p className="mt-0.5 text-xs text-[#667085]">
          {fileName} · Descriptive parameters, quartile distributions, outlier fences, and Pearson correlation coefficients.
        </p>
      </div>

      <StatsMatrix
        data={data}
        columnProfiles={columnProfiles}
      />
    </div>
  );
}
