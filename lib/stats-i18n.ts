export type StatsLocale = "en" | "bn" | "ar" | "hi" | "es";

export type StatsText = {
  tip: string;
  review: string;
  title: string;
  placeholder: string;
  submit: string;
  close: string;
  none: string;
  pickStar: string;
  loginFirst: string;
  thanks: string;
  failed: string;
  network: string;
};

const T: Record<StatsLocale, StatsText> = {
  en: {
    tip: "Visitors / Installs / Average rating",
    review: "Review",
    title: "Ratings & Reviews",
    placeholder: "Write your feedback (optional)",
    submit: "Submit",
    close: "Close",
    none: "No reviews yet.",
    pickStar: "Please choose a star rating (1-5) first.",
    loginFirst: "Please log in to leave a review.",
    thanks: "Thank you! Your review has been saved.",
    failed: "Could not save. Please try again shortly.",
    network: "Network problem. Please check your internet.",
  },
  bn: {
    tip: "ভিজিটর / ইনস্টল / গড় রেটিং",
    review: "রিভিউ",
    title: "রেটিং ও রিভিউ",
    placeholder: "আপনার মতামত লিখুন (ঐচ্ছিক)",
    submit: "জমা দিন",
    close: "বন্ধ করুন",
    none: "এখনো কোনো রিভিউ নেই।",
    pickStar: "আগে তারকা (১–৫) বেছে নিন।",
    loginFirst: "রিভিউ দিতে আগে লগইন করুন।",
    thanks: "ধন্যবাদ! আপনার রিভিউ সংরক্ষণ হয়েছে।",
    failed: "সংরক্ষণ করা যায়নি। একটু পরে আবার চেষ্টা করুন।",
    network: "নেটওয়ার্ক সমস্যা। ইন্টারনেট পরীক্ষা করুন।",
  },
  ar: {
    tip: "الزوار / التثبيتات / متوسط التقييم",
    review: "المراجعات",
    title: "التقييمات والمراجعات",
    placeholder: "اكتب رأيك (اختياري)",
    submit: "إرسال",
    close: "إغلاق",
    none: "لا توجد مراجعات بعد.",
    pickStar: "يرجى اختيار عدد النجوم (1-5) أولاً.",
    loginFirst: "يرجى تسجيل الدخول لكتابة مراجعة.",
    thanks: "شكراً لك! تم حفظ مراجعتك.",
    failed: "تعذّر الحفظ. حاول مرة أخرى بعد قليل.",
    network: "مشكلة في الشبكة. تحقق من الإنترنت.",
  },
  hi: {
    tip: "विज़िटर / इंस्टॉल / औसत रेटिंग",
    review: "समीक्षा",
    title: "रेटिंग और समीक्षा",
    placeholder: "अपनी राय लिखें (वैकल्पिक)",
    submit: "जमा करें",
    close: "बंद करें",
    none: "अभी तक कोई समीक्षा नहीं है।",
    pickStar: "पहले स्टार रेटिंग (1-5) चुनें।",
    loginFirst: "समीक्षा देने के लिए पहले लॉग इन करें।",
    thanks: "धन्यवाद! आपकी समीक्षा सहेज ली गई है।",
    failed: "सहेजा नहीं जा सका। कृपया थोड़ी देर बाद पुनः प्रयास करें।",
    network: "नेटवर्क समस्या। कृपया इंटरनेट जांचें।",
  },
  es: {
    tip: "Visitantes / Instalaciones / Valoración media",
    review: "Reseñas",
    title: "Valoraciones y reseñas",
    placeholder: "Escribe tu opinión (opcional)",
    submit: "Enviar",
    close: "Cerrar",
    none: "Aún no hay reseñas.",
    pickStar: "Primero elige una valoración de 1 a 5 estrellas.",
    loginFirst: "Inicia sesión para dejar una reseña.",
    thanks: "¡Gracias! Tu reseña se ha guardado.",
    failed: "No se pudo guardar. Inténtalo de nuevo en un momento.",
    network: "Problema de red. Revisa tu conexión a internet.",
  },
};

export function normalizeStatsLocale(value?: string | null): StatsLocale {
  const code = (value ?? "en").slice(0, 2).toLowerCase();
  return code in T ? (code as StatsLocale) : "en";
}

export function statsText(value?: string | null): StatsText {
  return T[normalizeStatsLocale(value)];
}
