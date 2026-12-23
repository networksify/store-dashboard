import { sidebar } from "@/configs/translate/config";
import { Lang } from "@/constants/interfaces";
import { getLanguage } from "@/libs/funcs/languageDetection";
import { useEffect, useState } from "react";

export const AccountP = () => {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    setLang(getLanguage());
  }, []);
  return (
    <div className="flex items-center gap-2">
      <div className="bg-[#D42525] w-8 h-8 rounded-2xl"></div>
      <h1 className="text-2xl font-bold">{sidebar[lang]?.account}</h1>
    </div>
  );
};
