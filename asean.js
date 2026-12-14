// =====================================================================
// ASEAN countries map
// =====================================================================

// ---------- 1. Your GeoJSON files (folder: ASEAN_Geojson) ----------
// "page" (optional): popup in that country shows a link to this page.
const DATA_FOLDER = 'ASEAN_Geojson/';
const ASEAN_FILES = [
    { file: 'th.json', nameTH: 'ไทย',          nameEN: 'Thailand',    page: 'thailand.html' },
    { file: 'mm.json', nameTH: 'เมียนมา',       nameEN: 'Myanmar' },
    { file: 'la.json', nameTH: 'ลาว',           nameEN: 'Laos' },
    { file: 'kh.json', nameTH: 'กัมพูชา',        nameEN: 'Cambodia' },
    { file: 'vn.json', nameTH: 'เวียดนาม',       nameEN: 'Vietnam' },
    { file: 'my.json', nameTH: 'มาเลเซีย',       nameEN: 'Malaysia' },
    { file: 'sg.json', nameTH: 'สิงคโปร์',       nameEN: 'Singapore' },
    { file: 'id.json', nameTH: 'อินโดนีเซีย',     nameEN: 'Indonesia' },
    { file: 'ph.json', nameTH: 'ฟิลิปปินส์',      nameEN: 'Philippines' },
    { file: 'bn.json', nameTH: 'บรูไน',          nameEN: 'Brunei' },
    { file: 'tl.json', nameTH: 'ติมอร์-เลสเต',    nameEN: 'Timor-Leste' }
];

// Column used as the name of each province / state inside a country.
// The first one found in the file is used, so different sources all work.
const NAME_KEYS = ['ADM1_EN', 'NAME_1', 'name', 'NAME', 'name_en', 'NAME_EN',
                   'shapeName', 'ADM1_NAME', 'admin1Name', 'province', 'state'];

const UNIT_LABEL_ZOOM = 6;   // from this zoom: province names; below: country names

const COLORS = ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f', '#edc948',
                '#b07aa1', '#ff9da7', '#9c755f', '#bab0ac', '#86bcb6'];

const lang = 'EN';   // this page is English only
let fillOpacity = 0.5;
let showLabels = true;

// ---------- 2. Map + base maps ----------
const map = L.map('map', {
    minZoom: 3,
    maxZoom: 18,          // deepest zoom (Esri photos are enlarged past 17)
    zoomSnap: 0.25,       // zoom in smaller steps → countries fill the screen better
    zoomDelta: 0.5,       // + / − buttons and mouse wheel move half a step
    zoomControl: true,
    preferCanvas: true
});

// Zoom to an area, leaving room for the left panel so the country isn't hidden under it
function zoomTo(bounds) {
    const panelEl = document.querySelector('.leaflet-top.leaflet-left .map-panel');
    const left = panelEl && !panelEl.classList.contains('collapsed') ? panelEl.offsetWidth + 20 : 20;
    map.fitBounds(bounds, { paddingTopLeft: [left, 10], paddingBottomRight: [10, 10] });
}
map.setView([8, 112], 4);   // Southeast Asia

// Scale bar (bottom-left): kilometres / metres
L.control.scale({ position: 'bottomleft', metric: true, imperial: false, maxWidth: 150 }).addTo(map);

const OSM = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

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

const baseLayers = {
    'OpenStreetMap': OSM,
    'Topographic':   OpenTopoMap,
    'Satellite':     Esri_WorldImagery
};
// Where the country shapes come from (shown in the bottom-right corner)
map.attributionControl.addAttribution('Boundaries: <a href="https://simplemaps.com" target="_blank" rel="noopener">simplemaps.com</a>');

// Railways (transparent tiles). Own pane ABOVE the country shapes so the lines are not hidden
// under the fill; pointer-events off so clicks still reach the countries.
map.createPane('railPane');
map.getPane('railPane').style.zIndex = 450;
map.getPane('railPane').style.pointerEvents = 'none';
const OpenRailwayMap = L.tileLayer('https://{s}.tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png', {
    pane: 'railPane', maxZoom: 19,
    attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Map style: &copy; <a href="https://www.OpenRailwayMap.org">OpenRailwayMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)'
});

const layerControl = L.control.layers(baseLayers, { 'Railways (OpenRailwayMap)': OpenRailwayMap },
    { position: 'topright', collapsed: false }).addTo(map);

// ---------- 3. Helpers ----------
const countries = [];   // { info, color, layer, countryLabel, unitLabels }

function countryName(info) { return lang === 'TH' ? info.nameTH : info.nameEN; }

function unitName(p) {
    for (const k of NAME_KEYS) if (p[k]) return p[k];
    return '';
}

// Label at the middle of the largest part (not a small island)
function ringCentroid(ring) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < ring.length - 1; i++) {
        const [x1, y1] = ring[i], [x2, y2] = ring[i + 1];
        const c = x1 * y2 - x2 * y1;
        a += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c;
    }
    a /= 2;
    return { area: Math.abs(a), lat: cy / (6 * a), lng: cx / (6 * a) };
}

