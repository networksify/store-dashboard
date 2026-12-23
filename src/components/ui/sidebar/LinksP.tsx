import { SidebarLinks, SidebarProps } from "@/constants/interfaces";
import Link from "next/link";

export const LinksP = (links: []) => {
  return (
    <nav>
      {links.map((item: SidebarLinks, index) => (
        <Link href={item.href} title={item.title} key={index} />
      ))}
    </nav>
  );
};
