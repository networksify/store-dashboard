import { ButtonProps } from "@/constants/interfaces";

export const Button = ({ title, onClick, className }: ButtonProps) => {
  return (
    <button
      className={`cursor-pointer rounded-xl p-2 text-white font-bold bg-[#D42525] ${className}`}
      onClick={onClick}
    >
      {title}
    </button>
  );
};
