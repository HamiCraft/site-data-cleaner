<div align="center">

<img src="assets/logo.png" width="112" alt="Site Data Cleaner logo">

# پاک‌کنندهٔ اطلاعات سایت · Site Data Cleaner

افزونهٔ کروم که **فقط ردِ سایت‌هایی را که خودت تعیین می‌کنی** پاک می‌کند؛ دستی یا خودکار.
A Chrome extension that wipes the traces of **only the sites you choose** — manually or automatically.

by [**HamiCraft**](https://github.com/HamiCraft)

</div>

---

## فارسی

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
1. این مخزن را دانلود یا clone کن.
2. در کروم به `chrome://extensions` برو و **Developer mode** را روشن کن.
3. روی **Load unpacked** بزن و پوشهٔ افزونه (همان که `manifest.json` دارد) را انتخاب کن.

حداقل نسخهٔ کروم: ۱۲۰

### ⚠️ هشدار مهم
- پاک‌سازی **بدون برگشت** است.
- هر سایتی که اضافه کنی، پیش‌فرض در **حالت خودکار** قرار می‌گیرد: بعد از بستن آخرین تبِ سایت (و گذشتن مهلت) کوکی‌ها و حافظه‌اش پاک می‌شود و از حسابت خارج می‌شوی. اگر نمی‌خواهی، تیک «پاک‌سازی خودکار» را بردار.
- پسوندهای عمومی مثل `co.ir`، `ac.ir` یا `github.io` به فهرست اضافه نمی‌شوند، چون همهٔ سایت‌های زیرشان را پاک می‌کردند.
- اگر با حساب گوگل وارد شده‌ای، جستجوها ممکن است روی خود حساب هم ذخیره باشند؛ افزونه به آن‌ها دست نمی‌زند ([My Activity](https://myactivity.google.com/)).

### حریم خصوصی
همه‌چیز **محلی** است. افزونه هیچ درخواستی به اینترنت نمی‌فرستد و هیچ داده‌ای جمع نمی‌کند. فهرست سایت‌ها و تنظیمات فقط در `chrome.storage.local` همین مرورگر ذخیره می‌شود.

### مجوزها (و دلیلشان)
| مجوز | دلیل |
|---|---|
| `history` | پیدا و حذف تاریخچه و جستجوهای مربوط |
| `cookies` + `<all_urls>` | خواندن و حذف کوکی‌های سایت‌های فهرست |
| `browsingData` | پاک‌کردن حافظهٔ سایت و کش |
| `downloads` | حذف سابقهٔ دانلودهای مربوط |
| `storage` | ذخیرهٔ فهرست و تنظیمات |
| `alarms` | بررسی دوره‌ای در حالت خودکار |

---

## English

**Site Data Cleaner** removes the traces of the sites on *your* list (including subdomains), and nothing else: browsing history, related searches (Google, Bing, YouTube, DuckDuckGo…), cookies, site storage (localStorage, IndexedDB, Cache Storage, service workers), cache, and download-list entries. It can run manually, or automatically after you close the last tab of a site.

**Install:** download/clone → `chrome://extensions` → enable *Developer mode* → *Load unpacked* → select the folder containing `manifest.json` (Chrome 120+).

**Heads-up:** wiping is irreversible, and newly added sites are put in auto mode by default (untick *auto-clean* per site or globally if you don't want that). Broad public suffixes such as `co.ir` or `github.io` are rejected on purpose.

**Privacy:** everything stays local — no network requests, no analytics. The UI is currently Persian only.

---

## License
[MIT](LICENSE) © [HamiCraft](https://github.com/HamiCraft)
