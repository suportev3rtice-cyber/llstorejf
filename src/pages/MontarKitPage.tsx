import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  LogOut,
  RefreshCw,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import {
  getProducts,
  getSubtypeGroupForCategory,
  matchesCategory,
  type Product,
} from "../lib/products";
import { formatBRL } from "../lib/utils";
import {
  formatPaymentSummary,
  PaymentSelector,
  type PaymentSelection,
} from "../components/PaymentSelector";
import { trackWhatsAppClick } from "../lib/whatsappClicks";

const KIT_STORAGE_KEY = "llstore_kit_v1";
const WHATSAPP_NUMBER = "5532991558695";

type KitSlotKey = "shirt" | "bottom" | "accessory";
type KitStep = 1 | 2 | 3 | "summary";

interface KitSelectedItem {
  productId: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  image: string;
  size: string;
}

interface KitState {
  step: KitStep;
  shirt: KitSelectedItem | null;
  bottom: KitSelectedItem | null;
  accessory: KitSelectedItem | null;
}

interface StepDefinition {
  step: 1 | 2 | 3;
  slot: KitSlotKey;
  slotLabel: string;
  title: string;
  subtitle: string;
  categories: string[];
}

const STEP_DEFINITIONS: StepDefinition[] = [
  {
    step: 1,
    slot: "shirt",
    slotLabel: "Camisa",
    title: "Escolha sua camisa",
    subtitle: "Selecione uma camiseta, polo ou moletom para começar seu kit.",
    categories: ["Camisetas", "Polos", "Moletons"],
  },
  {
    step: 2,
    slot: "bottom",
    slotLabel: "Short ou Calça",
    title: "Escolha seu short ou calça",
    subtitle: "Combine com uma bermuda, short ou calça.",
    categories: ["Bermudas e Shorts", "Calças"],
  },
  {
    step: 3,
    slot: "accessory",
    slotLabel: "Acessório",
    title: "Escolha seu acessório",
    subtitle: "Finalize com um boné, relógio ou acessório para liberar 10% OFF.",
    categories: ["Bonés", "Relógios", "Acessórios"],
  },
];

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function matchesKitCategory(productCategory: string, filterCategory: string): boolean {
  if (matchesCategory(productCategory, filterCategory)) return true;

  const prod = normalizeText(productCategory);
  const filter = normalizeText(filterCategory);

  if (filter === "bermudas e shorts") {
    return prod === "shorts" || prod.includes("short") || prod.includes("bermuda");
  }
  if (filter === "calcas") {
    return prod === "calca" || prod === "calcas";
  }
  if (filter === "bones") {
    return prod === "bone" || prod === "bones";
  }
  if (filter === "relogios") {
    return prod === "relogio" || prod === "relogios";
  }
  if (filter === "acessorios") {
    return prod === "acessorio" || prod === "acessorios";
  }

  return prod === filter;
}

function getAddButtonLabel(category: string): string {
  const norm = normalizeText(category);
  if (norm === "camisetas" || norm === "camisas" || norm === "camiseta" || norm === "camisa") {
    return "Adicionar camiseta";
  }
  if (norm === "polos" || norm === "polo") {
    return "Adicionar polo";
  }
  if (norm === "moletons" || norm === "moletom") {
    return "Adicionar moletom";
  }
  if (norm.includes("bermuda") || norm.includes("short")) {
    return "Adicionar short";
  }
  if (norm === "calca" || norm === "calcas") {
    return "Adicionar calça";
  }
  if (norm === "bone" || norm === "bones") {
    return "Adicionar boné";
  }
  if (norm === "relogio" || norm === "relogios") {
    return "Adicionar relógio";
  }
  return "Adicionar acessório";
}

function getProductSelectableSizes(product: Product): string[] {
  const cleaned = product.sizes.map((s) => s.trim()).filter(Boolean);
  if (cleaned.length === 0) return [];
  if (cleaned.length === 1 && normalizeText(cleaned[0]) === "unico") {
    return [];
  }
  return cleaned;
}

