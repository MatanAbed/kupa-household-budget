<div align="center">

# 🏡 הקופה שלנו · Household Budget

**אפליקציית ווב לניהול תקציב ביתי משותף לזוגות — בעברית, מקומית לגמרי, בלי שרת.**

*A local-first, Hebrew (RTL) budgeting web app for couples sharing one household budget.*

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?logo=tailwindcss&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-3-22B5BF)
![Local first](https://img.shields.io/badge/data-100%25_local-10B981)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

<img src="docs/screenshots/dashboard.png" alt="לוח התוצאות" width="900" />

</div>

---

## ✨ על הפרויקט

"הקופה שלנו" נבנתה עבור זוג שעבר לדירה שכורה בישראל ומנהל את כל ההכנסות וההוצאות בקופה אחת משותפת.
המטרה: תמונה מדויקת של משק הבית — **כמה הרווחנו או הפסדנו החודש**, לאן הולך הכסף, ומה צפוי בחודשים הקרובים — בממשק צבעוני ונעים בסגנון אפליקציות פינטק.

- 🔒 **פרטיות מלאה:** אין שרת, אין חשבון ואין שליחת נתונים. הכל נשמר בדפדפן (`localStorage`), עם גיבוי ושחזור לקובץ JSON.
- 🇮🇱 **מותאם לישראל:** עברית ו-RTL, שקלים, פורמטים של כאל / מקס / ישראכרט ותנועות עו"ש, עסקאות בתשלומים, חשבונות דו-חודשיים (חשמל, מים, ארנונה).
- 📦 **קובץ יחיד:** אפשר לבנות את כל האפליקציה לקובץ HTML אחד שנפתח בלחיצה כפולה — גם בלי אינטרנט.

## 📸 צילומי מסך

| לוח תוצאות (מצב לילה) | גרפים ומגמות |
|:---:|:---:|
| <img src="docs/screenshots/dashboard-dark.png" width="440" /> | <img src="docs/screenshots/charts.png" width="440" /> |
| **תחזית תזרים** | **העלאת תלושים ופירוטים** |
| <img src="docs/screenshots/forecast.png" width="440" /> | <img src="docs/screenshots/upload.png" width="440" /> |

<p align="center"><b>מובייל</b><br/><img src="docs/screenshots/mobile.png" width="260" /></p>

## 🚀 פיצ'רים

### 📊 לוח תוצאות
- מאזן חודשי או שנתי (ינואר–דצמבר) עם אחוז שינוי לעומת התקופה הקודמת וניסוח אנושי מעודד
- מתג **"מאזן שוטף בלבד" / "כולל חד-פעמיות"** — כדי שהוצאות מעבר הדירה לא יעוותו את התמונה
- מד אחוז חיסכון מול יעד, רצף חודשי רווח, ותובנות אוטומטיות (למשל: *"חשבון החשמל גבוה ב-37% מהממוצע שלכם"*)
- צ'ק-ליסט "סגירת חודש" שמסמן את עצמו אוטומטית כשמזוהה תשלום מתאים

### 📈 גרפים אינטראקטיביים
רווח והפסד דו-כיווני עם חיסכון מצטבר · הכנסות מול הוצאות · דונאט שמסנן את טבלת העסקאות בלחיצה · תקציב מתוכנן מול בפועל · מגמות לפי קטגוריה (מוערם / קווי)

### 📤 ייבוא חכם
- **תלושי משכורת:** חילוץ "נטו לתשלום" מ-PDF, ו-**OCR בעברית** לתלוש סרוק או לצילום (רץ במחשב, בלי אינטרנט)
- **פירוטי אשראי ועו"ש:** Excel / CSV / הדבקת טבלה, זיהוי שורת כותרות ועמודות, **"תשלום 2 מתוך 6"**, הוראות קבע, ביט ופייבוקס
- מניעת כפילויות, סימון חיובי כרטיס בעו"ש כדי שלא ייספרו פעמיים, ו**כללי סיווג** ("כל עסקה עם 'שופרסל' ← סופר")

### 🧾 עסקאות
חיפוש וסינון מתקדם, עריכה בשורה, **פיצול עסקה בין קטגוריות**, הוספה מהירה מכל מקום (`N`), ייצוא CSV, ו**בדיקת חריגות**: חיובים כפולים, מנויים שלא נרשמו, עליית מחיר במנוי והוצאות חריגות.

### 🎯 תכנון
תקציב לכל קטגוריה (כולל "העתק מהחודש הקודם") · הוצאות קבועות חודשיות ודו-חודשיות שנוספות אוטומטית · מטרות חיסכון עם חישוב הסכום החודשי הנדרש · **סימולטור "מה אם?"**

### 🔮 תחזית ודוחות
- **תחזית תזרים** ל-3/6/12 חודשים: משכורות צפויות, קבועות, תשלומים שנותרו וצ'קים דחויים
- **דוח שנתי** להדפסה או שמירה כ-PDF, עם השוואה לשנה הקודמת

### 🏠 הדירה שלנו
פרטי חוזה, ספירה לאחור למועד מימוש האופציה, מוני כניסה, פרטי בעל הדירה ומעקב 12 צ'קים דחויים.

### 🎨 חוויית משתמש
מצב יום/לילה · מצב פרטיות שמטשטש סכומים · נעילה בקוד PIN · תפריט צד במחשב ותפריט תחתון במובייל · אנימציות וקונפטי כשמסיימים חודש ברווח.

## 🛠️ טכנולוגיות

| תחום | כלים |
|---|---|
| UI | React 18, Tailwind CSS v4, lucide-react, canvas-confetti |
| גרפים | Recharts |
| קבצים | SheetJS (xlsx), PapaParse, pdf.js, tesseract.js (מודל עברית ארוז מקומית) |
| בנייה | Vite, vite-plugin-singlefile |
| נתונים | localStorage + גיבוי JSON |

## 💻 הרצה מקומית

דרישות: [Node.js](https://nodejs.org) גרסה 20 ומעלה.

```bash
git clone https://github.com/MatanAbed/kupa-household-budget.git
cd kupa-household-budget
npm install
npm run dev
```

| פקודה | מה היא עושה |
|---|---|
| `npm run dev` | שרת פיתוח עם רענון אוטומטי |
| `npm run build` | בנייה סטטית לתיקייה `dist/` |
| `npm run build:single` | קובץ HTML יחיד ב-`dist-single/index.html` שנפתח בלחיצה כפולה |
| `npm run preview` | תצוגה של הבנייה |

## 🗂️ מבנה הפרויקט

```
src/
├── App.jsx            # מבנה, ניווט, נעילה וחלונות אישור
├── lib/               # לוגיקה טהורה
│   ├── store.jsx      # state ושמירה ב-localStorage
│   ├── calc.js        # חישובי מאזן, פריסה דו-חודשית, הוצאות קבועות, כללי סיווג
│   ├── parsers.js     # קריאת Excel/CSV/PDF, זיהוי עמודות, חילוץ נטו מתלוש
│   ├── ocr.js         # OCR עברי מקומי
│   ├── forecast.js    # תחזית תזרים
│   ├── anomalies.js   # כפילויות, מנויים, חריגות
│   ├── insights.js    # תובנות ללוח התוצאות
│   └── sample.js      # נתוני דוגמה דטרמיניסטיים (6 חודשים)
├── components/        # רכיבי UI, טבלת עסקאות, הוספה מהירה, מסך נעילה
└── pages/             # לוח תוצאות, גרפים, עסקאות, תחזית, דוח שנתי, העלאה, תכנון, דירה, הגדרות
```

## 🔐 פרטיות

- כל הנתונים נשמרים **רק בדפדפן שבו האפליקציה פתוחה**. שום דבר לא נשלח לשרת.
- קבצים שמעלים (תלושים, פירוטים) נקראים בתוך הדפדפן ולא יוצאים מהמחשב.
- **הריפו מכיל נתוני דוגמה פיקטיביים בלבד** — שמות, סכומים ופרטי דירה מומצאים.
- נעילת ה-PIN היא נעילת פרטיות; הנתונים ב-localStorage אינם מוצפנים.

## 📄 רישיון

MIT — ראו [LICENSE](LICENSE).

---

## 🇬🇧 English

**Our Household Budget** is a local-first budgeting app for couples who manage all income and expenses in one shared pot. The UI is fully Hebrew/RTL and tailored to Israeli finances (₪, Israeli bank and credit-card exports, installment payments, bimonthly utility bills).

**Highlights**
- Monthly / calendar-year P&L dashboard with a *recurring-only vs. including one-time* toggle, savings-rate gauge, profit streak and auto-generated insights
- Interactive Recharts visualizations: diverging P&L with cumulative savings, income vs. expenses, donut drill-down that filters the transaction table, budget vs. actual, stacked category trends
- Client-side import of Excel/CSV statements with header and column detection, installment parsing, duplicate prevention and keyword categorization rules
- Payslip net-pay extraction from PDF text, with **offline Hebrew OCR** (tesseract.js, bundled model) for scanned payslips
- Cash-flow forecast, printable annual report with year-over-year comparison, anomaly and subscription detection, what-if simulator, savings goals
- Dark mode, privacy blur, PIN lock, responsive layout, and a **single-file build** that runs straight from disk

**Run it**
```bash
npm install
npm run dev
```

**Privacy:** no backend. Data stays in the browser's `localStorage` and can be exported/imported as JSON. This repository contains fictional sample data only.
