import Link, { usePathname } from "@/lib/routing";

import {
  Home,
  Compass,
  BookOpen,
  UserRound,
} from "lucide-react";

const items = [
  {
    name: "Home",
    href: "/home",
    icon: Home,
  },
  {
    name: "Discover",
    href: "/matching",
    icon: Compass,
  },
  {
    name: "Library",
    href: "/library",
    icon: BookOpen,
  },
  {
    name: "Profile",
    href: "/onboarding",
    icon: UserRound,
  },
];

const shown =
  /^\/(home|ask|library|onboarding|thread|matching|notifications)(\/|$)/;

export default function BottomNav() {
  const pathname = usePathname();

  if (!shown.test(pathname)) return null;

  return (
    <>
      <div className="h-20" />

      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-(--border) bg-(--background) pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex h-[66px] max-w-[780px] items-center justify-around">

          {items.map(({ name, href, icon: Icon }) => {
            const active =
              pathname === href ||
              pathname.startsWith(href + "/");

            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-w-16 flex-col items-center gap-1.5 text-[11px] transition-colors ${
                  active
                    ? "font-bold text-(--foreground)"
                    : "font-medium text-(--muted)"
                }`}
              >
                <Icon
                  size={22}
                  strokeWidth={active ? 2.4 : 1.7}
                />

                {name}
              </Link>
            );
          })}

        </div>
      </nav>
    </>
  );
}