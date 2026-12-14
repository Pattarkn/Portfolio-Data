// =====================================================================
// Travel blog — list of posts, or one post (blog.html#post-id).
// Posts are in blog-posts.js (edit that file, not this one).
// =====================================================================
let lang = 'EN';
try { lang = localStorage.getItem('travelLang') || 'EN'; } catch (e) {}

const posts = (typeof BLOG_POSTS !== 'undefined' ? BLOG_POSTS : [])
    .slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));   // newest first
const placeNames = new Set((typeof TRAVEL_PLACES !== 'undefined' ? TRAVEL_PLACES : []).map(p => p.name));

const tx = (en, th) => lang === 'TH' ? th : en;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const title = p => lang === 'TH' && p.titleTH ? p.titleTH : p.title;
const body  = p => lang === 'TH' && p.textTH ? p.textTH : (p.text || '');
const paragraphs = text => text.trim().split(/\n\s*\n/).map(x => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('');
const excerpt = p => { const s = body(p).trim().split(/\n\s*\n/)[0] || ''; return s.length > 160 ? s.slice(0, 160) + '…' : s; };

function niceDate(d) {
    const dt = new Date(d);
    if (isNaN(dt)) return esc(d);
    return dt.toLocaleDateString(lang === 'TH' ? 'th-TH' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
}

const mapLink = p => p.place && placeNames.has(p.place)
    ? `<a class="blog-map-link" href="travel.html#${encodeURIComponent(p.place)}">📍 ${tx('See on map', 'ดูบนแผนที่')}</a>` : '';

// ---------- List ----------
function renderList() {
    const el = document.getElementById('blogBody');
    if (!posts.length) {
        el.innerHTML = `<p class="blog-empty">${tx('No posts yet — add them in blog-posts.js', 'ยังไม่มีโพสต์ — เพิ่มใน blog-posts.js')}</p>`;
        return;
    }
    el.innerHTML = `<div class="blog-grid">${posts.map(p => `
        <a class="blog-card" href="#${encodeURIComponent(p.id)}">
            <div class="blog-cover">${p.cover ? `<img src="${esc(p.cover)}" alt="" loading="lazy">` : '<span>🧭</span>'}</div>
            <div class="blog-card-body">
                <div class="blog-date">${niceDate(p.date)}${p.place ? ` · 📍 ${esc(p.place)}` : ''}</div>
                <h2>${esc(title(p))}</h2>
                <p>${esc(excerpt(p))}</p>
                <span class="blog-more">${tx('Read more →', 'อ่านต่อ →')}</span>
            </div>
        </a>`).join('')}</div>`;
}

// ---------- One post ----------
function renderPost(p) {
    const el = document.getElementById('blogBody');
    el.innerHTML = `
        <article class="contact-card blog-post">
            <a class="blog-back" href="#">← ${tx('All posts', 'โพสต์ทั้งหมด')}</a>
            ${p.cover ? `<img class="blog-post-cover" src="${esc(p.cover)}" alt="">` : ''}
            <div class="blog-date">${niceDate(p.date)}${p.place ? ` · 📍 ${esc(p.place)}` : ''} ${mapLink(p)}</div>
            <h2>${esc(title(p))}</h2>
            <div class="blog-text">${paragraphs(body(p))}</div>
            ${(p.photos || []).length ? `<div class="blog-photos">${p.photos.map(src =>
                `<a href="${esc(src)}" target="_blank"><img src="${esc(src)}" alt="" loading="lazy"></a>`).join('')}</div>` : ''}
        </article>`;
    window.scrollTo(0, 0);
}

function route() {
    const id = decodeURIComponent(location.hash.slice(1));
    const p = posts.find(x => x.id === id);
    if (p) renderPost(p); else renderList();
}

function applyLang() {
    document.getElementById('blogTitle').textContent = tx('Travel blog', 'บันทึกการเดินทาง');
    document.getElementById('blogSub').textContent = tx('Stories from the places on my travel map.', 'เรื่องเล่าจากสถานที่บนแผนที่การเดินทางของฉัน');
    document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
    document.documentElement.lang = lang.toLowerCase();
    route();
}

document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => {
    lang = b.dataset.lang;
    try { localStorage.setItem('travelLang', lang); } catch (e) {}
    applyLang();
}));
window.addEventListener('hashchange', route);
applyLang();
