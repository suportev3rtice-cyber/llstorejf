import { compressImageForUpload } from "./imageCompression";
import { supabase } from "./supabase";

export type ProductSort = "newest" | "price_asc" | "price_desc";

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  brand: string | null;
  description: string | null;
  price: number;
  old_price: number | null;
  sizes: string[];
  images: string[];
  featured: boolean;
  in_stock: boolean;
  created_at: string;
}

export interface ProductInput {
  name: string;
  slug?: string;
  category: string;
  brand?: string | null;
  description?: string | null;
  price: number;
  old_price?: number | null;
  sizes: string[];
  images: string[];
  featured?: boolean;
  in_stock?: boolean;
}

export interface GetProductsOptions {
  category?: string | null;
  search?: string | null;
  exclude?: string | null;
  sort?: ProductSort;
  featured?: boolean;
  includeZeroPrice?: boolean;
}

export const ADMIN_CATEGORIES: string[] = [
  "Camisetas",
  "Polos",
  "Bermudas e Shorts",
  "Conjuntos",
  "Moletons",
  "Calças",
  "Bonés",
  "Bolsas",
  "Relógios",
  "Acessórios",
  "Perfumes",
  "Calçados",
];

export function slugify(text: string): string {
  const base = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `produto-${Date.now()}`;
}

export function normalizeForFilter(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function matchesCategory(
  productCategory: string,
  filterCategory: string
): boolean {
  const prod = normalizeForFilter(productCategory);
  const filter = normalizeForFilter(filterCategory);
  if (!filter) return true;
  if (prod === filter) return true;

  // Aliases for home/menu links (/catalog?category=Camisas, Bermudas, Polo, Moletons)
  if (
    (filter === "camisas" || filter === "camisetas") &&
    (prod === "camisas" || prod === "camisetas")
  ) {
    return true;
  }
  if (
    (filter === "bermudas" || filter === "bermudas e shorts") &&
    (prod === "bermudas" ||
      prod === "bermudas e shorts" ||
      prod === "shorts" ||
      prod.includes("bermuda") ||
      prod.includes("short"))
  ) {
    return true;
  }
  if (
    (filter === "polo" || filter === "polos") &&
    (prod === "polo" || prod === "polos")
  ) {
    return true;
  }
  if (
    (filter === "moletom" || filter === "moletons") &&
    (prod === "moletom" || prod === "moletons")
  ) {
    return true;
  }
  if (
    (filter === "calca" || filter === "calcas") &&
    (prod === "calca" || prod === "calcas")
  ) {
    return true;
  }

  return false;
}

export interface SubtypeDefinition {
  id: string;
  label: string;
  matches: (product: Product) => boolean;
}

export interface CategorySubtypeGroup {
  allLabel: string;
  subtypes: SubtypeDefinition[];
}

const CAMISETAS_SUBTYPES: CategorySubtypeGroup = {
  allLabel: "Todas",
  subtypes: [
    {
      id: "30-1",
      label: "30.1 Street",
      matches: (p) =>
        matchesCategory(p.category, "Camisetas") &&
        normalizeForFilter(p.name).includes("30.1"),
    },
    {
      id: "oversized",
      label: "Oversized",
      matches: (p) =>
        matchesCategory(p.category, "Camisetas") &&
        normalizeForFilter(p.name).includes("oversized"),
    },
    {
      id: "peruanas",
      label: "Peruanas",
      matches: (p) =>
        matchesCategory(p.category, "Camisetas") &&
        normalizeForFilter(p.name).includes("peruana"),
    },
    {
      id: "linho",
      label: "Linho",
      matches: (p) =>
        matchesCategory(p.category, "Camisetas") &&
        normalizeForFilter(p.name).includes("linho"),
    },
    {
      id: "polos",
      label: "Polos",
      matches: (p) => matchesCategory(p.category, "Polos"),
    },
  ],
};

const BERMUDAS_SUBTYPES: CategorySubtypeGroup = {
  allLabel: "Todos",
  subtypes: [
    {
      id: "linho",
      label: "Linho",
      matches: (p) =>
        matchesCategory(p.category, "Bermudas e Shorts") &&
        normalizeForFilter(p.name).includes("linho"),
    },
    {
      id: "sarja-cotele",
      label: "Sarja e Cotelê",
      matches: (p) => {
        if (!matchesCategory(p.category, "Bermudas e Shorts")) return false;
        const n = normalizeForFilter(p.name);
        return n.includes("sarja") || n.includes("cotele");
      },
    },
    {
      id: "premium",
      label: "Premium",
      matches: (p) =>
        matchesCategory(p.category, "Bermudas e Shorts") &&
        normalizeForFilter(p.name).includes("premium"),
    },
    {
      id: "moletinho",
      label: "Moletinho",
      matches: (p) =>
        matchesCategory(p.category, "Bermudas e Shorts") &&
        normalizeForFilter(p.name).includes("moletinho"),
    },
    {
      id: "cargo",
      label: "Cargo",
      matches: (p) =>
        matchesCategory(p.category, "Bermudas e Shorts") &&
        normalizeForFilter(p.name).includes("cargo"),
    },
  ],
};

export function getSubtypeGroupForCategory(
  category: string
): CategorySubtypeGroup | null {
  const norm = normalizeForFilter(category);
  if (!norm) return null;
  if (norm === "camisetas" || norm === "camisas") {
    return CAMISETAS_SUBTYPES;
  }
  if (
    norm === "bermudas e shorts" ||
    norm === "bermudas" ||
    norm === "shorts"
  ) {
    return BERMUDAS_SUBTYPES;
  }
  return null;
}

function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    category: String(row.category ?? ""),
    brand: row.brand ? String(row.brand) : null,
    description: row.description ? String(row.description) : null,
    price: Number(row.price ?? 0),
    old_price:
      row.old_price !== null && row.old_price !== undefined
        ? Number(row.old_price)
        : null,
    sizes: Array.isArray(row.sizes) ? row.sizes.map(String) : [],
    images: Array.isArray(row.images) ? row.images.map(String) : [],
    featured: Boolean(row.featured),
    in_stock: row.in_stock !== undefined ? Boolean(row.in_stock) : true,
    created_at: String(row.created_at ?? ""),
  };
}

