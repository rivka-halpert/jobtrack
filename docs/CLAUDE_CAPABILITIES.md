# יכולות Claude Code בפרויקט

מסמך זה מתעד אילו סוכנים, סקילים ופקודות זמינים לפיתוח JobTrack, ומה מהם נוצר במיוחד לפרויקט.

## יכולות מובנות שהיו קיימות לפני תחילת העבודה

| סוג | שם | שימוש בפרויקט |
| --- | --- | --- |
| סוכן | `Explore` | חיפוש רחב בקוד (קריאה בלבד) |
| סוכן | `Plan` | תכנון ארכיטקטוני לפני שינויים גדולים |
| סוכן | `general-purpose` | משימות מחקר מרובות שלבים |
| סקיל | `code-review` | סקירת קוד לפני commit בסוף כל שלב |
| סקיל | `security-review` | סקירת אבטחה בשלב 6 |
| סקיל | `simplify` | ניקוי ופישוט קוד |
| סקיל | `dataviz` | הנחיות לעיצוב התרשימים בלוח הבקרה ובניתוח הנתונים |
| סקיל | `claude-api` | אינטגרציית Anthropic (מודל, SDK, פלט מובנה) |
| סקיל | `pdf` / `docx` | עבודה עם קובצי PDF/DOCX (בדיקות ידניות) |
| סקיל | `run` | הרצת האפליקציה ובדיקה בדפדפן |
| כלי | דפדפן מובנה (Claude Browser) | בדיקה ויזואלית של RTL/LTR, מובייל |

ברמת המשתמש וברמת הפרויקט לא היו סוכנים או סקילים מותקנים, וכל התוספים (plugins) היו כבויים.

## סוכנים שנוצרו לפרויקט (`.claude/agents/`)

| קובץ | תפקיד |
| --- | --- |
| `software-architect.md` | ארכיטקט תוכנה — מבנה, החלטות, ADR |
| `fullstack-developer.md` | מפתח Full Stack בכיר — פיצ'רים מקצה לקצה |
| `frontend-developer.md` | מפתח Frontend — רכיבים, RTL/LTR, נגישות |
| `backend-developer.md` | מפתח Backend — Server Actions, אימות, אחסון |
| `database-architect.md` | ארכיטקט מסד נתונים — סכמה, RLS, מיגרציות |
| `ui-ux-designer.md` | מעצב UI/UX — מערכת עיצוב, חוויית מובייל |
| `ai-engineer.md` | מהנדס AI — חילוץ, ניסוח הודעות, פלט מובנה |
| `qa-engineer.md` | מהנדס QA — Vitest, Testing Library, Playwright |
| `security-engineer.md` | מהנדס אבטחה — RLS, SSRF, העלאות, סודות |
| `devops-engineer.md` | מהנדס DevOps — סביבות, CI/CD, פריסה, גיבויים |

## סקילים שנוצרו לפרויקט (`.claude/skills/`)

| תיקייה | נושא |
| --- | --- |
| `nextjs-architecture` | ארכיטקטורת Next.js 16 |
| `react-typescript` | React ו-TypeScript |
| `postgres-supabase` | PostgreSQL ו-Supabase |
| `auth-authorization` | אימות והרשאות |
| `responsive-ui` | עיצוב רספונסיבי |
| `rtl-ltr-i18n` | עברית RTL ואנגלית LTR |
| `ai-integration` | שילוב AI והנדסת פרומפטים |
| `document-extraction-ocr` | OCR וחילוץ ממסמכים |
| `file-upload-storage` | העלאת קבצים ואחסון |
| `email-notifications` | התראות במייל |
| `automated-testing` | בדיקות אוטומטיות |
| `web-security` | אבטחת אפליקציות ווב |
| `performance` | אופטימיזציית ביצועים |
| `accessibility` | נגישות |
| `deployment-cicd` | פריסה ו-CI/CD |

כל קובץ `SKILL.md` כולל: מטרה, מתי להשתמש, תהליך עבודה, שיטות עבודה מומלצות, טעויות נפוצות ורשימת בדיקה.

## יכולות שאינן זמינות

- **OCR מקומי (Tesseract)** — לא הותקן, כדי לחסוך תלות כבדה. זיהוי טקסט מתמונות נעשה באמצעות מודל ה-AI (vision); בלי מפתח AI, OCR אינו זמין ומוצגת הודעה ברורה.
- **Supabase Studio מקומי** — כובה ב-`supabase/config.jsonc`, כי בדיקת הבריאות שלו נכשלה בזמן ההפעלה במחשב הזה. אפשר להפעיל אותו מחדש (`studio.enabled: true`).
- **פריסה ל-Vercel / Supabase בענן** — דורשת חשבונות והרשאה שלך; ההוראות מופיעות ב-README.
