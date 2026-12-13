import type { Locale } from "./i18n";

/**
 * Long-form pages driven by live store settings (delivery ETA & WhatsApp availability).
 */

type Section = { h: string; p: string[] };
type Page = { title: string; intro: string; sections: Section[] };
export type ContentOpts = { eta?: string; hasWhatsapp?: boolean };

const cleanArEta = (eta: string) => eta.replace(/^من\s+/, "");

export function getFaq(locale: Locale, opts: ContentOpts = {}): { q: string; a: string }[] {
  const etaEn = opts.eta || "2 to 4 business days";
  const etaAr = cleanArEta(opts.eta || "2 إلى 4 أيام عمل");
  const waEn = opts.hasWhatsapp ? " or message us on WhatsApp" : " or reach us through the contact page";
  const waAr = opts.hasWhatsapp ? " أو راسلنا على واتساب" : " أو تواصل معنا عبر صفحة التواصل";

  if (locale === "ar") {
    return [
      { q: "كيف أدفع؟", a: "كل الطلبات بالدفع نقداً عند الاستلام. تدفع للمندوب عند وصول طلبك، ويمكنك فحص العلبة قبل الدفع." },
      { q: "كم يستغرق التوصيل؟", a: `تصل معظم الطلبات خلال ${etaAr}، والقاهرة والجيزة عادةً الأسرع. نتصل بك للتأكيد قبل الشحن.` },
      { q: "كم تكلفة الشحن؟", a: "تعتمد تكلفة الشحن على المحافظة، وتظهر في صفحة إتمام الطلب قبل التأكيد. الطلبات فوق حد الشحن المجاني تُشحن مجاناً." },
      { q: "هل عطوركم أصلية؟", a: "كل عطور لوميرا من تركيبنا، تُمزج وتُعبّأ بكميات صغيرة في مصر، وتُغلق الزجاجات قبل خروجها." },
      { q: "ما هو تركيز العطور؟", a: "عطور لوميرا بتركيز أو دو بارفان (Eau de Parfum)، مصممة لترافقك بثبات متوازن على البشرة والملابس." },
      { q: "هل يمكنني استرجاع العطر؟", a: "نعم، يمكن استرجاع الزجاجات المغلقة وغير المفتوحة خلال 14 يوماً. التفاصيل في صفحة الشحن والاسترجاع." },
      { q: "هل يمكنني تعديل أو إلغاء طلبي؟", a: `نعم، حتى يتم شحنه. أخبرنا عند مكالمة التأكيد${waAr} برقم الطلب.` },
      { q: "هل تقدمون هدايا أو طلبات للشركات؟", a: "كل زجاجة تأتي في علبتها التذكارية جاهزة للإهداء. للطلبات الكبيرة أو طلبات الشركات، استخدم نموذج التواصل واختر «الجملة والهدايا»." },
    ];
  }

  return [
    { q: "How do I pay?", a: "Every order is cash on delivery. You pay the courier in cash when your order arrives, and you can check the box before you pay." },
    { q: "How long does delivery take?", a: `Most orders arrive in ${etaEn}. Cairo and Giza are usually the fastest. We call you to confirm before we ship.` },
    { q: "How much is shipping?", a: "Shipping depends on your governorate and is shown at checkout before you place the order. Orders over the free-shipping amount ship free." },
    { q: "Are your perfumes original?", a: "Every Lumira scent is our own, blended and bottled in small batches in Egypt. Bottles are sealed before they leave us." },
    { q: "What concentration are your perfumes?", a: "Lumira scents are eau de parfum concentration, blended for a balanced wear on skin and clothes." },
    { q: "Can I return a perfume?", a: "Yes, unopened and sealed bottles can be returned within 14 days. See Shipping and returns for the details." },
    { q: "Can I change or cancel my order?", a: `Yes, until it ships. Reply to our confirmation call${waEn} with your order number.` },
    { q: "Do you do gifts or corporate orders?", a: "Every bottle comes in its keepsake tube, ready to give. For larger or corporate orders, use the contact form and choose Wholesale and gifting." },
  ];
}

