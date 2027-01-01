# اتار - نسخه‌ی وب

نسخه‌ی وب اپلیکیشن اتار با Next.js (App Router)، TypeScript و Tailwind CSS 4.


## راه‌اندازی

```bash
npm install
npm run dev
```

اپ روی `http://localhost:3000` بالا می‌آید. برای بیلد:

```bash
npm run build
npm start
```

نسخه‌ی Node باید ۲۲.۱۳ یا بالاتر باشد.

## متغیرهای محیطی

فایل `.env.example` را به `.env.local` کپی کنید و کلیدها را بگذارید:

```bash
# .env.local
NESHAN_API_KEY=
NEXT_PUBLIC_NESHAN_WEB_API_KEY=
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=
NEXT_PUBLIC_FIREBASE_VAPID_KEY=
NEXT_PUBLIC_FCM_TOKEN_ENDPOINT=
```

- `NESHAN_API_KEY`: کلید سرویس نشان برای تبدیل مختصات به آدرس. فقط در سرور استفاده
  می‌شود و به مرورگر فرستاده نمی‌شود. اگر خالی باشد یا نشان جواب ندهد، آدرس از
  Nominatim (OpenStreetMap) گرفته می‌شود.
- `NEXT_PUBLIC_NESHAN_WEB_API_KEY`: کلید «نقشه وب» نشان (با `web.` شروع می‌شود)
  برای نمایش تایل‌های نقشه. کلید سرویس نشان برای تایل‌های نقشه کار نمی‌کند. اگر
  این کلید نباشد یا بارگذاری تایل‌ها با نشان شکست بخورد، نقشه با تایل‌های
  OpenStreetMap نمایش داده می‌شود.
- متغیرهای `NEXT_PUBLIC_FIREBASE_*`: تنظیمات اپ وب Firebase و کلید عمومی
  Web Push. مقدار پیش‌فرض پروژه‌ی `otar-services-app` در کد هست و این متغیرها
  فقط برای جایگزین‌کردن آن لازم‌اند.
- `NEXT_PUBLIC_FCM_TOKEN_ENDPOINT`: مسیر ثبت توکن مرورگر در API اتار، مثل
  `/notifications/token`. تا وقتی خالی است، توکن فقط در مرورگر نگه داشته
  می‌شود و برای بک‌اند ارسال نمی‌شود.

## ساختار

```
src/app/            صفحه‌ها و route handlerها
src/components/     کامپوننت‌های مشترک (لایوت، کارت‌ها، فرم فیلتر، نقشه، آیکون‌ها)
src/lib/            کلاینت API و توابع قالب‌بندی
src/app/api/otar/   پروکسی هم‌مبدأ به API اتار
public/             فونت‌ها و تصاویر
```

## API

آدرس پایه `https://api.otarapp.ir/api/v1` است.

چند نکته که موقع کار با این API لازم می‌شود:

- **نشست کاربر:** توکن‌ها در کوکی‌های `HttpOnly` نگه داشته می‌شوند و کد سمت
  مرورگر به آن‌ها دسترسی ندارد. پروکسی `src/app/api/otar/[...path]/route.ts`
  توکن دسترسی را از کوکی می‌خواند و روی ۴۰۱ آن را با `POST /auth/refresh` تازه
  می‌کند و درخواست را دوباره می‌فرستد. با تیک «مرا به خاطر بسپار» کوکی ۳۰ روز
  می‌ماند؛ بدون آن کوکی نشستی است و با بستن مرورگر پاک می‌شود. با خروج، کوکی‌ها
  پاک می‌شوند.
- **OTP:** `POST /auth/login/mobile` جواب
  `{status: "verification_required", data: {sessionId, target, expiresAt}}`
  می‌دهد و `POST /auth/login/verify` بدنه‌ی `{sessionId, otp}` می‌خواهد.
  `POST /auth/signup/verify` بدنه‌ی `{mobileNumber, otp}` و
  `POST /auth/forgot-password/verify` بدنه‌ی
  `{mobileNumber, otp, password, passwordConfirmation}` می‌خواهد.
