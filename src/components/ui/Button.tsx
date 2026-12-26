import { ButtonProps } from "@/constants/interfaces";

export const Button = ({ title, onClick, className }: ButtonProps) => {
  return (
    <button
      className={`cursor-pointer rounded-xl p-2 text-[var(--button-text-color)] font-bold bg-[var(--button-color)] ${className}`}
      onClick={onClick}
    >
      {title}
    </button>
  );
};
