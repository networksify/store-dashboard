"use client";

import { useEffect, useState } from "react";
import { sidebar } from "@/configs/translate/config";
import { getLanguage, type Lang } from "@/libs/funcs/languageDetection";

export function SidebarHeader() {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    setLang(getLanguage());
  }, []);

  return (
    <div className="flex items-center gap-4">
      <div className="bg-[#D42525] w-12 h-12 rounded-full"></div>
      <h1 className="text-2xl font-bold">{sidebar[lang]?.title}</h1>
    </div>
  );
}
