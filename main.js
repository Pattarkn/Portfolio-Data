// =====================================================================
// ---------- Map ----------
// =====================================================================
const map = L.map('map', {
    minZoom: 5,
    maxZoom: 18,          // deepest zoom (Esri photos are enlarged past 17)
    preferCanvas: true   // draw points on canvas → much faster with many wells
});

map.setView([13.0, 101.0], 6);   // Thailand

// Scale bar (bottom-left): kilometres / metres
L.control.scale({ position: 'bottomleft', metric: true, imperial: false, maxWidth: 150 }).addTo(map);

// ---------- Base maps (choose one) ----------
const OSM = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);   // default

const OpenTopoMap = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
    maxNativeZoom: 17,   // real tiles stop at 17; enlarged beyond that
    maxZoom: 18,
    attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
});

const Esri_WorldImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxNativeZoom: 17,   // Esri has photos up to ~17 everywhere; enlarged beyond that
    maxZoom: 18,
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
});

// Dark base map: needs a free token from https://www.jawg.io (leave '' to hide it)
const JAWG_TOKEN = '';
const Jawg_Dark = L.tileLayer('https://tile.jawg.io/jawg-dark/{z}/{x}/{y}{r}.png?access-token={accessToken}', {
    attribution: '<a href="https://jawg.io" title="Tiles Courtesy of Jawg Maps" target="_blank">&copy; <b>Jawg</b>Maps</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    minZoom: 0,
    maxZoom: 22,
    accessToken: JAWG_TOKEN
});

// ---------- Extra overlays (transparent, go on top of the base map) ----------
const OpenRailwayMap = L.tileLayer('https://{s}.tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Map style: &copy; <a href="https://www.OpenRailwayMap.org">OpenRailwayMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
});


// =====================================================================
// ---------- Settings ----------
// =====================================================================
const REGION_FIELD = 'REGION6';   // change to 'REGION9' to use the 9-region system

let labelLang      = 'EN';   // 'TH' or 'EN'
let fillOpacity    = 0.5;    // province fill transparency (0 = clear, 1 = solid)
let showLabels     = true;
let selectedRegion = 'ALL';  // 'ALL' = whole country

// Fill colour by region (values from your attribute table)
const regionColors = {
    'ภาคกลาง':                 '#4e79a7',
    'ภาคตะวันออก':             '#f28e2b',
    'ภาคเหนือ':                '#59a14f',
    'ภาคตะวันออกเฉียงเหนือ':   '#edc948',
    'ภาคตะวันตก':              '#b07aa1',
    'ภาคใต้':                  '#e15759'
};

// =====================================================================
// ---------- Translations (TH / EN) ----------
// =====================================================================
const MAX_PROVINCES = 5;

// Text of the panels, layer names and province popup
const UI = {
    TH: {
        display:        'การแสดงผล',
        region:         'ภาค:',
        allCountry:     'ทั้งประเทศ',
        showLabels:     'แสดงชื่อจังหวัด',
        language:       'ภาษา:',
        fill:           'ความทึบของสี:',
        layerProv:      'ขอบเขตจังหวัด',
        baseOSM:        'แผนที่ถนน (OpenStreetMap)',
        baseTopo:       'แผนที่ภูมิประเทศ (OpenTopoMap)',
        baseImagery:    'ภาพถ่ายดาวเทียม (Esri)',
        baseDark:       'แผนที่โทนมืด (Jawg)',
        layerRail:      'ทางรถไฟ (OpenRailwayMap)',
        layerWells:     'บ่อน้ำบาดาล',
        layerRivers:    'แม่น้ำ / ลำน้ำ',
        wellTitle:      'บ่อน้ำบาดาลภาครัฐ',
        popWells:       'บ่อน้ำบาดาลในจังหวัดนี้',
        popWaste:       'ขยะมูลฝอย',
        wellUnit:       'บ่อ',
        legendWells:    'จุด = บ่อน้ำบาดาล (สีตามประเภทบ่อ)',
        compareTitle:   'เทียบกัน: ขยะ × บ่อบาดาล',
        provPick:       `จังหวัด (เลือกได้ 1–${MAX_PROVINCES} จังหวัด):`,
        provPlaceholder:'พิมพ์ชื่อจังหวัด...',
        provFull:       `ครบ ${MAX_PROVINCES} จังหวัดแล้ว`,
        clearAll:       'ล้างทั้งหมด',
        remove:         'เอาออก',
        wellType:       'ประเภทบ่อ:',
        count:          n => `แสดง <b>${n}</b> บ่อ`,
        popRegion6:     'ภาค (6 ภาค)',
        popRegion9:     'ภาค (9 ภาค)',
        popDest:        'ประเภทเมืองท่องเที่ยว',
        colorBy:        'ระบายสีตามข้อมูลขยะ:',
        colorRegion:    '— เลือกข้อมูลขยะ —',
        colorReset:     '↺ รีเซ็ต (สีตาม 6 ภาค)',
        wasteYear:      'ปีข้อมูลขยะ:',
        wasteTitle:     'ขยะมูลฝอย',
        wholeCountry:   'ทั้งประเทศ',
        noData:         'ไม่มีข้อมูล',
        rank:           (r, n) => `อันดับ ${r} จาก ${n} จังหวัด`,
        wasteSource:    'ข้อมูลขยะ: กรมควบคุมมลพิษ',
        dashBtn:        '📊 สถิติขยะมูลฝอย (ทั้งประเทศ)',
        provDash:       '📊 ดูสถิติการจัดการขยะของจังหวัดนี้',
        envTitle:       'สถิติการจัดการขยะ',
        download:       'ดาวน์โหลดบ่อที่แสดงอยู่:',
        source:         'ที่มา: กรมทรัพยากรน้ำบาดาล (data.go.th)',
        noWells:        'ยังไม่มีบ่อที่แสดง — ติ๊กประเภทบ่อก่อน',
        gwMapLink:      'ดาวน์โหลดแผนที่น้ำบาดาลรายจังหวัด (PNG / Shapefile) ↗',
        gwMapHint:      'แผนที่ศักยภาพน้ำบาดาล มาตราส่วน 1:100,000 จากกรมทรัพยากรน้ำบาดาล'
    },
    EN: {
        display:        'Display',
        region:         'Region:',
        allCountry:     'Whole country',
        showLabels:     'Show province labels',
        language:       'Language:',
        fill:           'Fill opacity:',
        layerProv:      'Provinces',
        baseOSM:        'Street map (OpenStreetMap)',
        baseTopo:       'Topographic (OpenTopoMap)',
        baseImagery:    'Satellite imagery (Esri)',
        baseDark:       'Dark (Jawg)',
        layerRail:      'Railways (OpenRailwayMap)',
        layerWells:     'Groundwater wells',
        layerRivers:    'Rivers',
        wellTitle:      'Public groundwater wells',
        popWells:       'Groundwater wells in this province',
        popWaste:       'Solid waste',
        wellUnit:       'wells',
        legendWells:    'Dots = groundwater wells (colour = well type)',
        compareTitle:   'Compare: waste × wells',
        provPick:       `Province (choose 1–${MAX_PROVINCES}):`,
        provPlaceholder:'Type a province name...',
        provFull:       `${MAX_PROVINCES} provinces selected`,
        clearAll:       'Clear all',
        remove:         'Remove',
        wellType:       'Well type:',
        count:          n => `Showing <b>${n}</b> wells`,
        popRegion6:     'Region (6)',
        popRegion9:     'Region (9)',
        popDest:        'Destination type',
        colorBy:        'Colour by waste data:',
        colorRegion:    '— Choose waste data —',
        colorReset:     '↺ Reset (colour by 6 regions)',
        wasteYear:      'Waste data year:',
        wasteTitle:     'Solid waste',
        wholeCountry:   'Whole country',
        noData:         'No data',
        rank:           (r, n) => `Rank ${r} of ${n} provinces`,
        wasteSource:    'Waste data: Pollution Control Department',
        dashBtn:        '📊 Solid waste statistics (whole country)',
        provDash:       '📊 Waste management statistics for this province',
        envTitle:       'Waste management statistics',
        download:       'Download shown wells:',
        source:         'Source: Department of Groundwater Resources (data.go.th)',
        noWells:        'No wells shown — tick a well type first',
        gwMapLink:      'Download groundwater maps by province (PNG / Shapefile) ↗',
        gwMapHint:      'Groundwater potential maps at 1:100,000 from the Department of Groundwater Resources'
    }
};

