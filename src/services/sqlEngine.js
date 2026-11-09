/**
 * DataLens AI - In-Browser SQL Query Engine
 * Pure client-side SQL parser and execution engine for tabular datasets.
 * Supports:
 * - SELECT [DISTINCT] fields / expressions / aggregates (COUNT, SUM, AVG, MIN, MAX, ROUND)
 * - FROM [table]
 * - WHERE conditions (=, !=, <>, >, <, >=, <=, LIKE, NOT LIKE, IN, NOT IN, IS NULL, IS NOT NULL, BETWEEN) with AND / OR
 * - GROUP BY dimensions
 * - HAVING aggregate filters
 * - ORDER BY columns [ASC|DESC]
 * - LIMIT n OFFSET m
 */

import { isNullOrEmpty, isNumeric } from '../utils/dataTypes.js';

/**
 * Strips quotes from string literals: 'text' or "text" -> text
 */
function unquote(str) {
  if (!str) return '';
  const s = str.trim();
  if ((s.startsWith("'") && s.endsWith("'")) || (s.startsWith('"') && s.endsWith('"'))) {
    return s.slice(1, -1);
  }
  return s;
}

/**
 * Parses raw cell value into number if numeric, otherwise clean string.
 */
function parseValue(val) {
  if (isNullOrEmpty(val)) return null;
  const str = String(val).trim();
  const cleanStr = str.replace(/[$,\s%]/g, '');
  if (isNumeric(cleanStr)) {
    return Number(cleanStr);
  }
  return str;
}

/**
 * Evaluates a single binary condition against a record.
 */
function evaluateCondition(row, conditionStr) {
  const cond = conditionStr.trim();
  if (!cond) return true;

  // IS NULL / IS NOT NULL
  const isNotNullMatch = cond.match(/^([\w.\s-]+)\s+IS\s+NOT\s+NULL$/i);
  if (isNotNullMatch) {
    const col = isNotNullMatch[1].trim();
    return !isNullOrEmpty(row[col]);
  }

  const isNullMatch = cond.match(/^([\w.\s-]+)\s+IS\s+NULL$/i);
  if (isNullMatch) {
    const col = isNullMatch[1].trim();
    return isNullOrEmpty(row[col]);
  }

  // BETWEEN x AND y
  const betweenMatch = cond.match(/^([\w.\s-]+)\s+BETWEEN\s+(.+?)\s+AND\s+(.+)$/i);
  if (betweenMatch) {
    const col = betweenMatch[1].trim();
    const low = parseValue(unquote(betweenMatch[2]));
    const high = parseValue(unquote(betweenMatch[3]));
    const rowVal = parseValue(row[col]);
    if (rowVal === null) return false;
    return rowVal >= low && rowVal <= high;
  }

  // IN / NOT IN (...)
  const inMatch = cond.match(/^([\w.\s-]+)\s+(NOT\s+IN|IN)\s*\((.+?)\)$/i);
  if (inMatch) {
    const col = inMatch[1].trim();
    const isNot = inMatch[2].toUpperCase().includes('NOT');
    const items = inMatch[3].split(',').map((s) => unquote(s.trim()));
    const rowVal = isNullOrEmpty(row[col]) ? '' : String(row[col]).trim();
    const matched = items.some((item) => item.toLowerCase() === rowVal.toLowerCase());
    return isNot ? !matched : matched;
  }

  // LIKE / NOT LIKE
  const likeMatch = cond.match(/^([\w.\s-]+)\s+(NOT\s+LIKE|LIKE)\s+(.+)$/i);
  if (likeMatch) {
    const col = likeMatch[1].trim();
    const isNot = likeMatch[2].toUpperCase().includes('NOT');
    const pattern = unquote(likeMatch[3]).trim();
    const rowVal = isNullOrEmpty(row[col]) ? '' : String(row[col]);

    let regexPattern = pattern
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/%/g, '.*')
      .replace(/_/g, '.');
    const reg = new RegExp(`^${regexPattern}$`, 'i');
    const matched = reg.test(rowVal);
    return isNot ? !matched : matched;
  }

  // Standard comparison operators: >=, <=, !=, <>, =, >, <
  const opMatch = cond.match(/^([\w.\s-]+)\s*(>=|<=|!=|<>|=|>|<)\s*(.+)$/);
  if (opMatch) {
    const col = opMatch[1].trim();
    const op = opMatch[2];
    const rawTarget = unquote(opMatch[3].trim());
    const targetVal = parseValue(rawTarget);
    const rowVal = parseValue(row[col]);

    if (rowVal === null) {
      return op === '!=' || op === '<>';
    }

    if (typeof rowVal === 'number' && typeof targetVal === 'number') {
      switch (op) {
        case '=':
          return rowVal === targetVal;
        case '!=':
        case '<>':
          return rowVal !== targetVal;
        case '>':
          return rowVal > targetVal;
        case '>=':
          return rowVal >= targetVal;
        case '<':
          return rowVal < targetVal;
        case '<=':
          return rowVal <= targetVal;
        default:
          return false;
      }
    } else {
      const strRow = String(rowVal).toLowerCase();
      const strTarget = String(targetVal).toLowerCase();
      switch (op) {
        case '=':
          return strRow === strTarget;
        case '!=':
        case '<>':
          return strRow !== strTarget;
        case '>':
          return strRow > strTarget;
        case '>=':
          return strRow >= strTarget;
        case '<':
          return strRow < strTarget;
        case '<=':
          return strRow <= strTarget;
        default:
          return false;
      }
    }
  }

  return true;
}

