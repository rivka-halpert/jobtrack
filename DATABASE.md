# מסד הנתונים — JobTrack

PostgreSQL ב-Supabase. כל הטבלאות בסכמת `public` עם מפתח ראשי UUID, עמודת `user_id`, חותמות זמן, ו-Row Level Security שמאפשר גישה רק לבעלים.

מיגרציות: `supabase/migrations/`. בדיקות: `supabase/tests/rls.test.sql`.

## טבלאות

| טבלה | תיאור | קשרים עיקריים |
| --- | --- | --- |
| `profiles` | פרופיל המשתמש (שם מלא). נוצר אוטומטית בטריגר | 1:1 עם `auth.users` |
| `user_settings` | שפה, אזור זמן, מרווחי מעקב (ברירת מחדל 3/5/7), העדפות התראה, העדפות AI (`ai_enabled`, `ai_model_tier`: quality/economy) | 1:1 עם `auth.users` |
| `companies` | חברות. שם ייחודי למשתמש (ללא תלות באותיות גדולות/קטנות) | 1:N משרות, 1:N אנשי קשר |
| `contacts` | אנשי קשר. `company_id` אופציונלי (SET NULL במחיקת חברה) | N:M משרות דרך `job_contacts` |
| `jobs` | משרות ומועמדויות. `company_id` חובה (RESTRICT — אי אפשר למחוק חברה עם משרות) | |
| `job_contacts` | שיוך אנשי קשר למשרה | |
| `cv_versions` | גרסאות קורות חיים (קובץ ב-Storage, שפה, תגיות, ברירת מחדל אחת לכל היותר) | |
| `job_cv_snapshots` | **עותק קבוע** של הקובץ שנשלח למשרה. אין עדכון; מחיקת הגרסה המקורית → `cv_version_id = NULL` | N:1 משרה |
| `status_history` | היסטוריית סטטוסים (קודם, חדש, זמן, הערה). נכתבת רק בטריגר, ואינה ניתנת לשינוי | N:1 משרה |
| `interviews` | ראיונות (סוג, מועד, מראיין, קישור, הכנה, משוב, נקודות לשיפור, צעדים הבאים) | N:1 משרה |
| `interview_questions` | שאלות ותשובות לראיון | N:1 ראיון |
| `interview_documents` | מסמכי הכנה לראיון (Storage) | N:1 ראיון |
| `tasks` | משימות כלליות או משויכות למשרה | |
| `reminders` | תזכורות: `follow_up` (מעקב), `interview`, `task`, `custom` | |
| `notifications` | התראות באפליקציה ובמייל. `dedupe_key` ייחודי למשתמש מונע כפילויות | |
| `audit_logs` | יומן פעולות חשובות (ללא תוכן אישי), לקריאה ולהוספה בלבד | |

## טיפוסי Enum

- `job_status`: saved, applied, waiting_response, application_received, initial_contact, phone_interview, technical_interview, additional_interview, home_assignment, final_interview, waiting_decision, offer, rejected, withdrawn, closed
- `work_arrangement`: onsite, hybrid, remote
- `cv_language`: he, en
- `reminder_type`: follow_up, interview, task, custom
- `reminder_status`: pending, done, dismissed, cancelled
- `email_status`: pending, sent, skipped, failed

## טריגרים ופונקציות

| שם | תפקיד |
| --- | --- |
| `handle_new_user` | יצירת `profiles` ו-`user_settings` למשתמש חדש |
| `set_updated_at` | עדכון `updated_at` |
| `jobs_before_write` | עדכון `status_changed_at`, וקביעת `applied_at` אוטומטית במעבר מ-saved |
| `jobs_record_status` | רישום כל שינוי סטטוס ב-`status_history` (SECURITY DEFINER) |
| `change_job_status(job, status, note)` | שינוי סטטוס אטומי עם הערה (SECURITY INVOKER → RLS חל) |
| `prevent_snapshot_update`, `reject_update` | חסימת שינויים בטבלאות קבועות |
| `owns_company/job/interview/contact/cv` | בדיקת בעלות על רשומות הורה במדיניות RLS |

## אינדקסים עיקריים

`jobs(user_id, status)`, `jobs(user_id, updated_at desc)`, `jobs(user_id, applied_at)`, `jobs(user_id, url_normalized)` לזיהוי כפילויות, `reminders(user_id, status, due_at)`, `notifications(user_id, created_at desc)`, אינדקס חלקי על התראות שלא נקראו, ואינדקס על כל מפתח זר.

## אחסון (Storage)

| דלי | תוכן | עדכון |
| --- | --- | --- |
| `cvs` | גרסאות קורות חיים | מותר |
| `cv-snapshots` | עותקים קבועים שנשלחו למשרות | **אסור** (אין מדיניות UPDATE) |
| `interview-docs` | מסמכי הכנה | מותר |

כל הדליים פרטיים ומוגבלים ל-10MB ולסוגי MIME מותרים. נתיב כל קובץ מתחיל ב-`<user_id>/`, והמדיניות מאפשרת גישה רק לתיקייה של המשתמש. ההורדה נעשית ב-Signed URL קצר-מועד (120 שניות).

## הגדרות

- **"תגובה" מהמעסיק** = מעבר לאחד הסטטוסים initial_contact, שלבי ראיון, home_assignment, waiting_decision, offer או rejected. הסטטוס `application_received` הוא אישור אוטומטי ולא נחשב תגובה.
- **"מועמדות"** = משרה עם `applied_at`.