function t(key) { return UI[labelLang][key]; }

// Region names → English (6-region and 9-region systems)
const regionEN = {
    'ภาคกลาง':                       'Central',
    'ภาคตะวันออก':                   'Eastern',
    'ภาคตะวันตก':                    'Western',
    'ภาคเหนือ':                      'Northern',
    'ภาคเหนือตอนบน':                 'Upper Northern',
    'ภาคเหนือตอนล่าง':               'Lower Northern',
    'ภาคตะวันออกเฉียงเหนือ':         'Northeastern',
    'ภาคตะวันออกเฉียงเหนือตอนบน':    'Upper Northeastern',
    'ภาคตะวันออกเฉียงเหนือตอนล่าง':  'Lower Northeastern',
    'ภาคใต้':                        'Southern',
    'ภาคใต้ตอนบน':                   'Upper Southern',
    'ภาคใต้ตอนล่าง':                 'Lower Southern',
    'ภาคใต้ฝั่งอันดามัน':            'Southern (Andaman)'
};

// DESTINATIO values → English
const destEN = {
    'เมืองหลัก': 'Main destination',
    'เมืองรอง':  'Secondary destination'
};

function regionText(r) { return labelLang === 'EN' ? (regionEN[r] || r) : r; }
function destText(d)   { return labelLang === 'EN' ? (destEN[d] || d) : d; }

// Province names TH ↔ EN (filled when the province file loads)
const provTH2EN = {};
const provEN2TH = {};
function provinceText(nameTH) {
    return labelLang === 'EN' ? (provTH2EN[nameTH] || nameTH) : nameTH;
}

// =====================================================================
// ---------- Province helpers ----------
// =====================================================================
function provinceName(p) {
    return labelLang === 'TH' ? p.ADM1_TH : p.ADM1_EN;
}

function inSelectedRegion(p) {
    return selectedRegion === 'ALL' || p[REGION_FIELD] === selectedRegion;
}

// =====================================================================
// ---------- Solid waste by province (PCD table 2.1) ----------
// =====================================================================
const WASTE = {
    generated: { th: 'ขยะที่เกิดขึ้น',        en: 'Waste generated',        unit: 't/day',
                 colors: ['#fff5eb', '#fdd0a2', '#fd8d3c', '#d94801', '#7f2704'] },
    correct:   { th: 'กำจัดถูกต้อง',          en: 'Disposed correctly',     unit: 't/day',
                 colors: ['#f7fcf5', '#c7e9c0', '#74c476', '#238b45', '#00441b'] },
    recycled:  { th: 'นำกลับมาใช้ประโยชน์',   en: 'Recycled / reused',      unit: 't/day',
                 colors: ['#f7fbff', '#c6dbef', '#6baed6', '#2171b5', '#08306b'] },
    incorrect: { th: 'กำจัดไม่ถูกต้อง',       en: 'Disposed incorrectly',   unit: 't/day',
                 colors: ['#fff5f0', '#fcbba1', '#fb6a4a', '#cb181d', '#67000d'] },
    shareGood: { th: 'สัดส่วนจัดการถูกต้อง',  en: 'Share handled properly', unit: '%',
                 colors: ['#d73027', '#fc8d59', '#fee08b', '#91cf60', '#1a9850'],
                 fixedBreaks: [20, 40, 60, 80] }   // (correct + recycled) / generated
};
let WASTE_DATA = null;          // loaded from waste_province.json
let colorMode = 'region';       // 'region' or a key of WASTE
let wasteYearIdx = 0;
let wasteBreaks = [];

const fmtNum = v => v === null || v === undefined || isNaN(v) ? '—'
    : v.toLocaleString('en-US', { maximumFractionDigits: 1 });
const wasteName = k => labelLang === 'EN' ? WASTE[k].en : WASTE[k].th;
// Unit in the current language: t/day ↔ ตัน/วัน (% stays %)
const wasteUnit = k => WASTE[k].unit === 't/day' && labelLang !== 'EN' ? 'ตัน/วัน' : WASTE[k].unit;

function wasteValue(rec, key, i) {
    if (!rec) return null;
    if (key === 'shareGood') {
        const g = rec.generated[i], c = rec.correct[i], r = rec.recycled[i];
        if (g === null || c === null || r === null || g <= 0) return null;
        return Math.min(100, (c + r) / g * 100);
    }
    return rec[key][i];
}

function computeWasteBreaks() {
    if (colorMode === 'region' || !WASTE_DATA) return;
    const ind = WASTE[colorMode];
    if (ind.fixedBreaks) { wasteBreaks = ind.fixedBreaks; return; }
    const vals = Object.values(WASTE_DATA.provinces).map(r => wasteValue(r, colorMode, wasteYearIdx))
        .filter(v => v !== null).sort((a, b) => a - b);
    wasteBreaks = [0.2, 0.4, 0.6, 0.8].map(q => vals[Math.floor(q * (vals.length - 1))]);
}

function wasteColor(v) {
    if (v === null) return '#cccccc';
    const c = WASTE[colorMode].colors;
    for (let i = 0; i < wasteBreaks.length; i++) if (v <= wasteBreaks[i]) return c[i];
    return c[c.length - 1];
}

function provinceFill(p) {
    if (colorMode === 'region' || !WASTE_DATA) return regionColors[p.REGION6] || '#9e9e9e';
    return wasteColor(wasteValue(WASTE_DATA.provinces[p.ADM1_TH], colorMode, wasteYearIdx));
}

function wasteRank(name) {
    const list = Object.entries(WASTE_DATA.provinces)
        .map(([n, r]) => [n, wasteValue(r, colorMode, wasteYearIdx)])
        .filter(([, v]) => v !== null).sort((a, b) => b[1] - a[1]);
    const i = list.findIndex(([n]) => n === name);
    return i < 0 ? null : { rank: i + 1, of: list.length };
}

