// پاک‌کنندهٔ اطلاعات سایت — فقط سایت‌های ثبت‌شده و ردِ مربوط به آن‌ها پاک می‌شود.
import { hostOf, inScope, matchEntry, searchTerms, loadConfig } from './lib.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const each = async (list, fn) => {
  for (let i = 0; i < list.length; i += 100) await Promise.all(list.slice(i, i + 100).map(fn));
};

// همهٔ کارها پشت‌سرهم اجرا می‌شوند تا دو پاک‌سازی روی هم نیفتند
let chain = Promise.resolve();
const queue = (fn) => {
  const p = chain.then(fn);
  chain = p.catch((e) => console.warn(e));
  return p;
};

const allHistory = () => chrome.history.search({ text: '', startTime: 0, maxResults: 1000000 });

async function allCookies(domain) {
  try {
    return await chrome.cookies.getAll({ domain, partitionKey: {} });
  } catch {
    return chrome.cookies.getAll({ domain });
  }
}

const siteTabs = async (domain) =>
  (await chrome.tabs.query({})).filter((t) => inScope(t.url || '', domain) || inScope(t.pendingUrl || '', domain));

// زیردامنه‌هایی که دیده شده‌اند را نگه می‌داریم؛ چون تاریخچه زود پاک می‌شود
async function rememberOrigin(domain, url) {
  const { seen = {} } = await chrome.storage.local.get('seen');
  const origin = new URL(url).origin;
  const list = seen[domain] || [];
  if (list.includes(origin)) return;
  seen[domain] = [...list, origin].slice(-200);
  await chrome.storage.local.set({ seen });
}

// ───── تاریخچه، جستجوها و دانلودها ─────
async function clearTraces(site, opts, history, out) {
  const found = history.filter((h) => matchEntry(h, site, opts));
  const { seen = {} } = await chrome.storage.local.get('seen');
  for (const h of found) if (inScope(h.url, site.domain)) await rememberOrigin(site.domain, h.url);
  await each(found, (h) => chrome.history.deleteUrl({ url: h.url }));
  out.history = found.filter((h) => matchEntry(h, site, opts) === 'site').length;
  out.searches = found.length - out.history;

  if (opts.history) {
    // آدرس‌های ریشه گاهی در جستجوی تاریخچه برنمی‌گردند ولی در نوار آدرس می‌مانند
    const roots = new Set(seen[site.domain] || []);
    for (const p of ['https://', 'http://']) for (const w of ['', 'www.']) roots.add(p + w + site.domain);
    await each([...roots], (o) => chrome.history.deleteUrl({ url: o + '/' }).catch(() => null));
  }

  if (opts.downloads) {
    const items = (await chrome.downloads.search({ limit: 0 })).filter(
      (d) => d.state !== 'in_progress' &&
        [d.url, d.finalUrl, d.referrer].some((u) => inScope(u || '', site.domain))
    );
    await each(items, (d) => chrome.downloads.erase({ id: d.id }));
    out.downloads = items.length;
  }
}

// ───── کوکی، حافظه و کش ─────
async function clearData(site, opts, history, out) {
  const { domain } = site;
  const cookies = await allCookies(domain);
  const { seen = {} } = await chrome.storage.local.get('seen');

  const origins = new Set(seen[domain] || []);
  const isIp = /^[\d.]+$/.test(domain) || domain.includes(':');
  for (const p of ['https://', 'http://']) {
    for (const h of isIp ? [domain] : [domain, 'www.' + domain]) origins.add(p + h);
  }
  for (const h of history) if (inScope(h.url, domain)) origins.add(new URL(h.url).origin);
  for (const c of cookies) {
    const h = c.domain.replace(/^\./, '');
    origins.add('https://' + h);
    origins.add('http://' + h);
  }
  const valid = [...origins].filter((x) => hostOf(x));

  if (opts.cookies) {
    // کوکی‌ها یکی‌یکی حذف می‌شوند. browsingData عمداً استفاده نمی‌شود،
    // چون کوکی‌های کلِ دامنهٔ اصلی (حتی بیرون از فهرست) را پاک می‌کند.
    let n = 0;
    await each(cookies, (c) => {
      const d = {
        url: `http${c.secure ? 's' : ''}://${c.domain.replace(/^\./, '')}${c.path}`,
        name: c.name,
        storeId: c.storeId,
      };
      if (c.partitionKey) d.partitionKey = c.partitionKey;
      return chrome.cookies.remove(d).then((r) => r && n++, () => null);
    });
    out.cookies = n;
  }

  const types = [];
  if (opts.storage) types.push('localStorage', 'indexedDB', 'cacheStorage', 'serviceWorkers', 'fileSystems');
  if (opts.cache) types.push('cache');
  for (const t of types) {
    try {
      await chrome.browsingData.remove({ origins: valid }, { [t]: true });
    } catch (e) {
      console.warn(t, e);
      out.failed.push(t);
    }
  }
  out.storage = !!opts.storage;
  out.cache = !!opts.cache;
}

// ───── پاک‌سازی دستی ─────
async function clearNow(site, opts) {
  const out = { failed: [] };
  if (opts.resetTabs) {
    const tabs = await siteTabs(site.domain);
    let n = 0;
    await each(tabs, (t) => chrome.tabs.update(t.id, { url: 'chrome://newtab' }).then(() => n++, () => {}));
    out.tabs = n;
    if (n) await sleep(800);
  }
  const history = await allHistory();
  await clearData(site, opts, history, out); // اول داده‌ها، تا فهرست زیردامنه‌ها از دست نرود
  await clearTraces(site, opts, history, out);
  return out;
}

