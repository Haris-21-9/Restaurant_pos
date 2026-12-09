/**
 * Bilingual Support: English <-> Urdu (اردو) Internationalization System
 * Ensures text & paragraphs align RTL in Urdu while keeping numeric values,
 * prices, currencies, IDs, and phone numbers strictly LTR and intact.
 */

import { useState, useEffect } from "react";

export type Language = "en" | "ur";

export const urduTranslations: Record<string, string> = {
  // Navigation & Shell
  OVERVIEW: "عمومی جائزہ",
  ANALYTICS: "تجزیات اور رپورٹس",
  MANAGEMENT: "انتظام و انصرام",
  BILLING: "بلنگ اور رسیدیں",
  SYSTEM: "سسٹم اور ترتیبات",
  Dashboard: "ڈیش بورڈ",
  "POS Terminal": "پی او ایس ٹرمینل",
  Orders: "آرڈرز کی فہرست",
  "Total Revenue": "کل آمدنی",
  "P&L (Profit & Loss)": "نفع و نقصان (P&L)",
  "Product Management": "پروڈکٹ مینجمنٹ",
  "Product Listing": "مصنوعات کی فہرست",
  "Add / Edit Product": "پروڈکٹ شامل / تبدیل کریں",
  "Employee Management": "ملازمین کا انتظام",
  "Inventory Management": "انوینٹری مینجمنٹ",
  "Categories & Stock": "کیٹیگریز اور اسٹاک",
  "Supplier Management": "سپلائر مینجمنٹ",
  Invoices: "رسیدیں اور انوائسز",
  "Invoice Details": "رسید کی تفصیلات",
  Settings: "ترتیبات (سیٹنگز)",
  Notifications: "اطلاعات (نوٹیفیکیشنز)",
  "Admin Profile": "ایڈمن پروفائل",
  "Offers & Promos": "آفرز اور پروموشنز",
  "Todo Tasks": "ٹوڈو ٹاسکس (کام)",
  "UI Components": "یو آئی اجزاء",
  Authentication: "توثیق و تصدیق",
  Tasks: "ٹاسکس",

  // Topbar & Profile
  Admin: "ایڈمن",
  "Business Admin": "ایڈمن",
  "ID: #ADM-001": "شناخت: #ADM-001",
  Profile: "پروفائل",
  Logout: "لاگ آؤٹ",
  "Confirm Logout": "لاگ آؤٹ کی تصدیق",
  Cancel: "منسوخ کریں",
  Quit: "سیشن ختم کریں (Quit)",
  "Logout Dialog Title": "سسٹم سے لاگ آؤٹ کریں؟",
  "Logout Dialog Description":
    "کیا آپ واقعی اپنا ایڈمنسٹریٹو سیشن ختم کرنا چاہتے ہیں؟ آپ کا موجودہ سیشن بند کر دیا جائے گا اور لاگ ان اسکرین پر بھیج دیا جائے گا۔",
  "Search anything...": "تلاش کریں (کھانے، آرڈرز، کسٹمرز)...",
  "Search...": "تلاش کریں...",
  "Switch to Light Mode": "لائٹ موڈ آن کریں",
  "Switch to Dark Mode": "ڈارک موڈ آن کریں",
  "Go Back": "پیچھے جائیں",
  Live: "لائیو",
  "Super Admin": "سپر ایڈمن",
  "Admin Administrator": "ایڈمن ایڈمنسٹریٹر",
  "You have been logged out successfully.": "آپ کا سیشن کامیابی سے ختم کر دیا گیا ہے۔",

  // Dashboard Stats & Cards
  "Revenue Summary": "آمدنی کا خلاصہ",
  "Live earnings vs expenses analytics": "براہ راست آمدنی اور اخراجات کا تجزیہ",
  "Daily Delivery Heatmap": "روزانہ ڈلیوری ہیٹ میپ",
  "Orders Overview": "آرڈرز کا عمومی جائزہ",
  "Delivered Status": "ڈلیوری کی صورتحال",
  "Recent transactions & order receipts": "حالیہ ٹرانزیکشنز اور آرڈر رسیدیں",
  "Special Chef Menu": "شیف کا خاص مینو",
  "Daily Trending Menu": "روزانہ مقبول ترین مینو",
  "Sold Products": "فروخت شدہ اشیاء",
  Reports: "رپورٹس",
  Critical: "نازک صورتحال",
  "No Critical": "معمول کے مطابق",
  Income: "آمدنی",
  Expense: "اخراجات",
  Date: "تاریخ",
  "Payment Via": "ادائیگی کا ذریعہ",
  "Amount (PKR)": "رقم (PKR)",
  "VIEW MENU →": "مینو دیکھیں ←",
  "View Details ↗": "تفصیلات دیکھیں ↗",
  "Show More": "مزید دیکھیں",
  "Show Less": "کم دکھائیں",
  Options: "اقسام",
  orders: "آرڈرز",
  Daily: "روزانہ",
  Weekly: "ہفتہ وار",
  Monthly: "ماہانہ",
  Yearly: "سالانہ",

  // POS Terminal & Food Cards
  "Healthy Food is the key to your good mood":
    "صحت بخش اور لذیذ کھانا آپ کی بہترین صحت کی ضمانت ہے",
  "Explore Our Best Menu": "ہمارا لذیذ اور معیاری مینو ملاحظہ کریں",
  "Spacial Discount Today": "آج کی خصوصی رعائت",
  "Order Summary": "آرڈر کا خلاصہ",
  "Total Items": "کل اشیاء",
  "Payment Method": "ادائیگی کا طریقہ",
  Cash: "نقد ادائیگی",
  Card: "کریڈٹ / ڈیبٹ کارڈ",
  UPI: "آن لائن ٹرانسفر",
  "Place Order": "آرڈر درج کریں",
  Subtotal: "سب ٹوٹل",
  "Tax (5%)": "ٹیکس (5%)",
  Total: "کل رقم",
  "Your order is empty": "آپ کا آرڈر خالی ہے",
  "New Order": "نیا آرڈر درج کریں",
  "Demo order created": "ڈیمو آرڈر کامیابی سے درج ہو گیا",
  Add: "شامل کریں",
  "View Details": "تفصیلات دیکھیں",
  "Search our menu...": "مینو میں تلاش کریں...",

  // Todo Kanban Page
  "Recently Assigned": "حال ہی میں تفویض کردہ",
  "In Progress": "زیر تکمیل (جاری)",
  Upcoming: "آنے والے اہم کام",
  "Add Task": "نیا ٹاسک شامل کریں",
  "Task Name": "کام کا عنوان",
  Status: "صورتحال / حیثیت",
  Priority: "ترجیح کی سطح",
  Urgent: "انتہائی ضروری",
  High: "اہم",
  Low: "عام",
  "Task completed": "ٹاسک کامیابی سے مکمل ہو گیا",
  "Kickoff Meeting": "افتتاحی میٹنگ",
  "Draft the new contract document for sales team": "سیلز ٹیم کے لیے نئے معاہدے کا مسودہ تیار کریں",
  "Client Proposal": "کلائنٹ کی تجویز",
  "Draft and finalize the proposal for the new client.":
    "نئے کلائنٹ کے لیے تجویز کا مسودہ تیار اور حتمی شکل دیں۔",
  "Marketing Campaign": "مارکیٹنگ مہم",
  "Plan launch the upcoming marketing campaign.": "آنے والی مارکیٹنگ مہم کا منصوبہ بنائیں۔",
  "Client Presentation": "کلائنٹ پریزنٹیشن",
  "Prepare and deliver a presentation for the client.":
    "کلائنٹ کے لیے پریزنٹیشن تیار کریں اور پیش کریں۔",
  "Report Analysis": "رپورٹ کا تجزیہ",
  "Analyze the latest sales reports and generate.":
    "تازہ ترین سیلز رپورٹس کا تجزیہ کریں اور تیار کریں۔",
  "Design Review": "ڈیزائن کا جائزہ",
  "Review and approve the latest design drafts.":
    "تازہ ترین ڈیزائن کے خاکوں کا جائزہ لیں اور منظوری دیں۔",
  "Project Planning": "منصوبہ بندی",
  "Outline the next steps for the ongoing project.": "جاری منصوبے کے اگلے مراحل کا خاکہ تیار کریں۔",
  "Email Responses": "ای میلز کے جوابات",
  "Respond to all pending emails and inquiries.":
    "تمام زیر التواء ای میلز اور پوچھ گچھ کے جواب دیں۔",
  "Morning Stand-up": "صبح کی اسٹینڈ اپ میٹنگ",
  "Host the daily stand-up meeting with the team.":
    "ٹیم کے ساتھ روزانہ کی اسٹینڈ اپ میٹنگ کا انعقاد کریں۔",
  "Client Follow-up": "کلائنٹ سے رابطہ",
  "Send follow-up emails to potential clients.": "ممکنہ کلائنٹس کو فالو اپ ای میلز بھیجیں۔",
  "Content Creation": "مواد کی تخلیق",
  "Write and edit content for the company blog.": "کمپنی بلاگ کے لیے مواد لکھیں اور ایڈٹ کریں۔",
  "Software Update": "سافٹ ویئر اپ ڈیٹ",
  "Install and test the latest software updates.":
    "تازہ ترین سافٹ ویئر اپ ڈیٹس انسٹال اور ٹیسٹ کریں۔",

  // Tables Headers & Common Table Words
  "Order No.": "آرڈر نمبر",
  Customer: "گاہک",
  "Items Name": "اشیاء کے نام",
  Quantity: "مقدار",
  "Price Per Item": "فی آئٹم قیمت",
  "Total Price": "کل قیمت",
  "Order Date & Time": "آرڈر کی تاریخ اور وقت",
  "Delivery Status": "ڈلیوری کی صورتحال",
  "INVOICE & TOKEN": "انوائس اور ٹوکن نمبر",
  "CUSTOMER / GUEST": "گاہک / کسٹمر",
  "DATE & TIME": "تاریخ اور وقت",
  "POS TERMINAL": "پی او ایس ٹرمینل",
  "ITEMS ORDERED": "آرڈر کردہ آئٹمز",
  "SUBTOTAL & TAX": "سب ٹوٹل اور ٹیکس",
  "GRAND TOTAL": "کل ادا شدہ رقم",
  "STATUS & TENDER": "ادائیگی کی حیثیت",
  ACTIONS: "اقدامات",
  Action: "کارروائی",
  "Company Name": "کمپنی کا نام",
  "Contact Person": "رابطہ کار شخص",
  Phone: "فون نمبر",
  Email: "ای میل ایڈریس",
  Address: "پتہ اور مقام",
  "TR Number": "ٹی آر رجسٹریشن نمبر",
  Name: "نام",
  "Designated Position": "مقررہ عہدہ",
  Months: "عرصہ (مہینے)",
  "Least Price (Assigned)": "کم از کم مختص رقم",
  "Total Invoices": "کل رسیدیں",
  "Products Sold": "فروخت شدہ اشیاء",
  Photo: "تصویر",
  "Product Name": "پروڈکٹ کا نام",
  Ingredients: "اجزاء کی تفصیل",
  Price: "قیمت",
  Rating: "ریٹنگ",
  Cuisine: "کھانے کی قسم",
  "Cuisine Type": "کھانے کی قسم",
  "Food Type": "کھانے کا طریقہ",
  "Stock Health": "اسٹاک کی حالت",
  "Typical Ingredients": "نمایاں اجزاء",
  "Price Range": "قیمت کا دائرہ",
  "Categories ID": "کیٹیگری کوڈ",
  "Categories Photo": "کیٹیگری تصویر",
  "Categories Name": "کیٹیگری کا نام",
  "Category Name": "کیٹیگری کا نام",
  "Category ID": "کیٹیگری کوڈ",
  "Offer Name": "آفر کا نام",
  "Validity Period": "میعاد کا دورانیہ",
  "Discount Percentage": "رعائتی فیصد",
  Conditions: "شرائط و ضوابط",
  "Expiry Date": "میعاد ختم ہونے کی تاریخ",
  "Invoice ID": "انوائس کوڈ",
  "Created Date": "بنانے کی تاریخ",
  "Due Date": "آخری تاریخ",
  Amount: "رقم",
  "Payment Status": "ادائیگی کی حالت",
  Via: "ذریعہ",
  "Rider ID": "رائیڈر کوڈ",
  "Rider Name": "رائیڈر کا نام",
  "Vehicle Type": "سواری کی قسم",
  "Delivery Area": "ڈلیوری کا علاقہ",
  "Shift Time": "شفٹ کا وقت",
  Ratings: "ریٹنگز",
  Export: "ایکسپورٹ",
  "Add New": "نیا شامل کریں",
  "All Status": "تمام اسٹیٹس",
  "No records found": "کوئی ریکارڈ نہیں ملا",

  // Status badges
  Active: "فعال",
  Inactive: "غیر فعال",
  Delivered: "پہنچا دیا گیا",
  "Out Of Delivery": "راستے میں ہے",
  "Ready To Pick": "تیار ہے",
  Progress: "جاری ہے",
  Cancelled: "منسوخ شدہ",
  Paid: "ادا شدہ",
  Unpaid: "غیر ادا شدہ",
  Overdue: "میعاد ختم",
  Success: "کامیاب",
  Pending: "زیر التواء",
  Failed: "ناکام",
  Available: "دستیاب",
  "On Delivery": "ڈلیوری پر",
  "On Break": "وقفے پر",
  "On Leave": "چھٹی پر",

  // Profile Page
  "Super Admin · POS Restaurant Administration": "سپر ایڈمن · پی او ایس ریسٹورنٹ انتظامیہ",
  "Orders Managed": "منظم کردہ آرڈرز",
  Customers: "گاہک (کسٹمرز)",
  "Menu Items": "مینو اشیاء",
  Transactions: "کل لین دین",
  "Personal Info": "ذاتی و انتظامی معلومات",
  "Full Name": "مکمل نام",
  Role: "عہدہ اور اختیارات",
  "Email Address": "ای میل ایڈریس",
  "Phone Number": "رابطہ نمبر",
  Department: "شعبہ اور ذمہ داری",
  Permissions: "مکمل ماسٹر اختیارات",
  "Account Status": "اکاؤنٹ کی حیثیت (فعال)",
  "Recent Admin Activity": "حالیہ ایڈمن سرگرمیاں",
  "System backup verified successfully.": "سسٹم کا بیک اپ کامیابی سے تصدیق کر لیا گیا۔",
  "Updated price tier for Italian Burata Pizza.":
    "اطالوی براتا پیزا کے لیے قیمت کی سطح اپ ڈیٹ کی گئی۔",
  "Reviewed daily sales summary (PKR 150,000+).": "روزانہ کی فروخت کا خلاصہ چیک کیا گیا۔",
  "Approved discount campaign for Weekend Brunch.":
    "ویک اینڈ برنچ کے لیے ڈسکاؤنٹ مہم منظور کی گئی۔",
  "Added new rider James Vanhorne.": "نئے رائیڈر جیمز وان ہورن کا اندراج مکمل کیا گیا۔",

  // Live Chat
  "Live Chat": "لائیو چیٹ سپورٹ",
  "Type a message...": "پیغام لکھیں...",
  Send: "بھیجیں",
  Chat: "چیٹ",

  // Footer & Miscellaneous
  "© POS System. All rights reserved.": "© پی او ایس سسٹم۔ تمام جملہ حقوق محفوظ ہیں۔",
  "Designed for Restaurant Administration":
    "ریسٹورنٹ مینجمنٹ اور پوائنٹ آف سیل کے لیے ڈیزائن کیا گیا",
};

