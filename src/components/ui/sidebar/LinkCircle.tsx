export const LinkCircle = ({ isCurrent }: { isCurrent: boolean }) => {
  return (
    <div
      className={`w-2 h-2 bg-[#D42525] rounded-2xl ${isCurrent ? "inline-block" : "hidden"}`}
    ></div>
  );
};
