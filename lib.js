// توابع مشترک بین پس‌زمینه و پنجرهٔ افزونه

export const DEFAULT_OPTS = {
  cookies: true, history: true, searches: true, deep: false,
  storage: true, cache: true, downloads: true, resetTabs: true,
};
export const DEFAULT_AUTO = { enabled: true, graceMinutes: 2, sweepMinutes: 5 };

const parse = (url) => {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u : null;
  } catch {
    return null;
  }
};
const bare = (h) => h.replace(/\.$/, '');

export const hostOf = (url) => {
  const u = parse(url);
  return u ? bare(u.hostname) : null;
};

export const inScope = (url, domain) => {
  const h = hostOf(url);
  return !!h && (h === domain || h.endsWith('.' + domain));
};

// «https://www.Example.com/a?b» ← «example.com»
export function parseDomain(input) {
  let s = String(input).trim().toLowerCase();
  if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//.test(s)) s = 'https://' + s;
  const h = hostOf(s)?.replace(/^www\./, '');
  // نامِ بدون نقطه (مثل «com») خیلی گسترده است
  if (!h || (!h.includes('.') && !h.includes(':') && h !== 'localhost')) return null;
  // پسوندهای دوبخشی مثل «co.ir» همهٔ سایت‌های زیرشان را شامل می‌شوند
  if (BROAD_SUFFIXES.has(h)) return null;
  return h;
}

const BROAD_SUFFIXES = new Set(
  ('co.ir ac.ir gov.ir org.ir net.ir sch.ir id.ir co.uk org.uk ac.uk gov.uk me.uk ' +
   'com.au net.au org.au co.nz co.jp co.kr co.in com.br com.tr com.cn com.mx co.za ' +
   'github.io gitlab.io pages.dev workers.dev netlify.app vercel.app web.app ' +
   'firebaseapp.com herokuapp.com blogspot.com wordpress.com').split(' ')
);

// یکسان‌سازی متن: ی و ک عربی، نیم‌فاصله، نشانه‌ها
export const normalize = (s) =>
  String(s ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ً-ٟـ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

// این کلمه‌ها آن‌قدر عمومی‌اند که خودکار کلمهٔ کلیدی نمی‌شوند
const GENERIC = new Set(
  ('google mail news game games play shop store blog web site online app apps bet video music film movie ' +
   'chat forum book home info live free best download search my the').split(' ')
);

export function defaultKeywords(domain) {
  const out = [domain];
  if (/^[\d.]+$/.test(domain) || domain.includes(':')) return out;
  const p = domain.split('.');
  // فقط وقتی دامنهٔ اصلی ثبت شده، نامش را هم اضافه می‌کنیم (نه برای زیردامنه‌ها)
  const apex = p.length === 2 || (p.length === 3 && p[2].length === 2 && /^(co|com|net|org|ac|gov)$/.test(p[1]));
  if (apex && p[0].length >= 3 && !GENERIC.has(p[0]) && !p[0].startsWith('xn--')) out.push(p[0]);
  return out;
}

// تطبیق روی کلمهٔ کامل؛ «bet 90» و «bet90» هم یکی حساب می‌شوند
export function textMatches(text, keywords) {
  const words = normalize(text).split(' ').filter(Boolean);
  return keywords.some((k) => {
    const key = normalize(k).replace(/ /g, '');
    if (key.length < 3) return false;
    for (let i = 0; i < words.length; i++) {
      let joined = '';
      for (let j = i; j < words.length && joined.length < key.length; j++) {
        joined += words[j];
        if (joined === key) return true;
      }
    }
    return false;
  });
}

const GOOGLE = /^(?:[a-z0-9-]+\.)?google\.(?:com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/;
const ENGINES = [
  [GOOGLE, /^\/($|search|webhp|imgres|complete)/, ['q', 'oq']],
  [/^(www\.)?bing\.com$/, /./, ['q', 'pq']],
  [/^(www\.|html\.|lite\.)?duckduckgo\.com$/, /./, ['q']],
  [/^([a-z]+\.)?search\.yahoo\.com$/, /./, ['p']],
  [/^(www\.)?yandex\.(com|ru|com\.tr)$/, /search/, ['text']],
  [/^(www\.)?ecosia\.org$/, /search|images/, ['q']],
  [/^search\.brave\.com$/, /./, ['q']],
  [/^(www\.)?startpage\.com$/, /./, ['query', 'q']],
  [/^(www\.|m\.)?youtube\.com$/, /^\/results/, ['search_query']],
];

export function searchTerms(url, depth = 0) {
  const u = parse(url);
  if (!u) return [];
  const h = bare(u.hostname);
  // صفحهٔ «تأیید کنید ربات نیستید» آدرس جستجو را داخل خودش نگه می‌دارد
  if (GOOGLE.test(h) && u.pathname.startsWith('/sorry') && depth < 2) {
    return searchTerms(u.searchParams.get('continue') || '', depth + 1);
  }
  const e = ENGINES.find(([host, path]) => host.test(h) && path.test(u.pathname));
  return e ? e[2].map((p) => u.searchParams.get(p)).filter(Boolean) : [];
}

// لینک‌های واسطه مثل google.com/url?q=...
export function redirectTarget(url) {
  const u = parse(url);
  if (!u) return null;
  const h = bare(u.hostname);
  let names = null;
  if (GOOGLE.test(h) && u.pathname === '/url') names = ['q', 'url'];
  else if (GOOGLE.test(h) && u.pathname === '/imgres') names = ['imgrefurl', 'imgurl'];
  else if (/(^|\.)duckduckgo\.com$/.test(h) && u.pathname === '/l/') names = ['uddg'];
  else if (/(^|\.)youtube\.com$/.test(h) && u.pathname === '/redirect') names = ['q'];
  return names ? names.map((n) => u.searchParams.get(n)).find((v) => v && parse(v)) || null : null;
}

// دلیل پاک‌شدن یک مورد تاریخچه: 'site' | 'search' | 'mention' | null
export function matchEntry(entry, site, opts) {
  if (inScope(entry.url, site.domain)) return opts.history ? 'site' : null;
  if (opts.searches) {
    const target = redirectTarget(entry.url);
    if (target && inScope(target, site.domain)) return 'search';
    if (searchTerms(entry.url).some((t) => textMatches(t, site.keywords))) return 'search';
  }
  if (opts.deep) {
    let address = entry.url;
    try { address = decodeURIComponent(address); } catch {}
    if (textMatches(`${entry.title || ''} ${address}`, site.keywords)) return 'mention';
  }
  return null;
}

// تنظیمات ذخیره‌شده (فهرست نسخهٔ ۱ که فقط رشته بود هم پذیرفته می‌شود)
export async function loadConfig() {
  const s = await chrome.storage.local.get(['sites', 'opts', 'auto']);
  return {
    sites: (s.sites || []).map((x) =>
      typeof x === 'string' ? { domain: x, keywords: defaultKeywords(x), auto: true } : x
    ),
    opts: { ...DEFAULT_OPTS, ...s.opts },
    auto: { ...DEFAULT_AUTO, ...s.auto },
  };
}
