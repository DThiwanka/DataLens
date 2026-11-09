import SqlStudio from '../components/SqlStudio';

export default function SqlStudioPage({
  data,
  columns,
  fileName,
  onPromoteToActive,
}) {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#20242C]">SQL Studio</h1>
        <p className="text-xs text-[#667085] mt-1">
          Write declarative ANSI SQL queries against {fileName} with grouping, aggregates, and export.
        </p>
      </div>

      <SqlStudio
        data={data}
        columns={columns}
        fileName={fileName}
        onPromoteToActive={onPromoteToActive}
      />
    </div>
  );
}
