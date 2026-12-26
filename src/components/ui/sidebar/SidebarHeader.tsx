"use client";

import { sidebar } from "@/configs/translate/config";
import { useLanguage } from "@/libs/funcs/useLanguage";

export function SidebarHeader() {
  const lang = useLanguage();

  return (
    <div className="flex items-center gap-4">
      <div className="bg-[var(--button-color)] w-12 h-12 rounded-full"></div>
      <h1 className="text-2xl font-bold">{sidebar[lang]?.title}</h1>
    </div>
  );
}
