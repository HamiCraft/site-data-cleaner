import { parseDomain, defaultKeywords, normalize, loadConfig } from './lib.js';

const $ = (s) => document.querySelector(s);
const fa = (n) => n.toLocaleString('fa-IR');
let sites, opts, auto;

const save = () => chrome.storage.local.set({ sites, opts, auto });
const say = (text, bad = false) => {
  const el = $('#status');
  el.textContent = text;
  el.dataset.kind = bad ? 'err' : 'ok';
};
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const ask = (type, domain) =>
  chrome.runtime.sendMessage({ type, domain }).then(
    (r) => r || { error: 'پاسخی از پس‌زمینه نیامد.' },
    (e) => ({ error: e.message })
  );

function render() {
  const ul = $('#list');
  ul.replaceChildren();
  $('#empty').hidden = sites.length > 0;
  $('#wipeAll').hidden = sites.length < 2;

  for (const site of sites) {
    const { domain } = site;
    const wipe = el('button', { className: 'wipe', textContent: 'پاک‌سازی' });
    wipe.onclick = () => arm(wipe, 'پاک‌سازی', () => run(wipe, [domain], 'پاک‌سازی'));

    const del = el('button', { className: 'ghost', textContent: '✕', title: 'حذف از فهرست' });
    del.setAttribute('aria-label', `حذف ${domain} از فهرست`);
    del.onclick = async () => {
      sites = sites.filter((x) => x !== site);
      const { seen = {} } = await chrome.storage.local.get('seen');
      delete seen[domain];
      await chrome.storage.local.set({ seen });
      await save();
      render();
    };

    const keys = el('input', { type: 'text', className: 'keys', value: site.keywords.join('، '), dir: 'auto' });
    keys.onchange = async () => {
      const all = keys.value.split(/[,،\n]/).map((k) => k.trim()).filter(Boolean);
      const ok = all.filter((k) => normalize(k).replace(/ /g, '').length >= 3);
      site.keywords = ok;
      keys.value = ok.join('، ');
      await save();
      say(ok.length < all.length ? 'کلمه‌های کوتاه‌تر از ۳ حرف حذف شدند.' : 'کلمه‌ها ذخیره شد.', ok.length < all.length);
    };

    const autoBox = el('input', { type: 'checkbox', checked: site.auto });
    autoBox.onchange = () => { site.auto = autoBox.checked; save(); };

    const look = el('button', { className: 'link', textContent: 'پیش‌نمایش موارد تاریخچه' });
    const samples = el('div', { className: 'samples' });
    look.onclick = async () => {
      const r = await ask('preview', domain);
      if (r.error) return say(r.error, true);
      samples.replaceChildren(
        el('p', { textContent: `${fa(r.site)} صفحهٔ سایت، ${fa(r.search)} جستجو/لینک، ${fa(r.mention)} اشارهٔ دیگر` }),
        ...r.samples.map((s) => el('p', { textContent: s, dir: 'auto', className: 'sample' }))
      );
    };

    const more = el('details', { className: 'site-more' },
      el('summary', { textContent: 'تنظیمات این سایت' }),
      el('label', {}, 'اسم‌هایی که با آن‌ها جستجو می‌کنی (با ویرگول جدا کن، فارسی هم بنویس)', keys),
      el('label', {}, autoBox, 'پاک‌سازی خودکار این سایت'),
      look, samples
    );

    ul.append(el('li', {}, el('div', { className: 'row' },
      el('span', { className: 'host', textContent: domain }), wipe, del), more));
  }
}

// کلیک اول آماده می‌کند، کلیک دوم (تا ۳ ثانیه بعد) اجرا می‌کند
function arm(btn, label, action) {
  if (btn.dataset.armed) return action();
  btn.dataset.armed = '1';
  btn.textContent = 'مطمئنی؟ دوباره بزن';
  setTimeout(() => {
    if (!btn.isConnected || btn.disabled) return;
    delete btn.dataset.armed;
    btn.textContent = label;
  }, 3000);
}

async function run(btn, domains, label) {
  btn.disabled = true;
  btn.textContent = 'در حال پاک‌سازی…';
  say('');
  const total = {};
  const failed = [];
  for (const d of domains) {
    const r = await ask('clear', d);
    if (r.error) { failed.push(`${d}: ${r.error}`); continue; }
    for (const k of ['cookies', 'history', 'searches', 'downloads', 'tabs']) total[k] = (total[k] || 0) + (r[k] || 0);
    failed.push(...r.failed);
  }
  btn.disabled = false;
  delete btn.dataset.armed;
  btn.textContent = label;
  const text = `${fa(total.history || 0)} صفحه، ${fa(total.searches || 0)} جستجو، ${fa(total.cookies || 0)} کوکی و ${fa(total.downloads || 0)} دانلود پاک شد.`;
  say(failed.length ? `${text} — ناموفق: ${failed.join('، ')}` : text, !!failed.length);
}

$('#addForm').onsubmit = async (e) => {
  e.preventDefault();
  const d = parseDomain($('#site').value);
  if (!d) return say('آدرس سایت معتبر نیست. نمونه: example.com', true);
  if (sites.some((s) => s.domain === d)) return say(`«${d}» از قبل در فهرست هست.`, true);
  sites.push({ domain: d, keywords: defaultKeywords(d), auto: true });
  await save();
  $('#site').value = '';
  render();
  say(auto.enabled
    ? `«${d}» اضافه شد و از این به بعد خودکار پاک می‌شود (از جمله خروج از حساب).`
    : `«${d}» اضافه شد.`);
};

$('#wipeAll').onclick = (e) =>
  arm(e.target, 'پاک‌سازی همه', () => run(e.target, sites.map((s) => s.domain), 'پاک‌سازی همه'));

(async () => {
  ({ sites, opts, auto } = await loadConfig());
  await save(); // تبدیل فهرست نسخهٔ قبل
  document.querySelectorAll('[data-opt]').forEach((cb) => {
    cb.checked = !!opts[cb.dataset.opt];
    cb.onchange = () => { opts[cb.dataset.opt] = cb.checked; save(); };
  });
  $('#autoOn').checked = auto.enabled;
  $('#autoOn').onchange = (e) => { auto.enabled = e.target.checked; save(); };
  for (const id of ['graceMinutes', 'sweepMinutes']) {
    $('#' + id).value = String(auto[id]);
    $('#' + id).onchange = (e) => { auto[id] = Number(e.target.value); save(); };
  }
  const { lastAuto } = await chrome.storage.local.get('lastAuto');
  if (lastAuto) {
    $('#lastAuto').textContent =
      `آخرین بررسی خودکار: ساعت ${new Date(lastAuto.at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })} — ${fa(lastAuto.removed)} مورد`;
  }
  render();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const d = parseDomain(tab?.url || '');
  if (d && !sites.some((s) => s.domain === d)) $('#site').value = d;
})();
