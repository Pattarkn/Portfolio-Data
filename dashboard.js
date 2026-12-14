// =====================================================================
// Environment dashboard (pop-up) — solid waste by province (PCD)
// (Disaster statistics are on the DA Project page: da.html + disasters.js)
// Loaded after main.js; uses labelLang, WASTE, WASTE_DATA, wasteValue from main.js
// =====================================================================

const DASH_CHART_JS = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
let dashCharts = [];
let dashTab = 'waste';
let dashProvince = null;     // Thai province name when opened from a province popup

const isEN = () => (typeof labelLang !== 'undefined' && labelLang === 'EN');
const tx = (th, en) => isEN() ? en : th;
const yearText = be => isEN() ? String(be - 543) : String(be);

function fmtBig(v) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    const a = Math.abs(v);
    if (isEN()) return a >= 1e4 ? Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v)
                                : v.toLocaleString('en-US', { maximumFractionDigits: 1 });
    if (a >= 1e9) return (v / 1e9).toLocaleString('th-TH', { maximumFractionDigits: 2 }) + ' พันล้าน';
    if (a >= 1e6) return (v / 1e6).toLocaleString('th-TH', { maximumFractionDigits: 2 }) + ' ล้าน';
    return v.toLocaleString('th-TH', { maximumFractionDigits: 1 });
}

// ---------- Loading ----------
function loadScript(src) {
    return new Promise((res, rej) => {
        if (window.Chart) return res();
        const s = document.createElement('script');
        s.src = src; s.onload = res; s.onerror = rej;
        document.head.appendChild(s);
    });
}

async function ensureDashData() {
    await loadScript(DASH_CHART_JS);
}

// ---------- Pop-up window ----------
function buildDashShell() {
    if (document.getElementById('dashOverlay')) return;
    const ov = document.createElement('div');
    ov.id = 'dashOverlay';
    ov.className = 'dash-overlay';
    ov.hidden = true;
    ov.innerHTML = `
        <div class="dash-box" role="dialog" aria-modal="true">
            <div class="dash-head">
                <h2 id="dashTitle"></h2>
                <div class="dash-head-right">
                    <div class="lang-switch dash-lang">
                        <button class="lang-btn" data-lang="TH">TH</button>
                        <button class="lang-btn" data-lang="EN">EN</button>
                    </div>
                    <button class="dash-close" id="dashClose" title="Close">×</button>
                </div>
            </div>
            <div class="dash-tabs" id="dashTabs"></div>
            <div class="dash-body" id="dashBody"></div>
            <div class="dash-foot" id="dashFoot"></div>
        </div>`;
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) closeDashboard(); });
    document.getElementById('dashClose').addEventListener('click', closeDashboard);
    // TH | EN inside the dashboard: changes the whole page (map too), then redraws the dashboard
    ov.querySelectorAll('.dash-lang .lang-btn').forEach(b => b.addEventListener('click', () => {
        if (typeof labelLang === 'undefined' || labelLang === b.dataset.lang) return;
        labelLang = b.dataset.lang;
        if (typeof applyLanguage === 'function') applyLanguage();
        document.querySelectorAll('.map-lang .lang-btn').forEach(x => x.classList.toggle('active', x.dataset.lang === labelLang));
        syncDashLang();
        renderDashTabs();
        renderDashTab();
    }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) closeDashboard(); });
}

function syncDashLang() {
    document.querySelectorAll('.dash-lang .lang-btn').forEach(x =>
        x.classList.toggle('active', typeof labelLang !== 'undefined' && x.dataset.lang === labelLang));
}

function closeDashboard() {
    const ov = document.getElementById('dashOverlay');
    if (ov) ov.hidden = true;
    dashCharts.forEach(c => c.destroy());
    dashCharts = [];
}

