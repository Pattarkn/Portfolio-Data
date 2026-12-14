// =====================================================================
// DA Project: Thailand disaster statistics dashboard (national, yearly)
// Data: disasters_national.json (DDPM, from สถิติด้านสิ่งแวดล้อม tables 1.1–1.5)
// Needs Chart.js loaded before this file
// =====================================================================

let DIS_DATA = null;
let dashCharts = [];
let dashTab = 'overview';
let dashMetricSel = null;   // metric picked in the "Yearly trend" list; kept when switching hazard tabs

// ---------- Tabs and what each one shows ----------
const HAZARDS = {
    flood:   { th: 'อุทกภัย',   en: 'Floods',   color: '#2171b5', icon: '🌊',
               kpis: ['จำนวนครั้ง', 'ราษฎรเดือดร้อน (คน)', 'เสียชีวิต (คน)', 'พื้นที่การเกษตร (ไร่)'],
               main: 'ราษฎรเดือดร้อน (คน)', people: 'ราษฎรเดือดร้อน (คน)' },
    drought: { th: 'ภัยแล้ง',   en: 'Drought',  color: '#d94801', icon: '☀️',
               kpis: ['จังหวัด', 'ราษฎรประสบภัย (คน)', 'พื้นที่การเกษตร (ไร่)', 'มูลค่าความเสียหาย (บาท)'],
               main: 'ราษฎรประสบภัย (คน)', people: 'ราษฎรประสบภัย (คน)' },
    fire:    { th: 'อัคคีภัย',  en: 'Fires',    color: '#cb181d', icon: '🔥',
               kpis: ['จำนวนครั้ง', 'เสียชีวิต (คน)', 'บาดเจ็บ (คน)', 'มูลค่าความเสียหาย (บาท)'],
               main: 'จำนวนครั้ง', people: 'ราษฎร (คน)' },
    cold:    { th: 'ภัยหนาว',   en: 'Cold',     color: '#6a51a3', icon: '❄️',
               kpis: ['จังหวัด', 'ราษฎร (คน)', 'เสียชีวิต (คน)', 'รวมเครื่องกันหนาว (ชิ้น)'],
               main: 'ราษฎร (คน)', people: 'ราษฎร (คน)' },
    storm:   { th: 'วาตภัย',    en: 'Storms',   color: '#238b45', icon: '🌪️',
               kpis: ['จำนวนครั้ง', 'ราษฎรประสบภัย (คน)', 'เสียชีวิต (คน)', 'ที่อยู่อาศัย (หลัง)'],
               main: 'ราษฎรประสบภัย (คน)', people: 'ราษฎรประสบภัย (คน)' }
};

