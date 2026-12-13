export type ShippingSettings = {
  /** Fee in EGP per governorate code; governorates not listed use `default`. */
  rates: Record<string, number>;
  default: number;
  /** Orders at or above this subtotal ship free. 0 disables free shipping. */
  freeOver: number;
  /** Shown to customers, e.g. "2 to 4 business days". */
  etaEn: string;
  etaAr: string;
};

export type StoreSettings = {
  whatsapp: string;
  instagram: string;
  announcementEn: string;
  announcementAr: string;
};

export type AllSettings = { shipping: ShippingSettings; store: StoreSettings };

export const DEFAULT_SETTINGS: AllSettings = {
  shipping: {
    rates: { CAI: 60, GZ: 60, ALX: 75 },
    default: 90,
    freeOver: 3000,
    etaEn: "2 to 4 business days",
    etaAr: "من ٢ إلى ٤ أيام عمل",
  },
  store: {
    whatsapp: "",
    instagram: "https://www.instagram.com/",
    announcementEn: "Cash on delivery across Egypt · Free shipping over EGP 3,000",
    announcementAr: "الدفع عند الاستلام في كل محافظات مصر · شحن مجاني للطلبات فوق 3,000 جنيه",
  },
};
