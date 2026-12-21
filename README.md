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

فقط یک متغیر اختیاری هست:

```bash
# .env.local
NEXT_PUBLIC_NESHAN_API_KEY=
```

اگر کلید نشان نباشد، آدرس معکوس روی نقشه از OpenStreetMap گرفته می‌شود.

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

- **توکن‌ها:** `accessToken` و `refreshToken` در `localStorage` ذخیره می‌شوند و
  روی ۴۰۱ به‌طور خودکار با `POST /auth/refresh` تازه می‌شوند.
- **OTP:** `POST /auth/login/mobile` جواب
  `{status: "verification_required", data: {sessionId, target, expiresAt}}`
  می‌دهد و `POST /auth/login/verify` بدنه‌ی `{sessionId, otp}` می‌خواهد.
  `POST /auth/signup/verify` بدنه‌ی `{mobileNumber, otp}` و
  `POST /auth/forgot-password/verify` بدنه‌ی
  `{mobileNumber, otp, password, passwordConfirmation}` می‌خواهد.
- **نقشه:** انتخاب‌گر مکان با Leaflet و کاشی‌های OpenStreetMap کار می‌کند.
  آدرس معکوس اول با Neshan و در نبود کلید با Nominatim گرفته می‌شود.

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