// English names for the Thai column headers (anything missing shows in Thai)
const COL_EN = {
    'จำนวนครั้ง': 'Number of events', 'จังหวัด': 'Provinces affected', 'อำเภอ': 'Districts affected',
    'ตำบล': 'Subdistricts affected', 'หมู่บ้าน': 'Villages affected', 'กิ่งอำเภอ': 'Minor districts affected',
    'ราษฎรเดือดร้อน (คน)': 'People affected', 'ราษฎรเดือดร้อน(ครัวเรือน)': 'Households affected',
    'ราษฎรประสบภัย (คน)': 'People affected', 'ราษฎรประสบภัย (ครัวเรือน)': 'Households affected',
    'ราษฎร (คน)': 'People affected', 'ราษฎร (ครัวเรือน)': 'Households affected',
    'เสียชีวิต (คน)': 'Deaths', 'บาดเจ็บ (คน)': 'Injured',
    'บ้านทั้งหลัง (หลัง)': 'Houses destroyed', 'บ้านบางส่วน (หลัง)': 'Houses partly damaged',
    'บ้านเสียหายทั้งหลัง (หลัง)': 'Houses destroyed', 'บ้านเสียหายบางส่วน (หลัง)': 'Houses partly damaged',
    'ที่อยู่อาศัย (หลัง)': 'Homes damaged', 'พื้นที่การเกษตร (ไร่)': 'Farmland affected (rai)',
    'ปศุสัตว์ (ตัว)': 'Livestock affected', 'มูลค่าความเสียหาย (บาท)': 'Damage value (THB)',
    'ถนน (สาย)': 'Roads damaged', 'บ่อปลา/กุ้ง (บ่อ)': 'Fish/shrimp ponds',
    'รถบรรทุกน้ำ (คัน)': 'Water trucks sent', 'เครื่องสูบน้ำ (เครื่อง)': 'Water pumps sent',
    'แจกจ่ายน้ำอุปโภคบริโภค (ลิตร)': 'Water distributed (litres)',
    'รวมเครื่องกันหนาว (ชิ้น)': 'Winter items distributed', 'ผ้านวม (ผืน)': 'Blankets', 'เสื้อกันหนาว (ตัว)': 'Coats',
    // more columns (fires, storms, floods, cold)
    'จำนวน (ครั้ง)': 'Number of events',
    'อาคาร/พาณิชย์ (แห่ง)': 'Commercial buildings (sites)', 'อาคารพาณิชย์ (หลัง)': 'Commercial buildings',
    'อาคารพาณิชย์(หลัง)': 'Commercial buildings',
    'โรงแรม (แห่ง)': 'Hotels (sites)', 'โรงแรม/อพาร์ทเมนท์ (แห่ง)': 'Hotels / apartments (sites)',
    'โรงงาน/โรงสี (แห่ง)': 'Factories / mills (sites)',
    'วัด/โรงเรียน/สถานราชการ (แห่ง)': 'Temples / schools / government buildings',
    'วัด/โรงเรียน/สถานที่ราชการ (แห่ง)': 'Temples / schools / government buildings',
    'วัด/มัสยิด/โรงเรียน/สถานที่ราชการ (แห่ง)': 'Temples / mosques / schools / government buildings',
    'ห้างสรรพสินค้า/อาคารสูง (แห่ง)': 'Shopping malls / high-rise buildings',
    'ยุ้งข้าว/โรงเรือน (หลัง)': 'Rice barns / sheds', 'คอกสัตว์ (แห่ง)': 'Animal pens',
    'รถยนต์/รถอื่น ๆ (คัน)': 'Cars / other vehicles', 'เรือประมง/เรืออื่นๆ (ลำ)': 'Fishing / other boats',
    'สะพาน/คอฯ  (แห่ง)': 'Bridges / culverts', 'ท่อระบายน้ำ (แห่ง)': 'Drains',
    'ทำนบ/ฝาย/เหมือง (แห่ง)': 'Dykes / weirs / irrigation channels',
    'เสาไฟฟ้า': 'Power poles', 'พืชผลทางเกษตร (ต้น)': 'Crop plants damaged',
    'มุลค่าความเสียหาย (บาท)': 'Damage value (THB)',
    'เงินทดลองราชการ (บาท)': 'Government advance funds (THB)',
    'ใช้จ่ายเงินทดรองราชการ (บาท)': 'Government advance funds spent (THB)',
    'ไหมพรหม (ผืน)': 'Woollen blankets', 'อื่นๆ (ชิ้น)': 'Other items'
};

let pageLang = 'EN';     // TH / EN switch on this page
const isEN = () => pageLang === 'EN';
const tx = (th, en) => isEN() ? en : th;
const colName = c => isEN() ? (COL_EN[c] || c) : c;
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


function newChart(canvasId, config) { dashCharts.push(new Chart(document.getElementById(canvasId), config)); }
function resetCharts() { dashCharts.forEach(c => c.destroy()); dashCharts = []; }
function setDashFoot(text) { const f = document.getElementById('dashFoot'); if (f) f.textContent = text; }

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

// ---------- One hazard ----------
function renderHazard(key) {
    const h = HAZARDS[key], d = DIS_DATA.hazards[key];
    const cols = d.columns, yrs = d.years, labels = yrs.map(yearText);
    const colList = Object.keys(cols);
    // keep the metric picked on the last tab, if this hazard has it; otherwise use the hazard's main one
    const startCol = dashMetricSel && cols[dashMetricSel] ? dashMetricSel : h.main;
    const body = document.getElementById('dashBody');
    body.innerHTML = `
        <h3 class="dash-sub">${h.icon} ${tx(d.title, h.en + ' in Thailand')} · ${yearText(yrs[0])}–${yearText(yrs[yrs.length - 1])}</h3>
        <div class="kpi-grid">${h.kpis.filter(c => cols[c]).map(c => kpiCard(colName(c), yrs, cols[c], h.color)).join('')}</div>
        <div class="dash-card">
            <div class="dash-card-head">
                <b>${tx('แนวโน้มรายปี', 'Yearly trend')}</b>
                <select id="dashMetric">${colList.map(c => `<option value="${c}" ${c === startCol ? 'selected' : ''}>${colName(c)}</option>`).join('')}</select>
            </div>
            <div class="chart-box"><canvas id="chMain"></canvas></div>
        </div>
        <div class="dash-card">
            <div class="dash-card-head"><b>${tx('ผู้เสียชีวิตและบาดเจ็บ', 'Deaths and injuries')}</b></div>
            <div class="chart-box"><canvas id="chHuman"></canvas></div>
        </div>`;

    const drawMain = col => {
        const old = dashCharts.find(c => c.canvas.id === 'chMain');
        if (old) { old.destroy(); dashCharts = dashCharts.filter(c => c !== old); }
        newChart('chMain', { type: 'bar',
            data: { labels, datasets: [{ label: colName(col), data: cols[col], backgroundColor: h.color }] },
            options: axisCommon() });
    };
    drawMain(startCol);
    document.getElementById('dashMetric').addEventListener('change', e => {
        dashMetricSel = e.target.value;
        drawMain(e.target.value);
    });

    const ds = [];
    if (cols['เสียชีวิต (คน)']) ds.push({ label: colName('เสียชีวิต (คน)'), data: cols['เสียชีวิต (คน)'], borderColor: '#cb181d', backgroundColor: '#cb181d', tension: 0.2 });
    if (cols['บาดเจ็บ (คน)'])   ds.push({ label: colName('บาดเจ็บ (คน)'),   data: cols['บาดเจ็บ (คน)'],   borderColor: '#fd8d3c', backgroundColor: '#fd8d3c', tension: 0.2 });
    newChart('chHuman', { type: 'line', data: { labels, datasets: ds }, options: axisCommon() });

    setDashFoot(tx('ที่มา: ศูนย์ข้อมูลสาธารณภัย กรมป้องกันและบรรเทาสาธารณภัย · มูลค่าความเสียหายไม่มีรายงานตั้งแต่ปี 2564',
                   'Source: Disaster Data Center, Department of Disaster Prevention and Mitigation · Damage value not reported since 2021'));
}

