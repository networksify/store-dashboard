export type Lang = "ar" | "en" | "tr";

export interface SidebarProps {
  title: string;
  overview: string;
  stock: string;
  sales: string;
  settings: string;
  employees: string;
  orders: string;
  account: string;
}
export interface SidebarLinks {
  title: string;
  href: string;
}
export interface ButtonProps {
  title: string;
  onClick: () => void;
  className?: string | null | undefined;
}
