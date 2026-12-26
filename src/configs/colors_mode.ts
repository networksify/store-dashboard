import type { ThemeColors, ThemeMode } from "@/constants/interfaces";

// Dark Mode
export const dark_mode_colors: ThemeColors = {
  bg: "#111111",
  bg_secondary: "#1a1a1a",
  surface: "rgba(255, 255, 255, 0.04)",
  surface_hover: "rgba(255, 255, 255, 0.08)",
  button_color: "#D42525",
  button_text_color: "#ffffff",
  border_color: "#ffffff",
  text_focus_color: "#D42525",
  text_default_color: "#ffffff",
  text_muted_color: "rgba(255, 255, 255, 0.65)",
  text_hove_color: "#D42525",
  transparent: "transparent",
  glass_bg: "rgba(17, 17, 17, 0.55)",
  glass_border: "rgba(255, 255, 255, 0.14)",
  glass_shadow: "rgba(0, 0, 0, 0.35)",
  overlay: "rgba(0, 0, 0, 0.6)",
};

// Light Mode
export const light_mode_colors: ThemeColors = {
  bg: "#f7f5f5",
  bg_secondary: "#ffffff",
  surface: "rgba(212, 37, 37, 0.04)",
  surface_hover: "rgba(212, 37, 37, 0.08)",
  button_color: "#D42525",
  button_text_color: "#ffffff",
  border_color: "#D42525",
  text_focus_color: "#D42525",
  text_default_color: "#1f1f1f",
  text_muted_color: "rgba(31, 31, 31, 0.65)",
  text_hove_color: "#D42525",
  transparent: "transparent",
  glass_bg: "rgba(255, 255, 255, 0.65)",
  glass_border: "rgba(212, 37, 37, 0.22)",
  glass_shadow: "rgba(212, 37, 37, 0.12)",
  overlay: "rgba(212, 37, 37, 0.18)",
};

export const theme_colors: Record<ThemeMode, ThemeColors> = {
  dark: dark_mode_colors,
  light: light_mode_colors,
};

const toCssVariableName = (key: string) => `--${key.replace(/_/g, "-")}`;

export const colorsToCssVariables = (colors: ThemeColors) =>
  Object.entries(colors)
    .map(([key, value]) => `${toCssVariableName(key)}: ${value};`)
    .join("\n");

export const themeStyles = `
:root {
${colorsToCssVariables(dark_mode_colors)}
}

:root[data-theme="light"] {
${colorsToCssVariables(light_mode_colors)}
}
`;