/**
 * Evaluates WHERE clause supporting AND / OR combinations.
 */
function filterRow(row, whereClause) {
  if (!whereClause || !whereClause.trim()) return true;

  // Split on top-level OR statements
  const orParts = whereClause.split(/\s+OR\s+/i);
  for (let i = 0; i < orParts.length; i++) {
    const andParts = orParts[i].split(/\s+AND\s+/i);
    let andSatisfied = true;
    for (let j = 0; j < andParts.length; j++) {
      if (!evaluateCondition(row, andParts[j])) {
        andSatisfied = false;
        break;
      }
    }
    if (andSatisfied) return true;
  }

  return false;
}

/**
 * Parses SELECT expression token into column, function, alias, and round digits.
 */
function parseSelectItem(expr) {
  const trimmed = expr.trim();
  // Check for alias (AS alias or alias)
  let alias = null;
  let core = trimmed;

  const asMatch = trimmed.match(/^(.+?)\s+AS\s+([\w-]+)$/i);
  if (asMatch) {
    core = asMatch[1].trim();
    alias = asMatch[2].trim();
  } else {
    // Check space alias without AS, e.g. "COUNT(*) total"
    const spaceAliasMatch = trimmed.match(/^([a-zA-Z_]\w*\([^)]*\))\s+([\w-]+)$/);
    if (spaceAliasMatch) {
      core = spaceAliasMatch[1].trim();
      alias = spaceAliasMatch[2].trim();
    }
  }

  // Check aggregate function: COUNT(*), COUNT(col), SUM(col), AVG(col), MIN(col), MAX(col), ROUND(AVG(col), 2)
  const roundMatch = core.match(/^ROUND\s*\(\s*(.+?)\s*,\s*(\d+)\s*\)$/i);
  let roundDigits = null;
  if (roundMatch) {
    core = roundMatch[1].trim();
    roundDigits = parseInt(roundMatch[2], 10);
  }

  const funcMatch = core.match(/^(COUNT|SUM|AVG|MIN|MAX)\s*\(\s*(.*?)\s*\)$/i);
  if (funcMatch) {
    const func = funcMatch[1].toUpperCase();
    const arg = funcMatch[2].trim();
    const defaultAlias = roundDigits !== null ? `round_${func.toLowerCase()}_${arg || 'all'}` : `${func.toLowerCase()}_${arg || 'all'}`;
    return {
      type: 'aggregate',
      func,
      arg: arg === '*' ? '*' : arg,
      alias: alias || defaultAlias,
      roundDigits,
      raw: trimmed,
    };
  }

  return {
    type: 'column',
    column: core,
    alias: alias || core,
    roundDigits,
    raw: trimmed,
  };
}

/**
 * Execute SQL Query directly against in-memory dataset array.
 * @param {string} sql - SQL query string
 * @param {Array<Object>} dataset - Array of row objects
 * @param {Array<string>} availableColumns - Column names of dataset
 */
