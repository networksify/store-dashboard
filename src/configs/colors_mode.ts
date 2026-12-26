import type { ThemeColors, ThemeMode } from "@/constants/interfaces";

// Dark Mode — warm charcoal with crimson accents
export const dark_mode_colors: ThemeColors = {
  bg: "#120E0E",
  bg_secondary: "#171212",
  surface: "#1C1616",
  surface_hover: "#261D1D",
  button_color: "#DC2626",
  button_text_color: "#FFFFFF",
  border_color: "#3A2727",
  text_focus_color: "#F87171",
  text_default_color: "#F5EFEE",
  text_muted_color: "rgba(245, 239, 238, 0.62)",
  text_hove_color: "#F87171",
  transparent: "transparent",
  glass_bg: "rgba(23, 18, 18, 0.78)",
  glass_border: "rgba(243, 213, 210, 0.12)",
  glass_shadow: "rgba(0, 0, 0, 0.45)",
  overlay: "rgba(0, 0, 0, 0.65)",
};

// Light Mode — warm off-white/blush with crimson accents
export const light_mode_colors: ThemeColors = {
  bg: "#FAF6F5",
  bg_secondary: "#FDF7F6",
  surface: "#FFFFFF",
  surface_hover: "#FDF0EF",
  button_color: "#DC2626",
  button_text_color: "#FFFFFF",
  border_color: "#F3D5D2",
  text_focus_color: "#DC2626",
  text_default_color: "#1F2937",
  text_muted_color: "#6B7280",
  text_hove_color: "#B91C1C",
  transparent: "transparent",
  glass_bg: "rgba(255, 255, 255, 0.82)",
  glass_border: "#F3D5D2",
  glass_shadow: "rgba(220, 38, 38, 0.08)",
  overlay: "rgba(31, 41, 55, 0.35)",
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
${colorsToCssVariables(light_mode_colors)}
}

:root.dark,
:root[data-theme="dark"] {
${colorsToCssVariables(dark_mode_colors)}
}

:root[data-theme="light"] {
${colorsToCssVariables(light_mode_colors)}
}
`;
