import PivotTable from '../components/PivotTable';

export default function PivotTablePage({
  data = [],
  filteredData = null,
  isFiltered = false,
  columns = [],
  columnProfiles = [],
  fileName = 'dataset.csv',
}) {
  return (
    <div className="space-y-4">
      {/* Context Header */}
      <div className="border-b border-[#E3E6EB] pb-3">
        <h2 className="text-lg font-semibold tracking-tight text-[#20242C]">
          Pivot & Grouping Studio
        </h2>
        <p className="mt-0.5 text-xs text-[#667085]">
          {fileName} · Multi-dimensional cross-tabulation, aggregation summaries, and custom matrix views.
        </p>
      </div>

      <PivotTable
        data={data}
        filteredData={filteredData}
        isFiltered={isFiltered}
        columns={columns}
        columnProfiles={columnProfiles}
      />
    </div>
  );
}
