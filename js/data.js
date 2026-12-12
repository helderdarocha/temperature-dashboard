import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

// Global temperatures 1940 to 2026: Copernicus ERA5 monthly anomalies relative to 1991-2020
// (Source: https://ourworldindata.org/grapher/global-temperature-anomalies-by-month,
//  November 2026 from the official C3S Climate Bulletin)
const FILE = new URL("../data/ERA5_Base_1991-2020.csv", import.meta.url).href;

// Warming from 1850-1900 to 1991-2020 for each calendar month, as used by Copernicus (C3S)
// to report ERA5 anomalies against pre-industrial levels (average 0.88 ˚C).
const PREINDUSTRIAL_OFFSET = [0.960, 0.964, 0.947, 0.912, 0.868, 0.828, 0.801, 0.796, 0.814, 0.850, 0.894, 0.934];

/**
 * Reference periods the data can be shown against. shift(rows, monthIndex) returns the value added to
 * every anomaly of that calendar month. refs are reference levels drawn on the charts.
 */
export const BASELINES = {
    "1951-1980": {
        name: "1951–1980",
        label: "1951–1980 average (as NASA GISS)",
        // ERA5's own 1951-1980 mean for each month becomes zero
        shift: (rows, m) => -d3.mean(rows.filter(r => r.Year >= 1951 && r.Year <= 1980), r => r.values[m]),
        refs: []
    },
    "1991-2020": {
        name: "1991–2020",
        label: "1991–2020 average (as Copernicus)",
        shift: () => 0,
        refs: []
    },
    "1850-1900": {
        name: "1850–1900",
        label: "1850–1900, pre-industrial (as the Paris Agreement)",
        shift: (rows, m) => PREINDUSTRIAL_OFFSET[m],
        refs: [1.5, 2]
    }
};
export const DEFAULT_BASELINE = "1951-1980";

/**
 * Loads the temperature data once and returns all structures shared by the charts:
 * - months: ['Jan', ..., 'Dec']
 * - years:  [[year, [['Jan', t1], ..., ['Dec', t12]]], ...]
 * - color:  color scale based on each year's mean temperature
 * - meanOf(yearEntry): mean temperature for a year
 * - extent: [min, max] of all monthly values
 * - baseline: the BASELINES entry used; refs: reference levels (˚C) to draw
 */
const cache = {};
export async function loadData(baseline = DEFAULT_BASELINE, file = FILE) {
    const csv = await (cache[file] ??= d3.csv(file, d3.autoType));
    const months = csv.columns.slice(1);
    const rows = csv.map(obj => ({Year: obj.Year, values: months.map(m => obj[m])}));

    const base = BASELINES[baseline] ?? BASELINES[DEFAULT_BASELINE];
    const shifts = months.map((m, i) => base.shift(rows, i));
    const years = rows.map(r => [r.Year, months.map((m, i) =>
        [m, r.values[i] === null || isNaN(r.values[i]) ? null : r.values[i] + shifts[i]])]);

    const meanOf = d => d3.mean(d[1], v => v[1]);
    const color = d3.scaleSequential(d3.interpolateTurbo)
        .domain(d3.extent(years, meanOf));
    const extent = d3.extent(years.flatMap(d => d[1]), v => v[1]);

    return {months, years, color, meanOf, extent, baseline: base, refs: base.refs,
            firstYear: years[0][0], lastYear: years.at(-1)[0]};
}