// ---------- Waste × wells in the province popup ----------
// Wells are counted from ALL wells in the file (not only the ticked ones),
// so every province can be compared the same way.
let wellCountByProv = null;   // { 'เชียงใหม่': { total: 120, byType: {...} }, ... }

function buildWellCounts() {
    wellCountByProv = {};
    allWellMarkers.forEach(m => {
        if (!m.wellProv) return;
        const c = wellCountByProv[m.wellProv] || (wellCountByProv[m.wellProv] = { total: 0, byType: {} });
        c.total++;
        c.byType[m.wellType] = (c.byType[m.wellType] || 0) + 1;
    });
}

function wellRank(nameTH) {
    const list = Object.entries(wellCountByProv).sort((a, b) => b[1].total - a[1].total);
    const i = list.findIndex(([n]) => n === nameTH);
    return i < 0 ? null : { rank: i + 1, of: list.length };
}

function comparePopupHTML(p) {
    const lines = [];
    // waste (only when the provinces are coloured by a waste indicator)
    if (colorMode !== 'region' && WASTE_DATA) {
        const v = wasteValue(WASTE_DATA.provinces[p.ADM1_TH], colorMode, wasteYearIdx);
        const yr = WASTE_DATA.years[wasteYearIdx];
        const r = v === null ? null : wasteRank(p.ADM1_TH);
        lines.push(`<p>🗑️ <strong>${wasteName(colorMode)}</strong> (${labelLang === 'EN' ? yr - 543 : yr}): ` +
            `<b>${fmtNum(v)} ${wasteUnit(colorMode)}</b>` +
            (r ? `<br><small>${t('rank')(r.rank, r.of)}</small>` : '') + `</p>`);
    }
    // wells
    if (wellCountByProv) {
        const c = wellCountByProv[p.ADM1_TH];
        const total = c ? c.total : 0;
        const split = c ? Object.entries(c.byType).map(([ty, n]) => `${wellText(ty)} ${n.toLocaleString()}`).join(' · ') : '';
        const r = c ? wellRank(p.ADM1_TH) : null;
        lines.push(`<p>💧 <strong>${t('popWells')}</strong>: <b>${total.toLocaleString()} ${t('wellUnit')}</b>` +
            (split ? ` <small>(${split})</small>` : '') +
            (r ? `<br><small>${t('rank')(r.rank, r.of)}</small>` : '') + `</p>`);
    }
    if (!lines.length) return '';
    const head = colorMode !== 'region' && wellCountByProv ? `<p class="pop-section">${t('compareTitle')}</p>` : '';
    return head + lines.join('');
}

// Well dots get a dark outline over waste colours, so they stay visible on any fill
function updateWellStroke() {
    const onWaste = colorMode !== 'region';
    allWellMarkers.forEach(m => m.setStyle({ color: onWaste ? '#212121' : '#ffffff', weight: onWaste ? 1.2 : 1 }));
}

// Province popup: just a heading + button that opens the province dashboard
function wastePopupHTML(p) {
    return `<p class="pop-section">${t('envTitle')}</p>
        <button class="dash-open-btn small-btn" onclick="openProvinceDashboard('${p.ADM1_TH}')">${t('provDash')}</button>`;
}

function refreshWaste() {
    computeWasteBreaks();
    if (provinceLayer) provinceLayer.setStyle(provinceStyle);
    updateWasteLegend();
    updateWasteSummary();
    updateWellStroke();
    const yr = document.getElementById('wasteYearRow');
    if (yr) yr.hidden = colorMode === 'region';
    const rb = document.getElementById('colorReset');
    if (rb) rb.hidden = colorMode === 'region';           // reset button only while showing waste
    const sel = document.getElementById('colorBySelect');
    if (sel) sel.value = colorMode;
    map.closePopup();
}

// Fill the year list (one year at a time) and set the ◀ ▶ buttons
function updateWasteYearLabel() {
    const sel = document.getElementById('wasteYearSelect');
    if (!sel || !WASTE_DATA) return;
    const yrs = WASTE_DATA.years;
    sel.innerHTML = yrs.map((y, i) =>
        `<option value="${i}">${labelLang === 'EN' ? `${y - 543} (B.E. ${y})` : `พ.ศ. ${y} (${y - 543})`}</option>`
    ).slice().reverse().join('');                      // newest year at the top of the list
    sel.value = String(wasteYearIdx);
    document.getElementById('wasteYearPrev').disabled = wasteYearIdx <= 0;
    document.getElementById('wasteYearNext').disabled = wasteYearIdx >= yrs.length - 1;
}

function setWasteYear(i) {
    if (!WASTE_DATA) return;
    wasteYearIdx = Math.max(0, Math.min(WASTE_DATA.years.length - 1, i));
    updateWasteYearLabel();
    refreshWaste();
}

function updateWasteSummary() {
    const el = document.getElementById('wasteSummary');
    if (!el) return;
    if (colorMode === 'region' || !WASTE_DATA) { el.hidden = true; return; }
    el.hidden = false;
    const v = wasteValue(WASTE_DATA.national, colorMode, wasteYearIdx);
    el.innerHTML = `${t('wholeCountry')}: <b>${fmtNum(v)} ${wasteUnit(colorMode)}</b>`;
}

function fillColorBySelect() {
    const sel = document.getElementById('colorBySelect');
    if (!sel) return;
    sel.innerHTML = `<option value="region" disabled hidden>${t('colorRegion')}</option>` +
        Object.keys(WASTE).map(k => `<option value="${k}">${wasteName(k)}</option>`).join('');
    sel.value = colorMode;
    sel.disabled = !WASTE_DATA;
}

// Legend (bottom-left), only shown when colouring by waste
// Legend is drawn inside the Display panel (#wasteLegend), so it never covers anything

function updateWasteLegend() {
    const el = document.getElementById('wasteLegend');
    if (!el) return;
    if (colorMode === 'region' || !WASTE_DATA) { el.hidden = true; return; }
    el.hidden = false;
    const ind = WASTE[colorMode], c = ind.colors, b = wasteBreaks.map(fmtNum);
    const ranges = [`≤ ${b[0]}`, `${b[0]} – ${b[1]}`, `${b[1]} – ${b[2]}`, `${b[2]} – ${b[3]}`, `> ${b[3]}`];
    el.innerHTML = `<h4>${wasteName(colorMode)} <small>(${wasteUnit(colorMode)})</small></h4>` +
        ranges.map((r, i) => `<div><span class="swatch" style="background:${c[i]}"></span>${r}</div>`).join('') +
        `<div><span class="swatch" style="background:#cccccc"></span>${t('noData')}</div>` +
        (wellShownCount > 0 ? `<div class="legend-wells"><span class="dot dark"></span>${t('legendWells')}</div>` : '');
}

fetch('waste_province.json')
    .then(r => r.json())
    .then(d => {
        WASTE_DATA = d;
        wasteYearIdx = d.years.length - 1;            // latest year
        map.attributionControl.addAttribution(t('wasteSource'));
        fillColorBySelect();
        updateWasteYearLabel();
        refreshWaste();
    })
    .catch(err => console.warn('Waste data not loaded (waste_province.json):', err));