function labelPoint(features) {
    let best = null;
    features.forEach(f => {
        const g = f.geometry;
        if (!g) return;
        const parts = g.type === 'Polygon' ? [g.coordinates]
                    : g.type === 'MultiPolygon' ? g.coordinates : [];
        parts.forEach(p => {
            const c = ringCentroid(p[0]);
            if (c.area > 0 && (!best || c.area > best.area)) best = c;
        });
    });
    return best ? L.latLng(best.lat, best.lng) : null;
}

function textLabel(latlng, text, cls) {
    return L.marker(latlng, {
        interactive: false,
        icon: L.divIcon({ className: cls, html: text, iconSize: null })
    });
}

// Popup: province / state name + country (Thailand also gets a link to its page)
function popupHTML(info, p) {
    const unit = unitName(p);
    const link = info.page
        ? `<p><a class="go-page" href="${info.page}">Open Thailand map page →</a></p>`
        : '';
    return `
        <h3>${unit || countryName(info)} <span class="pop-sub">${unit ? countryName(info) : ''}</span></h3>
        ${link}`;
}

// ---------- 4. Load every country ----------
Promise.all(ASEAN_FILES.map((info, i) =>
    fetch(DATA_FOLDER + info.file)
        .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(data => ({ info, data, color: COLORS[i % COLORS.length] }))
        .catch(err => { console.warn('Could not load', info.file, err); return null; })
))
.then(results => {
    results.filter(Boolean).forEach(({ info, data, color }) => {

        const baseStyle = { color: '#1f3b57', weight: 1, fillColor: color, fillOpacity };
        const unitLabels = L.layerGroup();

        const layer = L.geoJSON(data, {
            style: () => ({ ...baseStyle, fillOpacity }),
            onEachFeature: (f, l) => {
                l.bindPopup(() => popupHTML(info, f.properties || {}), { maxWidth: 320 });
                l.on('mouseover', () => l.setStyle({ weight: 3, color: '#000' }));
                l.on('mouseout',  () => layer.resetStyle(l));

                // Province / state name
                const name = unitName(f.properties || {});
                const pt = name && labelPoint([f]);
                if (pt) textLabel(pt, name, 'province-label unit-label').addTo(unitLabels);
            }
        }).addTo(map);

        // Country name
        const cpt = labelPoint(data.features || []);
        const countryLabel = cpt ? textLabel(cpt, countryName(info), 'country-label') : null;

        const c = { info, color, layer, countryLabel, unitLabels };
        countries.push(c);

        // Labels follow the layer on / off
        layer.on('add remove', () => { updateLabels(); syncCountryList(); });
        layer.on('add', () => {
            if (!bulkChange) zoomTo(layer.getBounds());
        });

        // (countries are picked in the left panel, not in the layer box)
    });

    if (countries.length) {
        zoomTo(L.featureGroup(countries.map(c => c.layer)).getBounds());
    }
    buildCountryList();
    updateLabels();
});

let bulkChange = false;   // true while "Select all" runs, so it doesn't zoom 11 times

// Country names when zoomed out, province names when zoomed in
function updateLabels() {
    const zoomedIn = map.getZoom() >= UNIT_LABEL_ZOOM;
    countries.forEach(c => {
        const on = showLabels && map.hasLayer(c.layer);
        if (c.countryLabel) {
            if (on && !zoomedIn) c.countryLabel.addTo(map); else c.countryLabel.remove();
        }
        if (on && zoomedIn) c.unitLabels.addTo(map); else c.unitLabels.remove();
    });
}
map.on('zoomend', updateLabels);

// ---------- 5. Panel: language, labels, opacity, country list ----------
const panel = L.control({ position: 'topleft' });
panel.onAdd = function () {
    const div = L.DomUtil.create('div', 'map-panel');
    div.innerHTML = `
        <h4 class="panel-head"><span id="pTitle"></span><span class="caret">▾</span></h4>
        <div class="panel-body">
            <label class="row"><input type="checkbox" id="chkLabels" checked> <span id="pLabels"></span></label>
            <div class="row">
                <span><span id="pFill"></span> <b id="fillVal">50%</b></span>
                <input type="range" id="fillSlider" min="0" max="100" value="50">
            </div>
            <div class="row">
                <span id="pList"></span>
                <div class="list-actions">
                    <button id="btnAll">Select all</button>
                    <button id="btnNone">Uncheck all</button>
                </div>
                <div id="countryList" class="country-list"></div>
            </div>
        </div>
    `;
    L.DomEvent.disableClickPropagation(div);
    L.DomEvent.disableScrollPropagation(div);

    div.querySelector('.panel-head').addEventListener('click', () => div.classList.toggle('collapsed'));

    div.querySelector('#btnAll').addEventListener('click', () => {
        bulkChange = true;
        countries.forEach(c => { if (!map.hasLayer(c.layer)) c.layer.addTo(map); });
        bulkChange = false;
        if (countries.length) {
            zoomTo(L.featureGroup(countries.map(c => c.layer)).getBounds());
        }
    });

    div.querySelector('#btnNone').addEventListener('click', () => {
        countries.forEach(c => c.layer.remove());
    });

    div.querySelector('#chkLabels').addEventListener('change', e => {
        showLabels = e.target.checked;
        updateLabels();
    });

    div.querySelector('#fillSlider').addEventListener('input', e => {
        fillOpacity = e.target.value / 100;
        div.querySelector('#fillVal').textContent = e.target.value + '%';
        countries.forEach(c => c.layer.setStyle({ fillOpacity }));
    });
    return div;
};
panel.addTo(map);

