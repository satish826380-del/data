/**
 * Pure logic for data processing without AI.
 * Optimised for LARGE DATASETS.
 */
export const processData = (data, fields) => {
    console.log("Processing Data... Rows:", data.length);

    if (!data || data.length === 0) return null;

    // OPTIMIZATION: If data > 5000 rows, use a larger subset for type detection
    const TYPE_SAMPLE_SIZE = Math.min(data.length, 2000);

    // 1. Helper: Extremely permissive number detection
    const cleanNumberString = (val) => {
        if (val === null || val === undefined) return null;
        if (typeof val === 'number') return val;
        const str = String(val).trim();
        if (str === '') return null;

        // Remove currency symbols, commas, spaces, and percent signs
        let cleaned = str.replace(/[$,\s%€£]/g, '');

        // Handle parentheses for negative numbers: (100) -> -100
        if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
            cleaned = '-' + cleaned.slice(1, -1);
        }

        // Allow scientific notation (e.g., 1.23e+10)
        // Regex: Optional minus, digits, optional decimal, digits, optional exponent
        if (!/^-?\d*\.?\d+(?:[eE][+-]?\d+)?$/.test(cleaned)) return null;

        const num = parseFloat(cleaned);
        return isNaN(num) ? null : num;
    };

    const isDate = (val) => {
        if (val === null || val === undefined) return false;
        if (val instanceof Date) return !isNaN(val.getTime());
        const s = String(val).trim();
        if (s.length < 5) return false;

        // Fast path for ISO strings common in CSVs
        if (/^\d{4}-\d{2}-\d{2}/.test(s)) return true;

        const d = new Date(s);
        if (!isNaN(d.getTime()) && d.getFullYear() > 1900 && d.getFullYear() < 2100) return true;

        // Manual check for common DD/MM/YYYY or MM/DD/YYYY formats
        const parts = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
        if (parts) {
            const v1 = parseInt(parts[1], 10);
            const v2 = parseInt(parts[2], 10);
            const v3 = parseInt(parts[3], 10);
            const year = v3 < 100 ? (v3 < 50 ? 2000 + v3 : 1900 + v3) : v3;

            // Check if it's a valid date as DD/MM/YYYY or MM/DD/YYYY
            const d1 = new Date(year, v2 - 1, v1); // DD/MM/YYYY or MM/DD/YYYY
            if (!isNaN(d1.getTime()) && d1.getMonth() === v2 - 1) return true;

            const d2 = new Date(year, v1 - 1, v2);
            if (!isNaN(d2.getTime()) && d2.getMonth() === v1 - 1) return true;
        }
        return false;
    };

    // 2. Identify Column Types (using RANDOM sample for better representation)
    const indices = new Set();
    const maxIndex = data.length - 1;
    // Safety break loop
    let attempts = 0;
    while (indices.size < TYPE_SAMPLE_SIZE && attempts < TYPE_SAMPLE_SIZE * 2) {
        indices.add(Math.floor(Math.random() * (maxIndex + 1)));
        attempts++;
    }
    const sampleData = Array.from(indices).map(i => data[i]);

    const numericColumns = fields.filter(field => {
        const validCount = sampleData.filter(row => cleanNumberString(row[field]) !== null).length;
        // Lower threshold to 5% to catch sparse data columns
        return (validCount / sampleData.length) > 0.05;
    });

    const dateColumns = fields.filter(field =>
        !numericColumns.includes(field) &&
        // Lower threshold to 10% for dates
        sampleData.filter(row => isDate(row[field])).length / sampleData.length > 0.1
    );

    const categoricalColumns = fields.filter(field =>
        !numericColumns.includes(field) &&
        !dateColumns.includes(field)
    );

    // 3. Clean Data - processed in one pass for performance
    const cleanData = new Array(data.length);
    for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const newRow = { ...row };
        for (const col of numericColumns) {
            newRow[col] = cleanNumberString(row[col]) || 0;
        }
        cleanData[i] = newRow;
    }

    // 4. Compute Statistics
    const stats = {};
    for (const col of numericColumns) {
        let sum = 0;
        let min = Infinity;
        let max = -Infinity;
        let count = 0;
        const values = []; // Keep for sorting only if needed

        // Single pass loop for speed
        for (let i = 0; i < cleanData.length; i++) {
            const val = cleanData[i][col];
            if (val !== null && val !== undefined) {
                sum += val;
                if (val < min) min = val;
                if (val > max) max = val;
                count++;
                values.push(val);
            }
        }

        if (count === 0) { min = 0; max = 0; }
        const avg = count ? sum / count : 0;

        // Top 5 / Bottom 5 - Sort logic
        values.sort((a, b) => b - a);
        const top5 = values.slice(0, 5);
        const bottom5 = values.slice(-5).reverse();

        stats[col] = { sum, avg, min, max, top5, bottom5, count };
    }

    // 5. Aggregations (GroupBy) - Unlimited
    const aggregations = {};
    for (const catCol of categoricalColumns) {
        for (const numCol of numericColumns) {
            const grouped = {};
            for (const row of cleanData) {
                let key = row[catCol];
                if (key == null || String(key).trim() === '') key = 'Unknown';
                key = String(key);

                if (!grouped[key]) grouped[key] = { count: 0, sum: 0 };
                grouped[key].count++;
                grouped[key].sum += row[numCol] || 0;
            }

            const chartData = Object.entries(grouped)
                .map(([name, vals]) => ({
                    name,
                    value: vals.sum,
                    average: vals.sum / vals.count,
                    count: vals.count
                }))
                .sort((a, b) => b.value - a.value);
            // REMOVED .slice(0, 20) limit - UI should decide how many to show

            if (!aggregations[catCol]) aggregations[catCol] = {};
            aggregations[catCol][numCol] = chartData;
        }
    }

    // 6. Time Series Analysis - SMART DOWNSAMPLING
    let timeSeries = null;
    let mainMetric = numericColumns[0];

    if (!mainMetric && numericColumns.length === 0) return null;

    // Smart Metric Selection
    const priorityKeywords = ['revenue', 'sales', 'profit', 'amount', 'cost', 'price', 'value', 'total'];
    for (const keyword of priorityKeywords) {
        const found = numericColumns.find(c => c.toLowerCase().includes(keyword));
        if (found) { mainMetric = found; break; }
    }
    if (!priorityKeywords.some(k => mainMetric?.toLowerCase().includes(k)) && numericColumns.length > 0) {
        let maxTotal = -Infinity;
        for (const col of numericColumns) {
            if (stats[col].sum > maxTotal) { maxTotal = stats[col].sum; mainMetric = col; }
        }
    }

    if (dateColumns.length > 0 && mainMetric) {
        const dateCol = dateColumns[0];
        const groupedByDate = {};

        for (const row of cleanData) {
            const rawDate = row[dateCol];
            let dateKey = rawDate;
            try {
                const d = new Date(rawDate);
                // Simplify date to YYYY-MM-DD to group efficiently
                if (!isNaN(d.getTime())) dateKey = d.toISOString().split('T')[0];
            } catch (e) { }

            if (!groupedByDate[dateKey]) groupedByDate[dateKey] = 0;
            groupedByDate[dateKey] += row[mainMetric];
        }

        let fullSeries = Object.entries(groupedByDate)
            .map(([date, val]) => ({
                date,
                timestamp: new Date(date).getTime(),
                value: val
            }))
            .filter(d => !isNaN(d.timestamp))
            .sort((a, b) => a.timestamp - b.timestamp);

        // DOWNSAMPLING LOGIC V2: Bucket Averaging (LTTB-lite)
        const MAX_POINTS = 500;
        if (fullSeries.length > MAX_POINTS) {
            const bucketSize = Math.floor(fullSeries.length / MAX_POINTS);
            const downsampled = [];

            for (let i = 0; i < fullSeries.length; i += bucketSize) {
                const bucket = fullSeries.slice(i, i + bucketSize);
                if (bucket.length === 0) continue;

                // Calculate average value for the bucket to represent the trend
                const sum = bucket.reduce((acc, curr) => acc + curr.value, 0);
                const avg = sum / bucket.length;

                // Use the middle date of the bucket for x-axis
                const midPoint = bucket[Math.floor(bucket.length / 2)];

                downsampled.push({
                    ...midPoint,
                    value: avg // Represent average volume for this period
                });
            }
            timeSeries = downsampled;
        } else {
            timeSeries = fullSeries;
        }

        if (fullSeries.length > 1 && stats[mainMetric]) {
            const first = fullSeries[0].value;
            const last = fullSeries[fullSeries.length - 1].value;
            const pctChange = first !== 0 ? ((last - first) / first) * 100 : 0;
            stats[mainMetric].pctChange = pctChange;
        }
    } else if (mainMetric) {
        // Fallback index-based series
        // Also downsample
        const MAX_POINTS = 500;
        if (cleanData.length > MAX_POINTS) {
            const step = Math.ceil(cleanData.length / MAX_POINTS);
            timeSeries = [];
            for (let i = 0; i < cleanData.length; i += step) {
                timeSeries.push({
                    date: `Row ${i}`,
                    timestamp: i,
                    value: cleanData[i][mainMetric]
                });
            }
        } else {
            timeSeries = cleanData.map((row, i) => ({
                date: `Row ${i + 1}`,
                timestamp: i,
                value: row[mainMetric]
            }));
        }
    }

    return {
        numericColumns,
        categoricalColumns,
        dateColumns,
        stats,
        aggregations,
        timeSeries,
        mainMetric
    };
};