async function openDashboard(tab, province = null) {
    dashProvince = province;
    buildDashShell();
    const ov = document.getElementById('dashOverlay');
    ov.hidden = false;
    syncDashLang();
    document.getElementById('dashBody').innerHTML = `<p class="dash-loading">${tx('กำลังโหลด…', 'Loading…')}</p>`;
    try { await ensureDashData(); }
    catch (e) {
        document.getElementById('dashBody').innerHTML =
            `<p class="dash-loading">${tx('โหลดกราฟไม่สำเร็จ — ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต', 'Could not load the charts — check your internet connection')}</p>`;
        return;
    }
    dashTab = tab || dashTab;
    renderDashTabs();
    renderDashTab();
}
window.openDashboard = openDashboard;

function provShown(n) {
    return isEN() && typeof provTH2EN !== 'undefined' ? (provTH2EN[n] || n) : n;
}

function renderDashTabs() {
    const provTab = dashProvince ? [['province', '📍', dashProvince, provShown(dashProvince)]] : [];
    const tabs = [...provTab,
                  ['waste', '🗑️', 'ขยะมูลฝอยทั้งประเทศ', 'Solid waste, whole country']];
    const el = document.getElementById('dashTabs');
    el.innerHTML = tabs.map(([k, ic, th, en], i) =>
        `<button class="dash-tab ${k === dashTab ? 'active' : ''} ${k === 'province' ? 'prov' : ''}" data-k="${k}">${ic} ${tx(th, en)}</button>`).join('');
    el.querySelectorAll('.dash-tab').forEach(b => b.addEventListener('click', () => {
        dashTab = b.dataset.k; renderDashTabs(); renderDashTab();
    }));
    document.getElementById('dashTitle').textContent = tx('สถิติการจัดการขยะ', 'Waste management statistics') +
        (dashProvince ? ` · ${provShown(dashProvince)}` : ` · ${tx('ประเทศไทย', 'Thailand')}`);
}

function newChart(canvasId, config) {
    dashCharts.push(new Chart(document.getElementById(canvasId), config));
}

function resetCharts() { dashCharts.forEach(c => c.destroy()); dashCharts = []; }

function renderDashTab() {
    resetCharts();
    if (dashTab === 'province') return renderProvince(dashProvince);
    return renderWasteNational();
}

// ---------- KPI card ----------
function kpiCard(label, years, values, color, upIsGood = false) {
    let i = values.length - 1;
    while (i >= 0 && (values[i] === null || values[i] === undefined)) i--;
    if (i < 0) return `<div class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value">—</div></div>`;
    const v = values[i], prev = values[i - 1];
    let change = '';
    if (prev !== null && prev !== undefined && prev !== 0) {
        const pct = (v - prev) / prev * 100;
        change = `<span class="${(pct >= 0) !== upIsGood ? 'up' : 'down'}">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct).toFixed(0)}%</span> ${tx('จากปีก่อน', 'vs previous year')}`;
    }
    let maxI = 0;
    values.forEach((x, j) => { if (x !== null && x > (values[maxI] ?? -Infinity)) maxI = j; });
    return `
        <div class="kpi" style="border-top-color:${color}">
            <div class="kpi-label">${label}</div>
            <div class="kpi-value">${fmtBig(v)}</div>
            <div class="kpi-sub">${tx('ปี', 'Year')} ${yearText(years[i])} · ${change}</div>
            <div class="kpi-sub">${tx('สูงสุด', 'Highest')}: ${fmtBig(values[maxI])} (${yearText(years[maxI])})</div>
        </div>`;
}

const axisCommon = () => ({
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { font: { family: 'Sarabun' } } },
               tooltip: { callbacks: { label: c => `${c.dataset.label}: ${fmtBig(c.chart.options.indexAxis === 'y' ? c.parsed.x : c.parsed.y)}` } } },
    scales: { y: { beginAtZero: true, ticks: { callback: v => fmtBig(v) } } }
});

// ---------- Solid waste: whole country ----------
function wasteReady() {
    return typeof WASTE_DATA !== 'undefined' && WASTE_DATA;
}

