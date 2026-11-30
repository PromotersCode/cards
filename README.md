# חנות קלפים

חנות אונליין עם ממשק ניהול (מוצרים, מבצעים, קופונים, הזמנות) וסליקה דרך Grow (אשראי וביט).

**טכנולוגיה:** Node.js 22 עם Express. הנתונים נשמרים ב-Google Firestore, התמונות ב-Google Cloud Storage, והאתר רץ על Cloud Run. העלאה אוטומטית מ-GitHub מתבצעת דרך Cloud Build.

## הרצה במחשב (לפיתוח)
```
npm install
cp .env.example .env      # ולשנות את ADMIN_PASSWORD
npm start
```
- החנות: http://localhost:3000
- ממשק הניהול: http://localhost:3000/admin

במחשב לא צריך חשבון גוגל. הנתונים נשמרים בקובץ `data/local-db.json`, והתמונות בתיקייה `data/uploads/`. הסליקה במצב בדיקה (`GROW_MODE=mock`): דף תשלום מדומה, בלי חיוב אמיתי.

## העלאה ל-Google Cloud (פעם אחת)
1. פותחים פרויקט ב-[Google Cloud](https://console.cloud.google.com) ומפעילים חיוב (Billing).
2. פותחים את **Cloud Shell** (סמל הטרמינל בפינה העליונה), ומריצים:
   ```
   git clone https://github.com/<OWNER>/<REPO>.git && cd <REPO>
   gcloud config set project <PROJECT_ID>
   bash deploy/setup.sh
   ```
   הסקריפט:
   - מפעיל את השירותים הדרושים
   - יוצר את מסד הנתונים, את הדלי לתמונות ואת הרשאות הגישה
   - מבקש ממכם סיסמה לממשק הניהול
   - מעלה את האתר ומדפיס את הכתובת שלו
3. בסוף הסקריפט מופיעות הוראות לחיבור GitHub (בערך שתי דקות בדפדפן). מאותו רגע **כל push לענף `main` מתעדכן באתר תוך 3 עד 5 דקות.**

**איפה זה רץ ומה זה עולה:** הכול רץ באזור `me-west1` (תל אביב). אין עלות חודשית קבועה. Cloud Run, Firestore ו-Storage מחויבים לפי שימוש, ולחנות קטנה זה בדרך כלל אגורות בחודש. מומלץ להגדיר התראת תקציב ב-Billing → Budgets.

### שינוי הגדרות אחרי ההעלאה
הגדרות רגילות (שם החנות, משלוח, פרטי קשר `CONTACT_PHONE` / `CONTACT_EMAIL` / `CONTACT_WHATSAPP`) נמצאות ב-Cloud Run → `cards-shop` → Edit & deploy new revision → Variables. הן לא נדרסות כשמעלים גרסה חדשה.

סודות נשמרים ב-Secret Manager:
- `shop-admin-password`: סיסמת הניהול
- `shop-grow-api-key`: מפתח ה-API של Grow
- `shop-session-secret`: מפתח פנימי שנוצר אוטומטית

כדי לעדכן סוד מוסיפים לו גרסה חדשה (New version), ואז מעלים גרסה חדשה של האתר. אפשר לעשות את זה בפקודה `gcloud builds triggers run`, או פשוט לדחוף שינוי כלשהו ל-GitHub.

## חיבור Grow אמיתי
1. פותחים חשבון ב-Grow במסלול **לפי שימוש** (בלי דמי מנוי).
2. מבקשים מהם גישת API: `userId`, `apiKey`, ו-`pageCode` נפרד לאשראי ולביט.
3. בממשק הניהול, בלשונית **סליקה (Grow)**, ממלאים את הפרטים, בוחרים "סביבת ניסיון" ושומרים. כפתור "בדיקה" מוודא שהחיבור עובד.
   ההגדרות נשמרות ב-Firestore וגוברות על משתני הסביבה `GROW_*` (שמשמשים רק כברירת מחדל).
4. בודקים עם כרטיס ניסיון `4580458045804580`. **לביט אין סביבת ניסיון:** תשלום בביט מחייב כסף אמיתי גם במצב sandbox.
5. כשהכול עובד, בוחרים באותה לשונית "חי" עם הפרטים של סביבת הייצור.

> בבדיקה הראשונה ב-sandbox כדאי לבדוק ב-Cloud Run → Logs מה Grow שולחים ל-`/api/grow/notify`. אם שמות השדות שונים ממה שכתוב בתיעוד שלהם, מתקנים רק את `parseNotification` בקובץ `lib/grow.js`.

## מבנה הקבצים
```
server.js              כל הנתיבים (חנות, ניהול, עדכון מ-Grow)
lib/store.js           שכבת הנתונים (Firestore)
lib/fake-firestore.js  תחליף מקומי ל-Firestore לפיתוח במחשב
lib/images.js          תמונות (Cloud Storage או תיקייה מקומית)
lib/pricing.js         מחירים, מבצעים, קופונים ומשלוח
lib/grow.js            חיבור לסליקה
lib/auth.js            התחברות לממשק הניהול
public/                דפי החנות וממשק הניהול
Dockerfile             הגדרת השרת שרץ בענן
cloudbuild.yaml        בנייה והעלאה אוטומטית בכל push
deploy/setup.sh        הגדרה חד-פעמית של Google Cloud
```

## גיבוי
אפשר להפעיל גיבוי יומי ל-Firestore: Firestore → Disaster recovery → Backups.
