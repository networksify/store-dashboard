import type { TranslationKey } from "@/configs/translate/dictionary";

export interface RouteMeta {
  titleKey: TranslationKey;
  subtitleKey: TranslationKey;
}

/**
 * Route ↔ page metadata used by the dashboard header.
 * `/` is the overview route.
 */
export const routeMeta: Record<string, RouteMeta> = {
  "/": {
    titleKey: "nav.overview",
    subtitleKey: "header.subtitle.overview",
  },
  "/stock": {
    titleKey: "nav.stock",
    subtitleKey: "header.subtitle.stock",
  },
  "/sales": {
    titleKey: "nav.sales",
    subtitleKey: "header.subtitle.sales",
  },
  "/orders": {
    titleKey: "nav.orders",
    subtitleKey: "header.subtitle.orders",
  },
  "/employees": {
    titleKey: "nav.employees",
    subtitleKey: "header.subtitle.employees",
  },
  "/settings": {
    titleKey: "nav.settings",
    subtitleKey: "header.subtitle.settings",
  },
};

export function getRouteMeta(pathname: string): RouteMeta {
  return routeMeta[pathname] ?? routeMeta["/"];
}