function renderWasteNational() {
    const body = document.getElementById('dashBody');
    if (!wasteReady()) {
        body.innerHTML = `<p class="dash-loading">${tx('ยังโหลดข้อมูลขยะไม่ได้ (waste_province.json)', 'Waste data not loaded (waste_province.json)')}</p>`;
        return;
    }
    const W = WASTE_DATA, yrs = W.years, labels = yrs.map(yearText), nat = W.national;
    const yi = typeof wasteYearIdx !== 'undefined' ? wasteYearIdx : yrs.length - 1;
    const share = yrs.map((_, i) => wasteValue(nat, 'shareGood', i));
    const wn = k => isEN() ? WASTE[k].en : WASTE[k].th;
    body.innerHTML = `
        <h3 class="dash-sub">🗑️ ${tx('ขยะมูลฝอยชุมชน ทั้งประเทศ', 'Municipal solid waste, whole country')} · ${yearText(yrs[0])}–${yearText(yrs[yrs.length - 1])}</h3>
        <div class="kpi-grid">
            ${kpiCard(wn('generated') + tx(' (ตัน/วัน)', ' (t/day)'), yrs, nat.generated, '#d94801')}
            ${kpiCard(wn('shareGood') + ' (%)', yrs, share, '#1a9850', true)}
            ${kpiCard(wn('recycled') + tx(' (ตัน/วัน)', ' (t/day)'), yrs, nat.recycled, '#2171b5', true)}
            ${kpiCard(wn('incorrect') + tx(' (ตัน/วัน)', ' (t/day)'), yrs, nat.incorrect, '#cb181d')}
        </div>
        <div class="dash-card">
            <div class="dash-card-head"><b>${tx('ขยะแยกตามการจัดการ (ตัน/วัน)', 'Waste by how it is handled (t/day)')}</b></div>
            <div class="chart-box"><canvas id="chWasteStack"></canvas></div>
        </div>
        <div class="dash-card">
            <div class="dash-card-head">
                <b>${tx('10 จังหวัดสูงสุด', 'Top 10 provinces')}</b>
                <select id="dashWasteInd">${Object.keys(WASTE).map(k => `<option value="${k}">${wn(k)}</option>`).join('')}</select>
                <select id="dashWasteYear">${yrs.map((y, i) => `<option value="${i}" ${i === yi ? 'selected' : ''}>${yearText(y)}</option>`).join('')}</select>
            </div>
            <div class="chart-box tall"><canvas id="chWasteTop"></canvas></div>
        </div>`;

    const stackOpts = axisCommon();
    stackOpts.scales = { x: { stacked: true }, y: { stacked: true, beginAtZero: true, ticks: { callback: v => fmtBig(v) } } };
    newChart('chWasteStack', { type: 'bar', data: { labels, datasets: [
        { label: wn('correct'),   data: nat.correct,   backgroundColor: '#41ab5d' },
        { label: wn('recycled'),  data: nat.recycled,  backgroundColor: '#4292c6' },
        { label: wn('incorrect'), data: nat.incorrect, backgroundColor: '#ef3b2c' }] }, options: stackOpts });

    const drawTop = () => {
        const k = document.getElementById('dashWasteInd').value;
        const i = +document.getElementById('dashWasteYear').value;
        const rows = Object.entries(W.provinces).map(([n, r]) => [n, wasteValue(r, k, i)])
            .filter(([, v]) => v !== null).sort((a, b) => b[1] - a[1]).slice(0, 10);
        const nameShown = n => isEN() && typeof provTH2EN !== 'undefined' ? (provTH2EN[n] || n) : n;
        const old = dashCharts.find(c => c.canvas.id === 'chWasteTop');
        if (old) { old.destroy(); dashCharts = dashCharts.filter(c => c !== old); }
        const o = axisCommon();
        o.indexAxis = 'y'; o.plugins.legend = { display: false };
        const unit = WASTE[k].unit === '%' ? '%' : ' ' + wasteUnit(k);
        o.scales = { x: { beginAtZero: true, max: WASTE[k].unit === '%' ? 100 : undefined, ticks: { callback: v => fmtBig(v) } } };
        o.plugins.tooltip = { callbacks: { label: c => `${c.dataset.label}: ${fmtBig(c.parsed.x)}${unit}` } };
        o.layout = { padding: { right: 60 } };
        newChart('chWasteTop', { type: 'bar', data: { labels: rows.map(r => nameShown(r[0])),
            datasets: [{ label: wn(k), data: rows.map(r => r[1]), backgroundColor: WASTE[k].colors[3] }] }, options: o,
            plugins: [{   // value written at the end of each bar
                id: 'topValues',
                afterDatasetsDraw(ch) {
                    const ctx = ch.ctx; ctx.save();
                    ctx.font = '600 12px Sarabun, sans-serif'; ctx.fillStyle = '#1f3b57'; ctx.textBaseline = 'middle';
                    ch.getDatasetMeta(0).data.forEach((bar, i) => ctx.fillText(fmtBig(rows[i][1]) + unit, bar.x + 6, bar.y));
                    ctx.restore();
                }
            }] });
    };
    const startInd = (typeof colorMode !== 'undefined' && WASTE[colorMode]) ? colorMode : 'generated';
    document.getElementById('dashWasteInd').value = startInd;
    drawTop();
    document.getElementById('dashWasteInd').addEventListener('change', drawTop);
    document.getElementById('dashWasteYear').addEventListener('change', drawTop);

    setDashFoot(tx('ที่มา: กรมควบคุมมลพิษ (ตาราง 2.1) · กรุงเทพฯ ปี 2560 และประจวบคีรีขันธ์ ปี 2559 ไม่ใช้ (ข้อมูลผิดปกติ)',
                   'Source: Pollution Control Department (table 2.1) · Bangkok 2017 and Prachuap Khiri Khan 2016 excluded (data errors)'));
}

