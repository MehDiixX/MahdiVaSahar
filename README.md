# مهدی و سحر — نسخه‌ی GitHub Pages

## فایل‌ها
index.html، manifest.webmanifest، sw.js، config.js، پوشه‌ی icons و (خودت) music.mp3

## راه‌اندازی
1. فایل آهنگ رو با اسم `music.mp3` کنار `index.html` بذار.
2. توی https://console.firebase.google.com یه پروژه بساز، بعد:
   - Build > Authentication > Sign-in method > **Anonymous** رو فعال کن.
   - Build > Firestore Database رو بساز.
   - Project settings > Your apps > Web app: مقدارهای apiKey و authDomain و projectId و appId رو توی `config.js` بذار.
3. توی Firestore > Rules این قوانین رو بذار و Publish کن:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /data/users/{uid}/{doc=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
    match /{col}/{doc=**} {
      allow read, write: if request.auth != null && col != 'data';
    }
  }
}
```

4. همه‌ی فایل‌ها رو توی یه ریپو بذار: Settings > Pages > Deploy from branch.
5. آدرس رو توی گوشی باز کن و Add to Home Screen بزن.

## نکته‌ها
- اولین نفری که وارد تنظیمات می‌شه و «ادمین کن» رو می‌زنه، ادمین ثبت می‌شه. اول خودت این کار رو بکن.
- بدون پر کردن `config.js` برنامه کار می‌کنه ولی فقط روی همون گوشی (بدون همگام‌سازی).
- شناسه‌ی هر نفر به مرورگرش وصله؛ پاک شدن اطلاعات مرورگر یعنی انتخاب دوباره‌ی پروفایل.
