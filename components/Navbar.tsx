"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { currentUser, weather } from "@/lib/mockData";
import { useStore } from "@/lib/store";

const avatarClasses =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mustard font-serif text-lg leading-none text-ink";

const linkText = "text-[13px] font-medium tracking-[0.12em] uppercase";

const links = [
  { href: "/wardrobe", label: "Wardrobe" },
  { href: "/stylist", label: "Stylist" },
  { href: "/fitting-room", label: "Fitting Room" },
  { href: "/saved", label: "Saved" },
];

// Lookbook header: uppercase nav on the left, serif logo in the middle, weather and account
// on the right, a 1px ink rule underneath. Below lg the nav folds into a menu button.
// landing: the home page shows "Sign in" (into the demo closet) instead of the account.
export default function Navbar({ landing = false }: { landing?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { account } = useStore();

  const navLinks = (vertical: boolean) =>
    links.map((link) => {
      const active = pathname.startsWith(link.href);
      return (
        <Link
          key={link.href}
          href={link.href}
          aria-current={active ? "page" : undefined}
          className={cx(
            linkText,
            "border-b-2 py-1 transition-colors",
            active ? "border-raspberry font-bold text-raspberry" : "border-transparent hover:text-raspberry",
            vertical && "self-start",
          )}
        >
          {link.label}
        </Link>
      );
    });

  const signInLink = (href: string) => (
    <Link
      href={href}
      aria-current={pathname.startsWith("/sign-in") ? "page" : undefined}
      className="text-[13px] font-bold tracking-[0.12em] uppercase underline-offset-4 hover:text-raspberry hover:underline"
    >
      Sign in
    </Link>
  );

  // No Supabase: the demo guest. Signed in: their initial, linking to the account page.
  const account_ = landing ? (
    // No auth on the landing page: Sign in goes to the demo closet, as before.
    signInLink("/wardrobe")
  ) : account.status === "off" ? (
    <div role="img" aria-label={`Signed in as ${currentUser.name}`} className={avatarClasses}>
      {currentUser.initial}
    </div>
  ) : account.email ? (
    <Link href="/sign-in" aria-label={`Signed in as ${account.email}. Account`} className={avatarClasses}>
      {account.email[0].toUpperCase()}
    </Link>
  ) : (
    signInLink("/sign-in")
  );

  return (
    <header className="mx-auto max-w-[1280px] px-5 sm:px-12">
      <div className="flex items-center gap-4 border-b border-ink py-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6 lg:py-[22px]">
        <nav aria-label="Main" className="hidden flex-wrap gap-x-[26px] gap-y-1 lg:flex">
          {navLinks(false)}
        </nav>

        <Logo href="/" className="mr-auto lg:mr-0" />

        <div className="flex items-center justify-end gap-4">
          {!landing && (
            <span
              className="hidden text-[13px] tracking-[0.08em] text-muted uppercase sm:inline"
              aria-label={`${weather.tempF}°F and ${weather.summary} in ${weather.city}`}
            >
              {weather.tempF}°F · {weather.city}
            </span>
          )}
          {account_}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid h-10 w-10 place-items-center rounded-full border-[1.5px] border-ink lg:hidden"
          >
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          onClick={() => setOpen(false)}
          className="flex flex-col gap-3 border-b border-ink py-4 lg:hidden"
        >
          {navLinks(true)}
        </nav>
      )}
    </header>
  );
}