// Province is "active" (coloured + labelled):
//   provinces chosen in the well panel → only those
//   nothing chosen                     → every province in the selected region
function isActiveProvince(p) {
    return wellProvinces.length ? wellProvinces.includes(p.ADM1_TH) : inSelectedRegion(p);
}

function provinceStyle(feature) {
    const p = feature.properties;
    const active = isActiveProvince(p);
    const picked = wellProvinces.includes(p.ADM1_TH);   // chosen in the well panel
    return {
        color: picked ? '#000000' : '#1f3b57',
        weight: picked ? 3 : (active ? 1 : 0.5),
        opacity: active ? 1 : 0.3,
        fillColor: provinceFill(p),
        fillOpacity: active ? fillOpacity : 0   // provinces outside the region become clear
    };
}

// Province popup, built each time it opens → follows the current language
function provincePopupHTML(p) {
    const sub = labelLang === 'EN' ? p.ADM1_TH : p.ADM1_EN;
    return `
        <h3>${provinceName(p)} <span class="pop-sub">${sub}</span></h3>
        <p><strong>${t('popRegion6')}:</strong> ${regionText(p.REGION6)}</p>
        <p><strong>${t('popRegion9')}:</strong> ${regionText(p.REGION9)}</p>
        <p><strong>${t('popDest')}:</strong> ${destText(p.DESTINATIO)}</p>
        ${comparePopupHTML(p)}
        ${wastePopupHTML(p)}
    `;
}

// ---------- Label position ----------
// Leaflet puts the label at the centre of the FIRST part of a MultiPolygon,
// which is often a small island. Use the centroid of the LARGEST part instead.
function ringCentroid(ring) {
    let area = 0, cx = 0, cy = 0;
    for (let i = 0; i < ring.length - 1; i++) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[i + 1];
        const cross = x1 * y2 - x2 * y1;
        area += cross;
        cx += (x1 + x2) * cross;
        cy += (y1 + y2) * cross;
    }
    area /= 2;
    return { area: Math.abs(area), lat: cy / (6 * area), lng: cx / (6 * area) };
}

function labelPoint(feature) {
    const g = feature.geometry;
    const parts = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    let best = null;
    parts.forEach(poly => {
        const c = ringCentroid(poly[0]);           // outer ring of each part
        if (!best || c.area > best.area) best = c;
    });
    return L.latLng(best.lat, best.lng);
}

let provinceLayer;

// Drawing order on the map: provinces (bottom) → rivers → wells (top).
// Everything is drawn on ONE canvas so clicks reach every layer; the order is kept by layerOrderFix().
function layerOrderFix() {
    if (riverLayer && map.hasLayer(riverLayer)) riverLayer.bringToFront();
    if (typeof wellLayer !== 'undefined') wellLayer.eachLayer(l => l.bringToFront && l.bringToFront());
}
let riverLayer = null;   // filled when rivers.geojson loads (see the end of this file)

// One layer control for all layers (provinces + wells)
const baseLayers = {
    [t('baseOSM')]:     OSM,
    [t('baseTopo')]:    OpenTopoMap,
    [t('baseImagery')]: Esri_WorldImagery
};
if (JAWG_TOKEN) baseLayers[t('baseDark')] = Jawg_Dark;

const overlays = {
    [t('layerRail')]:     OpenRailwayMap
};

// Order in the list (provinces and wells are added later, when their files load)
[OSM, OpenTopoMap, Esri_WorldImagery, Jawg_Dark, OpenRailwayMap]
    .forEach((l, i) => { l._sortIndex = i < 4 ? i : i + 3; });   // 4, 5, 6 kept for provinces, wells, rivers
const sortIndex = l => (l._sortIndex === undefined ? 99 : l._sortIndex);

const layerControl = L.control.layers(baseLayers, overlays, {
    position: 'topright',
    collapsed: false,              // always open, never hides
    sortLayers: true,
    sortFunction: (a, b) => sortIndex(a) - sortIndex(b)
}).addTo(map);

// =====================================================================
// ---------- Load provinces ----------
// =====================================================================
fetch('TH_Province.geojson')
    .then(r => r.json())
    .then(data => {

        data.features.forEach(f => {
            provTH2EN[f.properties.ADM1_TH] = f.properties.ADM1_EN;
            provEN2TH[f.properties.ADM1_EN] = f.properties.ADM1_TH;
        });

        provinceLayer = L.geoJSON(data, {
            style: provinceStyle,
            onEachFeature: function (feature, layer) {
                const p = feature.properties;

                layer.bindPopup(() => provincePopupHTML(p));

                layer.labelLatLng = labelPoint(feature);
                layer.labelArea = provinceArea(feature);   // used to decide which name wins when labels overlap

                layer.bindTooltip(provinceName(p), {
                    permanent: true,
                    direction: 'center',
                    className: 'province-label'
                });

                // Highlight on hover (only provinces in the selected region)
                layer.on('mouseover', () => {
                    if (inSelectedRegion(p)) layer.setStyle({ weight: 3, color: '#000' });
                });
                layer.on('mouseout', () => provinceLayer.resetStyle(layer));
            }
        }).addTo(map);

        fillRegionDropdown(data);
        map.fitBounds(provinceLayer.getBounds(), { padding: [20, 20] });

        provinceLayer._sortIndex = 4;
        // Province boundaries are always shown, so they are not in the layer box (can't be unticked)
        provinceLayer.bringToBack();
        updateLabelVisibility();
        updateProvinceList();   // in case the wells loaded first
        renderChips();
    })
    .catch(error => console.error('Could not load GeoJSON:', error));

// =====================================================================
// ---------- Region selection ----------
// =====================================================================
// Build the dropdown from the values in the file, so the names always match
function fillRegionDropdown(data) {
    const regions = [...new Set(data.features.map(f => f.properties[REGION_FIELD]))]
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, 'th'));

    const select = document.getElementById('regionSelect');
    regions.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r;
        select.appendChild(opt);
    });
    updateRegionOptions();
    select.value = selectedRegion;
}

// Option text follows the current language (values stay Thai)
function updateRegionOptions() {
    document.querySelectorAll('#regionSelect option').forEach(opt => {
        opt.textContent = opt.value === 'ALL' ? t('allCountry') : regionText(opt.value);
    });
}

// Back to the default view: whole country, all provinces shown
function resetToCountry() {
    selectedRegion = 'ALL';
    const select = document.getElementById('regionSelect');
    if (select) select.value = 'ALL';
    zoomToRegion();
}

function zoomToRegion() {
    if (!provinceLayer) return;

    provinceLayer.setStyle(provinceStyle);
    updateLabelVisibility();

    if (selectedRegion === 'ALL') {
        map.fitBounds(provinceLayer.getBounds(), { padding: [20, 20] });
        return;
    }

    const regionLayers = provinceLayer.getLayers()
        .filter(layer => inSelectedRegion(layer.feature.properties));

    if (regionLayers.length) {
        map.fitBounds(L.featureGroup(regionLayers).getBounds(), { padding: [30, 30] });
    }
}