export async function getProducts(
  options: GetProductsOptions = {}
): Promise<Product[]> {
  let query = supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (options.featured !== undefined) {
    query = query.eq("featured", options.featured);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  let list = (data ?? []).map((row) =>
    mapProductRow(row as Record<string, unknown>)
  );

  // Esconder produtos com price = 0 na loja pública
  if (!options.includeZeroPrice) {
    list = list.filter((p) => p.price > 0);
  }

  if (options.category && options.category.trim()) {
    list = list.filter((p) => matchesCategory(p.category, options.category!));
  }

  const normalizeSearch = (val: string) =>
    val
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase();

  if (options.search && options.search.trim()) {
    const rawSearch = options.search.trim();
    const terms = rawSearch.includes(",")
      ? rawSearch
          .split(",")
          .map(normalizeSearch)
          .filter(Boolean)
      : [normalizeSearch(rawSearch)];

    list = list.filter((p) => {
      const haystack = normalizeSearch(
        `${p.name} ${p.brand ?? ""} ${p.category} ${p.description ?? ""}`
      );
      return terms.some((term) => haystack.includes(term));
    });
  }

  if (options.exclude && options.exclude.trim()) {
    const excluded = normalizeSearch(options.exclude);
    if (excluded) {
      list = list.filter(
        (p) => !normalizeSearch(p.name).includes(excluded)
      );
    }
  }

  const sort = options.sort ?? "newest";
  if (sort === "price_asc") {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (sort === "price_desc") {
    list = [...list].sort((a, b) => b.price - a.price);
  }

  return list;
}

export async function getAvailableCategories(): Promise<string[]> {
  const { data, error } = await supabase
    .from("products")
    .select("category, price")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const seen = new Map<string, string>();
  for (const row of data ?? []) {
    const price = Number((row as Record<string, unknown>).price ?? 0);
    const cat = String((row as Record<string, unknown>).category ?? "").trim();
    if (price > 0 && cat) {
      const key = cat.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, cat);
      }
    }
  }

  return Array.from(seen.values());
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data ? mapProductRow(data as Record<string, unknown>) : null;
}

