import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, Search, ShoppingCart } from "lucide-react";
import { useCart } from "../context/CartContext";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

const MENU_LINKS = [
  { label: "Início", to: "/" },
  { label: "Catálogo", to: "/catalog" },
  { label: "Camisetas", to: "/catalog?category=Camisas" },
  { label: "Bermudas", to: "/catalog?category=Bermudas" },
  { label: "Conjuntos", to: "/catalog?category=Conjuntos" },
  { label: "Polos", to: "/catalog?category=Polo" },
  { label: "Moletom", to: "/catalog?category=Moletons" },
  { label: "Sobre Nós", to: "/about" },
  { label: "Troca e Devolução", to: "/policy" },
  { label: "FAQ", to: "/faq" },
];

const QUICK_SEARCHES = ["Nike", "Polo", "Corteiz", "High"];

export function Header() {
  const { totalItems } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setSearchOpen(false);
    if (trimmed) {
      navigate(`/catalog?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/catalog");
    }
  };

  const handleQuickSearch = (term: string) => {
    setSearchTerm(term);
    setSearchOpen(false);
    navigate(`/catalog?search=${encodeURIComponent(term.toLowerCase())}`);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center">
        <div className="w-1/3 pl-4 sm:pl-6 lg:pl-8 flex items-center">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <button
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent h-10 w-10 hover:text-primary transition-colors"
                type="button"
                aria-label="Abrir menu"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Abrir menu</span>
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] sm:w-[340px] bg-background border-r border-white/10 flex flex-col justify-between p-6">
              <div>
                <SheetHeader className="pb-6 border-b border-white/10">
                  <SheetTitle className="flex items-center">
                    <img
                      alt="LLSTORE Logo"
                      src="https://i.postimg.cc/gj6TPR9j/Whats-App-Image-2026-01-17-at-23-18-51-removebg-preview-Copia.png"
                      className="h-9 w-auto object-contain"
                    />
                  </SheetTitle>
                </SheetHeader>
                <nav className="mt-6 flex flex-col space-y-1">
                  {MENU_LINKS.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      className="px-3 py-2.5 rounded-md text-sm font-bold uppercase italic tracking-wider text-zinc-300 hover:text-primary hover:bg-white/5 transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>
              <div className="pt-6 border-t border-white/10 text-[10px] uppercase font-black italic tracking-widest text-muted-foreground">
                LLSTORE JF · MODA URBANA
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="w-1/3 text-center">
          <Link
            className="flex items-center justify-center"
            aria-label="LLSTORE Home"
            to="/"
          >
            <img
              alt="LLSTORE Logo"
              width={180}
              height={50}
              className="h-10 md:h-12 w-auto object-contain"
              style={{ color: "transparent" }}
              src="https://i.postimg.cc/gj6TPR9j/Whats-App-Image-2026-01-17-at-23-18-51-removebg-preview-Copia.png"
            />
          </Link>
        </div>

        <div className="w-1/3 flex justify-end pr-4 sm:pr-6 lg:pr-8">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-primary h-10 w-10"
              aria-label="Buscar produtos"
            >
              <Search className="h-5 w-5" />
            </button>
            <Link
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-primary h-10 w-10 relative"
              aria-label="Ver carrinho de compras"
              to="/cart"
            >
              <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-black text-primary-foreground tabular-nums">
                  {totalItems}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="bg-card border-white/10 text-foreground sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black italic uppercase tracking-tighter text-xl">
              Buscar Produtos
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSearchSubmit} className="space-y-4 mt-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Ex: Nike, Polo, Corteiz, High..."
                autoFocus
                className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors shrink-0"
              >
                Buscar
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
                Populares:
              </span>
              {QUICK_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handleQuickSearch(term)}
                  className="px-2.5 py-1 rounded-md bg-secondary text-xs font-bold uppercase italic text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </header>
  );
}