function loadInitialKitState(): KitState {
  const empty: KitState = {
    step: 1,
    shirt: null,
    bottom: null,
    accessory: null,
  };
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(KIT_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<KitState>;

    const isValidItem = (item: unknown): item is KitSelectedItem => {
      if (!item || typeof item !== "object") return false;
      const obj = item as Record<string, unknown>;
      return (
        typeof obj.productId === "string" &&
        typeof obj.name === "string" &&
        typeof obj.price === "number" &&
        typeof obj.size === "string"
      );
    };

    const shirt = isValidItem(parsed.shirt) ? parsed.shirt : null;
    const bottom = isValidItem(parsed.bottom) ? parsed.bottom : null;
    const accessory = isValidItem(parsed.accessory) ? parsed.accessory : null;

    let step: KitStep = 1;
    if (parsed.step === "summary" && shirt && bottom && accessory) {
      step = "summary";
    } else if (parsed.step === 3 && shirt && bottom) {
      step = 3;
    } else if (parsed.step === 2 && shirt) {
      step = 2;
    } else if (shirt && bottom && accessory) {
      step = "summary";
    } else if (shirt && bottom) {
      step = 3;
    } else if (shirt) {
      step = 2;
    }

    return { step, shirt, bottom, accessory };
  } catch {
    return empty;
  }
}