export async function getRelatedProducts(
  currentProduct: Product,
  limit = 4
): Promise<Product[]> {
  const all = await getProducts({ sort: "newest" });
  const sameCategory = all.filter(
    (p) => p.id !== currentProduct.id && p.category === currentProduct.category
  );
  const others = all.filter(
    (p) => p.id !== currentProduct.id && p.category !== currentProduct.category
  );
  return [...sameCategory, ...others].slice(0, limit);
}

async function ensureUniqueSlug(
  baseSlug: string,
  excludeId?: string
): Promise<string> {
  let candidate = baseSlug;
  let counter = 2;

  for (let i = 0; i < 10; i++) {
    let query = supabase
      .from("products")
      .select("id")
      .eq("slug", candidate);

    if (excludeId) {
      query = query.neq("id", excludeId);
    }

    const { data } = await query.maybeSingle();
    if (!data) {
      return candidate;
    }
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return `${baseSlug}-${Date.now().toString(36)}`;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const baseSlug = slugify(input.slug?.trim() || input.name);
  const uniqueSlug = await ensureUniqueSlug(baseSlug);

  const payload = {
    name: input.name.trim(),
    slug: uniqueSlug,
    category: input.category.trim(),
    brand: input.brand?.trim() || null,
    description: input.description?.trim() || null,
    price: Number(input.price),
    old_price:
      input.old_price !== null &&
      input.old_price !== undefined &&
      !Number.isNaN(Number(input.old_price)) &&
      Number(input.old_price) > 0
        ? Number(input.old_price)
        : null,
    sizes: input.sizes,
    images: input.images,
    featured: Boolean(input.featured),
    in_stock: input.in_stock !== undefined ? Boolean(input.in_stock) : true,
  };

  const { data, error } = await supabase
    .from("products")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapProductRow(data as Record<string, unknown>);
}

export async function updateProduct(
  id: string,
  input: Partial<ProductInput>
): Promise<Product> {
  const payload: Record<string, unknown> = {};

  if (input.name !== undefined) {
    payload.name = input.name.trim();
  }
  if (input.slug !== undefined) {
    payload.slug = await ensureUniqueSlug(slugify(input.slug), id);
  }
  if (input.category !== undefined) payload.category = input.category.trim();
  if (input.brand !== undefined) payload.brand = input.brand?.trim() || null;
  if (input.description !== undefined)
    payload.description = input.description?.trim() || null;
  if (input.price !== undefined) payload.price = Number(input.price);
  if (input.old_price !== undefined) {
    payload.old_price =
      input.old_price !== null &&
      !Number.isNaN(Number(input.old_price)) &&
      Number(input.old_price) > 0
        ? Number(input.old_price)
        : null;
  }
  if (input.sizes !== undefined) payload.sizes = input.sizes;
  if (input.images !== undefined) payload.images = input.images;
  if (input.featured !== undefined) payload.featured = Boolean(input.featured);
  if (input.in_stock !== undefined) payload.in_stock = Boolean(input.in_stock);

  const { data, error } = await supabase
    .from("products")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapProductRow(data as Record<string, unknown>);
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    throw new Error(error.message);
  }
}

export async function uploadImage(file: File): Promise<string> {
  const compressed = await compressImageForUpload(file);

  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const filePath = `${Date.now()}-${randomSuffix}.${compressed.extension}`;

  const { error: uploadError } = await supabase.storage
    .from("products")
    .upload(filePath, compressed.blob, {
      contentType: compressed.contentType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data } = supabase.storage.from("products").getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error("Não foi possível obter a URL pública da imagem.");
  }

  return data.publicUrl;
}
