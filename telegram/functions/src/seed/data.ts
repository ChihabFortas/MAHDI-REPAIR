/**
 * Sample data, copied from the Mini App (hosting/app/index.html).
 * The Mini App's "all" chip (الكل / Tout) is built in and is not stored.
 * Prices are retail prices in DA. Replace them with real prices from the admin panel.
 */
import type { Category, Product, Brand, RepairIssue } from "../lib/firestore";

export const CATEGORIES: Record<string, Category> = {
  screens:   { icon: "📱", ar: "شاشات",        fr: "Écrans",      order: 1, active: true },
  batteries: { icon: "🔋", ar: "بطاريات",      fr: "Batteries",   order: 2, active: true },
  chargers:  { icon: "🔌", ar: "شواحن وكوابل", fr: "Chargeurs",   order: 3, active: true },
  audio:     { icon: "🎧", ar: "سماعات",       fr: "Audio",       order: 4, active: true },
  gaming:    { icon: "🎮", ar: "ألعاب",        fr: "Gaming",      order: 5, active: true },
  acc:       { icon: "🛡️", ar: "إكسسوارات",    fr: "Accessoires", order: 6, active: true },
};

type P = Omit<Product, "createdAt" | "updatedAt" | "active" | "featured"> & { featured?: boolean };
const p = (cat: string, icon: string, ar: string, fr: string, price: number, stock: number, featured = false): P =>
  ({ cat, icon, ar, fr, price, stock, featured });

export const PRODUCTS: Record<string, P> = {
  p1:  p("screens",   "📱", "شاشة Infinix Hot 40",   "Écran Infinix Hot 40",       6500, 5, true),
  p2:  p("screens",   "📱", "شاشة itel A70",         "Écran itel A70",             4200, 3),
  p3:  p("screens",   "📱", "شاشة realme C55",       "Écran realme C55",           7000, 0),
  p4:  p("batteries", "🔋", "بطارية Infinix BL-49",  "Batterie Infinix BL-49",     2200, 8, true),
  p5:  p("batteries", "🔋", "بطارية realme BLP-911", "Batterie realme BLP-911",    2600, 4),
  p6:  p("chargers",  "🔌", "شاحن سريع 33W Type-C",  "Chargeur rapide 33W Type-C", 1800, 12, true),
  p7:  p("chargers",  "🔌", "كابل Type-C 1m",        "Câble Type-C 1m",            500, 30),
  p8:  p("audio",     "🎧", "سماعات بلوتوث TWS",     "Écouteurs Bluetooth TWS",    2500, 6, true),
  p9:  p("gaming",    "🎮", "يد PS4 أصلية",          "Manette PS4 originale",      6500, 2, true),
  p10: p("gaming",    "🎮", "جويستيك PS5 (قطعة)",    "Joystick PS5 (pièce)",       1200, 10),
  p11: p("acc",       "🛡️", "زجاج حماية 9D",         "Verre trempé 9D",            400, 50, true),
  p12: p("acc",       "🛡️", "غلاف سيليكون",          "Coque silicone",             600, 25),
};

/** Estimate = issue.base × brand.factor. "official" = authorized service center (✅). */
export const BRANDS: Record<string, Brand> = {
  Infinix: { label: "Infinix", factor: 1,    official: true,  order: 1 },
  itel:    { label: "itel",    factor: 0.85, official: true,  order: 2 },
  realme:  { label: "realme",  factor: 1.1,  official: true,  order: 3 },
  Samsung: { label: "Samsung", factor: 1.4,  official: false, order: 4 },
  Xiaomi:  { label: "Xiaomi",  factor: 1.15, official: false, order: 5 },
  Oppo:    { label: "Oppo",    factor: 1.15, official: false, order: 6 },
  iPhone:  { label: "iPhone",  factor: 2,    official: false, order: 7 },
  tablet:  { label: "Tablet",  labelAr: "لوحة (Tablet)", labelFr: "Tablette",    factor: 1.3, official: false, order: 8 },
  laptop:  { label: "Laptop",  labelAr: "لابتوب",        labelFr: "PC portable", factor: 1.6, official: false, order: 9 },
  console: { label: "Console", labelAr: "جهاز ألعاب",    labelFr: "Console",     factor: 1.5, official: false, order: 10 },
  drone:   { label: "Drone",   labelAr: "درون",          labelFr: "Drone",       factor: 2,   official: false, order: 11 },
};

export const REPAIR_ISSUES: Record<string, RepairIssue> = {
  screen:   { base: 5000, ar: "تبديل الشاشة",         fr: "Remplacement écran",     order: 1 },
  battery:  { base: 2500, ar: "تبديل البطارية",       fr: "Batterie",               order: 2 },
  charge:   { base: 1500, ar: "منفذ الشحن",           fr: "Connecteur de charge",   order: 3 },
  camera:   { base: 3000, ar: "الكاميرا",             fr: "Caméra",                 order: 4 },
  software: { base: 1500, ar: "سوفتوير / فلاش / FRP", fr: "Logiciel / Flash / FRP", order: 5 },
  water:    { base: 3000, ar: "سقوط في الماء",        fr: "Oxydation (eau)",        order: 6 },
  board:    { base: 6000, ar: "عطل في اللوحة الأم",   fr: "Carte mère",             order: 7 },
  other:    { base: 0,    ar: "مشكلة أخرى",           fr: "Autre problème",         order: 8 },
};
