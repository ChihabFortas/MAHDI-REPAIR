/**
 * Firestore access and collection names for the Telegram shop.
 *
 * The Telegram shop lives in the SAME Firebase project as the Mahdi Repair app,
 * but in its own collections (prefix "tg") so it never touches the app's
 * `products`, `orders`, `customers` or `counters`.
 * Staff are the app's existing `users/{uid}` documents (role, active, optional tgId).
 */
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";

if (!getApps().length) initializeApp();

export const db = getFirestore();
export { FieldValue, Timestamp };

/** Every collection used by the Telegram shop. Change names here only. */
export const COL = {
  categories: "tgCategories",
  products: "tgProducts",
  brands: "tgBrands",
  repairIssues: "tgRepairIssues",
  repairPrices: "tgRepairPrices",
  customers: "tgCustomers",
  carts: "tgCarts",
  orders: "tgOrders",
  quotes: "tgQuotes",
  posts: "tgPosts",
  counters: "tgCounters",
  /** shared with the shop app: users/{uid} { email, name, role, active, tgId? } */
  staff: "users",
} as const;

/* ---------- document shapes (see the brief, section 6) ---------- */

export interface Category { ar: string; fr: string; icon: string; order: number; active: boolean }

export interface Product {
  ar: string; fr: string; descAr?: string; descFr?: string;
  cat: string; price: number; oldPrice?: number; stock: number;
  photoUrl?: string; icon: string; active: boolean; featured: boolean;
  createdAt?: Timestamp; updatedAt?: Timestamp;
}

export interface Brand { label: string; labelAr?: string; labelFr?: string; factor: number; official: boolean; order: number }

export interface RepairIssue { ar: string; fr: string; base: number; order: number }

export interface RepairPrice { brand: string; model: string; issue: string; price: number; durationMin: number }

export type OrderStatus = "new" | "confirmed" | "ready" | "delivered" | "cancelled";

/**
 * Staff roles of the shop app and what they may do in the Telegram shop.
 * App roles: admin, manager, reception, sales, technician, inventory, tablet.
 */
export const TG_ROLE: Record<string, "admin" | "sales" | "inventory" | "technician" | undefined> = {
  admin: "admin",
  manager: "admin",
  sales: "sales",
  reception: "sales",
  inventory: "inventory",
  technician: "technician",
};