function buildCountryList() {
    const list = document.getElementById('countryList');
    if (!list) return;
    list.innerHTML = countries.map((c, i) => `
        <div class="country-row">
            <label>
                <input type="checkbox" class="countryChk" data-i="${i}" ${map.hasLayer(c.layer) ? 'checked' : ''}>
                <span class="dot" style="background:${c.color}"></span>${countryName(c.info)}
            </label>
            <button class="zoom-btn" data-i="${i}" title="Zoom to ${countryName(c.info)}">🔍</button>
        </div>`
    ).join('');

    // Tick → show + zoom to that country; untick → hide
    list.querySelectorAll('.countryChk').forEach(chk => chk.addEventListener('change', () => {
        const c = countries[chk.dataset.i];
        if (chk.checked) c.layer.addTo(map);
        else c.layer.remove();
    }));

    // 🔍 → zoom only (switches the country on if it was off)
    list.querySelectorAll('.zoom-btn').forEach(btn => btn.addEventListener('click', () => {
        const c = countries[btn.dataset.i];
        if (!map.hasLayer(c.layer)) c.layer.addTo(map);   // the add event zooms
        else zoomTo(c.layer.getBounds());
    }));
}

// Keep the list ticks in step with the layer control
function syncCountryList() {
    document.querySelectorAll('.countryChk').forEach(chk => {
        chk.checked = map.hasLayer(countries[chk.dataset.i].layer);
    });
}

function applyLanguage() {
    const TH = lang === 'TH';
    document.getElementById('pTitle').textContent  = TH ? 'ประเทศอาเซียน' : 'ASEAN countries';
    document.getElementById('pLabels').textContent = TH ? 'แสดงชื่อ' : 'Show labels';
    document.getElementById('pFill').textContent   = TH ? 'ความทึบของสี:' : 'Fill opacity:';
    document.getElementById('pList').textContent   = TH ? 'คลิกเพื่อซูมไปที่ประเทศ:' : 'Countries (tick to show and zoom):';
    document.title = TH ? 'แผนที่ประเทศอาเซียน' : 'ASEAN countries map';

    map.closePopup();
    countries.forEach(c => {
        if (c.countryLabel) {
            c.countryLabel.setIcon(L.divIcon({ className: 'country-label', html: countryName(c.info), iconSize: null }));
        }
        (layerControl._layers || []).forEach(o => {
            if (o.layer === c.layer) o.name = `<span class="dot" style="background:${c.color}"></span>${countryName(c.info)}`;
        });
    });
    if (layerControl._map) layerControl._update();
    buildCountryList();
}

applyLanguage();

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
// Rivers (rivers_asean.geojson — Natural Earth, all 11 ASEAN countries)
// =====================================================================

fetch('rivers_asean.geojson')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
        const order = p => Number(p.order) || 0;
        const rivers = L.geoJSON(data, {
            style: f => ({ color: '#1d70b8', weight: order(f.properties) ? Math.min(1 + order(f.properties) * 0.6, 5) : 2, opacity: 0.9 }),
            onEachFeature: (f, layer) => {
                const p = f.properties;
                const name = p.name_en || p.name_th;           // this page is English only
                if (!name) return;
                layer.bindTooltip(name, { sticky: true, className: 'river-tip' });
                layer.bindPopup(`<h3>🌊 ${name} <span class="pop-sub">${p.name_th || ''}</span></h3>` +
                                (p.countries ? `<p class="small">Flows through: ${p.countries}</p>` : ''));
            }
        }).addTo(map);
        layerControl.addOverlay(rivers, 'Rivers');
        // Same canvas as the countries (so country clicks still work); keep rivers drawn on top
        rivers.bringToFront();
        map.on('layeradd', e => { if (e.layer !== rivers && countries.some(c => c.layer === e.layer)) rivers.bringToFront(); });
        map.attributionControl.addAttribution('Rivers: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Made with Natural Earth</a>');
    })
    .catch(err => console.warn('Rivers not loaded (rivers_asean.geojson):', err));