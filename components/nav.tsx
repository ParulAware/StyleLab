"use client";
import { CalendarDays, Compass, FolderHeart, Heart, House, Shirt, Sparkles, UserRound, WandSparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { InstallButton } from "./install";
import { useStore } from "./store";
import { BlobImage } from "./ui";

const LINKS = [
  { href: "/", label: "Home", Icon: House, tab: true },
  { href: "/explore", label: "Explore", Icon: Compass },
  { href: "/closet", label: "My closet", Icon: Shirt, tab: true },
  { href: "/try-on", label: "Try on", Icon: WandSparkles, tab: true, star: true },
  { href: "/looks", label: "My looks", Icon: Heart, tab: true },
  { href: "/planner", label: "Planner", Icon: CalendarDays },
  { href: "/collections", label: "Collections", Icon: FolderHeart },
  { href: "/stylist", label: "Stylist", Icon: Sparkles },
  { href: "/profile", label: "Profile", Icon: UserRound, tab: true },
];

export function Nav() {
  const path = usePathname();
  const { profile } = useStore();
  return (
    <aside className="side">
      <Link href="/" className="logo">StyleLab</Link>
      <nav aria-label="Main">
        {LINKS.map(({ href, label, Icon, tab, star }) => (
          <Link key={href} href={href} data-tab={Boolean(tab)} data-star={Boolean(star)}
            aria-current={(href === "/" ? path === "/" : path.startsWith(href)) ? "page" : undefined}>
            {href === "/profile" && profile.avatar ? <span className="nav-avatar"><BlobImage blob={profile.avatar} alt="" /></span> : <Icon size={20} strokeWidth={1.6} aria-hidden />}
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <InstallButton className="get-app" />
    </aside>
  );
}
