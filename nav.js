// =====================================================================
// Top menu — shared by every page. Edit the menu HERE only.
// Each page needs:  <nav class="top-nav" id="topNav"></nav>
//                   <script src="nav.js"></script>   (right after the nav)
// =====================================================================

const BRAND = 'Home · Portfolio';   // title at the far left — click it to go back to the start page (index.html)

// Chatbot: your Hugging Face Space address, e.g. 'https://yourname-mable-portfolio-chat.hf.space'
// Leave '' to hide the chat button.
const CHAT_URL = '';

// View counter: your GoatCounter code (the "mable" part of https://mable.goatcounter.com).
// Leave '' to turn counting off.
const GOATCOUNTER_CODE = '';
const SHOW_VIEW_COUNT  = true;   // show "👁 1,234 views" in the menu

// "children" = dropdown. "right: true" = pushed to the right end.
const NAV_ITEMS = [
    {
        label: 'Leaflet Project',
        children: [
            { label: 'แผนที่ประเทศไทย / Thailand map', href: 'thailand.html' },
            { label: 'ประเทศอาเซียน / ASEAN map',     href: 'asean.html' }
        ]
    },
    { label: 'ML Project', href: 'ml.html' },
    { label: 'R Project',  href: 'r.html' },
    { label: 'DA Project', href: 'da.html' },
    { label: 'DE Project', href: 'de.html' },
    { label: 'Contact me · ติดต่อ', href: 'contact.html', right: true }
];

(function buildNav() {
    const nav = document.getElementById('topNav');
    if (!nav) return;

    // Which page is open now (e.g. "asean.html"); the site root counts as index.html
    const here = location.pathname.split('/').pop() || 'index.html';

    const link = item =>
        `<a href="${item.href}" class="${item.href === here ? 'active' : ''}">${item.label}</a>`;

    const items = NAV_ITEMS;

    const html = items.map(item => {
        const cls = item.right ? 'nav-item push-right' : 'nav-item';
        if (!item.children) return `<div class="${cls}">${link(item)}</div>`;

        const open = item.children.some(c => c.href === here);
        return `
            <div class="${cls} dropdown">
                <button class="dropdown-toggle ${open ? 'active' : ''}" aria-haspopup="true" aria-expanded="false">
                    ${item.label} <span class="arrow">▾</span>
                </button>
                <div class="dropdown-menu">
                    ${item.children.map(link).join('')}
                </div>
            </div>`;
    }).join('');

    nav.innerHTML = `<a class="nav-brand" href="index.html" title="Start page">${BRAND}</a>${html}`;

    // Click / tap to open (hover also works on desktop, see style.css)
    nav.querySelectorAll('.dropdown-toggle').forEach(btn => {
        btn.addEventListener('click', e => {
            e.stopPropagation();
            const dd = btn.parentElement;
            const isOpen = dd.classList.toggle('open');
            btn.setAttribute('aria-expanded', isOpen);
            nav.querySelectorAll('.dropdown').forEach(o => { if (o !== dd) o.classList.remove('open'); });
        });
    });

    // Click anywhere else → close
    document.addEventListener('click', () => {
        nav.querySelectorAll('.dropdown.open').forEach(o => o.classList.remove('open'));
    });
})();


// =====================================================================
// Floating chat button (bottom-right, every page)
// =====================================================================
(function buildChat() {
    if (!CHAT_URL) return;

    const btn = document.createElement('button');
    btn.className = 'chat-fab';
    btn.title = 'Chat with my assistant · คุยกับผู้ช่วย';
    btn.innerHTML = '💬';

    const box = document.createElement('div');
    box.className = 'chat-box';
    box.innerHTML = `
        <div class="chat-head">
            <span>Ask about me · ถามเกี่ยวกับฉัน</span>
            <button class="chat-close" title="Close">×</button>
        </div>
        <div class="chat-body">
            <p class="chat-wait">Starting the assistant… the first message can take up to a minute.</p>
        </div>`;

    document.body.appendChild(box);
    document.body.appendChild(btn);

    let loaded = false;
    function toggle(open) {
        box.classList.toggle('open', open);
        btn.classList.toggle('hidden', open);
        // load the Space only when first opened (keeps pages fast)
        if (open && !loaded) {
            const frame = document.createElement('iframe');
            frame.src = CHAT_URL;
            frame.title = 'Portfolio chatbot';
            frame.allow = 'clipboard-write';
            box.querySelector('.chat-body').appendChild(frame);
            loaded = true;
        }
    }
    btn.addEventListener('click', () => toggle(true));
    box.querySelector('.chat-close').addEventListener('click', () => toggle(false));
})();


// =====================================================================
// View counter (GoatCounter): counts every page, shows the site total
// =====================================================================
(function viewCounter() {
    if (!GOATCOUNTER_CODE) return;
    const base = `https://${GOATCOUNTER_CODE}.goatcounter.com`;

    // 1. Count this page view
    const sc = document.createElement('script');
    sc.async = true;
    sc.src = 'https://gc.zgo.at/count.js';
    sc.setAttribute('data-goatcounter', `${base}/count`);
    document.head.appendChild(sc);

    // 2. Show the total for the whole site in the menu
    if (!SHOW_VIEW_COUNT) return;
    const nav = document.getElementById('topNav');
    if (!nav) return;
    const badge = document.createElement('span');
    badge.className = 'nav-views';
    badge.title = 'Total page views · ยอดเข้าชมทั้งหมด';
    nav.appendChild(badge);

    fetch(`${base}/counter/TOTAL.json`)
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (d && d.count) badge.textContent = `👁 ${d.count} views`; })
        .catch(() => {});   // counter not enabled yet → show nothing
})();