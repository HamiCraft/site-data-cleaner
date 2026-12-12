<div align="center">

<img src="logo.png" width="112" alt="Site Data Cleaner logo">

# Site Data Cleaner

**A Chrome extension that wipes the traces of only the sites you choose, manually or automatically.**

by [**HamiCraft**](https://github.com/HamiCraft) · [MIT License](LICENSE) · Chrome 120+

[🇮🇷 فارسی (Persian) ↓](#فارسی)

</div>

---

## What it does

For every site on your list (subdomains included), it can remove:

- **History** of the site itself
- **Related searches** on Google, Bing, YouTube, DuckDuckGo, etc., plus Google's redirect links (`google.com/url?q=...`)
- **Cookies** (you get signed out of that site)
- **Site storage**: localStorage, IndexedDB, Cache Storage, service workers
- **Browser cache** for that site
- **Download list entries** (the files themselves are not deleted)
- **Deep mode** (optional): any other page whose title or address mentions the site. Use *Preview* first.

Everything else in your browser is left alone. Sites that are not on your list are never touched.

## Install

1. Download the latest zip from the [**Releases**](../../releases) page and extract it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).

Requires Chrome 120 or newer. The interface is currently in Persian.

## Heads-up

- Wiping is **irreversible**.
- New sites are added in **auto mode**: after you close the last tab of a site (plus a grace period), its cookies and storage are cleared and you are signed out. Untick *auto-clean* per site, or switch it off globally, if you don't want that.
- Broad public suffixes such as `co.ir`, `ac.ir`, `co.uk` or `github.io` are rejected on purpose, because they would match every site underneath them.
- If you are signed in to a Google account, searches may also be stored on the account itself. The extension does not touch those ([My Activity](https://myactivity.google.com/)).

## Privacy

Everything stays on your machine. The extension makes **no network requests** and collects no data. Your site list and settings live in `chrome.storage.local` only.

## Permissions

| Permission | Why |
|---|---|
| `history` | find and delete history entries and related searches |
| `cookies` + `<all_urls>` | read and remove cookies of the sites on your list |
| `browsingData` | clear site storage and cache |
| `downloads` | remove matching entries from the download list |
| `storage` | save your list and settings |
| `alarms` | periodic checks in auto mode |

## License

[MIT](LICENSE) © [HamiCraft](https://github.com/HamiCraft)

---

<a id="فارسی"></a>

<details>
<summary><b>🇮🇷 فارسی (Persian)</b>: برای خواندن توضیحات فارسی کلیک کن</summary>

<div dir="rtl">

## پاک‌کنندهٔ اطلاعات سایت

افزونهٔ کروم که **فقط ردِ سایت‌هایی را که خودت تعیین می‌کنی** پاک می‌کند؛ دستی یا خودکار.

### چه چیزهایی پاک می‌شود؟
برای هر سایتِ فهرست (با همهٔ زیردامنه‌ها):

- تاریخچهٔ خود سایت
- جستجوهای مربوط در گوگل، بینگ، یوتیوب، DuckDuckGo و… و لینک‌های واسطهٔ گوگل
- کوکی‌ها (از حساب سایت خارج می‌شوی)
- حافظهٔ سایت: localStorage، IndexedDB، Cache Storage و Service Worker
- کش مرورگر برای همان سایت
- فهرست دانلودها (خودِ فایل‌ها حذف نمی‌شوند)
- «حالت عمیق» (اختیاری): هر صفحه‌ای که اسم سایت در عنوان یا آدرسش باشد؛ اول «پیش‌نمایش» را ببین

### نصب
1. آخرین فایل zip را از بخش [Releases](../../releases) دانلود و Extract کن.
2. در کروم به `chrome://extensions` برو و **Developer mode** را روشن کن.
3. روی **Load unpacked** بزن و پوشهٔ افزونه (همان که `manifest.json` دارد) را انتخاب کن.

حداقل نسخهٔ کروم: ۱۲۰

### ⚠️ هشدار
- پاک‌سازی **بدون برگشت** است.
- هر سایتی که اضافه کنی، پیش‌فرض در **حالت خودکار** است: بعد از بستن آخرین تبِ سایت (و گذشتن مهلت) کوکی‌ها و حافظه‌اش پاک می‌شود و از حسابت خارج می‌شوی. اگر نمی‌خواهی، تیک «پاک‌سازی خودکار» را بردار.
- پسوندهای عمومی مثل `co.ir`، `ac.ir` یا `github.io` اضافه نمی‌شوند، چون همهٔ سایت‌های زیرشان را پاک می‌کردند.
- اگر با حساب گوگل وارد شده‌ای، جستجوها ممکن است روی خود حساب هم ذخیره باشند؛ افزونه به آن‌ها دست نمی‌زند ([My Activity](https://myactivity.google.com/)).

### حریم خصوصی
همه‌چیز **محلی** است. افزونه هیچ درخواستی به اینترنت نمی‌فرستد و هیچ داده‌ای جمع نمی‌کند. فهرست سایت‌ها و تنظیمات فقط در `chrome.storage.local` همین مرورگر ذخیره می‌شود.

</div>

</details>
