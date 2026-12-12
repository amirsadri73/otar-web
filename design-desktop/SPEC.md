# Desktop UI spec (client design file, 2026-12-12)

Design PNGs are in this folder (`design-desktop/*.png`, 1440px wide).
Rule from the user: **desktop (lg ≥1024px) must look like the design file;
mobile stays exactly as it is now** (Flutter app replica).

## Global rules for every page

- Wrap existing mobile markup in `<div className="lg:hidden">…</div>`
  WITHOUT changing its classes/content, and add the desktop version in
  `<div className="hidden lg:block">…</div>`. Shared state/hooks stay in
  the component; both variants read the same state.
- Desktop content container: `dwrap` class (1280px, defined in globals).
- Shared desktop components in `src/components/desktop.tsx`:
  DesktopHeader/Footer (already wired in AppShell — do not add again),
  HomeCard, ListCard, SearchRowCard, FavHeart, DSectionHead, Pagination,
  ProfileSidebar + profileSidebarItems/settingsSidebarItems, StaticShell,
  displayRating, PinLogo.
- CSS helpers in globals.css: `.dwrap .btn-lime .btn-purple-d
  .btn-outline-d .dfield .dlabel .dcard .hero-bg .footer-bg`.
- Tokens: purple #7c3aed, lime button #b8e740 (black text), footer
  #e7f7bf, hero lavender, star lime #84cc16, input border #d9d9de,
  radius 10px inputs/buttons, 16px cards.
- Do NOT edit shared files: desktop.tsx, AppShell.tsx, globals.css,
  ui.tsx, icons.tsx, api.ts, SearchFilters.tsx, SubHeader.tsx,
  providers.tsx, format.ts. If you need a helper, define it in your page.
