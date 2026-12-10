import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import {
  getAvailableCategories,
  getProducts,
  getSubtypeGroupForCategory,
  matchesCategory,
  normalizeForFilter,
  type Product,
  type ProductSort,
} from "../lib/products";
import { formatBRL } from "../lib/utils";

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("category") ?? "";
  const activeTipo = normalizeForFilter(searchParams.get("tipo") ?? "");
  const activeSearch = searchParams.get("search") ?? "";
  const activeExclude = searchParams.get("exclude") ?? "";
  const activeSort = (searchParams.get("sort") as ProductSort) || "newest";

  const [searchInput, setSearchInput] = useState(activeSearch);
  const [categories, setCategories] = useState<string[]>([]);
  const [rawProducts, setRawProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(activeSearch);
  }, [activeSearch]);

  useEffect(() => {
    let active = true;
    getAvailableCategories()
      .then((cats) => {
        if (active) setCategories(cats);
      })
      .catch(() => {
        // Error will be surfaced by main product query if connection fails
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    getProducts({
      search: activeSearch,
      exclude: activeExclude,
      sort: activeSort,
    })
      .then((data) => {
        if (active) {
          setRawProducts(data);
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
  }, [activeSearch, activeExclude, activeSort]);

  const subtypeGroup = useMemo(
    () => getSubtypeGroupForCategory(activeCategory),
    [activeCategory]
  );

  const visibleSubtypes = useMemo(() => {
    if (!subtypeGroup) return [];
    return subtypeGroup.subtypes.filter((st) =>
      rawProducts.some((p) => st.matches(p))
    );
  }, [subtypeGroup, rawProducts]);

  const selectedSubtype = useMemo(() => {
    if (!subtypeGroup || !activeTipo) return null;
    return subtypeGroup.subtypes.find((st) => st.id === activeTipo) ?? null;
  }, [subtypeGroup, activeTipo]);

  const products = useMemo(() => {
    if (!activeCategory) return rawProducts;
    if (selectedSubtype) {
      return rawProducts.filter((p) => selectedSubtype.matches(p));
    }
    if (activeTipo) {
      return [];
    }
    return rawProducts.filter((p) => matchesCategory(p.category, activeCategory));
  }, [rawProducts, activeCategory, selectedSubtype, activeTipo]);

  const handleCategoryClick = (catValue: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete("exclude");
    next.delete("tipo");
    if (catValue) {
      next.set("category", catValue);
    } else {
      next.delete("category");
    }
    setSearchParams(next);
  };

  const handleTipoClick = (tipoId: string) => {
    const next = new URLSearchParams(searchParams);
    if (tipoId) {
      next.set("tipo", tipoId);
    } else {
      next.delete("tipo");
    }
    setSearchParams(next);
  };

  const handleSortChange = (sortValue: ProductSort) => {
    const next = new URLSearchParams(searchParams);
    if (sortValue === "newest") {
      next.delete("sort");
    } else {
      next.set("sort", sortValue);
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    next.delete("exclude");
    const trimmed = searchInput.trim();
    if (trimmed) {
      next.set("search", trimmed);
    } else {
      next.delete("search");
    }
    setSearchParams(next);
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSearchParams({});
  };

  return (
    <div className="bg-background min-h-screen py-10 md:py-16 overflow-x-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-screen-xl space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-2">
            <h1 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter text-primary leading-none">
              SHOP
            </h1>
            <p className="text-sm text-muted-foreground">
              {loading
                ? "Carregando catálogo..."
                : `${products.length} ${
                    products.length === 1
                      ? "peça encontrada"
                      : "peças encontradas"
                  }${activeCategory ? ` · ${activeCategory}` : ""}${
                    selectedSubtype ? ` · ${selectedSubtype.label}` : ""
                  }${activeSearch ? ` · "${activeSearch}"` : ""}`}
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 w-full md:w-80"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar por marca ou peça..."
                className="flex h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors shrink-0"
            >
              Filtrar
            </button>
          </form>
        </div>

        {/* Dynamic Category Filter Tabs, Subtypes & Sort */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCategoryClick("")}
                className={`px-4 py-2 rounded-lg text-xs font-black uppercase italic tracking-wider transition-colors whitespace-nowrap ${
                  activeCategory === ""
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border border-white/10 text-zinc-300 hover:border-primary/50 hover:text-primary"
                }`}
              >
                Todos
              </button>

              {categories.map((cat) => {
                const isActive =
                  activeCategory !== "" && matchesCategory(cat, activeCategory);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryClick(cat)}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase italic tracking-wider transition-colors whitespace-nowrap ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-white/10 text-zinc-300 hover:border-primary/50 hover:text-primary"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}

              {(activeCategory || activeTipo || activeSearch) && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-white transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar filtros
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="catalog-sort"
                className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                Ordenar:
              </label>
              <select
                id="catalog-sort"
                value={activeSort}
                onChange={(e) => handleSortChange(e.target.value as ProductSort)}
                className="h-10 rounded-lg border border-white/10 bg-card px-3 text-xs font-bold uppercase tracking-wider text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="newest">Mais novos</option>
                <option value="price_asc">Menor preço</option>
                <option value="price_desc">Maior preço</option>
              </select>
            </div>
          </div>

          {/* Second Row: Subtypes for active category */}
          {subtypeGroup && visibleSubtypes.length > 0 && (
            <div className="w-full min-w-0">
              <div
                aria-label="Filtrar por tipo"
                className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-1"
              >
                <button
                  type="button"
                  onClick={() => handleTipoClick("")}
                  className={`shrink-0 px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-colors whitespace-nowrap ${
                    activeTipo === ""
                      ? "bg-primary/20 border border-primary text-primary"
                      : "bg-card/60 border border-white/10 text-zinc-400 hover:border-primary/50 hover:text-primary"
                  }`}
                >
                  {subtypeGroup.allLabel}
                </button>

                {visibleSubtypes.map((st) => {
                  const isActive = activeTipo === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleTipoClick(st.id)}
                      className={`shrink-0 px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-colors whitespace-nowrap ${
                        isActive
                          ? "bg-primary/20 border border-primary text-primary"
                          : "bg-card/60 border border-white/10 text-zinc-400 hover:border-primary/50 hover:text-primary"
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/40 bg-card p-8 text-center space-y-3"
          >
            <h2 className="text-lg font-black italic uppercase text-red-400">
              Erro ao consultar produtos no Supabase
            </h2>
            <p className="text-sm text-red-300 font-mono break-words">
              {errorMsg}
            </p>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-white/5 bg-card overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/5] w-full bg-zinc-900" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-24 rounded bg-zinc-800" />
                  <div className="h-4 w-3/4 rounded bg-zinc-800" />
                  <div className="h-5 w-20 rounded bg-zinc-800" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-card p-12 text-center space-y-4">
            <h2 className="text-xl font-black italic uppercase tracking-tight">
              Nenhum produto encontrado
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Não encontramos peças para o filtro selecionado.
            </p>
            {(activeCategory || activeTipo || activeSearch) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Ver Todos os Produtos
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <Link
                key={product.id}
                to={`/product/${product.slug}`}
                className="group block rounded-2xl border border-white/5 bg-card overflow-hidden transition-all duration-300 hover:border-primary/50"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-900">
                  {product.images[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      loading="lazy"
                      className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
                        !product.in_stock ? "opacity-50 grayscale-[40%]" : ""
                      }`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-bold uppercase tracking-widest text-zinc-600">
                      Sem foto
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  {!product.in_stock && (
                    <span className="absolute top-3 left-3 rounded-md bg-black/90 border border-white/20 px-2.5 py-1 text-[10px] font-black uppercase italic tracking-widest text-white">
                      ESGOTADO
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                    {product.brand ? `${product.brand} · ` : ""}
                    {product.category}
                  </p>
                  <h2 className="text-sm font-bold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                    {product.name}
                  </h2>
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
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