- **نقشه:** انتخاب‌گر مکان اول با کیت Leaflet نشان (کلید نقشه وب) تایل‌ها را
  نشان می‌دهد و اگر نشان در دسترس نباشد یا تایلی بارگذاری نشود، خودکار به
  OpenStreetMap برمی‌گردد. آدرس معکوس هم اول با Neshan و در صورت خطا با Nominatim
  گرفته می‌شود؛ این درخواست از مسیر `/api/geo/reverse` و سمت سرور انجام می‌شود.

## اعلان وب

اعلان مرورگر با Firebase Cloud Messaging کار می‌کند. کاربر از صفحه‌ی
`/notifications` آن را فعال می‌کند؛ اجازه فقط با زدن دکمه‌ی فعال‌سازی خواسته
می‌شود. فایل `public/firebase-messaging-sw.js` اعلان‌های پس‌زمینه را نشان
می‌دهد و وقتی سایت باز است، اعلان به‌صورت پیام بالای صفحه نمایش داده می‌شود.

برای ارسال واقعی، بک‌اند باید توکن هر مرورگر را ذخیره کند. وقتی
`NEXT_PUBLIC_FCM_TOKEN_ENDPOINT` تنظیم شود، توکن با بدنه‌ی
`{token, fcmToken, installationId, platform: "web"}` به همان مسیر در API اتار
ارسال می‌شود. اعلان پس‌زمینه می‌تواند `notification` داشته باشد یا فقط `data`
با کلیدهای `title`، `body` و `url` باشد.

ارسال اعلان از پنل مدیریت انجام می‌شود که پروژه‌ی جداگانه‌ای است و به چهار
مسیر API وصل می‌شود: `POST /admin/push/all` (همه دستگاه‌ها)،
`POST /admin/push/authenticated` (کاربران لاگین‌شده)،
`POST /admin/push/guests` (مهمان‌ها) و `POST /admin/push/users`
(کاربران انتخابی با `userUuids`). بدنه‌ی همه `{title, body}` است.

## طراحی

| مورد | مقدار |
|---|---|
| فونت | Vazirmatn (۳۰۰ تا ۹۰۰)، فایل‌ها در `public/fonts` |
| رنگ اصلی | `#7C3AED` |
| رنگ تأکید | `#16A34A` برای دکمه‌های ذخیره و اعمال، `#84CC16` برای اسپینر و خط تب فعال |
| پس‌زمینه | `#f6f6f8`، کارت سفید با گوشه‌ی گرد و سایه‌ی ملایم |
| لوگو | `public/images/logo.png` |
| آیکون‌ها | `src/components/icons.tsx` |

آیکون‌های اصلی اپ به‌صورت SVG در دسترس نبودند و در `icons.tsx` با همان نام و
شکل بازسازی شده‌اند.

## صفحه‌ها

| مسیر | توضیح |
|---|---|
| `/` | خانه: انتخاب شهر، دسته‌بندی‌ها، کسب‌وکارهای نزدیک و محبوب‌ترین کسب‌وکارها |
| `/popular` | لیست کامل محبوب‌ترین کسب‌وکارها |
| `/category/[uuid]` | لیست کسب‌وکارهای یک دسته با فیلتر و مرتب‌سازی |
| `/nearby` | لیست کامل کسب‌وکارهای نزدیک |
| `/newest` | لیست کامل جدیدترین کسب‌وکارها |
| `/favorites` | کسب‌وکارهای ذخیره‌شده‌ی کاربر |
| `/categories` | همه‌ی دسته‌ها و زیردسته‌ها |
| `/search` | جستجو با فیلتر دسته، موقعیت، فاصله، تصویر و امتیاز |
| `/business/[uuid]` | جزئیات کسب‌وکار با سه تب اطلاعات، نظرات و گالری |
| `/profile` و زیرصفحه‌ها | حساب کاربری، نظرات من، کسب‌وکارهای من، ویرایش پروفایل، تنظیمات، دستگاه‌ها، پوسته، زبان، راهنما، درباره ما، تماس، قوانین و حریم خصوصی |
| `/auth/login`، `/auth/signup`، `/auth/forgot-password`، `/auth/welcome` | ورود، ثبت‌نام و بازیابی رمز |
| `/register-business` | ویزارد سه‌مرحله‌ای ثبت کسب‌وکار |
| `/notifications` | اعلان‌ها |