// Writes the number at the end of each horizontal bar
const barValueLabels = {
    id: 'barValueLabels',
    afterDatasetsDraw(chart) {
        const ctx = chart.ctx;
        ctx.save();
        ctx.font = '600 12px Sarabun, sans-serif';
        ctx.fillStyle = '#1f3b57';
        ctx.textBaseline = 'middle';
        chart.getDatasetMeta(0).data.forEach((bar, i) => {
            const v = chart.data.datasets[0].data[i];
            if (v === null || v === undefined) return;
            ctx.fillText(fmtBig(v), bar.x + 6, bar.y);
        });
        ctx.restore();
    }
};

// ---------- Overview: all hazards together ----------
function renderOverview() {
    const body = document.getElementById('dashBody');
    const keys = Object.keys(HAZARDS);
    const lastYear = DIS_DATA.hazards.flood.years.slice(-1)[0];
    const latest = k => { const d = DIS_DATA.hazards[k]; const v = d.columns[HAZARDS[k].people]; return v ? v[v.length - 1] : null; };
    body.innerHTML = `
        <h3 class="dash-sub">📊 ${tx('ภาพรวมภัยพิบัติ', 'Disasters at a glance')} · ${tx('ปี', 'Year')} ${yearText(lastYear)}</h3>
        <div class="kpi-grid">${keys.map(k => {
            const d = DIS_DATA.hazards[k];
            return kpiCard(`${HAZARDS[k].icon} ${tx(HAZARDS[k].th, HAZARDS[k].en)} · ${colName(HAZARDS[k].people)}`, d.years, d.columns[HAZARDS[k].people], HAZARDS[k].color);
        }).join('')}</div>
        <div class="dash-card">
            <div class="dash-card-head"><b>${tx('ผู้ได้รับผลกระทบ แยกตามประเภทภัย', 'People affected by hazard')} (${yearText(lastYear)})</b></div>
            <div class="chart-box"><canvas id="chOvBar"></canvas></div>
            <p class="dash-note">${tx(
                'แกนนอนเป็นสเกลล็อก (แต่ละช่องเพิ่ม 10 เท่า) เพราะอุทกภัยมีผู้ได้รับผลกระทบมากกว่าภัยอื่นหลายสิบเท่า ถ้าใช้สเกลปกติภัยอื่นจะมองไม่เห็น · แต่ละภัยนับคนต่างกันตามที่หน่วยงานรายงาน (อุทกภัย = ราษฎรเดือดร้อน, ภัยแล้ง/วาตภัย = ราษฎรประสบภัย, อัคคีภัย/ภัยหนาว = ราษฎร)',
                'The horizontal axis is a log scale (each step is ×10), because floods affect many times more people than the other hazards; on a normal scale the others would be invisible. · Each hazard counts people its own way, as reported (floods = people in distress, drought/storms = people affected, fire/cold = residents).')}</p>
        </div>
        <div class="dash-card">
            <div class="dash-card-head"><b>${tx('ผู้เสียชีวิตรายปี แยกตามประเภทภัย', 'Deaths per year by hazard')}</b></div>
            <div class="chart-box"><canvas id="chOvDeaths"></canvas></div>
        </div>`;

    const opts = axisCommon();
    opts.indexAxis = 'y';
    opts.interaction = { mode: 'nearest', axis: 'y', intersect: false };
    // log scale: show only 1, 10, 100, 1,000 ... as tick labels
    const vals = keys.map(latest).filter(v => v > 0);
    const logMin = Math.pow(10, Math.floor(Math.log10(Math.min(...vals))));   // e.g. 6,377 → 1,000
    opts.scales = { x: { type: 'logarithmic', min: logMin,
        ticks: { maxRotation: 0, autoSkip: false, callback: v => Number.isInteger(Math.log10(v)) ? fmtBig(v) : '' },
        grid: { color: c => c.tick && Number.isInteger(Math.log10(c.tick.value)) ? '#dfe5ec' : 'transparent' } } };
    opts.plugins.legend = { display: false };
    opts.layout = { padding: { right: 70 } };
    newChart('chOvBar', { type: 'bar',
        data: { labels: keys.map(k => tx(HAZARDS[k].th, HAZARDS[k].en)),
                datasets: [{ label: tx('ผู้ได้รับผลกระทบ', 'People affected'), data: keys.map(latest), backgroundColor: keys.map(k => HAZARDS[k].color) }] },
        options: opts,
        plugins: [barValueLabels] });

    const years = DIS_DATA.hazards.flood.years;          // 2532–2568 (cold starts 2543)
    newChart('chOvDeaths', { type: 'line',
        data: { labels: years.map(yearText),
                datasets: keys.map(k => {
                    const d = DIS_DATA.hazards[k], col = d.columns['เสียชีวิต (คน)'] || [];
                    return { label: tx(HAZARDS[k].th, HAZARDS[k].en), borderColor: HAZARDS[k].color, backgroundColor: HAZARDS[k].color, tension: 0.2,
                             data: years.map(y => { const i = d.years.indexOf(y); return i < 0 ? null : col[i]; }) };
                }) },
        options: axisCommon() });

    setDashFoot(tx('ที่มา: ศูนย์ข้อมูลสาธารณภัย กรมป้องกันและบรรเทาสาธารณภัย (ข้อมูลระดับประเทศ)',
                   'Source: Disaster Data Center, Department of Disaster Prevention and Mitigation (national totals)'));
}