/**
 * Detects if a text string is purely a number, code, currency, percentage, rating, or phone
 */
export function isNumericOrCode(str?: string | null): boolean {
  if (!str) return false;
  const trimmed = String(str).trim();
  if (/^([$€£¥₹]|PKR\s?)?[\d,.]+(\s?k|\s?%)?$/i.test(trimmed)) return true;
  if (/^#?[A-Z0-9_-]+$/i.test(trimmed) && /\d/.test(trimmed)) return true;
  if (/^\+?[\d\s-]{6,}$/.test(trimmed)) return true;
  if (/^\d+(\.\d+)?\/\d+$/.test(trimmed)) return true;
  if (/^\d+$/.test(trimmed)) return true;
  return false;
}

/**
 * Returns current language stored in localStorage or default 'en'
 */
export function getSavedLanguage(): Language {
  if (typeof window === "undefined") return "en";
  const saved = localStorage.getItem("restaurant-pos-language");
  return saved === "ur" ? "ur" : "en";
}

/**
 * Apply language to DOM and dispatch event
 */
export function applyLanguage(lang: Language) {
  if (typeof window === "undefined") return;
  localStorage.setItem("restaurant-pos-language", lang);

  const root = document.documentElement;
  const body = document.body;

  if (lang === "ur") {
    root.setAttribute("lang", "ur");
    root.setAttribute("dir", "rtl");
    root.classList.add("lang-ur");
    root.classList.remove("lang-en");
    body.classList.add("lang-ur");
    body.classList.remove("lang-en");
  } else {
    root.setAttribute("lang", "en");
    root.setAttribute("dir", "ltr");
    root.classList.add("lang-en");
    root.classList.remove("lang-ur");
    body.classList.add("lang-en");
    body.classList.remove("lang-ur");
  }

  window.dispatchEvent(new CustomEvent("website-language-change", { detail: { language: lang } }));
}

/**
 * Translation helper function
 */
export function t(text: string, currentLang?: Language): string {
  const activeLang = currentLang || (typeof window !== "undefined" ? getSavedLanguage() : "en");
  if (activeLang !== "ur") return text;
  return urduTranslations[text] || text;
}

/**
 * React hook for using and toggling language
 */
export function useLanguage() {
  const [language, setLanguageState] = useState<Language>(getSavedLanguage);

  useEffect(() => {
    applyLanguage(language);
  }, [language]);

  useEffect(() => {
    const handleLangChange = (e: any) => {
      if (e.detail?.language) {
        setLanguageState(e.detail.language);
      }
    };

    window.addEventListener("website-language-change", handleLangChange);
    return () => {
      window.removeEventListener("website-language-change", handleLangChange);
    };
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    applyLanguage(lang);
  };

  const toggleLanguage = () => {
    const next: Language = language === "en" ? "ur" : "en";
    setLanguage(next);
  };

  return {
    language,
    isUrdu: language === "ur",
    setLanguage,
    toggleLanguage,
    t: (text: string) => t(text, language),
  };
}
