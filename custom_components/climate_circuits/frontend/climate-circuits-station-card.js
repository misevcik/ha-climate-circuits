// Climate Circuits station card: one circuit drawn like its pump station – two dial thermometers,
// the pump and the mixing valve with its position in %.
// type: custom:climate-circuits-station-card
// circuit: F1        (optional, the circuit's name; without it the first circuit)
// title, language, min, max (dial range, 0–120 °C), mirror (supply on the left) are optional.
// Which entity shows what comes from the mode sensor's "layout" attribute, as in the schema card.

const RED = "#c62828";
const BLUE = "#1f4f8f";
const BAD = ["unavailable", "unknown"];

const TEXTS = {
  sk: {
    supply: "Výstup", return: "Spiatočka", mixer: "ZMIEŠAVAČ", unavailable: "NEDOSTUPNÉ",
    missing: "Nenašla sa integrácia Climate Circuits.", no_circuit: "Okruh sa nenašiel. Dostupné okruhy:",
  },
  en: {
    supply: "Supply", return: "Return", mixer: "MIXER", unavailable: "UNAVAILABLE",
    missing: "Climate Circuits integration not found.", no_circuit: "Circuit not found. Available circuits:",
  },
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// 0° = up, clockwise
const polar = (cx, cy, r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [(cx + r * Math.sin(a)).toFixed(1), (cy - r * Math.cos(a)).toFixed(1)];
};

// The wavy grip ring of a dial thermometer.
const scallop = (cx, cy, r, depth, lobes) => {
  const p = [];
  for (let d = 0; d < 360; d += 4) p.push(polar(cx, cy, r + depth * Math.cos((d * lobes * Math.PI) / 180), d).join(","));
  return `M${p.join("L")}Z`;
};

// A dial from min at -135° to max at +135°.
function gauge(cx, cy, min, max, g) {
  const span = max - min;
  const angle = (v) => -135 + ((v - min) / span) * 270;
  const major = span > 80 ? 20 : 10;
  const marks = [];
  for (let v = min; v <= max; v += major / 4) {
    const big = (v - min) % major === 0;
    const mid = (v - min) % (major / 2) === 0;
    const [x1, y1] = polar(cx, cy, big ? 37 : mid ? 39 : 41, angle(v));
    const [x2, y2] = polar(cx, cy, 44, angle(v));
    marks.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${g.color}" stroke-width="${big ? 1.5 : 0.8}"/>`);
    if (big) {
      const [lx, ly] = polar(cx, cy, 28.5, angle(v));
      marks.push(`<text x="${lx}" y="${(+ly + 3).toFixed(1)}" font-size="8" text-anchor="middle" fill="${g.color}">${v}</text>`);
    }
  }
  const needle = g.value === null ? "" : `
    <g transform="rotate(${angle(clamp(g.value, min, max)).toFixed(1)} ${cx} ${cy})" fill="#151515">
      <polygon points="${cx - 1.5},${cy} ${cx + 1.5},${cy} ${cx + 0.5},${cy - 40} ${cx - 0.5},${cy - 40}"/>
      <path d="M${cx - 1.5} ${cy} L${cx - 4} ${cy + 15} L${cx} ${cy + 12} L${cx + 4} ${cy + 15} L${cx + 1.5} ${cy} Z"/>
    </g>`;
  return `
  <g class="click" data-entity="${esc(g.id)}">
    <circle cx="${cx}" cy="${cy + 2}" r="65" fill="#000" opacity=".6"/>
    <path d="${scallop(cx, cy, 58.5, 2, 9)}" fill="url(#ring)" stroke="#7d7d79" stroke-width=".8"/>
    <circle cx="${cx}" cy="${cy}" r="50" fill="url(#chrome)" stroke="#77776f" stroke-width=".8"/>
    <circle cx="${cx}" cy="${cy}" r="46" fill="url(#face)" stroke="#8a8a85" stroke-width=".6"/>
    ${marks.join("")}
    <text x="${cx}" y="${cy - 12}" font-size="7.5" text-anchor="middle" fill="${g.color}">°C</text>
    ${needle}
    <circle cx="${cx}" cy="${cy}" r="4.6" fill="#1d1d1d"/>
    <circle cx="${cx}" cy="${cy}" r="1.6" fill="#8b8b8b"/>
    <path d="M${cx - 37} ${cy - 20} A42 42 0 0 1 ${cx + 6} ${cy - 41}" stroke="#fff" stroke-width="3.5" fill="none"
      opacity=".5" stroke-linecap="round"/>
    <text x="${cx}" y="${cy + 80}" font-size="10.5" text-anchor="middle" fill="#a9a9a9">${esc(g.label)}</text>
    <text x="${cx}" y="${cy + 99}" font-size="18" text-anchor="middle" fill="#f4f4f4" font-weight="600">${esc(g.text)}<tspan
      font-size="11" fill="#c9c9c9"> °C</tspan></text>
  </g>`;
}

const cover = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="url(#foam)" stroke="#000" stroke-width="1.5"/>`;

// The impeller: green and turning = running, grey = stopped, with a text when there is no state.
function pump(p) {
  if (!p) return cover(151, 224, 147, 144);
  return `
  <g class="click" data-entity="${esc(p.id)}">
    <path d="M176 224 H273 Q280 224 281 231 V234 Q282 239 287 239 H291 Q298 240 298 247 V345 Q298 352 291 353 H287
      Q282 353 281 358 V361 Q280 368 273 368 H176 Q169 368 168 361 V358 Q167 353 162 353 H158 Q151 352 151 345 V247
      Q151 240 158 239 H162 Q167 239 168 234 V231 Q169 224 176 224 Z" fill="url(#head)" stroke="#3b3b3b" stroke-width="1.2"/>
    <g transform="translate(224.5 296) scale(.62)">
      <circle r="54" fill="#090909" stroke="#3a3a3a" stroke-width="1.5"/>
      <g class="${p.on ? "spin" : ""}">
        <circle r="48" fill="none"/>
        ${[0, 72, 144, 216, 288].map((a) => `<path d="M2 -5 C6 -26 22 -42 40 -26 C30 -24 18 -14 7 2 Z"
          fill="${p.on ? "#9be31c" : "#6d6d6d"}" transform="rotate(${a})"/>`).join("")}
      </g>
      <circle r="8" fill="#c4c4c4" stroke="#555"/>
    </g>
    ${p.text ? `<text x="224.5" y="360" font-size="9.5" text-anchor="middle" fill="#ff8f3a" font-weight="700">${esc(p.text)}</text>` : ""}
  </g>`;
}

function mixer(m) {
  if (!m) return cover(132, 393, 164, 104);
  const ticks = [-60, -30, 0, 30, 60].map((a) => {
    const [x1, y1] = polar(0, 0, 32, a);
    const [x2, y2] = polar(0, 0, 36, a);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#8a8a86" stroke-width="1.2"/>`;
  }).join("");
  const known = m.value !== null;
  return `
  <g class="click" data-entity="${esc(m.id)}">
    <rect x="133" y="397" width="164" height="104" rx="9" fill="#000" opacity=".6"/>
    <rect x="132" y="393" width="164" height="104" rx="8" fill="url(#white)" stroke="#b5b5b0"/>
    <text x="144" y="411" font-size="9" fill="#444" font-weight="700" letter-spacing=".5">${esc(m.label)}</text>
    <text x="180" y="462" font-size="28" fill="${known ? "#1d1d1d" : "#9a9a96"}" font-weight="700"
      text-anchor="middle">${known ? Math.round(m.value) : "–"}<tspan font-size="15"> %</tspan></text>
    <g transform="translate(253 450)">
      ${ticks}
      <text x="-36" y="-22" font-size="7" fill="#777" text-anchor="middle">0</text>
      <text x="33" y="-23" font-size="7" fill="#777" text-anchor="middle">100</text>
      <circle r="28.5" fill="#dcdcd8" stroke="#b9b9b4"/>
      <circle r="26" fill="url(#knob)" stroke="#000"/>
      <circle r="18" fill="#0d0d0d" stroke="#2e2e2e"/>
      ${known ? `<rect x="-1.8" y="-24.5" width="3.6" height="12" rx="1.8" fill="#fafafa"
        transform="rotate(${(-60 + clamp(m.value, 0, 100) * 1.2).toFixed(1)})"/>` : ""}
    </g>
  </g>`;
}

