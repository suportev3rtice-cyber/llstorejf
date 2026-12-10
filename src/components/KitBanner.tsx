import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getProducts, matchesCategory, type Product } from "../lib/products";

const BANNER_IMAGE_BASE =
  "https://grueytgxoszkyemkkcdr.supabase.co/storage/v1/object/public/products/banner/";

interface BannerSlide {
  src: string;
  alt: string;
}

const FALLBACK_SHIRT_SLIDE: BannerSlide = {
  src: `${BANNER_IMAGE_BASE}camisa.webp`,
  alt: "Camisa do kit",
};

const FALLBACK_BOTTOM_SLIDE: BannerSlide = {
  src: `${BANNER_IMAGE_BASE}short.webp`,
  alt: "Short ou calça do kit",
};

const ACCESSORY_SLIDES: BannerSlide[] = [
  { src: `${BANNER_IMAGE_BASE}bone.webp`, alt: "Boné acessório" },
  { src: `${BANNER_IMAGE_BASE}relogio.webp`, alt: "Relógio acessório" },
  { src: `${BANNER_IMAGE_BASE}corrente.webp`, alt: "Corrente acessório" },
];

const SHIRT_CATEGORIES = ["Camisetas", "Polos", "Moletons"];
const BOTTOM_CATEGORIES = ["Bermudas e Shorts", "Calças"];

const TICKER_ITEMS = Array.from({ length: 10 }, () => "KIT COMPLETO = 10% OFF •");

function productMatchesAnyCategory(product: Product, categories: string[]): boolean {
  const cat = product.category.trim().toLowerCase();
  return categories.some((target) => {
    if (matchesCategory(product.category, target)) return true;
    const normalizedTarget = target.trim().toLowerCase();
    if (normalizedTarget === "bermudas e shorts") {
      return cat === "shorts" || cat.includes("short") || cat.includes("bermuda");
    }
    if (normalizedTarget === "calças") {
      return cat === "calcas" || cat === "calça" || cat === "calca";
    }
    return false;
  });
}

function buildCategorySlides(
  products: Product[],
  categories: string[],
  fallbackSlide: BannerSlide
): BannerSlide[] {
  const matching = products.filter(
    (p) =>
      p.images.length > 0 &&
      Boolean(p.images[0]) &&
      productMatchesAnyCategory(p, categories)
  );

  // Priorizar produtos em estoque sem excluir outros caso haja poucos
  const ordered = [
    ...matching.filter((p) => p.in_stock),
    ...matching.filter((p) => !p.in_stock),
  ];

  const slides: BannerSlide[] = [fallbackSlide];
  const seenSrc = new Set<string>([fallbackSlide.src]);

  for (const product of ordered) {
    if (slides.length >= 5) break; // fallback + até 4 produtos
    const imgUrl = product.images[0];
    if (imgUrl && !seenSrc.has(imgUrl)) {
      seenSrc.add(imgUrl);
      slides.push({
        src: imgUrl,
        alt: product.name,
      });
    }
  }

  return slides;
}

function preloadSlides(
  slides: BannerSlide[],
  onLoaded: (src: string) => void
): () => void {
  let cancelled = false;
  const images: HTMLImageElement[] = [];

  for (const slide of slides) {
    const img = new window.Image();
    img.onload = () => {
      if (!cancelled) onLoaded(slide.src);
    };
    img.src = slide.src;
    if (img.complete && img.naturalWidth > 0) {
      onLoaded(slide.src);
    }
    images.push(img);
  }

  return () => {
    cancelled = true;
  };
}

function pickNextLoadedIndex(
  currentIndex: number,
  slides: BannerSlide[],
  loadedSrcs: Set<string>
): number {
  if (slides.length <= 1) return 0;
  for (let offset = 1; offset <= slides.length; offset++) {
    const candidateIdx = (currentIndex + offset) % slides.length;
    if (loadedSrcs.has(slides[candidateIdx].src)) {
      return candidateIdx;
    }
  }
  return currentIndex;
}