// =====================================================================
// ---------- Province labels ----------
// =====================================================================
function updateLabels() {
    if (!provinceLayer) return;
    provinceLayer.eachLayer(layer => {
        layer.setTooltipContent(provinceName(layer.feature.properties));
    });
    declutterLabels();
}

// Show labels only for the selected region, and only when zoomed in enough
function updateLabelVisibility() {
    if (!provinceLayer) return;
    const zoomOk = map.getZoom() >= 6;
    provinceLayer.eachLayer(layer => {
        const visible = showLabels && zoomOk && isActiveProvince(layer.feature.properties);
        if (visible) layer.openTooltip(layer.labelLatLng);
        else layer.closeTooltip();
    });
    declutterLabels();
}

// Total area of a province shape (in map degrees², only used for ranking)
function provinceArea(feature) {
    const g = feature.geometry;
    const parts = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    return parts.reduce((s, poly) => s + ringCentroid(poly[0]).area, 0);
}

// Hide labels that would overlap another one.
// Order: provinces chosen in the well panel first, then the biggest provinces.
function declutterLabels() {
    if (!provinceLayer) return;
    const open = [];
    provinceLayer.eachLayer(layer => {
        const tt = layer.getTooltip();
        const el = tt && tt.getElement && tt.getElement();
        if (el && map.hasLayer(tt)) open.push({ layer, el });
    });
    open.sort((a, b) => {
        const pa = wellProvinces.includes(a.layer.feature.properties.ADM1_TH) ? 1 : 0;
        const pb = wellProvinces.includes(b.layer.feature.properties.ADM1_TH) ? 1 : 0;
        return pb - pa || (b.layer.labelArea || 0) - (a.layer.labelArea || 0);
    });
    const placed = [];
    const PAD = 3;   // pixels of space kept between names
    open.forEach(({ el }) => {
        el.style.visibility = 'visible';
        const r = el.getBoundingClientRect();
        const hit = placed.some(p => r.left < p.right + PAD && r.right > p.left - PAD &&
                                     r.top < p.bottom + PAD && r.bottom > p.top - PAD);
        if (hit) el.style.visibility = 'hidden';
        else placed.push(r);
    });
}

map.on('zoomend', updateLabelVisibility);
map.on('resize', declutterLabels);   // window size changed → check overlaps again

// =====================================================================
// ---------- Display panel ----------
// =====================================================================
const panel = L.control({ position: 'topleft' });

panel.onAdd = function () {
    const div = L.DomUtil.create('div', 'map-panel');
    div.innerHTML = `
        <h4 class="panel-head"><span data-i18n="display"></span><span class="caret">▾</span></h4>
        <div class="panel-body">

        <div class="row">
            <span data-i18n="region"></span>
            <select id="regionSelect">
                <option value="ALL"></option>
            </select>
        </div>

        <label class="row"><input type="checkbox" id="chkLabels" checked> <span data-i18n="showLabels"></span></label>

        <div class="row">
            <span><span data-i18n="fill"></span> <b id="fillVal">50%</b></span>
            <input type="range" id="fillSlider" min="0" max="100" value="50">
        </div>

        <div class="row">
            <span data-i18n="colorBy"></span>
            <div class="color-pick">
                <select id="colorBySelect" disabled></select>
                <button id="colorReset" class="small-btn" data-i18n="colorReset" hidden></button>
            </div>
        </div>
        <div class="row" id="wasteYearRow" hidden>
            <span data-i18n="wasteYear"></span>
            <div class="year-pick">
                <button id="wasteYearPrev" title="ปีก่อนหน้า · Previous year">◀</button>
                <select id="wasteYearSelect"></select>
                <button id="wasteYearNext" title="ปีถัดไป · Next year">▶</button>
            </div>
        </div>
        <div class="row summary" id="wasteSummary" hidden></div>
        <div class="row legend-inline" id="wasteLegend" hidden></div>

        <button class="dash-open-btn" id="dashOpenBtn" data-i18n="dashBtn"></button>
        </div>
    `;

    // Stop map dragging/zooming while using the panel
    L.DomEvent.disableClickPropagation(div);
    L.DomEvent.disableScrollPropagation(div);

    // Click the title to fold / unfold the panel
    div.querySelector('.panel-head').addEventListener('click', () => div.classList.toggle('collapsed'));

    // Region select → zoom to region
    div.querySelector('#regionSelect').addEventListener('change', e => {
        selectedRegion = e.target.value;
        zoomToRegion();
    });


    // Show / hide labels
    div.querySelector('#chkLabels').addEventListener('change', e => {
        showLabels = e.target.checked;
        updateLabelVisibility();
    });

    // Fill opacity
    div.querySelector('#fillSlider').addEventListener('input', e => {
        fillOpacity = e.target.value / 100;
        div.querySelector('#fillVal').textContent = e.target.value + '%';
        if (provinceLayer) provinceLayer.setStyle(provinceStyle);
    });

    // Open the pop-up dashboard (dashboard.js)
    div.querySelector('#dashOpenBtn').addEventListener('click', () => {
        if (window.openDashboard) window.openDashboard('waste');
    });

    // Colour provinces by region or by a waste indicator
    div.querySelector('#colorBySelect').addEventListener('change', e => {
        colorMode = e.target.value;
        refreshWaste();
    });
    // Back to the default colours (6 regions)
    div.querySelector('#colorReset').addEventListener('click', () => {
        colorMode = 'region';
        refreshWaste();
    });
    div.querySelector('#wasteYearSelect').addEventListener('change', e => setWasteYear(+e.target.value));
    div.querySelector('#wasteYearPrev').addEventListener('click', () => setWasteYear(wasteYearIdx - 1));
    div.querySelector('#wasteYearNext').addEventListener('click', () => setWasteYear(wasteYearIdx + 1));

    return div;
};

panel.addTo(map);

// ---------- Language switch (top-right corner, above the layer box) ----------
const langControl = L.control({ position: 'topright' });
langControl.onAdd = function () {
    const div = L.DomUtil.create('div', 'lang-switch map-lang');
    div.innerHTML = `
        <button class="lang-btn" data-lang="TH" title="ภาษาไทย">TH</button>
        <button class="lang-btn active" data-lang="EN" title="English">EN</button>`;
    L.DomEvent.disableClickPropagation(div);
    div.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => {
        labelLang = b.dataset.lang;
        div.querySelectorAll('.lang-btn').forEach(x => x.classList.toggle('active', x === b));
        applyLanguage();
    }));
    return div;
};
langControl.addTo(map);
// put it at the very top of the right-hand corner
const trCorner = langControl.getContainer().parentNode;
trCorner.insertBefore(langControl.getContainer(), trCorner.firstChild);