// The speckle clusters of the expanded-foam shell.
const speck = (cx, cy) => [0, 60, 120, 180, 240, 300].map((a) => polar(cx, cy, 3.4, a))
  .concat([...Array(12).keys()].map((i) => polar(cx, cy, 6, i * 30)))
  .map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".65"/>`).join("");

const DEFS = `<defs>
  <pattern id="foam" width="54" height="46" patternUnits="userSpaceOnUse">
    <rect width="54" height="46" fill="#1b1b1b"/>
    <g fill="#343434">${speck(13, 12)}${speck(40, 35)}</g>
    <g fill="#232323"><circle cx="34" cy="9" r="1.6"/><circle cx="48" cy="17" r="1.2"/><circle cx="9" cy="33" r="1.5"/><circle cx="24" cy="27" r="1.1"/></g>
  </pattern>
  <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#e9e9e5"/><stop offset=".6" stop-color="#c4c4bf"/><stop offset="1" stop-color="#9f9f9a"/>
  </linearGradient>
  <linearGradient id="chrome" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#8f8f8f"/><stop offset=".5" stop-color="#f5f5f5"/><stop offset="1" stop-color="#8a8a8a"/>
  </linearGradient>
  <radialGradient id="face"><stop offset=".7" stop-color="#fdfdfa"/><stop offset="1" stop-color="#e4e4de"/></radialGradient>
  <linearGradient id="head" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#272727"/><stop offset=".5" stop-color="#131313"/><stop offset="1" stop-color="#0b0b0b"/>
  </linearGradient>
  <linearGradient id="white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdfdfb"/><stop offset="1" stop-color="#dcdcd7"/></linearGradient>
  <radialGradient id="knob" cx=".35" cy=".3"><stop offset="0" stop-color="#4a4a4a"/><stop offset="1" stop-color="#121212"/></radialGradient>
  <linearGradient id="lip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>`;

