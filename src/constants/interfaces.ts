export type Lang = "ar" | "en" | "tr";
export type Theme = "dark" | "light";
export type ThemeMode = Theme;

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
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  ariaLabel?: string;
}

export interface LinkCircleProps {
  isCurrent: boolean;
}

export interface ThemeColors {
  bg: string;
  bg_secondary: string;
  surface: string;
  surface_hover: string;
  button_color: string;
  button_text_color: string;
  border_color: string;
  text_focus_color: string;
  text_default_color: string;
  text_muted_color: string;
  text_hove_color: string;
  transparent: string;
  glass_bg: string;
  glass_border: string;
  glass_shadow: string;
  overlay: string;
}
