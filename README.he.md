# JobTrack

[English](README.md) | **עברית**

### 🔗 אתר חי: **[jobtrack-taupe-eta.vercel.app](https://jobtrack-taupe-eta.vercel.app)**

נרשמים עם אימייל (נשלח קישור לאימות), ומשתמשים בעברית או באנגלית. כל חשבון פרטי. תכונות ה-AI זמינות רק לבעלת המערכת; כל השאר פתוח לכל המשתמשים.

מערכת פרטית לניהול חיפוש עבודה: משרות, מועמדויות, קורות חיים, חברות ואנשי קשר, ראיונות, תזכורות מעקב וניתוח ביצועים. הממשק בעברית (RTL) ובאנגלית (LTR).

> המערכת מיועדת למשתמש יחיד. היא לעולם אינה שולחת מועמדויות או הודעות לגורמים חיצוניים בעצמה. כל טיוטה שנוצרת ב-AI מוצגת לעריכה ולאישור שלך.

## צילומי מסך

| לוח בקרה (עברית) | לוח בקרה (אנגלית) |
| --- | --- |
| ![לוח בקרה בעברית](docs/screenshots/dashboard-he.png) | ![לוח בקרה באנגלית](docs/screenshots/dashboard-en.png) |
| **משרות — טבלה** | **משרות — קנבן** |
| ![טבלת משרות](docs/screenshots/jobs-table-he.png) | ![לוח קנבן](docs/screenshots/kanban-he.png) |
| **ניתוח נתונים** | **היסטוריית סטטוסים של מועמדות** |
| ![ניתוח נתונים](docs/screenshots/analytics-he.png) | ![היסטוריית סטטוסים](docs/screenshots/job-history-he.png) |
| **ציר זמן של ראיונות** | **הוספת משרה מקישור (AI לבחירה)** |
| ![ראיונות](docs/screenshots/interviews-he.png) | ![הוספת משרה](docs/screenshots/add-job-he.png) |

<p align="center">
  <img src="docs/screenshots/mobile-dashboard-he.png" alt="לוח בקרה במובייל" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-jobs-he.png" alt="רשימת משרות במובייל" width="260" />
</p>

<sub>הצילומים נלקחו מחשבון הדגמה עם נתונים בדויים (`npm run demo:seed` ואז `npm run screenshots`). כל החברות והאנשים בדויים.</sub>

## טכנולוגיות

Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui · Supabase (PostgreSQL, Auth, Storage) · Anthropic Claude (דרך שכבת הפשטה) · Resend · Vitest · Testing Library · Playwright

## דרישות מקדימות

- Node.js 20.9 ומעלה (הותקן Node 26 LTS)
- Docker Desktop (בשביל Supabase מקומי)

## הפעלה מקומית

```powershell
npm install
```

```powershell
npm run db:start
```

הפקודה מדפיסה את כתובת ה-API ואת המפתחות. העתיקו את `.env.example` לקובץ `.env.local` ומלאו בו את `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` ו-`SUPABASE_SERVICE_ROLE_KEY`.

יצירת המשתמש שלך (ההרשמה הפתוחה חסומה):

```powershell
npm run user:create -- your@email.com "סיסמה-חזקה-123"
```

הפעלת שרת הפיתוח:

```powershell
npm run dev
```

ואז לפתוח את http://localhost:3000.

## פקודות

| פקודה | תיאור |
| --- | --- |
| `npm run dev` | שרת פיתוח |
| `npm run build` / `npm start` | בנייה והרצה בסביבת ייצור |
| `npm run check` | typecheck + lint + בדיקות יחידה |
| `npm test` | בדיקות יחידה (Vitest) |
| `npm run test:e2e` | בדיקות קצה-לקצה (Playwright) — מחייב Supabase מקומי ו-`npm run e2e:setup` |
| `npm run db:start` / `db:stop` | הפעלה/עצירה של Supabase מקומי |
| `npm run db:reset` | הרצה מחדש של כל המיגרציות (מוחק נתונים מקומיים!) |
| `npm run db:types` | יצירה מחדש של טיפוסי TypeScript מהסכמה |
| `npm run db:test` | בדיקות RLS ומסד נתונים (pgTAP) |

## הגדרות חיצוניות

| שירות | משתנים | בלי הגדרה |
| --- | --- | --- |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | האפליקציה לא תעלה |
| AI (Anthropic) | `ANTHROPIC_API_KEY`, `AI_MODEL` | חילוץ חכם ו-OCR לא זמינים (מוצגת הודעה ברורה). ההודעות מנוסחות מתבנית קבועה |
| אימייל (Resend) | `RESEND_API_KEY`, `EMAIL_FROM` | ההתראות מוצגות רק בתוך האפליקציה |
| Cron | `CRON_SECRET` | אין שליחת תזכורות במייל ברקע |

**אף מפתח לא נשמר בקוד או במסד הנתונים** — רק במשתני סביבה.

## פריסה (Vercel + Supabase)