// ---------- Province tab (first tab when opened from a province popup) ----------
function openProvinceDashboard(nameTH) {
    if (typeof map !== 'undefined') map.closePopup();
    return openDashboard('province', nameTH);
}
window.openProvinceDashboard = openProvinceDashboard;

function renderProvince(nameTH) {
    const body = document.getElementById('dashBody');
    const W = wasteReady() ? WASTE_DATA : null, rec = W && W.provinces[nameTH];
    const shown = provShown(nameTH);
    if (!rec) {
        body.innerHTML = `<p class="dash-loading">${tx('ไม่มีข้อมูลขยะของจังหวัดนี้', 'No waste data for this province')}</p>`;
        return;
    }
    const yrs = W.years, labels = yrs.map(yearText), last = yrs.length - 1;
    const share = yrs.map((_, i) => wasteValue(rec, 'shareGood', i));
    const natShare = yrs.map((_, i) => wasteValue(W.national, 'shareGood', i));
    const wn = k => isEN() ? WASTE[k].en : WASTE[k].th;

    // How this province compares with the country (latest year)
    const rankBy = k => {
        const list = Object.entries(W.provinces).map(([n, r]) => [n, wasteValue(r, k, last)])
            .filter(([, v]) => v !== null).sort((a, b) => b[1] - a[1]);
        const i = list.findIndex(([n]) => n === nameTH);
        return i < 0 ? '—' : `${i + 1}/${list.length}`;
    };
    const pctOfCountry = rec.generated[last] !== null && W.national.generated[last]
        ? (rec.generated[last] / W.national.generated[last] * 100).toFixed(1) + '%' : '—';

    body.innerHTML = `
        <h3 class="dash-sub">📍 ${shown} · ${tx('ขยะมูลฝอยชุมชน', 'Municipal solid waste')} · ${yearText(yrs[0])}–${yearText(yrs[last])}</h3>
        <div class="kpi-grid">
            ${kpiCard(wn('generated') + tx(' (ตัน/วัน)', ' (t/day)'), yrs, rec.generated, '#d94801')}
            ${kpiCard(wn('shareGood') + ' (%)', yrs, share, '#1a9850', true)}
            ${kpiCard(wn('recycled') + tx(' (ตัน/วัน)', ' (t/day)'), yrs, rec.recycled, '#2171b5', true)}
            ${kpiCard(wn('incorrect') + tx(' (ตัน/วัน)', ' (t/day)'), yrs, rec.incorrect, '#cb181d')}
        </div>
        <div class="compare-box">
            <b>${tx('เทียบกับทั้งประเทศ', 'Compared with the whole country')} (${yearText(yrs[last])})</b>
            <span>${tx('สัดส่วนขยะของประเทศ', 'Share of national waste')}: <b>${pctOfCountry}</b></span>
            <span>${tx('อันดับขยะที่เกิดขึ้น', 'Rank, waste generated')}: <b>${rankBy('generated')}</b></span>
            <span>${tx('อันดับจัดการถูกต้อง', 'Rank, share handled properly')}: <b>${rankBy('shareGood')}</b></span>
            <span>${wn('shareGood')}: <b>${fmtBig(share[last])}%</b> · ${tx('ประเทศ', 'country')} <b>${fmtBig(natShare[last])}%</b></span>
        </div>
        <div class="dash-card">
            <div class="dash-card-head"><b>${tx('ขยะแยกตามการจัดการ (ตัน/วัน)', 'Waste by how it is handled (t/day)')}</b></div>
            <div class="chart-box"><canvas id="chProvStack"></canvas></div>
        </div>
        <div class="dash-card">
            <div class="dash-card-head"><b>${wn('shareGood')} (%) — ${shown} ${tx('เทียบกับทั้งประเทศ', 'vs whole country')}</b></div>
            <div class="chart-box"><canvas id="chProvShare"></canvas></div>
            <p class="dash-note">${tx(
                'สองเส้นนี้ไม่ได้รวมกันเป็น 100% — แต่ละเส้นคือ (กำจัดถูกต้อง + นำกลับมาใช้) ÷ ขยะที่เกิดขึ้น ของพื้นที่นั้นเอง เส้นเขียว = จังหวัดนี้ เส้นประ = ค่าเฉลี่ยทั้งประเทศ ใช้เทียบว่าจังหวัดสูงหรือต่ำกว่าประเทศ',
                'The two lines do not add up to 100%. Each line is (disposed correctly + recycled) ÷ waste generated for its own area: green = this province, dashed = whole country. Use it to see if the province is above or below the country.')}</p>
        </div>
        <p class="dash-note">ℹ️ ${tx('สถิติภัยพิบัติระดับประเทศ (อุทกภัย ภัยแล้ง อัคคีภัย ภัยหนาว วาตภัย) ดูได้ที่หน้า', 'National disaster statistics (floods, drought, fires, cold, storms) are on the')}
            <a href="da.html">DA Project</a>${tx('', ' page')}.</p>`;

    const so = axisCommon();
    so.scales = { x: { stacked: true }, y: { stacked: true, beginAtZero: true, ticks: { callback: v => fmtBig(v) } } };
    newChart('chProvStack', { type: 'bar', data: { labels, datasets: [
        { label: wn('correct'),   data: rec.correct,   backgroundColor: '#41ab5d' },
        { label: wn('recycled'),  data: rec.recycled,  backgroundColor: '#4292c6' },
        { label: wn('incorrect'), data: rec.incorrect, backgroundColor: '#ef3b2c' }] }, options: so });

    const lo = axisCommon();
    lo.scales = { y: { min: 0, max: 100, ticks: { callback: v => v + '%' } } };
    lo.plugins.tooltip = { callbacks: { label: c => `${c.dataset.label}: ${fmtBig(c.parsed.y)}%` } };
    newChart('chProvShare', { type: 'line', data: { labels, datasets: [
        { label: shown, data: share, borderColor: '#1a9850', backgroundColor: '#1a9850', tension: 0.2 },
        { label: tx('ทั้งประเทศ', 'Whole country'), data: natShare, borderColor: '#888', backgroundColor: '#888', borderDash: [5, 4], tension: 0.2 }] }, options: lo });

    setDashFoot(tx('ที่มา: กรมควบคุมมลพิษ (ตาราง 2.1)', 'Source: Pollution Control Department (table 2.1)'));
}

function setDashFoot(text) {
    const f = document.getElementById('dashFoot');
    if (f) f.textContent = text;
}