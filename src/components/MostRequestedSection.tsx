import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { getProducts, matchesCategory, type Product } from "../lib/products";
import { formatBRL } from "../lib/utils";

interface ShowcaseRow {
  id: string;
  title: string;
  seeAllHref: string;
  products: Product[];
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function ProductCarouselRow({ row }: { row: ShowcaseRow }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [updateScrollButtons, row.products.length]);

  const scrollByDirection = (direction: "left" | "right") => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.8));
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  if (row.products.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Row Header */}
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-lg sm:text-xl md:text-2xl font-black italic uppercase tracking-tight text-white">
          {row.title}
        </h3>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to={row.seeAllHref}
            className="inline-flex items-center gap-1.5 text-xs font-black uppercase italic tracking-widest text-primary hover:text-primary/80 transition-colors"
          >
            Ver todos
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <div className="hidden md:flex items-center gap-1.5 pl-2">
            <button
              type="button"
              onClick={() => scrollByDirection("left")}
              disabled={!canScrollLeft}
              aria-label={`Rolar ${row.title} para a esquerda`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-card text-zinc-200 hover:border-primary hover:text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-white/15 disabled:hover:text-zinc-200"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByDirection("right")}
              disabled={!canScrollRight}
              aria-label={`Rolar ${row.title} para a direita`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-card text-zinc-200 hover:border-primary hover:text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-white/15 disabled:hover:text-zinc-200"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Scroll Track */}
      <div
        ref={trackRef}
        onScroll={updateScrollButtons}
        className="flex gap-3.5 md:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth pb-1"
      >
        {row.products.map((product) => (
          <Link
            key={product.id}
            to={`/product/${product.slug}`}
            className="snap-start flex-none w-[68%] sm:w-[43%] md:w-[31%] lg:w-[23.5%] group flex flex-col rounded-2xl border border-white/5 bg-card overflow-hidden transition-all duration-300 hover:border-primary/50"
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-950">
              {product.images[0] ? (
                <img
                  src={product.images[0]}
                  alt={product.name}
                  loading="lazy"
                  className="h-full w-full object-contain p-2 transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs font-bold uppercase tracking-widest text-zinc-600">
                  Sem foto
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <span className="absolute top-3 left-3 rounded-md bg-primary px-2.5 py-1 text-[10px] font-black uppercase italic tracking-widest text-primary-foreground shadow-lg">
                MAIS VENDIDO
              </span>
            </div>

            <div className="p-4 flex flex-1 flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground truncate">
                  {product.brand ? `${product.brand} · ` : ""}
                  {product.category}
                </p>
                <h4 className="text-sm font-bold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                  {product.name}
                </h4>
                <div className="flex items-baseline gap-2">
                  <p className="text-base font-black italic text-primary tabular-nums">
                    {formatBRL(product.price)}
                  </p>
                  {product.old_price && product.old_price > product.price && (
                    <p className="text-xs text-muted-foreground line-through tabular-nums">
                      {formatBRL(product.old_price)}
                    </p>
                  )}
                </div>
              </div>

              <span className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-primary/40 bg-primary/10 px-4 text-[11px] font-black uppercase italic tracking-widest text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                Ver produto
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function MostRequestedSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    getProducts({ sort: "newest" })
      .then((data) => {
        if (active) {
          // Não mostrar produtos sem estoque
          setProducts(data.filter((p) => p.in_stock));
        }
      })
      .catch((err: Error) => {
        if (active) {
          setErrorMsg(err.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const rows: ShowcaseRow[] = useMemo(() => {
    const ralphProducts = products.filter((p) =>
      normalizeText(p.name).includes("ralph lauren")
    );
    const ralphIds = new Set(ralphProducts.map((p) => p.id));

    const poloProducts = products.filter(
      (p) => matchesCategory(p.category, "Polos") && !ralphIds.has(p.id)
    );

    const linhoProducts = products.filter((p) =>
      normalizeText(p.name).includes("linho")
    );

    const sarjaCoteleProducts = products.filter((p) => {
      const n = normalizeText(p.name);
      return n.includes("sarja") || n.includes("cotele");
    });

    return [
      {
        id: "ralph-lauren",
        title: "RALPH LAUREN",
        seeAllHref: "/catalog?search=Ralph%20Lauren",
        products: ralphProducts,
      },
      {
        id: "polos",
        title: "POLOS",
        seeAllHref: "/catalog?category=Polos&exclude=Ralph%20Lauren",
        products: poloProducts,
      },
      {
        id: "short-linho",
        title: "SHORT DE LINHO",
        seeAllHref: "/catalog?search=Linho",
        products: linhoProducts,
      },
      {
        id: "short-sarja-cotele",
        title: "SHORT DE SARJA E COTELÊ",
        seeAllHref: "/catalog?search=Sarja%2C%20Cotel%C3%AA",
        products: sarjaCoteleProducts,
      },
    ];
  }, [products]);

  return (
    <section
      aria-labelledby="most-requested-title"
      className="w-full py-10 md:py-16 bg-transparent overflow-x-hidden"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-screen-xl space-y-10 md:space-y-12">
        {/* Section Heading */}
        <div className="space-y-2 border-b border-white/10 pb-6">
          <h2
            id="most-requested-title"
            className="text-3xl sm:text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-primary leading-none"
          >
            OS MAIS PEDIDOS
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground font-medium">
            As peças que mais saem na LL Store
          </p>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/40 bg-card p-6 text-center space-y-2"
          >
            <p className="text-sm font-black italic uppercase text-red-400">
              Não foi possível carregar os destaques
            </p>
            <p className="text-xs text-red-300 font-mono break-words">
              {errorMsg}
            </p>
          </div>
        ) : loading ? (
          <div className="space-y-10">
            {Array.from({ length: 4 }).map((_, rowIdx) => (
              <div key={rowIdx} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="h-6 w-44 rounded bg-zinc-800 animate-pulse" />
                  <div className="h-4 w-20 rounded bg-zinc-800 animate-pulse" />
                </div>
                <div className="flex gap-3.5 md:gap-5 overflow-hidden">
                  {Array.from({ length: 4 }).map((__, cardIdx) => (
                    <div
                      key={cardIdx}
                      className="flex-none w-[68%] sm:w-[43%] md:w-[31%] lg:w-[23.5%] rounded-2xl border border-white/5 bg-card overflow-hidden animate-pulse"
                    >
                      <div className="aspect-[4/5] w-full bg-zinc-900" />
                      <div className="p-4 space-y-2.5">
                        <div className="h-3 w-20 rounded bg-zinc-800" />
                        <div className="h-4 w-3/4 rounded bg-zinc-800" />
                        <div className="h-5 w-24 rounded bg-zinc-800" />
                        <div className="h-9 w-full rounded bg-zinc-800" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-10 md:space-y-12">
            {rows.map((row) => (
              <ProductCarouselRow key={row.id} row={row} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