// m: { min, max, dials: [one or two gauges, left to right], pump, mixer }; a missing part gets a blank cover.
function stationSvg(m) {
  const xs = m.dials.length === 2 ? [87, 233] : [160];
  return `<svg viewBox="0 0 320 520" xmlns="http://www.w3.org/2000/svg" font-family="Helvetica, Arial, sans-serif">
  ${DEFS}
  <rect x="2" y="2" width="316" height="516" rx="12" fill="url(#foam)" stroke="#000" stroke-width="2"/>
  <rect x="3" y="3" width="13" height="514" rx="6" fill="url(#lip)"/>
  <rect x="304" y="3" width="13" height="514" rx="6" fill="#000" opacity=".35"/>
  <path d="M16 6 V514 M304 6 V514" stroke="#000" stroke-width="2"/>
  <g fill="#262626" stroke="#0a0a0a">
    <rect x="16" y="26" width="9" height="28" rx="2"/><rect x="295" y="26" width="9" height="28" rx="2"/>
    <rect x="16" y="172" width="9" height="24" rx="2"/><rect x="295" y="172" width="9" height="24" rx="2"/>
  </g>
  ${m.dials.length === 2 ? '<path d="M152 58 Q163 92 152 130 M168 58 Q157 92 168 130" stroke="#0b0b0b" stroke-width="5" fill="none" stroke-linecap="round"/>' : ""}
  ${m.dials.map((g, i) => gauge(xs[i], 88, m.min, m.max, g)).join("")}
  <rect x="16" y="214" width="288" height="164" fill="#070707"/>
  ${cover(17, 215, 117, 162)}
  ${pump(m.pump)}
  <rect x="16" y="386" width="288" height="120" fill="#0a0a0a"/>
  ${cover(17, 388, 110, 116)}
  ${mixer(m.mixer)}
</svg>`;
}

const STYLE = `
  ha-card { padding: 12px; }
  .title { font-size: 18px; font-weight: 500; margin-bottom: 8px; }
  .missing { padding: 4px; }
  .station { max-width: 340px; margin: 0 auto; }
  svg { display: block; width: 100%; }
  .click { cursor: pointer; }
  .spin { transform-box: fill-box; transform-origin: center; animation: cc-spin 1.4s linear infinite; }
  @keyframes cc-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
`;