export function executeQuery(sql = '', dataset = [], availableColumns = []) {
  const startTime = performance.now();

  if (!sql || !sql.trim()) {
    throw new Error('Please enter a SQL query to execute.');
  }

  if (!dataset || dataset.length === 0) {
    throw new Error('Dataset is empty or has not been loaded.');
  }

  let cleanedSql = sql.trim().replace(/;$/, '');

  // Extract clauses via regex
  // Clauses: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT, OFFSET
  const selectMatch = cleanedSql.match(/SELECT\s+(DISTINCT\s+)?([\s\S]+?)(?=\s+FROM|\s*$)/i);
  if (!selectMatch) {
    throw new Error('SQL query must begin with a SELECT statement.');
  }

  const isDistinct = Boolean(selectMatch[1]);
  const selectClause = selectMatch[2].trim();

  // Extract other clauses
  let whereClause = null;
  let groupByClause = null;
  let havingClause = null;
  let orderByClause = null;
  let limitClause = null;
  let offsetClause = null;

  const whereMatch = cleanedSql.match(/\s+WHERE\s+([\s\S]+?)(?=\s+GROUP\s+BY|\s+HAVING|\s+ORDER\s+BY|\s+LIMIT|\s*$)/i);
  if (whereMatch) whereClause = whereMatch[1].trim();

  const groupMatch = cleanedSql.match(/\s+GROUP\s+BY\s+([\s\S]+?)(?=\s+HAVING|\s+ORDER\s+BY|\s+LIMIT|\s*$)/i);
  if (groupMatch) groupByClause = groupMatch[1].trim();

  const havingMatch = cleanedSql.match(/\s+HAVING\s+([\s\S]+?)(?=\s+ORDER\s+BY|\s+LIMIT|\s*$)/i);
  if (havingMatch) havingClause = havingMatch[1].trim();

  const orderMatch = cleanedSql.match(/\s+ORDER\s+BY\s+([\s\S]+?)(?=\s+LIMIT|\s*$)/i);
  if (orderMatch) orderByClause = orderMatch[1].trim();

  const limitMatch = cleanedSql.match(/\s+LIMIT\s+(\d+)(\s+OFFSET\s+(\d+))?/i);
  if (limitMatch) {
    limitClause = parseInt(limitMatch[1], 10);
    if (limitMatch[3]) offsetClause = parseInt(limitMatch[3], 10);
  }

  // Parse SELECT items
  let selectItems = [];
  if (selectClause === '*') {
    selectItems = availableColumns.map((c) => ({
      type: 'column',
      column: c,
      alias: c,
      raw: c,
    }));
  } else {
    // Split by comma ignoring commas inside parentheses
    const parts = [];
    let cur = '';
    let depth = 0;
    for (let i = 0; i < selectClause.length; i++) {
      const ch = selectClause[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (ch === ',' && depth === 0) {
        parts.push(cur.trim());
        cur = '';
        continue;
      }
      cur += ch;
    }
    if (cur.trim()) parts.push(cur.trim());
    selectItems = parts.map(parseSelectItem);
  }

  const hasAggregates = selectItems.some((item) => item.type === 'aggregate');

  // Step 1: Filter rows via WHERE clause
  let filteredRows = dataset;
  if (whereClause) {
    filteredRows = dataset.filter((row) => filterRow(row, whereClause));
  }

  // Step 2: Grouping or Raw Selection
  let resultRows;
  let resultColumns = selectItems.map((item) => item.alias);

  if (groupByClause || hasAggregates) {
    const groupFields = groupByClause
      ? groupByClause.split(',').map((s) => s.trim())
      : [];

    // Bucket into groups
    const groups = new Map();

    for (let i = 0; i < filteredRows.length; i++) {
      const row = filteredRows[i];
      const key = groupFields.map((f) => String(row[f] ?? '')).join('\x1f');
      let bucket = groups.get(key);
      if (!bucket) {
        bucket = { key, sampleRow: row, rows: [] };
        groups.set(key, bucket);
      }
      bucket.rows.push(row);
    }

    // Compute aggregates for each group bucket
    const aggregatedResults = [];
    for (const bucket of groups.values()) {
      const outRow = {};

      // Fill in dimension columns
      groupFields.forEach((gf) => {
        outRow[gf] = bucket.sampleRow[gf];
      });

      // Calculate each select item
      selectItems.forEach((item) => {
        if (item.type === 'column') {
          if (groupFields.includes(item.column)) {
            outRow[item.alias] = bucket.sampleRow[item.column];
          } else {
            outRow[item.alias] = bucket.sampleRow[item.column] || null;
          }
        } else if (item.type === 'aggregate') {
          const { func, arg, roundDigits } = item;
          let calculatedVal;

          if (func === 'COUNT') {
            if (arg === '*') {
              calculatedVal = bucket.rows.length;
            } else {
              calculatedVal = bucket.rows.filter((r) => !isNullOrEmpty(r[arg])).length;
            }
          } else {
            const numbers = [];
            bucket.rows.forEach((r) => {
              const rawV = r[arg];
              if (!isNullOrEmpty(rawV)) {
                const num = parseValue(rawV);
                if (typeof num === 'number' && !isNaN(num)) numbers.push(num);
              }
            });

            if (numbers.length > 0) {
              switch (func) {
                case 'SUM':
                  calculatedVal = numbers.reduce((a, b) => a + b, 0);
                  break;
                case 'AVG':
                  calculatedVal = numbers.reduce((a, b) => a + b, 0) / numbers.length;
                  break;
                case 'MIN':
                  calculatedVal = Math.min(...numbers);
                  break;
                case 'MAX':
                  calculatedVal = Math.max(...numbers);
                  break;
                default:
                  calculatedVal = 0;
              }
            } else {
              calculatedVal = func === 'COUNT' ? 0 : null;
            }
          }

          if (roundDigits !== null && typeof calculatedVal === 'number') {
            const factor = Math.pow(10, roundDigits);
            calculatedVal = Math.round(calculatedVal * factor) / factor;
          }

          outRow[item.alias] = calculatedVal !== null ? String(calculatedVal) : '';
        }
      });

      // Check HAVING condition if specified
      if (havingClause) {
        if (filterRow(outRow, havingClause)) {
          aggregatedResults.push(outRow);
        }
      } else {
        aggregatedResults.push(outRow);
      }
    }

    resultRows = aggregatedResults;
  } else {
    // Non-aggregate query: project requested columns
    resultRows = filteredRows.map((row) => {
      const outRow = {};
      selectItems.forEach((item) => {
        outRow[item.alias] = row[item.column] !== undefined ? row[item.column] : '';
      });
      return outRow;
    });
  }

  // Step 3: DISTINCT deduplication
  if (isDistinct) {
    const seen = new Set();
    const distinctRows = [];
    for (let i = 0; i < resultRows.length; i++) {
      const r = resultRows[i];
      const key = resultColumns.map((col) => String(r[col] ?? '')).join('\x1f');
      if (!seen.has(key)) {
        seen.add(key);
        distinctRows.push(r);
      }
    }
    resultRows = distinctRows;
  }

  // Step 4: ORDER BY
  if (orderByClause) {
    const orderDirectives = orderByClause.split(',').map((s) => {
      const tokens = s.trim().split(/\s+/);
      const colName = tokens[0];
      const dir = tokens[1]?.toUpperCase() === 'DESC' ? -1 : 1;
      return { colName, dir };
    });

    resultRows.sort((a, b) => {
      for (let i = 0; i < orderDirectives.length; i++) {
        const { colName, dir } = orderDirectives[i];
        const valA = parseValue(a[colName]);
        const valB = parseValue(b[colName]);

        if (valA === valB) continue;
        if (valA === null) return 1;
        if (valB === null) return -1;

        if (typeof valA === 'number' && typeof valB === 'number') {
          return (valA - valB) * dir;
        }
        return String(valA).localeCompare(String(valB), undefined, { numeric: true }) * dir;
      }
      return 0;
    });
  }

  // Step 5: OFFSET & LIMIT
  if (offsetClause !== null && offsetClause > 0) {
    resultRows = resultRows.slice(offsetClause);
  }
  if (limitClause !== null && limitClause >= 0) {
    resultRows = resultRows.slice(0, limitClause);
  }

  const executionTimeMs = Math.round((performance.now() - startTime) * 100) / 100;

  return {
    columns: resultColumns,
    data: resultRows,
    rowCount: resultRows.length,
    executionTimeMs,
    originalQuery: sql,
  };
}

/**
 * Starter SQL templates for users to quickly explore their dataset.
 */
export function getStarterQueries(columns = [], dataset = []) {
  const numericCol = columns.find((c) => {
    const sample = dataset[0]?.[c];
    return isNumeric(String(sample).replace(/[$,\s%]/g, ''));
  }) || columns[1] || 'Sales';

  const categoryCol = columns.find((c) => c !== numericCol) || columns[0] || 'Category';

  return [
    {
      title: 'Group & Aggregate',
      description: 'Group by a dimension and compute counts, totals, and averages',
      sql: `SELECT ${categoryCol}, COUNT(*) AS Record_Count, SUM(${numericCol}) AS Total_${numericCol}, ROUND(AVG(${numericCol}), 2) AS Avg_${numericCol}\nFROM data\nGROUP BY ${categoryCol}\nORDER BY Total_${numericCol} DESC\nLIMIT 20`,
    },
    {
      title: 'Top Records',
      description: 'Filter and order the highest ranking records',
      sql: `SELECT *\nFROM data\nWHERE ${numericCol} IS NOT NULL\nORDER BY ${numericCol} DESC\nLIMIT 15`,
    },
    {
      title: 'Detect Outliers & Blanks',
      description: 'Find records with missing attributes or extreme values',
      sql: `SELECT *\nFROM data\nWHERE ${categoryCol} IS NULL OR ${numericCol} IS NULL\nLIMIT 50`,
    },
    {
      title: 'Distinct Categories',
      description: 'List all unique values for a categorical column',
      sql: `SELECT DISTINCT ${categoryCol}\nFROM data\nORDER BY ${categoryCol} ASC`,
    },
  ];
}
