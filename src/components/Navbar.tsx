import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ChevronDown, LayoutGrid, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useContact } from "@/components/contact/ContactContext";
import AuroraFlair from "./AuroraFlair";

// ─── Data ────────────────────────────────────────────────────────────────────

const navItems = [{ name: "About", link: "/about" }];

const servicesItems = [
  { name: "Short-Form Video Editing", link: "#phone-section" },
  { name: "Long-Form Video Editing", link: "#portfolio" },
  { name: "Social Media Management", link: "#our-impact" },
];

const homeSections = [
  { name: "Our Score", link: "#score" },
  { name: "Reviews", link: "#Marqee-Tag" },
];

// TODO: replace these link values with the actual section IDs on the About page
const aboutSections = [
  { name: "Achievements", link: "#acheive" },
  { name: "Founders", link: "#founders" },
];

// ─── NavDropdown ──────────────────────────────────────────────────────────────

type DropdownItem = { name: string; link: string };

interface NavDropdownProps {
  /** The label shown in the trigger button */
  label: string;
  items: DropdownItem[];
  /** Controlled open state */
  isOpen: boolean;
  /** Called by the parent to register the trigger button ref for underline tracking */
  buttonRef?: (el: HTMLButtonElement | null) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onToggle?: () => void;
  /** Width class for the panel, e.g. "w-44" */
  panelWidth?: string;
  /** Optional click handler per item (overrides default href navigation) */
  onItemClick?: (item: DropdownItem) => void;
}

function NavDropdown({
  label,
  items,
  isOpen,
  buttonRef,
  onOpen,
  onClose,
  onToggle,
  panelWidth = "w-44",
  onItemClick,
}: NavDropdownProps) {
  const openedByHoverRef = useRef(false);
  const lastPointerTypeRef = useRef<string>("");
  const highlightRef = useRef<HTMLDivElement>(null);
  const isPillVisibleRef = useRef(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const { contextSafe } = useGSAP();

  const highlightItem = contextSafe((idx: number, el: HTMLAnchorElement | null) => {
    setHoveredIdx(idx);
    const pill = highlightRef.current;
    if (!pill || !el) return;

    if (!isPillVisibleRef.current) {
      isPillVisibleRef.current = true;
      gsap.set(pill, { y: el.offsetTop, height: el.offsetHeight });
      gsap.to(pill, { opacity: 1, duration: 0.18, ease: "power2.out", overwrite: "auto" });
    } else {
      gsap.to(pill, {
        y: el.offsetTop,
        height: el.offsetHeight,
        opacity: 1,
        duration: 0.25,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
  });

  const clearHighlight = contextSafe(() => {
    setHoveredIdx(null);
    isPillVisibleRef.current = false;
    if (!highlightRef.current) return;
    gsap.to(highlightRef.current, { opacity: 0, duration: 0.18, ease: "power2.out", overwrite: "auto" });
  });

  useEffect(() => {
    if (!isOpen) clearHighlight();
  }, [isOpen]);

  return (
    <div
      className="relative"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        openedByHoverRef.current = true;
        onOpen?.();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        openedByHoverRef.current = false;
        onClose?.();
      }}
    >
      <button
        type="button"
        ref={buttonRef}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onPointerDown={(e) => {
          lastPointerTypeRef.current = e.pointerType;
        }}
        onClick={() => {
          const pointerType = lastPointerTypeRef.current;
          lastPointerTypeRef.current = "";

          // On desktop mouse, hover already opens the menu; avoid closing it on click
          if (pointerType === "mouse" && isOpen && openedByHoverRef.current) {
            return;
          }

          openedByHoverRef.current = false;
          onToggle?.();
        }}
        className="flex cursor-pointer items-center gap-1 px-4 py-2 select-none"
      >
        <p>{label}</p>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-300", isOpen && "rotate-180")} />
      </button>

      {/* Invisible bridge so moving to the panel doesn't close the dropdown */}
      <div className={cn("absolute left-0 top-full h-3 w-full", !isOpen && "pointer-events-none")} />

      <div
        role="menu"
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") clearHighlight();
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            clearHighlight();
          }
        }}
        className={cn(
          "absolute left-0 top-full mt-3 z-50 p-1 rounded-2xl border-black/10 border bg-white",
          "whitespace-nowrap transition-[opacity,transform] duration-150 ease-out",
          isOpen ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-[0.97] pointer-events-none",
          panelWidth,
        )}
      >
        <div
          ref={highlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1 right-1 top-0 rounded-xl bg-black opacity-0"
        />

        {items.map((item, idx) => (
          <a
            key={item.name}
            role="menuitem"
            href={item.link}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") highlightItem(idx, e.currentTarget);
            }}
            onFocus={(e) => highlightItem(idx, e.currentTarget)}
            onClick={(e) => {
              if (onItemClick) {
                e.preventDefault();
                onItemClick(item);
              }
              openedByHoverRef.current = false;
              onClose?.();
            }}
            className={cn(
              "relative z-10 block cursor-pointer rounded-xl font-light px-3.5 py-2.5 text-[13px] transition-colors duration-200",
              hoveredIdx === idx ? "text-white" : "text-neutral-900",
            )}
          >
            {item.name}
          </a>
        ))}
      </div>
    </div>
  );
}