const layoutOf = (hass) => Object.values(hass.states)
  .map((s) => s.attributes && s.attributes.layout).find((l) => l && Array.isArray(l.circuits)) || null;

class ClimateCircuitsStationCard extends HTMLElement {
  setConfig(config) {
    const min = Number((config && config.min) ?? 0);
    const max = Number((config && config.max) ?? 120);
    if (!(max > min)) throw new Error("max must be above min");
    this._config = { ...config, min, max };
    this._lastKey = null;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("click", (ev) => {
        const target = ev.composedPath().find((el) => el.dataset && el.dataset.entity);
        if (!target) return;
        this.dispatchEvent(new CustomEvent("hass-more-info", {
          bubbles: true, composed: true, detail: { entityId: target.dataset.entity },
        }));
      });
    }
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._config) this._update();
  }

  getCardSize() { return 9; }

  getGridOptions() { return { columns: 6, min_columns: 4, rows: "auto" }; }

  static getStubConfig(hass) {
    const layout = layoutOf(hass);
    return { circuit: layout && layout.circuits.length ? layout.circuits[0].name : "" };
  }

  static getConfigForm() {
    return {
      schema: [
        { name: "circuit", selector: { text: {} } },
        { name: "title", selector: { text: {} } },
        { name: "min", selector: { number: { mode: "box" } } },
        { name: "max", selector: { number: { mode: "box" } } },
        { name: "mirror", selector: { boolean: {} } },
      ],
    };
  }

  _lang() { return this._config.language || this._hass.language || "en"; }

  _t(key) { return (this._lang().startsWith("sk") ? TEXTS.sk : TEXTS.en)[key]; }

  _state(id) {
    const s = id && this._hass.states[id];
    return s && !BAD.includes(s.state) ? s.state : null;
  }

  _num(id) {
    const v = parseFloat(this._state(id));
    return Number.isFinite(v) ? v : null;
  }

  // Everything the card shows: { error } or the title and the parts for stationSvg.
  _model() {
    const c = this._config;
    const layout = layoutOf(this._hass);
    if (!layout) return { error: this._t("missing") };
    const wanted = String(c.circuit ?? "").trim().toLowerCase();
    const circuit = layout.circuits.find((x) => !wanted || x.name.trim().toLowerCase() === wanted);
    if (!circuit) return { error: `${this._t("no_circuit")} ${layout.circuits.map((x) => x.name).join(", ") || "–"}` };
    const dial = (id, label, color) => {
      const value = this._num(id);
      const text = value === null ? "–" : value.toLocaleString(this._lang(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      return { id, label, color, value, text };
    };
    const dials = [];
    if (circuit.return) dials.push(dial(circuit.return, this._t("return"), BLUE));
    if (circuit.supply) dials.push(dial(circuit.supply, this._t("supply"), RED));
    if (c.mirror) dials.reverse();
    const pumpState = this._state(circuit.pump);
    return {
      title: c.title ?? circuit.name,
      min: c.min, max: c.max, dials,
      pump: circuit.pump
        ? { id: circuit.pump, on: pumpState === "on", text: pumpState === null ? this._t("unavailable") : "" } : null,
      mixer: circuit.mixer ? { id: circuit.mixer, value: this._num(circuit.mixer), label: this._t("mixer") } : null,
    };
  }

  // Re-render only when something shown changed, so the impeller keeps turning smoothly.
  _update() {
    let model;
    try {
      model = this._model();
    } catch (err) {
      // Say what went wrong (an invalid language, …) instead of leaving an empty card.
      model = { error: `Climate Circuits: ${err && err.message}` };
    }
    const key = JSON.stringify(model);
    if (key === this._lastKey) return;
    this._lastKey = key;
    const body = model.error
      ? `<div class="missing">${esc(model.error)}</div>`
      : `${model.title ? `<div class="title">${esc(model.title)}</div>` : ""}<div class="station">${stationSvg(model)}</div>`;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card>${body}</ha-card>`;
  }
}

customElements.define("climate-circuits-station-card", ClimateCircuitsStationCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "climate-circuits-station-card",
  name: "Climate Circuits – pump station",
  description: "One circuit as its pump station: thermometers, pump and mixing valve position.",
});