function buildWhatsAppKitUrl(params: {
  shirt: KitSelectedItem;
  bottom: KitSelectedItem;
  accessory: KitSelectedItem;
  subtotal: number;
  discount: number;
  finalTotal: number;
  payment: PaymentSelection;
}): string {
  const { shirt, bottom, accessory, subtotal, discount, finalTotal, payment } =
    params;
  const items = [shirt, bottom, accessory];
  const itemLines = items.map(
    (item) =>
      `• 1x ${item.name} — Tam. ${item.size} — ${formatBRL(item.price)}`
  );

  const lines = [
    "Olá, LLSTORE! Quero finalizar meu pedido:",
    "",
    "KIT PROMOCIONAL (10% OFF)",
    ...itemLines,
    "",
    `Subtotal: ${formatBRL(subtotal)}`,
    `Desconto (10% OFF): -${formatBRL(discount)}`,
    `Total final: ${formatBRL(finalTotal)}`,
    `Forma de pagamento: ${formatPaymentSummary(payment)}`,
  ];

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    lines.join("\n")
  )}`;
}

export function MontarKitPage() {
  const [kitState, setKitState] = useState<KitState>(loadInitialKitState);
  const [editingFromSummary, setEditingFromSummary] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<string>("Todos");
  const [subtypeFilter, setSubtypeFilter] = useState<string>("");
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>(
    {}
  );
  const [sizeErrorProductId, setSizeErrorProductId] = useState<string | null>(
    null
  );

  const [payment, setPayment] = useState<PaymentSelection>({
    method: null,
    changeFor: "",
    cardType: "",
  });
  const [paymentError, setPaymentError] = useState(false);

  // Salvar estado do kit separado do carrinho normal
  useEffect(() => {
    try {
      window.localStorage.setItem(KIT_STORAGE_KEY, JSON.stringify(kitState));
    } catch {
      // Ignorar erro de quota
    }
  }, [kitState]);

  // Carregar produtos do catálogo
  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    getProducts({ sort: "newest" })
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((err: Error) => {
        if (active) setErrorMsg(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Sincronizar tamanho pré-preenchido caso o usuário esteja trocando um item já escolhido
  useEffect(() => {
    setSelectedSizes((prev) => {
      const next = { ...prev };
      if (kitState.shirt && !next[kitState.shirt.productId]) {
        next[kitState.shirt.productId] = kitState.shirt.size;
      }
      if (kitState.bottom && !next[kitState.bottom.productId]) {
        next[kitState.bottom.productId] = kitState.bottom.size;
      }
      if (kitState.accessory && !next[kitState.accessory.productId]) {
        next[kitState.accessory.productId] = kitState.accessory.size;
      }
      return next;
    });
  }, [kitState.shirt, kitState.bottom, kitState.accessory]);

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const activeStepDef = useMemo(() => {
    if (kitState.step === "summary") return null;
    return (
      STEP_DEFINITIONS.find((def) => def.step === kitState.step) ??
      STEP_DEFINITIONS[0]
    );
  }, [kitState.step]);

  const stepProducts = useMemo(() => {
    if (!activeStepDef) return [];
    return products.filter((product) =>
      activeStepDef.categories.some((cat) =>
        matchesKitCategory(product.category, cat)
      )
    );
  }, [products, activeStepDef]);

  const subtypeGroup = useMemo(() => {
    if (!activeStepDef || categoryFilter === "Todos") return null;
    return getSubtypeGroupForCategory(categoryFilter);
  }, [activeStepDef, categoryFilter]);

  const visibleSubtypes = useMemo(() => {
    if (!subtypeGroup) return [];
    return subtypeGroup.subtypes.filter((st) =>
      stepProducts.some((p) => st.matches(p))
    );
  }, [subtypeGroup, stepProducts]);

  const selectedSubtype = useMemo(() => {
    if (!subtypeGroup || !subtypeFilter) return null;
    return subtypeGroup.subtypes.find((st) => st.id === subtypeFilter) ?? null;
  }, [subtypeGroup, subtypeFilter]);

  const filteredProducts = useMemo(() => {
    if (!activeStepDef) return [];
    if (categoryFilter === "Todos") return stepProducts;
    if (selectedSubtype) {
      return stepProducts.filter((product) => selectedSubtype.matches(product));
    }
    return stepProducts.filter((product) =>
      matchesKitCategory(product.category, categoryFilter)
    );
  }, [stepProducts, activeStepDef, categoryFilter, selectedSubtype]);

  const allThreeSelected = Boolean(
    kitState.shirt && kitState.bottom && kitState.accessory
  );

  const handleCategoryFilterChange = (cat: string) => {
    setCategoryFilter(cat);
    setSubtypeFilter("");
  };

  const goToStep = (targetStep: KitStep, fromSummary = false) => {
    setCategoryFilter("Todos");
    setSubtypeFilter("");
    setSizeErrorProductId(null);
    setEditingFromSummary(fromSummary);
    setKitState((prev) => ({
      ...prev,
      step: targetStep,
    }));
    scrollToTop();
  };

  const handleBack = () => {
    if (kitState.step === "summary") {
      goToStep(3, false);
    } else if (kitState.step === 3) {
      goToStep(2, false);
    } else if (kitState.step === 2) {
      goToStep(1, false);
    }
  };

  const handleSelectSize = (productId: string, size: string) => {
    setSelectedSizes((prev) => ({ ...prev, [productId]: size }));
    if (sizeErrorProductId === productId) {
      setSizeErrorProductId(null);
    }
  };

  const handleAddPiece = (product: Product) => {
    if (!product.in_stock || !activeStepDef) return;

    const selectableSizes = getProductSelectableSizes(product);
    const chosenSize = selectedSizes[product.id] ?? "";

    if (selectableSizes.length > 0 && !selectableSizes.includes(chosenSize)) {
      setSizeErrorProductId(product.id);
      return;
    }

    const finalSize =
      selectableSizes.length > 0 ? chosenSize : product.sizes[0] || "Único";

    const chosenItem: KitSelectedItem = {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      price: product.price,
      image: product.images[0] ?? "",
      size: finalSize,
    };

    setSizeErrorProductId(null);
    setCategoryFilter("Todos");
    setSubtypeFilter("");

    setKitState((prev) => {
      const nextState: KitState = {
        ...prev,
        [activeStepDef.slot]: chosenItem,
      };

      const isComplete = Boolean(
        nextState.shirt && nextState.bottom && nextState.accessory
      );

      let nextStep: KitStep = "summary";
      if (editingFromSummary && isComplete) {
        nextStep = "summary";
      } else if (activeStepDef.step === 1) {
        nextStep = 2;
      } else if (activeStepDef.step === 2) {
        nextStep = 3;
      } else {
        if (!nextState.shirt) nextStep = 1;
        else if (!nextState.bottom) nextStep = 2;
        else nextStep = "summary";
      }

      return {
        ...nextState,
        step: nextStep,
      };
    });

    setEditingFromSummary(false);
    scrollToTop();
  };

  const handleClearKit = () => {
    setCategoryFilter("Todos");
    setSubtypeFilter("");
    setSizeErrorProductId(null);
    setEditingFromSummary(false);
    setPayment({ method: null, changeFor: "", cardType: "" });
    setPaymentError(false);
    setKitState({
      step: 1,
      shirt: null,
      bottom: null,
      accessory: null,
    });
    scrollToTop();
  };

  const kitPricing = useMemo(() => {
    if (!kitState.shirt || !kitState.bottom || !kitState.accessory) {
      return null;
    }
    const subtotal = Number(
      (
        kitState.shirt.price +
        kitState.bottom.price +
        kitState.accessory.price
      ).toFixed(2)
    );
    const discount = Number((subtotal * 0.1).toFixed(2));
    const finalTotal = Number((subtotal - discount).toFixed(2));
    return { subtotal, discount, finalTotal };
  }, [kitState.shirt, kitState.bottom, kitState.accessory]);

  const handlePaymentChange = (next: PaymentSelection) => {
    setPayment(next);
    if (next.method) {
      setPaymentError(false);
    }
  };

  const whatsappKitUrl = useMemo(() => {
    if (
      !payment.method ||
      !kitState.shirt ||
      !kitState.bottom ||
      !kitState.accessory ||
      !kitPricing
    ) {
      return "#";
    }
    return buildWhatsAppKitUrl({
      shirt: kitState.shirt,
      bottom: kitState.bottom,
      accessory: kitState.accessory,
      subtotal: kitPricing.subtotal,
      discount: kitPricing.discount,
      finalTotal: kitPricing.finalTotal,
      payment,
    });
  }, [
    payment,
    kitState.shirt,
    kitState.bottom,
    kitState.accessory,
    kitPricing,
  ]);

  const handleTrackKitWhatsApp = () => {
    if (
      !payment.method ||
      !kitState.shirt ||
      !kitState.bottom ||
      !kitState.accessory ||
      !kitPricing
    ) {
      return;
    }
    const pieces = [kitState.shirt, kitState.bottom, kitState.accessory];
    trackWhatsAppClick({
      items: pieces.map((piece) => ({
        product_id: piece.productId,
        name: piece.name,
        slug: piece.slug,
        size: piece.size,
        quantity: 1,
        price: piece.price,
      })),
      total: kitPricing.finalTotal,
      paymentMethod: formatPaymentSummary(payment),
    });
  };

  const isSummary =
    kitState.step === "summary" &&
    kitState.shirt !== null &&
    kitState.bottom !== null &&
    kitState.accessory !== null &&
    kitPricing !== null;

  const currentStepNumber = kitState.step === "summary" ? 3 : kitState.step;

  return (
    <div
      className={`bg-background min-h-screen py-8 md:py-14 overflow-x-hidden ${
        isSummary ? "pb-32 lg:pb-16" : "pb-16"
      }`}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-screen-xl space-y-8">
        {/* Top Navigation & Progress Header */}
        <div className="rounded-2xl border border-white/10 bg-card p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {kitState.step !== 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-background px-3 text-xs font-bold uppercase tracking-wider text-zinc-200 hover:border-primary/50 hover:text-primary transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Voltar
                </button>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-[11px] font-black uppercase italic tracking-widest text-primary">
                <Sparkles className="h-3 w-3" />
                {isSummary ? "KIT COMPLETO • 10% OFF" : `Etapa ${currentStepNumber}/3`}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {!isSummary && allThreeSelected && (
                <button
                  type="button"
                  onClick={() => goToStep("summary", false)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary/15 border border-primary/40 px-3 text-xs font-black uppercase italic tracking-wider text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  Ver resumo (10% OFF)
                </button>
              )}
              <Link
                to="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-white hover:border-white/25 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair do kit
              </Link>
            </div>
          </div>

          {/* Visual 3-Step Progress Bar & Chosen Miniatures */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {STEP_DEFINITIONS.map((def) => {
              const selectedItem = kitState[def.slot];
              const isCurrent = !isSummary && kitState.step === def.step;
              const isCompleted = Boolean(selectedItem);
              const canJump =
                isCompleted ||
                def.step <= currentStepNumber ||
                (def.step === 2 && Boolean(kitState.shirt)) ||
                (def.step === 3 && Boolean(kitState.shirt && kitState.bottom));

              return (
                <button
                  key={def.step}
                  type="button"
                  disabled={!canJump}
                  onClick={() => {
                    if (canJump) goToStep(def.step, isSummary);
                  }}
                  className={`group flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 rounded-xl border p-2 sm:p-3 text-center sm:text-left transition-all ${
                    isCurrent
                      ? "border-primary bg-primary/10"
                      : isCompleted
                      ? "border-white/15 bg-background/80 hover:border-primary/50"
                      : "border-white/5 bg-background/40 opacity-60 cursor-not-allowed"
                  }`}
                >
                  <div className="relative h-12 w-12 sm:h-14 sm:w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-zinc-950 flex items-center justify-center">
                    {selectedItem?.image ? (
                      <img
                        src={selectedItem.image}
                        alt={selectedItem.name}
                        className="h-full w-full object-contain p-0.5"
                      />
                    ) : (
                      <span className="text-xs font-black italic text-zinc-500">
                        {def.step}/3
                      </span>
                    )}
                    {isCompleted && (
                      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>

                  <div className="w-full min-w-0 flex-1">
                    <p
                      className={`text-[9px] sm:text-[10px] font-black uppercase italic tracking-wider truncate ${
                        isCurrent || isCompleted
                          ? "text-primary"
                          : "text-muted-foreground"
                      }`}
                    >
                      {def.step}/3 · {def.slotLabel}
                    </p>
                    {selectedItem ? (
                      <>
                        <p className="text-[11px] sm:text-xs font-bold text-white truncate">
                          {selectedItem.name}
                        </p>
                        <p className="text-[9px] sm:text-[10px] text-zinc-400 truncate">
                          Tam. {selectedItem.size} ·{" "}
                          <span className="text-primary font-bold">
                            Trocar
                          </span>
                        </p>
                      </>
                    ) : (
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                        {isCurrent ? "Escolhendo..." : "Pendente"}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary View ("Seu kit está completo") */}
        {isSummary && kitState.shirt && kitState.bottom && kitState.accessory && kitPricing ? (
          <div className="space-y-8">
            <div className="space-y-2 border-b border-white/10 pb-6">
              <p className="text-xs font-black uppercase italic tracking-widest text-primary">
                3/3 Peças Selecionadas
              </p>
              <h1 className="text-3xl sm:text-5xl font-black italic uppercase tracking-tighter text-white leading-none">
                Seu kit está completo
              </h1>
              <p className="text-sm text-muted-foreground">
                Confira as 3 peças abaixo com 10% de desconto exclusivo do kit e
                escolha a forma de pagamento para enviar no WhatsApp.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              {/* 3 Chosen Pieces */}
              <div className="lg:col-span-2 space-y-4">
                {(
                  [
                    { step: 1 as const, label: "Camisa", item: kitState.shirt },
                    {
                      step: 2 as const,
                      label: "Short ou Calça",
                      item: kitState.bottom,
                    },
                    {
                      step: 3 as const,
                      label: "Acessório",
                      item: kitState.accessory,
                    },
                  ] as const
                ).map(({ step, label, item }) => (
                  <div
                    key={step}
                    className="flex gap-4 sm:gap-6 rounded-2xl border border-white/10 bg-card p-4 sm:p-5 items-center"
                  >
                    <div className="relative h-28 w-24 sm:h-32 sm:w-28 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-zinc-950">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-contain p-1.5"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-zinc-600">
                          Sem foto
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
                      <div className="space-y-1.5 min-w-0">
                        <span className="inline-block text-[10px] font-black uppercase italic tracking-widest text-primary">
                          {step}/3 · {label}
                        </span>
                        <h2 className="text-sm sm:text-base font-bold text-foreground line-clamp-2">
                          {item.name}
                        </h2>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                          <span className="font-bold uppercase tracking-wider text-muted-foreground">
                            Tamanho:{" "}
                            <strong className="text-white">{item.size}</strong>
                          </span>
                          <span className="text-sm font-black italic text-primary tabular-nums">
                            {formatBRL(item.price)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => goToStep(step, true)}
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-white/15 bg-background px-4 text-xs font-black uppercase italic tracking-wider text-zinc-200 hover:border-primary hover:text-primary transition-colors self-start sm:self-center"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Trocar
                      </button>
                    </div>
                  </div>
                ))}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={handleClearKit}
                    className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-destructive transition-colors"
                  >
                    Recomeçar kit do zero
                  </button>
                </div>
              </div>

              {/* Order Summary & Payment */}
              <div className="rounded-2xl border border-primary/30 bg-card p-6 space-y-6 lg:sticky lg:top-24 shadow-[0_0_30px_hsl(var(--primary)/0.08)]">
                <h2 className="text-lg font-black italic uppercase tracking-tight border-b border-white/10 pb-4">
                  Resumo do Kit (10% OFF)
                </h2>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Preço normal (3 peças)</span>
                    <span className="line-through tabular-nums">
                      {formatBRL(kitPricing.subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-primary font-bold">
                    <span>Desconto do kit (10% OFF)</span>
                    <span className="tabular-nums">
                      - {formatBRL(kitPricing.discount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Entrega</span>
                    <span className="text-xs uppercase font-bold">
                      A combinar no WhatsApp
                    </span>
                  </div>
                  <div className="border-t border-white/10 pt-3 flex items-center justify-between">
                    <span className="font-black uppercase italic">
                      Total final
                    </span>
                    <span className="text-2xl font-black italic text-primary tabular-nums">
                      {formatBRL(kitPricing.finalTotal)}
                    </span>
                  </div>
                </div>

                <div className="border-t border-white/10 pt-5">
                  <PaymentSelector
                    value={payment}
                    onChange={handlePaymentChange}
                    showError={paymentError}
                  />
                </div>

                {/* Desktop WhatsApp CTA */}
                <div className="hidden lg:block space-y-3">
                  {payment.method ? (
                    <a
                      href={whatsappKitUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleTrackKitWhatsApp}
                      className="flex h-12 w-full items-center justify-center rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors text-center"
                    >
                      Enviar pedido no WhatsApp
                    </a>
                  ) : (
                    <button
                      type="button"
                      aria-disabled="true"
                      onClick={() => setPaymentError(true)}
                      className="flex h-12 w-full items-center justify-center rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground opacity-50 cursor-not-allowed text-center"
                    >
                      Enviar pedido no WhatsApp
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile Sticky Bottom Bar so main CTA is always easy to reach */}
            <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/15 bg-background/95 backdrop-blur-md px-4 py-3 shadow-2xl">
              <div className="flex items-center justify-between gap-3 max-w-screen-xl mx-auto">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground line-through tabular-nums leading-none">
                    {formatBRL(kitPricing.subtotal)}
                  </p>
                  <p className="text-lg font-black italic text-primary tabular-nums leading-tight">
                    {formatBRL(kitPricing.finalTotal)}
                  </p>
                </div>

                {payment.method ? (
                  <a
                    href={whatsappKitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleTrackKitWhatsApp}
                    className="flex-1 flex h-12 items-center justify-center rounded-xl bg-primary px-4 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors text-center"
                  >
                    Enviar pedido no WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    aria-disabled="true"
                    onClick={() => {
                      setPaymentError(true);
                      const paymentHeading = document.querySelector(
                        '[aria-label="Como você vai pagar?"]'
                      );
                      paymentHeading?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                    }}
                    className="flex-1 flex h-12 items-center justify-center rounded-xl bg-primary px-4 text-xs font-black uppercase italic tracking-widest text-primary-foreground opacity-70 text-center"
                  >
                    Enviar pedido no WhatsApp
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : activeStepDef ? (
          /* Step Selection View (1/3, 2/3, 3/3) */
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
              <div className="space-y-2">
                <h1 className="text-3xl sm:text-5xl font-black italic uppercase tracking-tighter text-primary leading-none">
                  {activeStepDef.title}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {activeStepDef.subtitle}
                </p>
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                {loading
                  ? "Carregando peças..."
                  : `${filteredProducts.length} ${
                      filteredProducts.length === 1
                        ? "peça disponível"
                        : "peças disponíveis"
                    }`}
              </p>
            </div>

            {/* Category Filter Tabs & Subtypes for current step */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCategoryFilterChange("Todos")}
                  className={`px-4 py-2 rounded-lg text-xs font-black uppercase italic tracking-wider transition-colors whitespace-nowrap ${
                    categoryFilter === "Todos"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card border border-white/10 text-zinc-300 hover:border-primary/50 hover:text-primary"
                  }`}
                >
                  Todos
                </button>

                {activeStepDef.categories.map((cat) => {
                  const isActive = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryFilterChange(cat)}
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
              </div>

              {subtypeGroup && visibleSubtypes.length > 0 && (
                <div className="w-full min-w-0">
                  <div
                    aria-label="Filtrar por tipo"
                    className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-1"
                  >
                    <button
                      type="button"
                      onClick={() => setSubtypeFilter("")}
                      className={`shrink-0 px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase italic tracking-wider transition-colors whitespace-nowrap ${
                        subtypeFilter === ""
                          ? "bg-primary/20 border border-primary text-primary"
                          : "bg-card/60 border border-white/10 text-zinc-400 hover:border-primary/50 hover:text-primary"
                      }`}
                    >
                      {subtypeGroup.allLabel}
                    </button>

                    {visibleSubtypes.map((st) => {
                      const isActive = subtypeFilter === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setSubtypeFilter(st.id)}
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
                    <div className="p-4 space-y-3">
                      <div className="h-3 w-24 rounded bg-zinc-800" />
                      <div className="h-4 w-3/4 rounded bg-zinc-800" />
                      <div className="h-10 w-full rounded bg-zinc-800" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-card p-12 text-center space-y-4">
                <ShoppingBag className="h-10 w-10 text-muted-foreground mx-auto" />
                <h2 className="text-xl font-black italic uppercase tracking-tight">
                  Nenhuma peça nesta categoria
                </h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Tente outro filtro acima para ver todas as peças desta etapa.
                </p>
                {(categoryFilter !== "Todos" || subtypeFilter !== "") && (
                  <button
                    type="button"
                    onClick={() => handleCategoryFilterChange("Todos")}
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    Ver Todas da Etapa
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                {filteredProducts.map((product) => {
                  const selectableSizes = getProductSelectableSizes(product);
                  const chosenSize = selectedSizes[product.id] ?? "";
                  const hasSizeError = sizeErrorProductId === product.id;
                  const isCurrentlyInSlot =
                    kitState[activeStepDef.slot]?.productId === product.id;
                  const buttonLabel = product.in_stock
                    ? getAddButtonLabel(product.category)
                    : "Esgotado";

                  return (
                    <div
                      key={product.id}
                      className={`flex flex-col rounded-2xl border bg-card overflow-hidden transition-all duration-300 ${
                        isCurrentlyInSlot
                          ? "border-primary shadow-[0_0_24px_hsl(var(--primary)/0.18)]"
                          : "border-white/5 hover:border-primary/40"
                      }`}
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-950">
                        {product.images[0] ? (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            loading="lazy"
                            className={`h-full w-full object-contain p-2 ${
                              !product.in_stock ? "opacity-50 grayscale-[40%]" : ""
                            }`}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs font-bold uppercase tracking-widest text-zinc-600">
                            Sem foto
                          </div>
                        )}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                        {!product.in_stock && (
                          <span className="absolute top-3 left-3 rounded-md bg-black/90 border border-white/20 px-2.5 py-1 text-[10px] font-black uppercase italic tracking-widest text-white">
                            ESGOTADO
                          </span>
                        )}
                        {isCurrentlyInSlot && (
                          <span className="absolute top-3 right-3 rounded-md bg-primary px-2.5 py-1 text-[10px] font-black uppercase italic tracking-widest text-primary-foreground">
                            No seu kit
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-4 gap-4">
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                            {product.brand ? `${product.brand} · ` : ""}
                            {product.category}
                          </p>
                          <h2 className="text-sm font-bold text-foreground line-clamp-2">
                            {product.name}
                          </h2>
                          <div className="flex items-baseline gap-2 pt-0.5">
                            <p className="text-base font-black italic text-primary tabular-nums">
                              {formatBRL(product.price)}
                            </p>
                            {product.old_price &&
                              product.old_price > product.price && (
                                <p className="text-xs text-muted-foreground line-through tabular-nums">
                                  {formatBRL(product.old_price)}
                                </p>
                              )}
                          </div>
                        </div>

                        <div className="space-y-3">
                          {selectableSizes.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="block text-[10px] font-black uppercase tracking-widest text-zinc-400">
                                Escolha o tamanho:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {selectableSizes.map((size) => {
                                  const isSelected = chosenSize === size;
                                  return (
                                    <button
                                      key={size}
                                      type="button"
                                      disabled={!product.in_stock}
                                      onClick={() =>
                                        handleSelectSize(product.id, size)
                                      }
                                      className={`h-9 min-w-[2.5rem] px-2.5 rounded-lg border text-xs font-black uppercase tracking-wider transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                        isSelected
                                          ? "border-primary bg-primary text-primary-foreground"
                                          : hasSizeError
                                          ? "border-red-500/70 bg-background text-zinc-200 hover:border-primary"
                                          : "border-white/10 bg-background text-zinc-300 hover:border-primary/60 hover:text-primary"
                                      }`}
                                    >
                                      {size}
                                    </button>
                                  );
                                })}
                              </div>
                              {hasSizeError && (
                                <p
                                  role="alert"
                                  className="text-[11px] font-semibold text-red-500"
                                >
                                  Selecione um tamanho antes de adicionar.
                                </p>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={!product.in_stock}
                            onClick={() => handleAddPiece(product)}
                            className="flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            {buttonLabel}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