async function preview(site, opts) {
  const result = { site: 0, search: 0, mention: 0, samples: [] };
  for (const h of await allHistory()) {
    const why = matchEntry(h, site, opts);
    if (!why) continue;
    result[why]++;
    if (why !== 'site' && result.samples.length < 8) {
      result.samples.push(searchTerms(h.url)[0] || h.title || h.url);
    }
  }
  return result;
}

// ───── حالت خودکار ─────
// داده‌ها فقط وقتی پاک می‌شوند که هیچ تبی از سایت باز نباشد و مهلت گذشته باشد.
// هیچ تبی در حالت خودکار بسته یا عوض نمی‌شود.
async function autoClean(only) {
  const { sites, opts, auto } = await loadConfig();
  if (!auto.enabled) return;
  const targets = sites.filter((s) => s.auto && (!only || s.domain === only));
  if (!targets.length) return;
  const history = await allHistory();
  const { leftAt = {} } = await chrome.storage.local.get('leftAt');
  let removed = 0;

  for (const site of targets) {
    const out = { failed: [] };
    const open = (await siteTabs(site.domain)).length > 0;
    const waiting = Date.now() - (leftAt[site.domain] || 0) < auto.graceMinutes * 60000 - 1000;
    if (!open && !waiting) await clearData(site, opts, history, out);
    await clearTraces(site, opts, history, out);
    removed += (out.history || 0) + (out.searches || 0) + (out.cookies || 0) + (out.downloads || 0);
  }
  await chrome.storage.local.set({ lastAuto: { at: Date.now(), removed } });
}

async function ensureAlarm() {
  const { auto } = await loadConfig();
  const current = await chrome.alarms.get('sweep');
  if (!auto.enabled) return chrome.alarms.clear('sweep');
  if (current?.periodInMinutes !== auto.sweepMinutes) {
    await chrome.alarms.create('sweep', { periodInMinutes: auto.sweepMinutes });
  }
}

// کدام تب روی کدام سایتِ فهرست است (تا موقع بسته‌شدن بدانیم)
async function trackTab(tabId, url) {
  const key = 'tab' + tabId;
  const before = (await chrome.storage.session.get(key))[key] || [];
  const { sites, auto } = await loadConfig();
  const now = url ? sites.filter((s) => inScope(url, s.domain)).map((s) => s.domain) : [];
  for (const d of now) await rememberOrigin(d, url);
  if (now.length) await chrome.storage.session.set({ [key]: now });
  else await chrome.storage.session.remove(key);

  const left = before.filter((d) => !now.includes(d));
  if (!left.length) return;
  const { leftAt = {} } = await chrome.storage.local.get('leftAt');
  for (const d of left) {
    if ((await siteTabs(d)).length) continue;
    leftAt[d] = Date.now();
    if (auto.enabled) await chrome.alarms.create('left:' + d, { delayInMinutes: auto.graceMinutes });
  }
  await chrome.storage.local.set({ leftAt });
}

chrome.tabs.onUpdated.addListener((id, change) => {
  if (change.url) queue(() => trackTab(id, change.url));
});
chrome.tabs.onRemoved.addListener((id) => queue(() => trackTab(id, null)));
chrome.tabs.onReplaced.addListener((_added, removed) => queue(() => trackTab(removed, null)));

// هر بازدیدِ مربوط، چند ثانیه بعد از تاریخچه حذف می‌شود
chrome.history.onVisited.addListener(async (item) => {
  const { sites, opts, auto } = await loadConfig();
  if (!auto.enabled) return;
  const hit = sites.find((s) => s.auto && matchEntry(item, s, opts));
  if (!hit) return;
  await sleep(3000);
  await queue(async () => {
    if (inScope(item.url, hit.domain)) await rememberOrigin(hit.domain, item.url);
    await chrome.history.deleteUrl({ url: item.url });
  });
});

chrome.downloads.onChanged.addListener(async (delta) => {
  if (delta.state?.current !== 'complete') return;
  const { sites, opts, auto } = await loadConfig();
  if (!auto.enabled || !opts.downloads) return;
  const [d] = await chrome.downloads.search({ id: delta.id });
  if (d && sites.some((s) => s.auto && [d.url, d.finalUrl, d.referrer].some((u) => inScope(u || '', s.domain)))) {
    await sleep(15000);
    await chrome.downloads.erase({ id: d.id });
  }
});

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === 'sweep') queue(() => autoClean());
  else if (a.name.startsWith('left:')) queue(() => autoClean(a.name.slice(5)));
});

chrome.runtime.onStartup.addListener(() =>
  queue(async () => {
    await chrome.storage.local.remove('leftAt');
    await ensureAlarm();
    await autoClean();
  })
);
chrome.runtime.onInstalled.addListener(() => queue(ensureAlarm));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.auto) queue(ensureAlarm);
});
queue(ensureAlarm);

chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  if (!['clear', 'preview'].includes(msg?.type)) return;
  queue(async () => {
    const { sites, opts } = await loadConfig();
    const site = sites.find((s) => s.domain === msg.domain);
    if (!site) throw new Error('این سایت در فهرست نیست.');
    return msg.type === 'preview' ? preview(site, opts) : clearNow(site, opts);
  }).then(send, (e) => send({ error: e.message || String(e) }));
  return true;
});
