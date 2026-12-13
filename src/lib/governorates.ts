export const GOVERNORATES = [
  { code: "CAI", en: "Cairo", ar: "القاهرة" },
  { code: "GZ", en: "Giza", ar: "الجيزة" },
  { code: "ALX", en: "Alexandria", ar: "الإسكندرية" },
  { code: "QAL", en: "Qalyubia", ar: "القليوبية" },
  { code: "SHR", en: "Sharqia", ar: "الشرقية" },
  { code: "DK", en: "Dakahlia", ar: "الدقهلية" },
  { code: "GH", en: "Gharbia", ar: "الغربية" },
  { code: "MNF", en: "Monufia", ar: "المنوفية" },
  { code: "BH", en: "Beheira", ar: "البحيرة" },
  { code: "KFS", en: "Kafr El Sheikh", ar: "كفر الشيخ" },
  { code: "DT", en: "Damietta", ar: "دمياط" },
  { code: "PTS", en: "Port Said", ar: "بورسعيد" },
  { code: "IS", en: "Ismailia", ar: "الإسماعيلية" },
  { code: "SUZ", en: "Suez", ar: "السويس" },
  { code: "FYM", en: "Faiyum", ar: "الفيوم" },
  { code: "BNS", en: "Beni Suef", ar: "بني سويف" },
  { code: "MN", en: "Minya", ar: "المنيا" },
  { code: "AST", en: "Asyut", ar: "أسيوط" },
  { code: "SHG", en: "Sohag", ar: "سوهاج" },
  { code: "KN", en: "Qena", ar: "قنا" },
  { code: "LX", en: "Luxor", ar: "الأقصر" },
  { code: "ASN", en: "Aswan", ar: "أسوان" },
  { code: "BA", en: "Red Sea", ar: "البحر الأحمر" },
  { code: "WAD", en: "New Valley", ar: "الوادي الجديد" },
  { code: "MT", en: "Matrouh", ar: "مطروح" },
  { code: "SIN", en: "North Sinai", ar: "شمال سيناء" },
  { code: "JS", en: "South Sinai", ar: "جنوب سيناء" },
] as const;

export type GovernorateCode = (typeof GOVERNORATES)[number]["code"];

export const governorateName = (code: string, locale: "en" | "ar") =>
  GOVERNORATES.find((g) => g.code === code)?.[locale] ?? code;