// =====================================================================
// ---------- Water wells ----------
// =====================================================================
// Field names (must match the column names in the GeoJSON exactly)
const WELL_FILE           = 'TH_underground_water_well.geojson';
const WELL_LABEL_FIELD    = 'หมายเลขบ่อ';   // label on the map
const WELL_TYPE_FIELD     = 'ประเภทบ่อ';    // marker colour + type filter
const WELL_PROV_FIELD     = 'จังหวัด';      // province filter
const WELL_LABEL_MIN_ZOOM = 12;             // labels appear from this zoom level
const WELL_LABEL_MAX      = 300;            // max labels drawn at once

// Marker colour by well type (types not listed here get a colour from extraColors)
const wellColors = {
    'เกษตร':           '#2e7d32',   // agriculture → green
    'อุปโภค-บริโภค':   '#1565c0'    // domestic    → blue
};
const extraColors = ['#e65100', '#6a1b9a', '#c62828', '#00838f', '#757575'];

// Filter state
let wellProvinces  = [];          // chosen provinces, Thai names (empty = all)
let wellTypesOn    = new Set();   // types that are ticked (start with none)
let wellProvList   = [];          // provinces that have wells (Thai names)
let wellShownCount = 0;
let wellShownByType = {};       // e.g. { 'เกษตร': 887, 'อุปโภค-บริโภค': 440 }

let allWellMarkers = [];                          // every well, built once
const wellLayer      = L.layerGroup().addTo(map); // wells that pass the filter
const wellLabelLayer = L.layerGroup().addTo(map);

