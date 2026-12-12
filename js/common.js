import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

export const BACKGROUND = "#234";

export const isValid = d => d[1] !== null && !isNaN(d[1]);

// Fraction (0..1) of year i that is drawn when the overall progress is p (in years)
export const fraction = (p, i) => Math.max(0, Math.min(1, p - i));

export function createSvg(container, width, height) {
    return d3.select(container).append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("preserveAspectRatio", "xMidYMid meet");
}

/** Year display element: show(year) renders a year in its color; at(p) maps animation progress to a year. */
export function yearDisplay(element, data) {
    const el = d3.select(element);
    const show = year => {
        const entry = data.years.find(d => d[0] === year);
        el.text(entry ? year : "\u00a0")
          .style("color", entry ? d3.color(data.color(data.meanOf(entry))).brighter(.8).formatHex() : null);
    };
    return {
        show,
        at: p => show(p > 0 ? data.years[Math.min(data.years.length - 1, Math.floor(p))][0] : null)
    };
}

/**
 * Shared styling/reveal logic for charts that draw one path per year (g.line > path).
 * Paths are drawn progressively with stroke-dashoffset.
 */
export function revealYearPaths(paths, data, p) {
    const n = data.years.length;
    paths.each(function (d, i) {
        const f = fraction(p, i);
        const len = this.__len ??= this.getTotalLength();
        d3.select(this)
            .style("stroke-dasharray", len)
            .style("stroke-dashoffset", len * (1 - f))
            .classed("drawing", f > 0 && f < 1)
            .classed("latest", i === n - 1);
    });
}

// Highlights the path of one year (or clears the highlight when year is null)
export function highlightYearPath(paths, year) {
    paths.classed("faded", d => year !== null && d[0] !== year)
         .classed("selected", d => d[0] === year);
}

/** Dashed horizontal reference lines (e.g. 1.5 ˚C and 2 ˚C) across a cartesian chart. */
export function drawRefLines(container, refs, yScale, x0, x1) {
    const g = container.append("g").attr("class", "refs")
        .selectAll("g").data(refs).join("g")
        .attr("transform", d => `translate(0,${yScale(d)})`);
    g.append("line").attr("x1", x0).attr("x2", x1);
    g.append("text").attr("x", x1 - 4).attr("y", -5).attr("text-anchor", "end").text(d => `${d} ˚C`);
}

/** Dashed reference circles (e.g. 1.5 ˚C and 2 ˚C) on a radial chart centered at the origin. */
export function drawRefCircles(container, refs, rScale) {
    const angle = Math.PI / 12; // half a month after January
    const g = container.append("g").attr("class", "refs").selectAll("g").data(refs).join("g");
    g.append("circle").attr("r", rScale);
    g.append("text")
        .attr("x", d => (rScale(d) + 4) * Math.sin(angle))
        .attr("y", d => -(rScale(d) + 4) * Math.cos(angle))
        .text(d => `${d} ˚C`);
}

export function bindHover(lines, onHover) {
    lines.on("mouseover", (event, d) => onHover?.(d[0]))
         .on("mouseout", () => onHover?.(null));
}
