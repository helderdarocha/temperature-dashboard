import {loadData, BASELINES, DEFAULT_BASELINE} from "./js/data.js";
import {spiralChart} from "./spiral/view.js";
import {singleLineChart} from "./singleline/view.js";
import {multilineChart} from "./multiline/view.js";
import {createAnimation} from "./js/animation.js";
import {yearDisplay} from "./js/common.js";

const button = document.querySelector("#start");
const slider = document.querySelector("#speed");
const speedLabel = document.querySelector("#speed-label");
const radios = [...document.querySelectorAll("input[name=baseline]")];

let data, year, animation, current = null, charts = [];

// Hovering a year in any year-based chart highlights it in all charts (only when not animating)
const onHover = y => {
    if (animation.running) return;
    charts.forEach(c => c.highlight(y));
    year.show(y ?? data.lastYear);
};

// The baseline can be chosen in the page or linked to: #1951-1980, #1991-2020 or #1850-1900
const fromHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    return BASELINES[h] ? h : DEFAULT_BASELINE;
};

/** (Re)draws all charts with the data relative to the given baseline. */
async function show(baseline) {
    if (baseline === current) return;
    current = baseline;
    animation?.stop();
    data = await loadData(baseline);

    document.querySelectorAll(".first-year").forEach(e => e.textContent = data.firstYear);
    document.querySelectorAll(".last-year").forEach(e => e.textContent = data.lastYear);
    document.querySelectorAll(".baseline-name").forEach(e => e.textContent = data.baseline.name);
    document.querySelector(".refs-note").hidden = data.refs.length === 0;
    radios.forEach(r => r.checked = r.value === baseline);

    ["#single", "#multi", "#spiral"].forEach(sel => document.querySelector(sel).replaceChildren());
    year = yearDisplay('#year', data);
    charts = [
        singleLineChart("#single", data),
        multilineChart("#multi", data, {onHover}),
        spiralChart("#spiral", data, {onHover})
    ];
    animation = createAnimation(charts, data, {
        speed: +slider.value,
        onProgress: p => year.at(p),
        onStart: () => { button.disabled = true; },
        onEnd: () => { button.disabled = false; button.textContent = "Replay animation"; }
    });
    button.disabled = false;
    animation.finish();
    year.show(data.lastYear);
}

button.addEventListener("click", () => animation.start());
slider.addEventListener("input", () => {
    animation.speed = +slider.value;
    speedLabel.textContent = `${slider.value} years/s`;
});
radios.forEach(r => r.addEventListener("change", () => {
    try { history.replaceState(null, "", `#${r.value}`); } catch (e) { /* the hash is optional */ }
    show(r.value);
}));
window.addEventListener("hashchange", () => show(fromHash()));

await show(fromHash());
