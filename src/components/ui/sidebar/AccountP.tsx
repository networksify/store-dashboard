import { sidebar } from "@/configs/translate/config";
import { useLanguage } from "@/libs/funcs/useLanguage";

export const AccountP = () => {
  const lang = useLanguage();

  return (
    <div className="flex items-center gap-2">
      <div className="bg-[var(--button-color)] w-8 h-8 rounded-2xl"></div>
      <h1 className="text-2xl font-bold">{sidebar[lang]?.account}</h1>
    </div>
  );
};
