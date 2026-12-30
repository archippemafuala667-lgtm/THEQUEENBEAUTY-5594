import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Search, ShoppingBag, Menu, X, Instagram, Facebook, MessageCircle, User, Store } from "lucide-react";
import { useCart } from "../hooks/use-cart";
import { useSocials } from "../queries/settings";
import { authClient } from "../lib/auth";

const NAV = [
  { label: "Accueil", path: "/" },
  { label: "Parfums", path: "/parfums" },
  { label: "Vêtements", path: "/vetements" },
  { label: "Maquillage", path: "/maquillage" },
  { label: "Bijoux", path: "/bijoux" },
  { label: "Pâtisseries", path: "/patisserie" },
  { label: "Vendeuses", path: "/vendeuses" },
  { label: "Contact", path: "/about" },
];

export function Header() {
  const [location] = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const cart = useCart();
  const { data: socials } = useSocials();
  const { data: session } = authClient.useSession();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      window.location.href = `/recherche?q=${encodeURIComponent(search.trim())}`;
    }
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? "bg-[var(--season-bg)]/90 backdrop-blur-md shadow-sm" : "bg-[var(--season-bg)]/60 backdrop-blur-sm"
      }`}
      style={{ borderBottom: "1px solid color-mix(in srgb, var(--season-primary) 25%, transparent)" }}
    >
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 h-16 md:h-20 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className="font-display text-2xl md:text-3xl tracking-wide" style={{ color: "var(--season-ink)" }}>
            The <span style={{ color: "var(--season-primary)" }}>Queen</span>
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-6 font-body text-sm">
          {NAV.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`relative pb-1 transition-colors hover:opacity-80 ${
                location === item.path ? "font-semibold" : ""
              }`}
              style={{
                color: "var(--season-ink)",
                borderBottom: location === item.path ? "2px solid var(--season-primary)" : "2px solid transparent",
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 md:gap-4">
          <div className="hidden md:flex items-center gap-3 text-[var(--season-ink)]">
            {socials?.instagram && (
              <a href={socials.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:opacity-70">
                <Instagram className="w-4 h-4" />
              </a>
            )}
            {socials?.facebook && (
              <a href={socials.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="hover:opacity-70">
                <Facebook className="w-4 h-4" />
              </a>
            )}
            {socials?.whatsapp && (
              <a href={socials.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="hover:opacity-70">
                <MessageCircle className="w-4 h-4" />
              </a>
            )}
          </div>

          <button aria-label="Rechercher" onClick={() => setSearchOpen((s) => !s)} className="text-[var(--season-ink)] hover:opacity-70">
            <Search className="w-5 h-5" />
          </button>

          {session ? (
            <Link to="/compte" className="hidden sm:flex items-center gap-1.5 text-[var(--season-ink)] hover:opacity-70" aria-label="Mon compte">
              <User className="w-5 h-5" />
            </Link>
          ) : (
            <Link
              to="/connexion"
              className="hidden sm:flex items-center gap-1.5 text-xs font-semibold rounded-full px-4 py-2"
              style={{ background: "var(--season-primary)", color: "#15100E" }}
            >
              Créer un compte
            </Link>
          )}

          <Link to="/panier" className="relative text-[var(--season-ink)] hover:opacity-70" aria-label="Panier">
            <ShoppingBag className="w-5 h-5" />
            {cart.count > 0 && (
              <span
                className="absolute -top-2 -right-2 min-w-[18px] h-[18px] rounded-full text-[10px] flex items-center justify-center text-white px-1"
                style={{ background: "var(--season-primary)" }}
              >
                {cart.count}
              </span>
            )}
          </Link>

          <button className="lg:hidden text-[var(--season-ink)]" onClick={() => setMobileOpen((s) => !s)} aria-label="Menu">
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-[var(--season-primary)]/20 bg-[var(--season-bg)]">
          <form onSubmit={submitSearch} className="max-w-[1280px] mx-auto px-4 md:px-8 py-3 flex items-center gap-2">
            <Search className="w-4 h-4 text-[var(--season-ink)]/60" />
            <input
              aria-label="Rechercher un produit"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un parfum, une tenue, une pâtisserie..."
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-[var(--season-ink)]/40"
              style={{ color: "var(--season-ink)" }}
            />
          </form>
        </div>
      )}

      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--season-primary)]/20 bg-[var(--season-bg)]">
          <nav className="flex flex-col px-4 py-3">
            {NAV.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className="py-2.5 text-sm border-b border-[var(--season-primary)]/10 last:border-0"
                style={{ color: "var(--season-ink)" }}
              >
                {item.label}
              </Link>
            ))}
            {session ? (
              <Link to="/compte" onClick={() => setMobileOpen(false)} className="py-2.5 text-sm flex items-center gap-2" style={{ color: "var(--season-ink)" }}>
                <User className="w-4 h-4" /> Mon compte
              </Link>
            ) : (
              <>
                <Link to="/connexion" onClick={() => setMobileOpen(false)} className="py-2.5 text-sm" style={{ color: "var(--season-ink)" }}>
                  Se connecter
                </Link>
                <Link to="/inscription" onClick={() => setMobileOpen(false)} className="py-2.5 text-sm font-semibold" style={{ color: "var(--season-primary)" }}>
                  Créer un compte
                </Link>
              </>
            )}
            <Link to="/devenir-vendeuse" onClick={() => setMobileOpen(false)} className="py-2.5 text-sm flex items-center gap-2" style={{ color: "var(--season-ink)" }}>
              <Store className="w-4 h-4" /> Devenir vendeuse
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