// ---------- Tabs ----------
function renderDashTabs() {
    const tabs = [['overview', '📊', 'ภาพรวม', 'Overview'],
                  ...Object.entries(HAZARDS).map(([k, h]) => [k, h.icon, h.th, h.en])];
    const el = document.getElementById('dashTabs');
    el.innerHTML = tabs.map(([k, ic, th, en]) =>
        `<button class="dash-tab ${k === dashTab ? 'active' : ''}" data-k="${k}">${ic} ${tx(th, en)}</button>`).join('');
    el.querySelectorAll('.dash-tab').forEach(b => b.addEventListener('click', () => {
        dashTab = b.dataset.k; renderDashTabs(); renderDashTab();
    }));
}

function renderDashTab() {
    // keep the page still while the tab is redrawn (otherwise it jumps up when the old charts are removed)
    const body = document.getElementById('dashBody');
    const y = window.scrollY;
    if (body) body.style.minHeight = body.offsetHeight + 'px';
    requestAnimationFrame(() => {
        window.scrollTo(0, y);
        if (body) body.style.minHeight = '';
    });
    resetCharts();
    if (dashTab === 'overview') return renderOverview();
    return renderHazard(dashTab);
}

// ---------- Page text (TH / EN) ----------
function applyPageLang() {
    document.getElementById('daTitle').textContent = tx('สถิติภัยพิบัติของประเทศไทย', 'Thailand disaster statistics');
    document.getElementById('daSub').textContent = tx(
        'วิเคราะห์ข้อมูลอุทกภัย ภัยแล้ง อัคคีภัย ภัยหนาว และวาตภัย ระดับประเทศ รายปี พ.ศ. 2532–2568',
        'Analysis of national yearly data on floods, drought, fires, cold and storms, 1989–2025');
    document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.dataset.lang === pageLang));
    document.documentElement.lang = isEN() ? 'en' : 'th';
    renderDashTabs();
    renderDashTab();
}

document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => {
    pageLang = b.dataset.lang;
    applyPageLang();
}));

fetch('disasters_national.json')
    .then(r => r.json())
    .then(d => { DIS_DATA = d; applyPageLang(); })
    .catch(() => {
        document.getElementById('dashBody').innerHTML =
            '<p class="dash-loading">โหลดข้อมูลไม่สำเร็จ — ตรวจสอบว่ามีไฟล์ disasters_national.json · Could not load disasters_national.json</p>';
    });
