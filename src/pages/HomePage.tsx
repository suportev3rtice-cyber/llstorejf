import { Link } from "react-router-dom";
import { KitBanner } from "../components/KitBanner";

const CATEGORY_CARDS = [
  {
    title: "CAMISETAS",
    href: "/catalog?category=Camisas",
    src: "https://picsum.photos/seed/ll-tshirt-dark/400/500",
  },
  {
    title: "BERMUDAS",
    href: "/catalog?category=Bermudas",
    src: "https://picsum.photos/seed/ll-shorts-dark/400/500",
  },
  {
    title: "CONJUNTOS",
    href: "/catalog?category=Conjuntos",
    src: "https://picsum.photos/seed/ll-tech-fleece/400/500",
  },
  {
    title: "POLOS",
    href: "/catalog?category=Polo",
    src: "https://picsum.photos/seed/ll-premium-polo/400/500",
  },
  {
    title: "MOLETOM",
    href: "/catalog?category=Moletons",
    src: "https://picsum.photos/seed/ll-hoodie-black/400/500",
  },
];

interface BrandCard {
  alt: string;
  href: string;
  bgSrc: string;
  logoSrc: string;
  logoBoxClass: string;
  useMaskLogo?: boolean;
}

const BRAND_SHOWCASE: BrandCard[] = [
  {
    alt: "NIKE",
    href: "/catalog?search=nike",
    bgSrc: "https://i.postimg.cc/NMTb834s/neymar-brasil.jpg",
    logoSrc: "https://i.postimg.cc/Fsx34rzm/download-3-removebg-preview.png",
    logoBoxClass: "max-w-[280px] md:max-w-[400px] group-hover:scale-110",
  },
  {
    alt: "RALPH LAUREN",
    href: "/catalog?search=ralph",
    bgSrc:
      "https://images.unsplash.com/photo-1615356598379-fb2c1cbe0f5f?w=1200&q=80&fit=crop",
    logoSrc: "https://i.postimg.cc/rFqRgBjp/Politics-removebg-preview.png",
    logoBoxClass: "max-w-[280px] md:max-w-[400px] group-hover:scale-110",
  },
  {
    alt: "ZARA",
    href: "/catalog?search=zara",
    bgSrc:
      "https://images.unsplash.com/photo-1627664673196-ec4a0c22b44a?w=1200&q=80&fit=crop",
    logoSrc: "https://upload.wikimedia.org/wikipedia/commons/f/fd/Zara_Logo.svg",
    logoBoxClass:
      "max-w-[200px] md:max-w-[260px] scale-100 group-hover:scale-105",
    useMaskLogo: true,
  },
  {
    alt: "CORTEIZ",
    href: "/catalog?search=corteiz",
    bgSrc:
      "https://images.unsplash.com/photo-1671128006639-d14dd2e3a3ec?w=1200&q=80&fit=crop",
    logoSrc:
      "https://i.postimg.cc/Sx3WZZjf/Chat-GPT-Image-9-de-mai-de-2026-18-09-12.png",
    logoBoxClass:
      "max-w-[200px] md:max-w-[240px] scale-100 group-hover:scale-105",
  },
];

