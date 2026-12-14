// =====================================================================
// Contact form
// =====================================================================

// ---------- Settings: fill these in ----------
// 1. YOUR EMAIL — change this to your real address (keep the quotes)
//    Used when Formspree is not set up: the visitor's email app opens, addressed to you.
const MY_EMAIL = 'pattarakan.prapan@gmail.com';

// 2. Formspree form ID (free at https://formspree.io → New form → copy the ID,
//    e.g. the "xyzabcd" part of https://formspree.io/f/xyzabcd). Leave '' to use email app.
const FORMSPREE_ID = '';

// ---------- Elements ----------
const form     = document.getElementById('contactForm');
const topic    = document.getElementById('cTopic');
const extra    = document.getElementById('projectExtra');
const statusEl = document.getElementById('cStatus');
const sendBtn  = document.getElementById('cSend');
const val = id => document.getElementById(id).value.trim();   // read a field by its id

// Show budget / deadline only for website projects
topic.addEventListener('change', () => {
    extra.hidden = topic.value !== 'Website or web map project';
});

function setStatus(text, type) {
    statusEl.textContent = text;
    statusEl.className = 'status ' + (type || '');
}

// Simple checks before sending
function validate() {
    const name  = val('cName');
    const email = val('cEmail');
    const msg   = val('cMsg');

    if (!name)  return 'Please enter your name. · กรุณากรอกชื่อ';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email. · กรุณากรอกอีเมลให้ถูกต้อง';
    if (!topic.value) return 'Please choose a topic. · กรุณาเลือกเรื่องที่ต้องการติดต่อ';
    if (msg.length < 10) return 'Please write a short message (at least 10 characters). · กรุณาเขียนรายละเอียดสั้น ๆ';
    return '';
}

function collect() {
    const data = {
        name:         val('cName'),
        email:        val('cEmail'),
        organisation: val('cOrg'),
        topic:        topic.value,
        message:      val('cMsg')
    };
    if (!extra.hidden) {
        data.budget   = val('cBudget');
        data.deadline = val('cDeadline');
    }
    return data;
}

// Fallback: open the visitor's email app with everything filled in
function sendByEmailApp(d) {
    const lines = [
        `Name: ${d.name}`,
        `Email: ${d.email}`,
        d.organisation ? `Organisation: ${d.organisation}` : null,
        `Topic: ${d.topic}`,
        d.budget ? `Budget: ${d.budget}` : null,
        d.deadline ? `Deadline: ${d.deadline}` : null,
        '',
        d.message
    ].filter(l => l !== null).join('\n');

    const subject = `[${d.topic}] Message from ${d.name}`;
    window.location.href = `mailto:${MY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines)}`;
    setStatus('Your email app should open now. Press Send there to finish. · กรุณากดส่งในโปรแกรมอีเมลที่เปิดขึ้นมา', 'ok');
}

form.addEventListener('submit', async e => {
    e.preventDefault();

    if (val('cHp')) return;   // spam bot

    const problem = validate();
    if (problem) { setStatus(problem, 'error'); return; }

    const d = collect();

    if (!FORMSPREE_ID) { sendByEmailApp(d); return; }

    sendBtn.disabled = true;
    setStatus('Sending… · กำลังส่ง…');

    try {
        const res = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ ...d, _subject: `[${d.topic}] Message from ${d.name}`, _replyto: d.email })
        });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        extra.hidden = true;
        setStatus('Thank you! Your message has been sent. I will reply by email. · ส่งข้อความเรียบร้อยแล้ว ขอบคุณค่ะ', 'ok');
    } catch (err) {
        setStatus('Could not send right now. Please email me directly at ' + MY_EMAIL + ' · ส่งไม่สำเร็จ กรุณาส่งอีเมลโดยตรง', 'error');
    } finally {
        sendBtn.disabled = false;
    }
});