export function getPage(slug: "shipping" | "privacy" | "terms", locale: Locale, opts: ContentOpts = {}): Page {
  const etaEn = opts.eta || "2 to 4 business days";
  const etaAr = cleanArEta(opts.eta || "2 إلى 4 أيام عمل");
  const returnContactEn = opts.hasWhatsapp ? "message us on WhatsApp or through the contact page" : "reach us through the contact page";
  const returnContactAr = opts.hasWhatsapp ? "راسلنا على واتساب أو من صفحة التواصل" : "راسلنا من صفحة التواصل";

  if (slug === "shipping") {
    return locale === "ar"
      ? {
          title: "الشحن والاسترجاع",
          intro: "نوصّل لكل محافظات مصر، ولا تدفع إلا عندما يصبح طلبك في يدك.",
          sections: [
            {
              h: "التوصيل",
              p: [
                "بعد تقديم الطلب نتصل بك لتأكيده قبل الشحن.",
                `تصل الطلبات المؤكدة عادةً خلال ${etaAr}. قد تستغرق المناطق البعيدة وقتاً أطول قليلاً.`,
                "تظهر تكلفة الشحن لمحافظتك في صفحة إتمام الطلب. الطلبات فوق حد الشحن المجاني تُشحن مجاناً.",
              ],
            },
            {
              h: "الدفع عند الاستلام",
              p: ["ادفع للمندوب نقداً، ويمكنك فحص العلبة الخارجية والختم قبل الدفع.", "إذا لاحظت أي مشكلة، لا تستلم الشحنة وراسلنا فوراً."],
            },
            {
              h: "الاسترجاع",
              p: [
                "يمكن استرجاع الزجاجات المغلقة وغير المفتوحة خلال 14 يوماً من الاستلام واسترداد ثمن المنتج كاملاً.",
                "لأسباب صحية لا يمكننا استرجاع الزجاجات المفتوحة، إلا إذا وصلت تالفة أو بها عيب.",
                `لبدء الاسترجاع، ${returnContactAr} برقم الطلب، ونحن نرتب الاستلام.`,
              ],
            },
            {
              h: "المنتجات التالفة أو الخاطئة",
              p: ["إذا وصلت الزجاجة مكسورة أو بها تسريب أو لم تكن ما طلبته، أخبرنا خلال 48 ساعة مع صورة وسنستبدلها مجاناً."],
            },
          ],
        }
      : {
          title: "Shipping and returns",
          intro: "We deliver to every governorate in Egypt, and you only pay when your order is in your hands.",
          sections: [
            {
              h: "Delivery",
              p: [
                "After you place an order we call you to confirm it before it ships.",
                `Confirmed orders usually arrive in ${etaEn}. Remote areas can take a little longer.`,
                "The shipping fee for your governorate is shown at checkout. Orders above the free-shipping amount ship free.",
              ],
            },
            {
              h: "Paying on delivery",
              p: ["Pay the courier in cash. You're welcome to check the outer box and the seal before you pay.", "If something looks wrong, don't accept the parcel and message us right away."],
            },
            {
              h: "Returns",
              p: [
                "Sealed, unopened bottles can be returned within 14 days of delivery for a full refund of the product price.",
                "For hygiene reasons we can't take back opened bottles, unless they arrived damaged or faulty.",
                `To start a return, ${returnContactEn} with your order number. We arrange the pickup.`,
              ],
            },
            {
              h: "Damaged or wrong items",
              p: ["If your bottle arrives broken, leaking or isn't what you ordered, tell us within 48 hours with a photo and we'll replace it at no cost."],
            },
          ],
        };
  }

  if (slug === "privacy") {
    return locale === "ar"
      ? {
          title: "سياسة الخصوصية",
          intro: "نجمع فقط ما نحتاجه لتوصيل طلبك والاهتمام بك.",
          sections: [
            { h: "ما نجمعه", p: ["اسمك ورقم موبايلك وعنوان التوصيل، وبريدك الإلكتروني إن أضفته. إذا أنشأت حساباً نحتفظ أيضاً بسجل طلباتك.", "لا نجمع بيانات بطاقات: كل الطلبات بالدفع نقداً عند الاستلام."] },
            { h: "كيف نستخدمه", p: ["لتأكيد طلباتك وتوصيلها ومتابعتها، وللرد عليك عند تواصلك معنا.", "نشارك اسمك ورقمك وعنوانك فقط مع شركة الشحن التي توصّل طلبك."] },
            { h: "على جهازك", p: ["تُحفظ حقيبتك ومفضلتك ولغتك ومظهر الموقع في متصفحك لتجدها في زيارتك القادمة. تسجيل الدخول يستخدم ملف تعريف آمناً."] },
            { h: "اختياراتك", p: ["يمكنك أن تطلب الاطلاع على بياناتك أو تصحيحها أو حذفها في أي وقت من صفحة التواصل."] },
          ],
        }
      : {
          title: "Privacy policy",
          intro: "We collect only what we need to deliver your order and look after you.",
          sections: [
            { h: "What we collect", p: ["Your name, mobile number, delivery address and, if you give it, your email. If you create an account we also keep your order history.", "We don't collect card details: every order is paid in cash on delivery."] },
            { h: "How we use it", p: ["To confirm, deliver and support your orders, and to reply when you contact us.", "We share your name, phone and address only with the courier delivering your order."] },
            { h: "On this device", p: ["Your bag, wishlist, language and theme are saved in your browser so they're still there next time. Signing in uses a secure cookie."] },
            { h: "Your choices", p: ["You can ask us to see, correct or delete your details at any time through the contact page."] },
          ],
        };
  }

  return locale === "ar"
    ? {
        title: "شروط البيع",
        intro: "باختصار: نبيع مباشرة، وتدفع عند الاستلام، ونصلح أي مشكلة إن حدثت.",
        sections: [
          { h: "الطلبات", p: ["يُعتبر الطلب مؤكداً بعد أن نتصل بك وتوافق على التفاصيل. قد نلغي الطلبات التي لا نستطيع تأكيدها أو توصيلها."] },
          { h: "الأسعار", p: ["الأسعار بالجنيه المصري وتشمل ضريبة القيمة المضافة حيثما تنطبق. يظهر المبلغ المطلوب عند الاستلام في صفحة إتمام الطلب وفي التأكيد."] },
          { h: "أكواد الخصم", p: ["لا يمكن استبدال الأكواد نقداً، ويُستخدم كود واحد فقط لكل طلب. لكل كود شروطه الخاصة."] },
          { h: "الاسترجاع", p: ["يخضع الاسترجاع لصفحة الشحن والاسترجاع ولقانون حماية المستهلك المصري."] },
        ],
      }
    : {
        title: "Terms of sale",
        intro: "The short version: we sell directly, you pay on delivery, and we'll make things right if something goes wrong.",
        sections: [
          { h: "Orders", p: ["An order is confirmed once we've called you and you've agreed the details. We may cancel an order we can't confirm or deliver."] },
          { h: "Prices", p: ["Prices are in Egyptian pounds and include VAT where it applies. The total you pay on delivery is shown at checkout and in your confirmation."] },
          { h: "Discount codes", p: ["Codes can't be exchanged for cash and only one code can be used per order. Each code may have its own conditions."] },
          { h: "Returns", p: ["Returns follow our Shipping and returns page and Egyptian consumer protection law."] },
        ],
      };
}
