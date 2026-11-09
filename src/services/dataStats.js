/**
 * DataLens AI - Statistical Matrix & Correlation Engine
 * Computes deep parametric and non-parametric descriptive statistics,
 * outlier distributions, and Pearson correlation coefficients in the browser.
 */

import { isNullOrEmpty, isNumeric } from '../utils/dataTypes.js';

/**
 * Calculates percentile using linear interpolation between nearest ranks.
 */
function calculatePercentile(sortedAsc, p) {
  if (sortedAsc.length === 0) return null;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const index = (p / 100) * (sortedAsc.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  return sortedAsc[lower] * (1 - weight) + sortedAsc[upper] * weight;
}

/**
 * Calculates sample variance and standard deviation.
 */
function calculateVarianceAndStdDev(numbers, mean) {
  const n = numbers.length;
  if (n < 2) return { variance: 0, stdDev: 0 };
  const sumSq = numbers.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
  const variance = sumSq / (n - 1);
  return { variance, stdDev: Math.sqrt(variance) };
}

/**
 * Calculates Fisher-Pearson coefficient of skewness.
 */
function calculateSkewness(numbers, mean, stdDev) {
  const n = numbers.length;
  if (n < 3 || stdDev === 0) return 0;
  const m3 = numbers.reduce((acc, v) => acc + Math.pow((v - mean) / stdDev, 3), 0);
  return (n / ((n - 1) * (n - 2))) * m3;
}

/**
 * Computes comprehensive descriptive statistics across all numerical columns.
 * @param {Array<Object>} data - Active dataset records
 * @param {Array<string>} numericCols - Array of numerical column names
 */
export function computeDescriptiveStats(data = [], numericCols = []) {
  if (!data || data.length === 0 || !numericCols || numericCols.length === 0) {
    return [];
  }

  const results = [];

  for (let c = 0; c < numericCols.length; c++) {
    const colName = numericCols[c];
    const numbers = [];
    let nullCount = 0;
    let zeroCount = 0;
    let negativeCount = 0;

    for (let r = 0; r < data.length; r++) {
      const rawVal = data[r][colName];
      if (isNullOrEmpty(rawVal)) {
        nullCount++;
      } else {
        const cleanVal = String(rawVal).replace(/[$,\s%]/g, '');
        if (isNumeric(cleanVal)) {
          const num = Number(cleanVal);
          numbers.push(num);
          if (num === 0) zeroCount++;
          if (num < 0) negativeCount++;
        } else {
          nullCount++;
        }
      }
    }

    if (numbers.length === 0) {
      results.push({
        column: colName,
        count: 0,
        nullCount,
        missingPct: (nullCount / data.length) * 100,
        mean: null,
        stdDev: null,
        variance: null,
        min: null,
        q1: null,
        median: null,
        q3: null,
        max: null,
        iqr: null,
        outlierCount: 0,
        skewness: null,
        zeroCount,
        negativeCount,
      });
      continue;
    }

    numbers.sort((a, b) => a - b);
    const count = numbers.length;
    const sum = numbers.reduce((acc, v) => acc + v, 0);
    const mean = sum / count;
    const { variance, stdDev } = calculateVarianceAndStdDev(numbers, mean);
    const min = numbers[0];
    const max = numbers[count - 1];
    const q1 = calculatePercentile(numbers, 25);
    const median = calculatePercentile(numbers, 50);
    const q3 = calculatePercentile(numbers, 75);
    const iqr = q3 - q1;
    const skewness = calculateSkewness(numbers, mean, stdDev);

    // Tukey's fences for outliers: [Q1 - 1.5 * IQR, Q3 + 1.5 * IQR]
    const lowerFence = q1 - 1.5 * iqr;
    const upperFence = q3 + 1.5 * iqr;
    let outlierCount = 0;
    for (let i = 0; i < count; i++) {
      if (numbers[i] < lowerFence || numbers[i] > upperFence) {
        outlierCount++;
      }
    }

    results.push({
      column: colName,
      count,
      nullCount,
      missingPct: (nullCount / data.length) * 100,
      mean,
      stdDev,
      variance,
      min,
      q1,
      median,
      q3,
      max,
      iqr,
      lowerFence,
      upperFence,
      outlierCount,
      outlierPct: (outlierCount / count) * 100,
      skewness,
      zeroCount,
      negativeCount,
    });
  }

  return results;
}

/**
 * Computes Pearson pairwise correlation coefficient matrix.
 * @param {Array<Object>} data
 * @param {Array<string>} numericCols
 */
export function computeCorrelationMatrix(data = [], numericCols = []) {
  if (!data || data.length === 0 || !numericCols || numericCols.length === 0) {
    return { columns: [], matrix: {} };
  }

  // Pre-extract numeric arrays for speed
  const colData = {};
  numericCols.forEach((col) => {
    colData[col] = [];
  });

  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    numericCols.forEach((col) => {
      const rawVal = row[col];
      let num = NaN;
      if (!isNullOrEmpty(rawVal)) {
        const cleanVal = String(rawVal).replace(/[$,\s%]/g, '');
        if (isNumeric(cleanVal)) {
          num = Number(cleanVal);
        }
      }
      colData[col].push(num);
    });
  }

  const matrix = {};
  numericCols.forEach((colA) => {
    matrix[colA] = {};
    numericCols.forEach((colB) => {
      if (colA === colB) {
        matrix[colA][colB] = 1.0;
      } else if (matrix[colB] && matrix[colB][colA] !== undefined) {
        matrix[colA][colB] = matrix[colB][colA];
      } else {
        // Compute pairwise Pearson r excluding nulls
        const arrA = colData[colA];
        const arrB = colData[colB];
        let n = 0;
        let sumA = 0;
        let sumB = 0;

        for (let i = 0; i < data.length; i++) {
          const a = arrA[i];
          const b = arrB[i];
          if (!isNaN(a) && !isNaN(b)) {
            n++;
            sumA += a;
            sumB += b;
          }
        }

        if (n < 2) {
          matrix[colA][colB] = 0;
        } else {
          const meanA = sumA / n;
          const meanB = sumB / n;
          let num = 0;
          let denA = 0;
          let denB = 0;

          for (let i = 0; i < data.length; i++) {
            const a = arrA[i];
            const b = arrB[i];
            if (!isNaN(a) && !isNaN(b)) {
              const diffA = a - meanA;
              const diffB = b - meanB;
              num += diffA * diffB;
              denA += diffA * diffA;
              denB += diffB * diffB;
            }
          }

          const den = Math.sqrt(denA * denB);
          matrix[colA][colB] = den === 0 ? 0 : Number((num / den).toFixed(3));
        }
      }
    });
  });

  return {
    columns: numericCols,
    matrix,
  };
}