// ─── NavbarTop ────────────────────────────────────────────────────────────────

export function NavbarTop() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<"services" | "explore" | null>(null);
  const location = useLocation();
  const { openContact } = useContact();

  const linksRowRef = useRef<HTMLDivElement>(null);
  const underlineRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<Record<string, HTMLElement | null>>({});

  const { contextSafe } = useGSAP();

  // Close mobile menu and dropdowns on route change
  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Mobile menu animation
  useGSAP(() => {
    if (!mobileMenuRef.current) return;
    const items = mobileMenuRef.current.querySelectorAll("[data-mobile-item]");
    gsap.killTweensOf(mobileMenuRef.current);
    gsap.killTweensOf(items);

    if (mobileOpen) {
      mobileMenuRef.current.style.visibility = "visible";
      mobileMenuRef.current.style.pointerEvents = "all";
      gsap.fromTo(
        mobileMenuRef.current,
        { opacity: 0, y: -16 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power3.out", overwrite: "auto" },
      );
      gsap.fromTo(
        items,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.05, delay: 0.1, ease: "power2.out", overwrite: "auto" },
      );
    } else {
      gsap.to(mobileMenuRef.current, {
        opacity: 0,
        y: -16,
        duration: 0.25,
        ease: "power2.in",
        overwrite: "auto",
        onComplete: () => {
          if (mobileMenuRef.current) {
            mobileMenuRef.current.style.visibility = "hidden";
            mobileMenuRef.current.style.pointerEvents = "none";
          }
        },
      });
    }
  }, [mobileOpen]);

  // Hover underline — measured with getBoundingClientRect so it's independent of any
  // nested "relative" wrappers (this was the source of the mispositioning before)
  const moveUnderlineTo = contextSafe((key: string) => {
    const el = linkRefs.current[key];
    const row = linksRowRef.current;
    if (!el || !row || !underlineRef.current) return;
    const elRect = el.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    gsap.to(underlineRef.current, {
      opacity: 1,
      width: elRect.width,
      x: elRect.left - rowRect.left,
      duration: 0.4,
      ease: "back.out",
      overwrite: "auto",
    });
  });

  const hideUnderline = contextSafe(() => {
    if (!underlineRef.current) return;
    gsap.to(underlineRef.current, { opacity: 0, duration: 0.2, ease: "power2.inOut", overwrite: "auto" });
  });

  // Close touch/click-opened dropdown when tapping outside or pressing Escape
  useEffect(() => {
    if (!openDropdown) return;

    const handlePointerDownOutside = (e: PointerEvent) => {
      if (linksRowRef.current && !linksRowRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
        hideUnderline();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenDropdown(null);
        hideUnderline();
      }
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openDropdown]);

  const currentSections = location.pathname === "/about" ? aboutSections : homeSections;

  const scrollToSection = (link: string) => {
    document.querySelector(link)?.scrollIntoView({
      behavior: "smooth",
      block: link === "#our-impact" ? "center" : "start",
    });
  };

  const toggleDropdown = (key: "services" | "explore") => {
    const next = openDropdown === key ? null : key;
    setOpenDropdown(next);
    if (next) moveUnderlineTo(key);
    else hideUnderline();
  };

  const dropdownProps = (key: "services" | "explore") => ({
    isOpen: openDropdown === key,
    buttonRef: (el: HTMLButtonElement | null) => {
      linkRefs.current[key] = el;
    },
    onOpen: () => {
      setOpenDropdown(key);
      moveUnderlineTo(key);
    },
    onClose: () => {
      setOpenDropdown((prev) => (prev === key ? null : prev));
    },
    onToggle: () => toggleDropdown(key),
    onItemClick: (item: DropdownItem) => {
      scrollToSection(item.link);
      hideUnderline();
    },
  });

  const isHome = location.pathname === "/";

  return (
    <div className="fixed inset-x-0 top-6 z-50 flex w-full justify-center px-4">
      {/* Desktop */}
      <div
        className={cn(
          "hidden w-full max-w-5xl items-center backdrop justify-between rounded-full px-4 py-3.5 sm:flex border border-white",
          "duration-700 ease-out",
        )}
      >
        <Link
          to="/"
          className="relative z-20 font-bold flex text-2xl shrink-0 items-center px-2 rounded-full"
          onClick={(e) => {
            e.preventDefault();
            window.location.href = "/";
          }}
        >
          <p className="the">The X</p>
          <p className="xpro">Pro</p>
        </Link>

        <div
          ref={linksRowRef}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            // Mouse truly left the entire nav links area (including dropdown panel)
            hideUnderline();
          }}
          className="relative flex items-center gap-1 text-[13px] font-medium tracking-wide"
        >
          <div
            ref={underlineRef}
            className="pointer-events-none absolute bottom-1 top-1/2 -translate-y-1/2 h-10 rounded-full bg-white opacity-0 -z-10"
          />

          {/* Services dropdown — home route only */}
          {isHome && <NavDropdown label="Services" items={servicesItems} panelWidth="w-60" {...dropdownProps("services")} />}

          {/* Explore dropdown */}
          <NavDropdown label="Explore" items={currentSections} panelWidth="w-36" {...dropdownProps("explore")} />
          {isHome && (
            <NavLink
              ref={(el) => {
                linkRefs.current["portfolio"] = el;
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") moveUnderlineTo("portfolio");
              }}
              to="#"
              onClick={() => {
                setOpenDropdown(null);
                scrollToSection("#portfolio");
              }}
              viewTransition
              className="px-4 py-2"
            >
              <p>Portfolio</p>
            </NavLink>
          )}

          {navItems.map((item) => (
            <NavLink
              key={item.link}
              ref={(el) => {
                linkRefs.current[item.link] = el;
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") moveUnderlineTo(item.link);
              }}
              onClick={() => setOpenDropdown(null)}
              to={item.link}
              viewTransition
              className="px-4 py-2"
            >
              <p>{item.name}</p>
            </NavLink>
          ))}
        </div>
        <AuroraFlair
          className={cn(
            "relative shrink-0 cursor-pointer bg-white border-white border overflow-hidden rounded-full px-6 py-2.5 text-[13px] font-semibold transition-colors duration-700",
          )}
        >
          <h1 onClick={openContact} className="relative z-10 rounded-full">
            Book call
          </h1>
        </AuroraFlair>
      </div>

      {/* Mobile */}
      <div className="mx-auto w-full max-w-full sm:hidden">
        <div
          className={cn(
            "flex items-center justify-between rounded-full px-3 py-2 transition-[background-color,border-color] duration-700 backdrop border border-white/40",
          )}
        >
          <Link
            to="/"
            className="relative z-20 text-xl font-bold flex shrink-0 items-center px-4 py-2 rounded-full"
            onClick={(e) => {
              e.preventDefault();
              window.location.href = "/";
            }}
          >
            <p className="the">The X</p>
            <p className="xpro">Pro</p>
          </Link>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className={cn("rounded-full border p-2.5 transition-colors border-white/40", scrolled ? " text-neutral-900" : " text-white")}
          >
            {mobileOpen ? <X size={18} /> : <LayoutGrid size={18} />}
          </button>
        </div>

        {/* Mobile menu — starts hidden and non-interactive; GSAP controls visibility on open/close */}
        <div
          ref={mobileMenuRef}
          className="fixed inset-x-4 top-24 z-50 rounded-2xl bg-white/95 backdrop-blur-2xl opacity-0 overflow-hidden"
          style={{ visibility: "hidden", pointerEvents: "none" }}
        >
          <div className="p-5 flex flex-col gap-5">

            {/* ── Pages ─────────────────────────────────────── */}
            <div data-mobile-item>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
                Pages
              </p>
              <div className="flex flex-wrap gap-x-1 gap-y-1">
                <NavLink
                  to="/"
                  viewTransition
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-neutral-200 px-3 py-1 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
                >
                  Home
                </NavLink>
                {navItems.map((item) => (
                  <NavLink
                    key={item.link}
                    to={item.link}
                    viewTransition
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full border border-neutral-200 px-3 py-1 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
                  >
                    {item.name}
                  </NavLink>
                ))}
                {isHome && (
                  <button
                    onClick={() => { scrollToSection("#portfolio"); setMobileOpen(false); }}
                    className="rounded-full border border-neutral-200 px-3 py-1 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
                  >
                    Portfolio
                  </button>
                )}
              </div>
            </div>

            {/* ── Services (home only) ───────────────────────── */}
            {isHome && (
              <div data-mobile-item>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
                  Services
                </p>
                <div className="flex flex-wrap gap-x-1 gap-y-1">
                  {servicesItems.map((s) => (
                    <button
                      key={s.link}
                      onClick={() => { scrollToSection(s.link); setMobileOpen(false); }}
                      className="rounded-full border border-neutral-200 px-3 py-1 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Explore ───────────────────────────────────── */}
            <div data-mobile-item>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
                Explore
              </p>
              <div className="flex flex-wrap gap-x-1 gap-y-1">
                {currentSections.map((s) => (
                  <button
                    key={s.link}
                    onClick={() => { scrollToSection(s.link); setMobileOpen(false); }}
                    className="rounded-full border border-neutral-200 px-3 py-1 text-[13px] font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>

            {/* ── CTA ───────────────────────────────────────── */}
            <button
              data-mobile-item
              onClick={() => { setMobileOpen(false); openContact(); }}
              className="w-full rounded-full bg-neutral-900 px-6 py-3 text-[13px] font-semibold text-white transition-opacity hover:opacity-80"
            >
              Book call
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}