// Remove the ' ' quotes that came from Excel, e.g. 'TV321' → TV321
function clean(v) {
    if (typeof v !== 'string') return v;
    return v.trim().replace(/^['‘’`"“”\s]+|['‘’`"“”\s]+$/g, '');
}

// ---------- Well popup translation ----------
// Column names → English
const wellFieldEN = {
    'หมายเลขบ่อ':    'Well ID',
    'ตำบล':          'Subdistrict',
    'อำเภอ':         'District',
    'จังหวัด':       'Province',
    'ประเภทบ่อ':     'Well type',
    'สถานะบ่อน้ำ':   'Well status',
    'สภาพน้ำ':       'Water quality',
    'ความลึกเจาะ':   'Drilled depth (m)',
    'ความลึกพัฒนา':  'Developed depth (m)',
    'ปริมาณน้ำ':     'Water yield (m³/hr)'
};

// Column names shown in Thai mode (adds units)
const wellFieldTH = {
    'ความลึกเจาะ':   'ความลึกเจาะ (ม.)',
    'ความลึกพัฒนา':  'ความลึกพัฒนา (ม.)',
    'ปริมาณน้ำ':     'ปริมาณน้ำ (ลบ.ม./ชม.)'
};

// Values → English (add more here if your file has other values)
const wellValueEN = {
    'เกษตร':           'Agriculture',
    'อุปโภค-บริโภค':   'Domestic use',
    'ใช้การได้':       'Usable',
    'ใช้การไม่ได้':    'Not usable',
    'ชำรุด':           'Damaged',
    'น้ำจืด':          'Fresh water',
    'น้ำกร่อย':        'Brackish water',
    'น้ำเค็ม':         'Saline water'
};

function wellText(value) {
    const v = clean(value);
    return labelLang === 'EN' ? (wellValueEN[v] || v) : v;
}

// Popup HTML, built each time it opens → follows the current language
function wellPopupHTML(p) {
    const rows = Object.entries(p)
        .filter(([, v]) => v !== null && v !== '')
        .map(([k, v]) => {
            let name = wellFieldTH[k] || k, value = clean(v);
            if (labelLang === 'EN') {
                name = wellFieldEN[k] || k;
                value = k === WELL_PROV_FIELD ? provinceText(value) : (wellValueEN[value] || value);
            }
            return `<tr><th>${name}</th><td>${value}</td></tr>`;
        })
        .join('');
    return `<table class="well-table">${rows}</table>`;
}

// ---------- Load wells ----------
fetch(WELL_FILE)
    .then(r => r.json())
    .then(data => {

        // Colour for every type found in the file
        const types = [...new Set(data.features.map(f => clean(f.properties[WELL_TYPE_FIELD])))]
            .filter(Boolean);
        let extra = 0;
        types.forEach(t => {
            if (!wellColors[t]) wellColors[t] = extraColors[extra++ % extraColors.length];
        });

        // Build one marker per well (only once)
        L.geoJSON(data, {
            pointToLayer: function (feature, latlng) {
                const type = clean(feature.properties[WELL_TYPE_FIELD]);
                return L.circleMarker(latlng, {
                    radius: 5,
                    color: '#ffffff',
                    weight: 1,
                    fillColor: wellColors[type] || '#757575',
                    fillOpacity: 0.9
                });
            },
            onEachFeature: function (feature, layer) {
                const p = feature.properties;
                layer.bindPopup(() => wellPopupHTML(p), { maxWidth: 320 });

                layer.wellType = clean(p[WELL_TYPE_FIELD]);
                layer.wellProv = clean(p[WELL_PROV_FIELD]);
                allWellMarkers.push(layer);
            }
        });

        wellProvList = [...new Set(allWellMarkers.map(m => m.wellProv))].filter(Boolean);

        buildWellCounts();
        updateWellStroke();
        buildWellPanel(types);
        wellLayer._sortIndex = 5;
        layerControl.addOverlay(wellLayer, t('layerWells'));
        applyWellFilter(false);
    })
    .catch(error => console.error('Could not load wells:', error));

// ---------- Province → region lookup (from the province layer) ----------
function regionOfProvince(nameTH) {
    let region = null;
    if (provinceLayer) {
        provinceLayer.eachLayer(l => {
            if (l.feature.properties.ADM1_TH === nameTH) region = l.feature.properties[REGION_FIELD];
        });
    }
    return region;
}

// Set the Region dropdown from the chosen provinces:
//   all in one region → that region,  different regions → whole country
function syncRegionWithProvinces() {
    if (wellProvinces.length === 0) return;   // nothing chosen → keep the current region

    const regions = new Set(wellProvinces.map(regionOfProvince).filter(Boolean));
    selectedRegion = regions.size === 1 ? [...regions][0] : 'ALL';

    const select = document.getElementById('regionSelect');
    if (select) select.value = selectedRegion;
}

// ---------- Filter ----------
function applyWellFilter(zoom = true) {
    wellLayer.clearLayers();

    const shown = allWellMarkers.filter(m =>
        wellTypesOn.has(m.wellType) &&
        (wellProvinces.length === 0 || wellProvinces.includes(m.wellProv))
    );
    shown.forEach(m => wellLayer.addLayer(m));

    wellShownCount = shown.length;
    // how many of the shown wells are of each (ticked) type
    wellShownByType = {};
    shown.forEach(mk => { wellShownByType[mk.wellType] = (wellShownByType[mk.wellType] || 0) + 1; });
    updateCount();

    // Update region + province styles + labels
    syncRegionWithProvinces();
    if (provinceLayer) provinceLayer.setStyle(provinceStyle);
    updateLabelVisibility();

    // Zoom to the chosen provinces
    if (zoom && wellProvinces.length > 0) {
        let target = null;
        if (provinceLayer) {
            provinceLayer.eachLayer(l => {
                if (wellProvinces.includes(l.feature.properties.ADM1_TH)) {
                    const b = l.getBounds();
                    target = target ? target.extend(b) : L.latLngBounds(b.getSouthWest(), b.getNorthEast());
                }
            });
        }
        if (!target && shown.length) target = L.featureGroup(shown).getBounds();
        if (target) map.fitBounds(target, { padding: [30, 30] });
    }

    updateWellLabels();
}

function updateCount() {
    const el = document.getElementById('wellCount');
    if (el) {
        const parts = Object.entries(wellShownByType)
            .map(([type, n]) => `${wellText(type)} ${n.toLocaleString()}`);
        el.innerHTML = t('count')(wellShownCount.toLocaleString()) +
            (parts.length ? ` <span class="count-split">(${parts.join(' · ')})</span>` : '');
    }
    updateWasteLegend();   // shows/hides the "dots = wells" note

    ['dlCsv', 'dlGeojson'].forEach(id => {
        const b = document.getElementById(id);
        if (b) {
            b.disabled = wellShownCount === 0;
            b.title = wellShownCount === 0 ? t('noWells') : '';
        }
    });
}

// =====================================================================
// ---------- Download the wells that are shown ----------
// =====================================================================
function saveFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

// File name, e.g. groundwater_wells_Chiang_Rai_Phayao.csv
function downloadName(ext) {
    const part = wellProvinces.length
        ? '_' + wellProvinces.map(p => (provTH2EN[p] || p).replace(/\s+/g, '_')).join('_')
        : '_all';
    return `groundwater_wells${part}.${ext}`;
}

// CSV in the current language (opens correctly in Excel, Thai included)
function downloadCSV() {
    const wells = wellLayer.getLayers();
    if (!wells.length) return;

    const keys = [...new Set(wells.flatMap(w => Object.keys(w.feature.properties)))];
    const header = keys.map(k => labelLang === 'EN' ? (wellFieldEN[k] || k) : (wellFieldTH[k] || k));

    const esc = v => {
        const s = v === null || v === undefined ? '' : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const rows = wells.map(w => {
        const p = w.feature.properties;
        return keys.map(k => {
            let v = clean(p[k]);
            if (labelLang === 'EN' && v !== null && v !== undefined) {
                v = k === WELL_PROV_FIELD ? provinceText(v) : (wellValueEN[v] || v);
            }
            return esc(v);
        }).join(',');
    });

    // '﻿' at the start tells Excel the file is UTF-8, so Thai shows correctly
    const csv = '﻿' + [header.map(esc).join(','), ...rows].join('\r\n');
    saveFile(csv, downloadName('csv'), 'text/csv;charset=utf-8');
}

// GeoJSON with the original column names (for QGIS / GIS users)
function downloadGeoJSON() {
    const wells = wellLayer.getLayers();
    if (!wells.length) return;

    const fc = {
        type: 'FeatureCollection',
        features: wells.map(w => {
            const props = {};
            Object.entries(w.feature.properties).forEach(([k, v]) => { props[k] = clean(v); });
            return { type: 'Feature', properties: props, geometry: w.feature.geometry };
        })
    };
    saveFile(JSON.stringify(fc), downloadName('geojson'), 'application/geo+json');
}


// ---------- Well labels (only wells in view, only when zoomed in) ----------
function updateWellLabels() {
    wellLabelLayer.clearLayers();
    if (!map.hasLayer(wellLayer)) return;
    if (map.getZoom() < WELL_LABEL_MIN_ZOOM) return;

    const bounds = map.getBounds();
    let count = 0;

    wellLayer.eachLayer(layer => {
        if (count >= WELL_LABEL_MAX) return;
        const latlng = layer.getLatLng();
        if (!bounds.contains(latlng)) return;

        const label = clean(layer.feature.properties[WELL_LABEL_FIELD]);
        if (label === undefined || label === null || label === '') return;

        L.marker(latlng, {
            interactive: false,
            icon: L.divIcon({
                className: 'well-label',
                html: String(label),
                iconSize: null,
                iconAnchor: [-8, 7]
            })
        }).addTo(wellLabelLayer);
        count++;
    });
}

map.on('moveend overlayadd overlayremove', updateWellLabels);

// =====================================================================
// ---------- Well panel: province search (1–5) + type checkboxes ----------
// =====================================================================
function buildWellPanel(types) {
    const wellPanel = L.control({ position: 'topright' });

    wellPanel.onAdd = function () {
        const div = L.DomUtil.create('div', 'map-panel');
        div.innerHTML = `
            <h4 class="panel-head"><span data-i18n="wellTitle"></span><span class="caret">▾</span></h4>
            <div class="panel-body">

            <div class="row">
                <span data-i18n="provPick"></span>
                <div class="search-box">
                    <input type="text" id="provSearch" list="provList">
                    <button id="provClear">×</button>
                </div>
                <datalist id="provList"></datalist>
                <div id="provChips" class="chips"></div>
            </div>

            <div class="row">
                <span data-i18n="wellType"></span>
                ${types.map(t => `
                    <label class="type-row">
                        <input type="checkbox" class="typeChk" value="${t}">
                        <span class="dot" style="background:${wellColors[t]}"></span><span class="typeName" data-type="${t}"></span>
                    </label>`).join('')}
            </div>

            <div class="row count" id="wellCount"></div>

            <div class="row">
                <span data-i18n="download"></span>
                <div class="dl-buttons">
                    <button id="dlCsv">CSV (Excel)</button>
                    <button id="dlGeojson">GeoJSON</button>
                </div>
                <div class="source" data-i18n="source"></div>
            </div>

            <div class="row ext-link">
                <a href="https://datum.dgr.go.th/mapgroundwater/" target="_blank" rel="noopener"
                   data-i18n="gwMapLink"></a>
                <div class="source" data-i18n="gwMapHint"></div>
            </div>
            </div>
        `;

        L.DomEvent.disableClickPropagation(div);
        L.DomEvent.disableScrollPropagation(div);

        div.querySelector('.panel-head').addEventListener('click', () => div.classList.toggle('collapsed'));

        const input = div.querySelector('#provSearch');

        // Add a province when the typed text matches one in the list (TH or EN)
        input.addEventListener('input', () => {
            const v = input.value.trim();
            const nameTH = wellProvList.includes(v) ? v : provEN2TH[v];
            if (!nameTH || !wellProvList.includes(nameTH)) return;

            if (!wellProvinces.includes(nameTH) && wellProvinces.length < MAX_PROVINCES) {
                wellProvinces.push(nameTH);
                renderChips();
                applyWellFilter(true);
            }
            input.value = '';
            input.blur();
        });

        // Clear all provinces → show all wells again
        div.querySelector('#provClear').addEventListener('click', () => {
            wellProvinces = [];
            input.value = '';
            renderChips();
            applyWellFilter(false);
            resetToCountry();
        });

        div.querySelector('#dlCsv').addEventListener('click', downloadCSV);
        div.querySelector('#dlGeojson').addEventListener('click', downloadGeoJSON);

        div.querySelectorAll('.typeChk').forEach(chk => {
            chk.addEventListener('change', () => {
                if (chk.checked) wellTypesOn.add(chk.value);
                else wellTypesOn.delete(chk.value);
                applyWellFilter(false);
            });
        });

        return div;
    };

    wellPanel.addTo(map);
    applyLanguage();   // fill all text in the current language
}

// Search list: names in the current language
function updateProvinceList() {
    const list = document.getElementById('provList');
    if (!list) return;
    const names = wellProvList
        .map(th => ({ th, shown: provinceText(th) }))
        .sort((a, b) => a.shown.localeCompare(b.shown, labelLang === 'EN' ? 'en' : 'th'));
    list.innerHTML = names.map(n => {
        const hint = labelLang === 'EN' ? n.th : (provTH2EN[n.th] || '');
        return `<option value="${n.shown}">${hint}</option>`;
    }).join('');
}

// Chosen provinces as chips with an × button
function renderChips() {
    const chips = document.getElementById('provChips');
    const input = document.getElementById('provSearch');
    if (!chips || !input) return;

    chips.innerHTML = wellProvinces.map(p =>
        `<span class="chip">${provinceText(p)}<button data-prov="${p}" title="${t('remove')}">×</button></span>`
    ).join('');

    chips.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
            wellProvinces = wellProvinces.filter(p => p !== btn.dataset.prov);
            renderChips();
            applyWellFilter(true);
            if (wellProvinces.length === 0) resetToCountry();   // last one removed → back to default
        });
    });

    const full = wellProvinces.length >= MAX_PROVINCES;
    input.disabled = full;
    input.placeholder = full ? t('provFull') : t('provPlaceholder');
}

// =====================================================================
// ---------- Apply language to everything ----------
// =====================================================================
function updateLayerNames() {
    // Change the names in place; the ticks / selected base map stay as they are
    const names = new Map([
        [OSM, t('baseOSM')], [OpenTopoMap, t('baseTopo')], [Esri_WorldImagery, t('baseImagery')],
        [Jawg_Dark, t('baseDark')], [provinceLayer, t('layerProv')], [wellLayer, t('layerWells')],
        [OpenRailwayMap, t('layerRail')],
        [riverLayer, t('layerRivers')]
    ]);
    (layerControl._layers || []).forEach(obj => {
        if (names.has(obj.layer)) obj.name = names.get(obj.layer);
    });
    if (layerControl._map) layerControl._update();
}

function applyLanguage() {
    map.closePopup();                       // popups rebuild in the new language when reopened

    document.querySelectorAll('[data-i18n]').forEach(el => {
        el.textContent = t(el.dataset.i18n);
    });
    const clearBtn = document.getElementById('provClear');
    if (clearBtn) clearBtn.title = t('clearAll');

    document.querySelectorAll('.typeName').forEach(el => {
        el.textContent = wellText(el.dataset.type);
    });

    updateLabels();         // province labels on the map
    updateRegionOptions();  // Region dropdown
    updateProvinceList();   // search list
    renderChips();          // chosen provinces
    updateCount();          // "Showing N wells"
    updateLayerNames();     // layer control
    fillColorBySelect();    // colour-by list
    updateWasteYearLabel();
    updateWasteLegend();
    updateWasteSummary();
}

applyLanguage();   // set the Display panel text on start

// =====================================================================
// ---------- Right-click: show coordinates + copy button ----------
// =====================================================================
function copyText(text) {
    // Modern way (works on localhost and https)
    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text);
    }
    // Older fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    return Promise.resolve();
}

map.on('contextmenu', e => {
    const isTH = typeof labelLang !== 'undefined' && labelLang === 'TH';
    const coord = `${e.latlng.lat.toFixed(6)}, ${e.latlng.lng.toFixed(6)}`;

    const div = document.createElement('div');
    div.className = 'coord-popup';
    div.innerHTML = `
        <b>${isTH ? 'พิกัด (ละติจูด, ลองจิจูด)' : 'Coordinates (Lat, Lng)'}</b>
        <div class="coord-row">
            <code>${coord}</code>
            <button class="coord-copy">${isTH ? 'คัดลอก' : 'Copy'}</button>
        </div>
    `;

    const btn = div.querySelector('.coord-copy');
    btn.addEventListener('click', () => {
        copyText(coord).then(() => {
            btn.textContent = isTH ? 'คัดลอกแล้ว ✓' : 'Copied ✓';
            btn.classList.add('done');
        });
    });

    L.popup({ maxWidth: 300 }).setLatLng(e.latlng).setContent(div).openOn(map);
});


// =====================================================================
// ---------- Rivers (rivers.geojson) ----------
// =====================================================================
const RIVER_FILE = 'rivers.geojson';
// The first of these columns found in the file is used as the river name
const RIVER_NAME_KEYS  = ['name_th', 'NAME_TH', 'name', 'NAME', 'Name', 'RIVER_NAME', 'RIVERNAME', 'riv_name', 'name_en', 'NAME_EN'];
// If the file has a stream-order column, bigger rivers are drawn thicker
const RIVER_ORDER_KEYS = ['ORD_STRA', 'Strahler', 'strahler', 'STRAHLER', 'order', 'ORDER', 'stream_ord'];


function riverProp(p, keys) {
    for (const k of keys) if (p && p[k] !== undefined && p[k] !== null && p[k] !== '') return p[k];
    return null;
}

function riverStyle(feature) {
    const order = Number(riverProp(feature.properties, RIVER_ORDER_KEYS));
    const weight = order ? Math.min(1 + order * 0.6, 5) : 2;   // thicker for bigger rivers
    return { color: '#1d70b8', weight, opacity: 0.85 };
}

fetch(RIVER_FILE)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
        riverLayer = L.geoJSON(data, {
            style: riverStyle,
            onEachFeature: (f, layer) => {
                // Name follows the TH / EN switch (name_th / name_en when the file has both)
                const riverName = () => {
                    const p = f.properties;
                    if (labelLang === 'EN' && (p.name_en || p.NAME_EN)) return p.name_en || p.NAME_EN;
                    return riverProp(p, RIVER_NAME_KEYS);
                };
                if (riverName()) {
                    layer.bindTooltip(() => String(riverName()), { sticky: true, className: 'river-tip' });
                    layer.bindPopup(() => `<h3>🌊 ${riverName()}</h3>` +
                        (f.properties.countries ? `<p class="small">${labelLang === 'EN' ? 'Flows through' : 'ไหลผ่าน'}: ${f.properties.countries}</p>` : ''));
                }
                layer.on('mouseover', () => layer.setStyle({ color: '#0b3d91', weight: riverStyle(f).weight + 2 }));
                layer.on('mouseout',  () => riverLayer.resetStyle(layer));
            }
        }).addTo(map);
        riverLayer._sortIndex = 6;
        riverLayer.on('add', () => setTimeout(layerOrderFix, 0));   // ticked on again → wells back on top
        layerOrderFix();
        map.attributionControl.addAttribution('Rivers: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Made with Natural Earth</a>');
        layerControl.addOverlay(riverLayer, t('layerRivers'));
    })
    .catch(err => console.warn('Rivers not loaded (' + RIVER_FILE + '):', err));