export function KitBanner() {
  const [shirtSlides, setShirtSlides] = useState<BannerSlide[]>([
    FALLBACK_SHIRT_SLIDE,
  ]);
  const [bottomSlides, setBottomSlides] = useState<BannerSlide[]>([
    FALLBACK_BOTTOM_SLIDE,
  ]);

  const [shirtIndex, setShirtIndex] = useState(0);
  const [bottomIndex, setBottomIndex] = useState(0);
  const [accessoryIndex, setAccessoryIndex] = useState(0);

  const loadedSrcsRef = useRef<Set<string>>(
    new Set([
      FALLBACK_SHIRT_SLIDE.src,
      FALLBACK_BOTTOM_SLIDE.src,
      ...ACCESSORY_SLIDES.map((s) => s.src),
    ])
  );

  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = () => setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Buscar produtos para os cartões CAMISA e SHORT OU CALÇA usando a mesma leitura do catálogo
  useEffect(() => {
    let active = true;
    getProducts({ sort: "newest" })
      .then((products) => {
        if (!active) return;
        const nextShirts = buildCategorySlides(
          products,
          SHIRT_CATEGORIES,
          FALLBACK_SHIRT_SLIDE
        );
        const nextBottoms = buildCategorySlides(
          products,
          BOTTOM_CATEGORIES,
          FALLBACK_BOTTOM_SLIDE
        );
        setShirtSlides(nextShirts);
        setBottomSlides(nextBottoms);
      })
      .catch(() => {
        // Mantém imagens de reserva em caso de falha na busca
      });

    return () => {
      active = false;
    };
  }, []);

  // Pré-carregar todas as imagens antes de alternar para não piscar
  useEffect(() => {
    const markLoaded = (src: string) => {
      loadedSrcsRef.current.add(src);
    };

    const allSlides = [...shirtSlides, ...bottomSlides, ...ACCESSORY_SLIDES];
    return preloadSlides(allSlides, markLoaded);
  }, [shirtSlides, bottomSlides]);

  // Troca CAMISA a cada 2,5s (início imediato: 2,5s, 5,0s, 7,5s...)
  useEffect(() => {
    if (prefersReducedMotion || shirtSlides.length <= 1) return;

    const interval = window.setInterval(() => {
      setShirtIndex((prev) =>
        pickNextLoadedIndex(prev, shirtSlides, loadedSrcsRef.current)
      );
    }, 2500);

    return () => window.clearInterval(interval);
  }, [prefersReducedMotion, shirtSlides]);

  // Troca SHORT OU CALÇA a cada 2,5s com defasagem de 850ms
  useEffect(() => {
    if (prefersReducedMotion || bottomSlides.length <= 1) return;

    let intervalId: number | undefined;
    const timeoutId = window.setTimeout(() => {
      setBottomIndex((prev) =>
        pickNextLoadedIndex(prev, bottomSlides, loadedSrcsRef.current)
      );
      intervalId = window.setInterval(() => {
        setBottomIndex((prev) =>
          pickNextLoadedIndex(prev, bottomSlides, loadedSrcsRef.current)
        );
      }, 2500);
    }, 850);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [prefersReducedMotion, bottomSlides]);

  // Troca ACESSÓRIO a cada 2,5s com defasagem de 1700ms
  useEffect(() => {
    if (prefersReducedMotion || ACCESSORY_SLIDES.length <= 1) return;

    let intervalId: number | undefined;
    const timeoutId = window.setTimeout(() => {
      setAccessoryIndex((prev) =>
        pickNextLoadedIndex(prev, ACCESSORY_SLIDES, loadedSrcsRef.current)
      );
      intervalId = window.setInterval(() => {
        setAccessoryIndex((prev) =>
          pickNextLoadedIndex(prev, ACCESSORY_SLIDES, loadedSrcsRef.current)
        );
      }, 2500);
    }, 1700);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [prefersReducedMotion]);

  const safeShirtIndex = shirtIndex < shirtSlides.length ? shirtIndex : 0;
  const safeBottomIndex = bottomIndex < bottomSlides.length ? bottomIndex : 0;

  return (
    <section
      aria-label="Promoção Kit Completo 10% OFF"
      className="relative w-full overflow-hidden bg-black border-y border-white/5"
    >
      {/* Orange ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary/20 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-0 -translate-y-1/2 h-80 w-80 md:h-[420px] md:w-[420px] rounded-full bg-primary/20 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.14),transparent_60%)]"
      />

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 max-w-screen-xl py-7 md:py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          {/* Left Text Column */}
          <div className="lg:col-span-6 space-y-3.5 md:space-y-5 text-center lg:text-left">
            <div
              className="kit-enter inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1 text-[10px] sm:text-xs font-black uppercase italic tracking-widest text-primary"
              style={{ animationDelay: "40ms" }}
            >
              PROMOÇÃO DE DEZEMBRO
            </div>

            <h1
              className="kit-enter text-3xl sm:text-4xl md:text-5xl xl:text-6xl font-black italic uppercase tracking-tighter text-white leading-[0.98]"
              style={{ animationDelay: "130ms" }}
            >
              LEVE O KIT COMPLETO E GANHE{" "}
              <span className="text-primary drop-shadow-[0_0_24px_hsl(var(--primary)/0.45)]">
                10% OFF
              </span>
            </h1>

            <p
              className="kit-enter text-xs sm:text-sm md:text-base text-zinc-300 font-medium max-w-lg mx-auto lg:mx-0"
              style={{ animationDelay: "220ms" }}
            >
              Camisa + Short ou Calça + 1 acessório à sua escolha
            </p>

            <div
              className="kit-enter pt-1"
              style={{ animationDelay: "300ms" }}
            >
              <Link
                to="/montar-kit"
                className="inline-flex h-11 md:h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 text-xs md:text-sm font-black uppercase italic tracking-widest text-primary-foreground shadow-[0_0_25px_hsl(var(--primary)/0.35)] hover:bg-primary/90 transition-colors"
              >
                MONTAR MEU KIT
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right 3 Kit Cards Column */}
          <div
            className="lg:col-span-6 kit-enter relative pt-2 pb-1 md:py-2"
            style={{ animationDelay: "380ms" }}
          >
            {/* Rotating/pulsing -10% round badge */}
            <div
              aria-hidden="true"
              className="absolute -top-2 right-1 sm:right-2 lg:-top-3 lg:-right-2 z-30 h-12 w-12 sm:h-14 sm:w-14 md:h-16 md:w-16 flex items-center justify-center"
            >
              <div className="kit-badge-spin absolute inset-0 rounded-full border-2 border-dashed border-primary/80" />
              <div className="kit-badge-pulse relative h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 rounded-full bg-primary text-primary-foreground border-2 border-black shadow-[0_0_25px_hsl(var(--primary)/0.6)] flex items-center justify-center">
                <span className="text-xs sm:text-sm md:text-base font-black italic tracking-tighter">
                  -10%
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-1.5 sm:gap-3 md:gap-4 w-full max-w-xl mx-auto">
              {/* Card 1: CAMISA */}
              <div className="flex-1 min-w-0 kit-float-1">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl md:rounded-2xl border border-white/15 bg-zinc-950 shadow-2xl">
                  {shirtSlides.map((slide, index) => (
                    <img
                      key={slide.src}
                      src={slide.src}
                      alt={slide.alt}
                      loading="eager"
                      decoding="async"
                      className={`absolute inset-0 h-full w-full object-contain p-1.5 pb-6 sm:p-2 sm:pb-8 transition-opacity duration-700 ${
                        safeShirtIndex === index ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  ))}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2 sm:p-3">
                    <p className="text-[9px] sm:text-[11px] font-black italic uppercase tracking-wider text-white text-center leading-tight">
                      CAMISA
                    </p>
                  </div>
                </div>
              </div>

              {/* Plus 1 */}
              <span
                aria-hidden="true"
                className="kit-plus-pulse shrink-0 text-primary font-black italic text-base sm:text-xl md:text-2xl select-none px-0.5"
              >
                +
              </span>

              {/* Card 2: SHORT OU CALÇA */}
              <div className="flex-1 min-w-0 kit-float-2">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl md:rounded-2xl border border-white/15 bg-zinc-950 shadow-2xl">
                  {bottomSlides.map((slide, index) => (
                    <img
                      key={slide.src}
                      src={slide.src}
                      alt={slide.alt}
                      loading="eager"
                      decoding="async"
                      className={`absolute inset-0 h-full w-full object-contain p-1.5 pb-6 sm:p-2 sm:pb-8 transition-opacity duration-700 ${
                        safeBottomIndex === index ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  ))}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2 sm:p-3">
                    <p className="text-[9px] sm:text-[11px] font-black italic uppercase tracking-wider text-white text-center leading-tight">
                      SHORT OU CALÇA
                    </p>
                  </div>
                </div>
              </div>

              {/* Plus 2 */}
              <span
                aria-hidden="true"
                className="kit-plus-pulse shrink-0 text-primary font-black italic text-base sm:text-xl md:text-2xl select-none px-0.5"
                style={{ animationDelay: "0.4s" }}
              >
                +
              </span>

              {/* Card 3: ACESSÓRIO */}
              <div className="flex-1 min-w-0 kit-float-3">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl md:rounded-2xl border border-primary/35 bg-zinc-950 shadow-[0_0_25px_hsl(var(--primary)/0.18)]">
                  {ACCESSORY_SLIDES.map((acc, index) => (
                    <img
                      key={acc.src}
                      src={acc.src}
                      alt={acc.alt}
                      loading="eager"
                      decoding="async"
                      className={`absolute inset-0 h-full w-full object-contain p-1.5 pb-6 sm:p-2 sm:pb-8 transition-opacity duration-700 ${
                        accessoryIndex === index ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  ))}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2 sm:p-3">
                    <p className="text-[9px] sm:text-[11px] font-black italic uppercase tracking-wider text-primary text-center leading-tight">
                      ACESSÓRIO
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Thin Orange Ticker Strip */}
      <div className="relative z-10 w-full bg-primary text-primary-foreground py-1.5 overflow-hidden border-t border-black/20">
        <div className="flex animate-marquee-continuous whitespace-nowrap">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((text, idx) => (
            <span
              key={idx}
              className="mx-3 text-[10px] sm:text-[11px] font-black uppercase italic tracking-[0.2em]"
            >
              {text}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
