import type { LinkCircleProps } from "@/constants/interfaces";

export const LinkCircle = ({ isCurrent }: LinkCircleProps) => {
  return (
    <div
      className={`w-2 h-2 bg-[var(--text-focus-color)] rounded-2xl ${isCurrent ? "inline-block" : "hidden"}`}
    ></div>
  );
};
