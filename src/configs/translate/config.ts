import { Lang, SidebarProps } from "@/constants/interfaces";

export const sidebar: Record<Lang, SidebarProps> = {
  ar: {
    title: "ستور",
    overview: "نظره عامه",
    stock: "المخزن",
    sales: "المبيعات",
    settings: "الاعدادات",
    employees: "العاملين",
    orders: "الطلبات",
    account: "الحساب",
  },
  en: {
    title: "Store",
    overview: "Overview",
    stock: "Stock",
    sales: "Sales",
    settings: "Settings",
    employees: "Employees",
    orders: "Orders",
    account: "Account",
  },
  tr: {
    title: "Mağaza",
    overview: "Genel Bakış",
    stock: "Stok",
    sales: "Satışlar",
    settings: "Ayarlar",
    employees: "Çalışanlar",
    orders: "Siparişler",
    account: "Hesap",
  },
};