export function HomePage() {
  return (
    <div className="bg-background min-h-screen">
      {/* Promotional Kit Banner */}
      <KitBanner />

      {/* Categories Strip */}
      <section className="w-full py-8 md:py-12 bg-transparent">
        <div className="container mx-auto px-4">
          <div className="overflow-x-auto no-scrollbar md:overflow-visible">
            <div className="flex gap-4 md:justify-center">
              {CATEGORY_CARDS.map((category) => (
                <div
                  key={category.title}
                  className="flex-none w-[180px] md:w-[220px]"
                >
                  <Link className="block group" to={category.href}>
                    <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/5 bg-zinc-900 shadow-xl transition-all duration-500 group-hover:border-primary/50 group-hover:shadow-primary/10">
                      <img
                        alt={category.title}
                        loading="lazy"
                        className="object-cover opacity-60 transition-transform duration-700 group-hover:scale-110 group-hover:opacity-100"
                        style={{
                          position: "absolute",
                          inset: 0,
                          width: "100%",
                          height: "100%",
                        }}
                        src={category.src}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                      <div className="absolute inset-0 flex flex-col items-center justify-end p-6 space-y-3">
                        <h3 className="text-white text-sm md:text-base font-black italic uppercase tracking-tighter text-center leading-tight drop-shadow-md">
                          {category.title}
                        </h3>
                        <span className="inline-flex items-center justify-center gap-2 whitespace-nowrap ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-secondary/80 h-8 px-5 rounded-lg bg-white text-black font-black uppercase italic text-[9px] tracking-widest opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
                          CONFIRA
                        </span>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Brand Showcase 2x2 Grid */}
      <div className="min-h-[500px]" id="home-content">
        <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000 space-y-4 md:space-y-8">
          <section className="w-full py-12 md:py-20">
            <div className="container mx-auto px-4 max-screen-xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {BRAND_SHOWCASE.map((brand) => (
                  <Link
                    key={brand.alt}
                    className="relative aspect-video md:aspect-[16/8] overflow-hidden rounded-3xl border border-white/5 bg-zinc-900 group shadow-2xl transition-all duration-700 hover:border-primary/30 col-span-1"
                    to={brand.href}
                  >
                    <img
                      alt={brand.alt}
                      loading="lazy"
                      className="object-cover transition-transform duration-1000 group-hover:scale-105 contrast-125 brightness-75 group-hover:brightness-90"
                      style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                      }}
                      src={brand.bgSrc}
                    />
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-all" />
                    <div className="absolute inset-0 flex items-center justify-center p-8">
                      <div
                        className={`relative w-full h-full transition-transform duration-500 drop-shadow-[0_0_25px_rgba(0,0,0,0.9)] ${brand.logoBoxClass}`}
                      >
                        {brand.useMaskLogo ? (
                          <div
                            role="img"
                            aria-label={brand.alt}
                            className="w-full h-full bg-primary"
                            style={{
                              position: "absolute",
                              inset: 0,
                              maskImage: `url(${brand.logoSrc})`,
                              WebkitMaskImage: `url(${brand.logoSrc})`,
                              maskRepeat: "no-repeat",
                              WebkitMaskRepeat: "no-repeat",
                              maskPosition: "center",
                              WebkitMaskPosition: "center",
                              maskSize: "contain",
                              WebkitMaskSize: "contain",
                            }}
                          />
                        ) : (
                          <img
                            alt={brand.alt}
                            className="object-contain"
                            style={{
                              position: "absolute",
                              inset: 0,
                              width: "100%",
                              height: "100%",
                            }}
                            src={brand.logoSrc}
                          />
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* USE LLSTORE Section */}
      <section
        id="use-llstore"
        className="w-full py-20 md:py-32 bg-transparent overflow-hidden"
      >
        <div className="container mx-auto px-4 md:px-8 max-w-screen-xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="relative w-full aspect-[4/5] rounded-[2rem] overflow-hidden shadow-2xl border border-white/5">
              <img
                alt="Cliente vestindo LLSTORE 2"
                loading="lazy"
                className="object-cover"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                }}
                src="https://i.postimg.cc/d1B5cYVY/3597133451993810257-61211977947.webp"
              />
            </div>
            <div className="flex flex-col space-y-8">
              <div className="space-y-4">
                <h2 className="text-6xl md:text-8xl font-black tracking-tighter uppercase italic text-primary leading-none">
                  USE LLSTORE
                </h2>
                <p className="text-xl md:text-2xl font-black uppercase italic tracking-widest text-white/90">
                  CLIENTES QUE VESTEM A MARCA
                </p>
              </div>
              <div className="space-y-6 max-w-xl">
                <p className="text-lg text-zinc-400 leading-relaxed font-medium">
                  Mais que roupa. É atitude, identidade e cultura urbana. A{" "}
                  <span className="text-white font-bold">LLSTORE</span>{" "}
                  representa quem vive o street todos os dias.
                </p>
                <div className="flex items-center gap-4">
                  <div className="h-[2px] w-12 bg-primary" />
                  <p className="text-[10px] uppercase tracking-[0.5em] font-black italic text-zinc-500">
                    ESTILO SEM LIMITES
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
