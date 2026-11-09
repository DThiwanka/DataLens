/**
 * DataLens AI - Pivot Table & Cross-Tabulation Engine
 * Client-side calculation of multi-dimensional aggregated matrices.
 */

import { isNullOrEmpty } from '../utils/dataTypes.js';

export const PIVOT_AGGREGATORS = [
  { value: 'sum', label: 'Sum' },
  { value: 'avg', label: 'Average' },
  { value: 'count', label: 'Count of records' },
  { value: 'min', label: 'Minimum' },
  { value: 'max', label: 'Maximum' },
  { value: 'median', label: 'Median' },
];

/**
 * Calculates aggregate value for an array of numbers based on chosen aggregator.
 */
function aggregateValues(numbers, aggregator) {
  if (!numbers || numbers.length === 0) return null;

  switch (aggregator) {
    case 'count':
      return numbers.length;
    case 'sum':
      return numbers.reduce((acc, val) => acc + val, 0);
    case 'avg':
      return numbers.reduce((acc, val) => acc + val, 0) / numbers.length;
    case 'min':
      return Math.min(...numbers);
    case 'max':
      return Math.max(...numbers);
    case 'median': {
      const sorted = [...numbers].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }
    default:
      return numbers.reduce((acc, val) => acc + val, 0);
  }
}

/**
 * Builds a two-dimensional pivot table from flat rows.
 * @param {Array<Object>} data - Active dataset rows
 * @param {string} rowField - Dimension for table rows
 * @param {string|null} colField - Optional dimension for table columns
 * @param {string} valField - Numerical metric column to aggregate
 * @param {string} aggregator - 'sum' | 'avg' | 'count' | 'min' | 'max' | 'median'
 * @param {number} topLimit - Max row/col categories to prevent browser DOM exhaustion
 */
export function buildPivotTable(
  data = [],
  rowField,
  colField = null,
  valField = '',
  aggregator = 'sum',
  topLimit = 50
) {
  if (!data || data.length === 0 || !rowField) {
    return {
      rowKeys: [],
      colKeys: [],
      cells: {},
      rowTotals: {},
      colTotals: {},
      grandTotal: null,
      minCell: null,
      maxCell: null,
    };
  }

  const rowFreq = new Map();
  const colFreq = new Map();
  const cellBuckets = new Map(); // key: `${rKey}\x1f${cKey}` -> array of numbers
  const allValues = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];

    const rawR = row[rowField];
    const rKey = isNullOrEmpty(rawR) ? '(blank)' : String(rawR).trim();

    let cKey = 'Total';
    if (colField && colField !== rowField) {
      const rawC = row[colField];
      cKey = isNullOrEmpty(rawC) ? '(blank)' : String(rawC).trim();
    }

    rowFreq.set(rKey, (rowFreq.get(rKey) || 0) + 1);
    colFreq.set(cKey, (colFreq.get(cKey) || 0) + 1);

    const bucketKey = `${rKey}\x1f${cKey}`;
    let bucket = cellBuckets.get(bucketKey);
    if (!bucket) {
      bucket = [];
      cellBuckets.set(bucketKey, bucket);
    }

    if (aggregator === 'count') {
      bucket.push(1);
      allValues.push(1);
    } else {
      const rawV = valField ? row[valField] : null;
      if (!isNullOrEmpty(rawV)) {
        const cleanV = String(rawV).replace(/[$,\s%]/g, '');
        const num = Number(cleanV);
        if (!isNaN(num)) {
          bucket.push(num);
          allValues.push(num);
        }
      }
    }
  }

  // Sort rows & columns by frequency or limit to top N
  let rowKeys = Array.from(rowFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key);

  if (topLimit > 0 && rowKeys.length > topLimit) {
    rowKeys = rowKeys.slice(0, topLimit);
  }

  let colKeys = Array.from(colFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key);

  if (topLimit > 0 && colKeys.length > topLimit) {
    colKeys = colKeys.slice(0, topLimit);
  }

  const cells = {};
  const rowAggList = {};
  const colAggList = {};
  let minCell = null;
  let maxCell = null;

  rowKeys.forEach((r) => {
    cells[r] = {};
    rowAggList[r] = [];
  });

  colKeys.forEach((c) => {
    colAggList[c] = [];
  });

  rowKeys.forEach((r) => {
    colKeys.forEach((c) => {
      const bucketKey = `${r}\x1f${c}`;
      const nums = cellBuckets.get(bucketKey) || [];
      const val = aggregateValues(nums, aggregator);
      cells[r][c] = val;

      if (val !== null && typeof val === 'number') {
        rowAggList[r].push(...nums);
        colAggList[c].push(...nums);

        if (minCell === null || val < minCell) minCell = val;
        if (maxCell === null || val > maxCell) maxCell = val;
      }
    });
  });

  // Calculate subtotals
  const rowTotals = {};
  rowKeys.forEach((r) => {
    rowTotals[r] = aggregateValues(rowAggList[r], aggregator);
  });

  const colTotals = {};
  colKeys.forEach((c) => {
    colTotals[c] = aggregateValues(colAggList[c], aggregator);
  });

  const grandTotal = aggregateValues(allValues, aggregator);

  return {
    rowKeys,
    colKeys,
    cells,
    rowTotals,
    colTotals,
    grandTotal,
    minCell,
    maxCell,
    hasColumns: Boolean(colField && colField !== rowField),
  };
}