- Add basic `dark:` variants (cards bg #1c1c22, borders #2a2a32).
- Persian labels exactly as in the design. Real data only — design
  content (تهران, رستوران ایتالیایی, 254 کسب و کار…) is placeholder;
  wire the real API data (ساوه/مامونیه, real businesses/categories).
- Verify with `npx tsc --noEmit` (do NOT run `npm run build` — parallel
  agents would clash on .next). Report what you changed + any design
  element you could not wire to real data.

## Data facts (verified live)

- `GET /businesses` list item: title, address, firstPicturePath,
  commentsCount, nearestCityName, mobileNumber, landlineNumber,
  webSiteUrl, isSaved, createdAt. With `includeCategories` param it also
  returns categories[]; with `lat`/`long` params it returns `distance`
  (km). `meta.total` exists. Category filter: `categories[]=<uuid>`.
  Search: `search=<q>`. Photo filter: `picturesCount[gt]=0`.
  Distance filter: `distance[lte]=<km>` + lat/long.
- Public API never returns averageRating; rating filter is client-side
  (see runBusinessSearch in SearchFilters.tsx — reuse it).
- Categories: `getCategoriesTree()` = flat list incl. subcategories
  (parentUuid). Top-level = 20, each with `image` PNG (one null).
  recursiveBusinessesCount is bogus (23 for all) — do not use.
- Favorite: POST/DELETE `/profile/businesses/{uuid}/favorite`.
- Saveh centre: lat 35.0245, long 50.3536. SAVEH_UUID / MAMUNIYEH_UUID
  in api.ts. City objects may carry latitude/longitude strings.
- Auth: useAuth() → { profile, loading, refreshProfile, logout }.
  Guests tapping rating/comment/favorite go to /auth/login.

## Page notes

### Home (01-home.png)
Search bar (full width, rounded border): right = search icon +
placeholder «جستجو در کسب و کارها، خدمات و ....», left segment = city
selector (pin + city name + chevron-down, divider before it). Submitting
goes to /search?q=… (search page must read q param if present — check
current behaviour, keep mobile behaviour identical).
Hero: lavender rounded banner, illustration right
(/images/desktop/hero-illustration.png), headline «بهترین کسب و کارها»
black + «در دستان شما» purple, subtext «به راحتی کسب و کار مورد نظر خود
را پیدا کنید». Use .hero-bg.
Categories: 8 real top categories + «بیشتر» (purple grid icon, purple
label) → /categories. White square shadow cards, category image inside,
label below card.
Sections (5 HomeCards each): «کسب و کارهای نزدیک شما» + link «مشاهده روی
نقشه» → /nearby; «محبوب ترین کسب و کارها» + «مشاهده همه» → /popular;
«جدید ترین کسب و کارها» + «مشاهده همه» → /newest (sort createdAt desc).
Desktop data needs includeCategories + lat/long (city centre); mobile
list must NOT gain distance/categories (strip those fields for the
mobile state, incl. after city change).

### Categories (categories.png)
Title «دسته بندی ها» + «دسته بندی مورد نظر خود را انتخاب کنید», search
input «جستجوی دسته بندی....» (filters client-side), 4-col grid of big
white cards: category image in pale-lavender circle, name bold,
«N کسب و کار» purple — N = real count per category (server-side:
businesses?categories[]=<uuid>&perPage=1 → meta.total, 20 parallel
queries with the existing fetch revalidation; if that proves slow,
omit the count line and report it). Card → /category/[uuid].

### See-all lists (see-all.png) — popular / nearby / category / newest
Title + subtitle (popular: «محبوب ترین کسب و کارها» / «بهترین کسب
وکارهای پیشنهادی لوگو» → use «بهترین کسب و کارهای پیشنهادی اتار»;
category: category name; nearby: «کسب و کارهای نزدیک شما»; newest:
«جدید ترین کسب و کارها»). Toolbar: search input «جستجوی کسب وکار....»
(right, wide), «فیلتر ها» dropdown, «مرتب سازی : محبوب ترین» dropdown
(options: محبوب ترین / نزدیک ترین / جدید ترین as applicable; API order
is fixed so sort client-side: popular=commentsCount desc,
newest=createdAt desc, nearest=distance asc when available).
Grid 3-col ListCards + Pagination (client-side paging, 9 per page).
«فیلتر ها» opens a dropdown panel with the search-page filter controls
(category, location, distance, photo, rating) reusing
useSearchFilters logic where practical; applying reloads the list.
Mobile BusinessListPage stays untouched.

### Search (02-search.png)
Top row: labels «دنبال چه کسب و کاری میگردید؟» (right) and «دسته بندی
ها»; controls row (right→left): lime «جستجو» button, input «نام کسب و
کار یا خدمت مورد نظر....», category dropdown «همه دسته بندی ها», city
dropdown (ساوه/مامونیه with pin). Below: right column «نتایج جستجو» +
«مرتب سازی براساس» dropdown + SearchRowCards; left column filter panel
card: «فیلتر ها» + X + «پاک کردن همه» (purple), دسته بندی ها dropdown
«انتخاب دسته بندی», موقعیت مکانی field «مکان فعلی» (opens map picker;
also try geolocation), فاصله slider 1–10 km (labels «1 km» left «10 km»
right, lime fill), سفارش آنلاین purple toggle, امتیاز ★ buttons
(4+/3+/2+/1+, selected = purple outline; default none selected),
سایر فیلترها rows «دارای عکس» and «فعالیت 24 ساعته» (chevron rows;
دارای عکس toggles photo filter), purple «اعمال فیلترها» button.
NOTE: سفارش آنلاین and فعالیت 24 ساعته have NO API data — render them
exactly as designed but they must not break search (visual toggle only).
Report this. Results must include categories + distance (pass
includeCategories + lat/long when location set; else city centre).

### Business detail (02-business-detail.png + comments.png)
Breadcrumb: صفحه اصلی > دسته‌بندی > نام کسب‌وکار.
Top area: right column = name 28px extrabold; category + ★avg (count);
divider; icon rows (icon at far right): pin+address, phone+number
(Latin), laptop+website/email, clock+«ساعت کاری HH:MM الی HH:MM» +
purple «باز است»/grey «بسته است» computed from workingHours;
buttons: purple «مسیریابی» (wide) + lime «اشتراک گذاری». Heart toggle
near title. Left: gallery grid — one big image + column of 3 thumbs,
last thumb «+N» overlay when more; clicking a thumb swaps the big image;
clicking big opens simple lightbox (or gallery tab). Fewer than 4 pics:
adapt gracefully (1 pic = big only; 0 = placeholder).
Tabs (right-aligned, active purple): درباره ما / خدمات / اطلاعات تکمیلی
/ نظرات. درباره ما: bio in bordered rounded box (right, wide) + side
box (left) with real attributes rows (شهر، دسته‌بندی‌ها، شماره تماس،
وب‌سایت — only those that exist; design's نوع غذا/پارک/سیگار don't
exist in API). خدمات: category chips + working hours. اطلاعات تکمیلی:
address/contact/hours full detail. نظرات: comments design — title
«نظرات کاربران (N)», big average number + 5 stars + «براساس N نظر»
(left), distribution bars (right) ONLY if computable — API gives no
distribution, so omit bars and report; comment rows: avatar circle,
name bold, stars+value if known, text, relative time far left; NO
«پاسخ» (no API). امتیازدهی (lime) + نوشتن نظر (outline) buttons in the
tab; reuse existing openRate/openComment/submit logic and views
(desktop-styled rate/comment views: centred column ~560px).
Guest behaviour unchanged (redirect to login).

### Register business (03/04/05-register-*.png)
Stepper (LTR order as designed: 1 left … 3 right): circles + connecting
line, active purple filled, labels اطلاعات پایه / اطلاعات تماس و موقعیت
/ تصاویر و تایید نهایی. Left column: bordered «نکات مهم:» card with
helpful real text (not lorem) + hero-illustration.png.
Step 1: main-image upload box (camera icon, «افزودن تصویر اصلی *»),
نام کسب و کار *, انتخاب دسته بندی * + انتخاب زیر دسته بندی (real
subcategories from tree by parentUuid), textarea «توضیح کوتاهی درباره
کسب و کار خود بنویسید... *». Buttons: انصراف (outline) + مرحله بعد
(purple). Step 2: آدرس *, «موقعیت روی نقشه *» map box (Leaflet picker
inline or button opening existing picker; purple pin), شماره تماس *.
Step 3: «تصاویر کسب و کار *» grid of upload tiles (3+2, camera/+),
then the EXISTING required sections the design omits — اسناد and ساعات
کاری — styled to match (API/app require them; report). Buttons: ویرایش
(outline, back to step 1) + ثبت نهایی (purple, existing submit).
Keep existing state/validation/submission logic; desktop is a restyle
+ field regrouping. If شماره تماس / زیر دسته بندی aren't in the current
payload, include them if the API inventory
(~/workspace/your_files/otar-api-inventory.md) supports the fields;
otherwise keep them in state and report.

### Auth (login.png, signup.png)
Centred column ~540px, purple title 30px, labels above fields (bold,
red * where required), .dfield inputs, full-width purple button,
centred purple link below.
Login design: شماره موبایل + رمز عبور + «مرا به خاطر بسپار» checkbox +
«ورود» + «فراموشی رمز عبور؟». Existing logic has username+password and
SMS tabs — keep BOTH flows functional on desktop: tabs styled small
above the form (ورود با رمز عبور / ورود با پیامک); password tab field
label «نام کاربری» (API expects username; do not relabel to موبایل
unless verified). Signup design has 3 fields but API needs more
(username, نام, نام خانوادگی, موبایل, کد ملی, تاریخ تولد, رمز, تکرار +
OTP) — keep all fields, design styling, 2-col grid where sensible.
Forgot-password + welcome: same centred style.

### Profile area (05-edit-profile.png, settings.png, favorites.png,
### notifications.png)
Edit profile: 3 cols — right ProfileSidebar (profile items, active
none/«ویرایش پروفایل» not in menu; use title «پروفایل کاربری»), middle
form «ویرایش پروفایل» (نام و نام خانوادگی *, شماره موبایل *, ایمیل,
درباره من * textarea — map to existing edit fields; keep extra existing
fields like birth date / change password below in same style), left
«عکس پروفایل» card (round photo/avatar, «تغییر عکس» purple outline,
«PNG, JPG حداکثر 2MB»).
Settings page: title «تنظیمات» top-right, settings sidebar (active
اطلاعات حساب کاربری) + same account form + photo card. Existing mobile
settings rows (devices/language/theme) must remain reachable on desktop
(devices + theme pages get centred-column desktop layout with settings
sidebar; language page per faq-1.png design: «زبان برنامه» purple title,
فارسی/English radio rows with lime-centre selected, purple «ذخیره»).
Favorites (new /favorites): title «علاقه مندی ها», 5-col HomeCards with
trash; data: check inventory for favorites list endpoint
(GET /profile/businesses/favorites?); if none exists, derive from
businesses isSaved when authenticated, else empty state. Report.
Notifications: title «اعلان ها» + purple bell, «همه اعلان های شما در
یکجا», filter buttons همه (purple) / خوانده نشده / خوانده شده, rows:
bordered cards, unread dot, grey icon square (purple icon), title+body,
relative time far left. Reuse existing fetch logic.
My businesses: title «کسب و کارهای من», 3-col ListCards + purple «ثبت
کسب‌وکار جدید» button; empty state from mobile restyled.
My comments (new /profile/comments): check inventory for endpoint; if
none, sidebar page with empty state «هنوز نظری ثبت نکرده‌اید» + report.
Profile main (/profile) desktop: sidebar + account summary card
(avatar, name, email, phone, menu shortcuts) — no design screen;
compose from sidebar + edit form style.

### Static pages (about/contact/terms/privacy/guide/faq/404)
StaticShell with illustration: about→/images/desktop/about.png,
contact→contact.png, terms→terms.png, privacy→privacy.png,
guide/faq→guide-help.png + faq.png.
About: subtitle «بهترین کسب‌وکارها، نزدیک شما» + centred body (use the
design's real copy, replacing لوگو/برند placeholders with اتار where
needed; keep existing mobile text untouched).
Contact: rows with big lime circles (white phone/laptop/pin icons) +
REAL values from current page (not design placeholders).
Terms/privacy: existing real text, desktop typography (headings bold,
body 16px/leading-8, max-w-3xl centred column).
Guide+FAQ: «راهنما» accordion topics (ثبت کسب و کار، جستجو، مدیریت آگهی
ها، حساب کاربری، سایر) linking to relevant pages + «سوالات متداول»
accordions with the real Q&A from the current page.
404 (src/app/not-found.tsx): /images/desktop/404.png centred,
«صفحه موردنظر پیدا نشد!», subtext, purple «بازگشت به صفحه اصلی» +
outline «جستجوی مجدد» → /search. Mobile 404: simple centred version.
