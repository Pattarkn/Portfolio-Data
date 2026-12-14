// ---------- Map ----------
const map = L.map('map', {
    minZoom: 5,
    maxZoom: 15,
    preferCanvas: true   // draw points on canvas → much faster with many wells
});

map.setView([13.0, 101.0], 6);   // Thailand

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

// ---------- Settings ----------
const REGION_FIELD = 'REGION6';   // change to 'REGION9' to use the 9-region system

let labelLang      = 'TH';   // 'TH' or 'EN'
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

// ---------- Helpers ----------
function provinceName(p) {
    return labelLang === 'TH' ? p.ADM1_TH : p.ADM1_EN;
}

function inSelectedRegion(p) {
    return selectedRegion === 'ALL' || p[REGION_FIELD] === selectedRegion;
}

function provinceStyle(feature) {
    const p = feature.properties;
    const active = inSelectedRegion(p);
    return {
        color: '#1f3b57',
        weight: active ? 1 : 0.5,
        opacity: active ? 1 : 0.3,
        fillColor: regionColors[p.REGION6] || '#9e9e9e',
        fillOpacity: active ? fillOpacity : 0   // provinces outside the region become clear
    };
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

// One layer control for all layers (provinces + wells)
const layerControl = L.control.layers(null, null, { collapsed: false }).addTo(map);

// ---------- Load GeoJSON ----------
fetch('TH_Province.geojson')
    .then(r => r.json())
    .then(data => {

        provinceLayer = L.geoJSON(data, {
            style: provinceStyle,
            onEachFeature: function (feature, layer) {
                const p = feature.properties;

                layer.bindPopup(`
                    <h3>${p.ADM1_TH} / ${p.ADM1_EN}</h3>
                    <p><strong>Region (6):</strong> ${p.REGION6}</p>
                    <p><strong>Region (9):</strong> ${p.REGION9}</p>
                    <p><strong>Destination type:</strong> ${p.DESTINATIO}</p>
                `);

                layer.labelLatLng = labelPoint(feature);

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

        layerControl.addOverlay(provinceLayer, 'Provinces');

        updateLabelVisibility();
    })
    .catch(error => console.error('Could not load GeoJSON:', error));

// ---------- Region selection ----------
// Build the dropdown from the values in the file, so the names always match
function fillRegionDropdown(data) {
    const regions = [...new Set(data.features.map(f => f.properties[REGION_FIELD]))]
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, 'th'));

    const select = document.getElementById('regionSelect');
    regions.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r;
        opt.textContent = r;
        select.appendChild(opt);
    });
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

// ---------- Label functions ----------
function updateLabels() {
    if (!provinceLayer) return;
    provinceLayer.eachLayer(layer => {
        layer.setTooltipContent(provinceName(layer.feature.properties));
    });
}

// Show labels only for the selected region, and only when zoomed in enough
function updateLabelVisibility() {
    if (!provinceLayer) return;
    const zoomOk = map.getZoom() >= 6;
    provinceLayer.eachLayer(layer => {
        const visible = showLabels && zoomOk && inSelectedRegion(layer.feature.properties);
        if (visible) layer.openTooltip(layer.labelLatLng);
        else layer.closeTooltip();
    });
}

map.on('zoomend', updateLabelVisibility);

// ---------- Control panel ----------
const panel = L.control({ position: 'topright' });

panel.onAdd = function () {
    const div = L.DomUtil.create('div', 'map-panel');
    div.innerHTML = `
        <h4>Display</h4>

        <div class="row">
            <span>Region:</span>
            <select id="regionSelect">
                <option value="ALL">ทั้งประเทศ (All)</option>
            </select>
        </div>

        <label class="row"><input type="checkbox" id="chkLabels" checked> Show labels</label>

        <div class="row">
            <span>Label language:</span>
            <label><input type="radio" name="lang" value="TH" checked> TH</label>
            <label><input type="radio" name="lang" value="EN"> EN</label>
        </div>

        <div class="row">
            <span>Fill transparency: <b id="fillVal">50%</b></span>
            <input type="range" id="fillSlider" min="0" max="100" value="50">
        </div>
    `;

    // Stop map dragging/zooming while using the panel
    L.DomEvent.disableClickPropagation(div);
    L.DomEvent.disableScrollPropagation(div);

    // Region select → zoom to region
    div.querySelector('#regionSelect').addEventListener('change', e => {
        selectedRegion = e.target.value;
        zoomToRegion();
    });

    // Language switch
    div.querySelectorAll('input[name="lang"]').forEach(radio => {
        radio.addEventListener('change', e => {
            labelLang = e.target.value;
            updateLabels();
        });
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

    return div;
};

panel.addTo(map);

// =====================================================================
// ---------- Water wells ----------
// =====================================================================
// Field names: change these to match the column names in your file exactly
const WELL_LABEL_FIELD = 'ชื่อบ่อ';      // column used as the label on the map
const WELL_TYPE_FIELD  = 'ประเภทบ่อ';    // column used for the marker colour
const WELL_FILE        = 'TH_underground_water_well.geojson';
const WELL_LABEL_MIN_ZOOM = 12;          // well labels appear from this zoom level
const WELL_LABEL_MAX   = 300;            // max labels drawn at once (keeps the map fast)

// Marker colour by well type
const wellColors = {
    'เกษตร':           '#2e7d32',   // agriculture → green
    'อุปโภค-บริโภค':   '#1565c0'    // domestic    → blue
};

let wellLayer;
const wellLabelLayer = L.layerGroup().addTo(map);

fetch(WELL_FILE)
    .then(r => r.json())
    .then(data => {

        wellLayer = L.geoJSON(data, {
            pointToLayer: function (feature, latlng) {
                const type = feature.properties[WELL_TYPE_FIELD];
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

                // Popup: list every column, so nothing breaks if names differ
                const rows = Object.entries(p)
                    .filter(([, v]) => v !== null && v !== '')
                    .map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`)
                    .join('');
                layer.bindPopup(`<table class="well-table">${rows}</table>`, { maxWidth: 320 });
            }
        }).addTo(map);

        layerControl.addOverlay(wellLayer, 'Water wells');
        updateWellLabels();
    })
    .catch(error => console.error('Could not load wells:', error));

// Draw labels only for wells inside the current view, and only when zoomed in.
// (Thousands of permanent labels at once would freeze the browser.)
function updateWellLabels() {
    wellLabelLayer.clearLayers();
    if (!wellLayer || !map.hasLayer(wellLayer)) return;
    if (map.getZoom() < WELL_LABEL_MIN_ZOOM) return;

    const bounds = map.getBounds();
    let count = 0;

    wellLayer.eachLayer(layer => {
        if (count >= WELL_LABEL_MAX) return;
        const latlng = layer.getLatLng();
        if (!bounds.contains(latlng)) return;

        const label = layer.feature.properties[WELL_LABEL_FIELD];
        if (label === undefined || label === null || label === '') return;

        L.marker(latlng, {
            interactive: false,
            icon: L.divIcon({
                className: 'well-label',
                html: String(label),
                iconSize: null,          // size follows the text
                iconAnchor: [-8, 7]      // text sits to the right of the dot
            })
        }).addTo(wellLabelLayer);
        count++;
    });
}

map.on('moveend overlayadd overlayremove', updateWellLabels);

// ---------- Well legend ----------
const wellLegend = L.control({ position: 'bottomright' });
wellLegend.onAdd = function () {
    const div = L.DomUtil.create('div', 'map-panel');
    div.innerHTML = '<h4>Water wells</h4>' +
        Object.entries(wellColors).map(([type, c]) =>
            `<div><span class="dot" style="background:${c}"></span>${type}</div>`
        ).join('') +
        '<div><span class="dot" style="background:#757575"></span>อื่น ๆ</div>';
    return div;
};
wellLegend.addTo(map);