1. יוצרים פרויקט ב-Supabase, ומריצים `npx supabase link --project-ref <ref>` ואחריו `npx supabase db push`.
2. ב-Supabase → Authentication:
   - **משתמש יחיד:** מבטלים את "Allow new users to sign up".
   - **הרשמה פתוחה:** משאירים את ההרשמה מופעלת ואת "Confirm email" מופעל, ומגדירים `SIGNUP_ENABLED=true` ו-`AI_ALLOWED_EMAILS=<הכתובת שלך>` ב-Vercel.
   - **שליחת מיילי אימות אמיתיים:** שירות המייל המובנה של Supabase מוגבל למספר קטן מאוד של מיילים בשעה, ולכן מגדירים SMTP ב-Authentication → Emails → SMTP Settings. עם חשבון Gmail ייעודי: Host `smtp.gmail.com`, Port `465`, Username = כתובת ה-Gmail, Password = סיסמת האפליקציה, Sender email = אותה כתובת Gmail, Sender name = `JobTrack`. בענן מגדירים את אותם פרטים גם ב-Vercel (`EMAIL_PROVIDER=smtp`, `SMTP_USER`, `SMTP_PASSWORD`), כדי שגם התזכורות יישלחו דרך אותו חשבון.
   - **בפיתוח מקומי** מיילי האימות לא יוצאים לאינטרנט, אלא נלכדים בתיבה המקומית http://127.0.0.1:54324 (Mailpit). זה מכוון: הבדיקות האוטומטיות נרשמות עם כתובות פיקטיביות וקוראות משם את קישור האימות.
   - ב-**Email Templates** מדביקים את התוכן של `supabase/templates/confirmation.html` (Confirm signup) ושל `recovery.html` (Reset password).
   - מגדירים Site URL לכתובת הייצור, ומוסיפים את `https://<domain>/auth/callback` ואת `https://<domain>/auth/confirm` ל-Redirect URLs.
3. יוצרים את המשתמש: `npm run user:create` עם משתני הסביבה של הענן, או דרך לוח הבקרה של Supabase.
4. ב-Vercel מייבאים את המאגר ומגדירים את כל המשתנים מ-`.env.example` (כולל `CRON_SECRET`). משימת ה-cron מוגדרת ב-`vercel.json`.
5. בדיקת עשן: התחברות, טעינת לוח הבקרה, יצירה ומחיקה של משרת בדיקה.

### גיבויים

בתוכנית החינמית של Supabase אין גיבוי אוטומטי, ולכן יש פקודת גיבוי מנהלי. **מומלץ להריץ אותה פעם בשבוע, ולפני כל שינוי גדול.**

**הגדרה חד-פעמית** ב-`.env.local`: הכתובת של הפרויקט בענן והמפתח המנהלי שלו (`BACKUP_SUPABASE_URL`, `BACKUP_SUPABASE_SERVICE_ROLE_KEY`).

**גיבוי:**
```powershell
npm.cmd run backup
```
נוצרת תיקייה `backups/<תאריך_שעה>` עם חשבונות המשתמשים, כל הטבלאות וכל הקבצים (קורות חיים ומסמכים). מבנה מסד הנתונים לא נשמר בגיבוי, כי הוא כבר מוגדר בקובצי המיגרציה שבפרויקט.

> ⚠️ **הגיבוי מכיל את המידע האישי של כל המשתמשים.** התיקייה מוחרגת מ-Git. לא לשלוח אותה לאף אחד, לשמור אותה במקום בטוח, ולמחוק גיבויים ישנים שכבר לא צריך.

**שחזור** (לפרויקט Supabase חדש וריק):
1. יוצרים פרויקט חדש ב-Supabase, ומקשרים אליו את התיקייה: `npx.cmd supabase link --project-ref <מזהה-חדש>`.
2. מעלים את מבנה מסד הנתונים: `npx.cmd supabase db push --remote`.
3. ב-`.env.local` מגדירים את `RESTORE_SUPABASE_URL` ואת `RESTORE_SUPABASE_SERVICE_ROLE_KEY` של הפרויקט החדש.
4. מריצים:
   ```powershell
   npm.cmd run restore -- backups<תיקיית-הגיבוי> --yes
   ```
5. מעדכנים ב-Vercel את המשתנים של Supabase לפרויקט החדש, ואת הגדרות האימות (כמו בשלב 2 של הפריסה).

הסקריפט מחזיר משתמשים עם אותם מזהים, כך שכל הנתונים נשארים משויכים לבעלים שלהם. **מגבלה:** הסיסמאות לא נשמרות בגיבוי, ולכן אחרי שחזור כל משתמש מגדיר סיסמה חדשה דרך "שכחת סיסמה?". הסקריפט מסרב לדרוס חשבונות שכבר קיימים ביעד.

## תיעוד נוסף

- [ARCHITECTURE.md](ARCHITECTURE.md) — ארכיטקטורה והחלטות
- [DATABASE.md](DATABASE.md) — סכמת מסד הנתונים
- [TESTING.md](TESTING.md) — אסטרטגיית בדיקות
- [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) — תוכנית ומצב הפיתוח
- [CHANGELOG.md](CHANGELOG.md) — יומן שינויים
- [docs/CLAUDE_CAPABILITIES.md](docs/CLAUDE_CAPABILITIES.md) — סוכנים וסקילים של Claude Code
