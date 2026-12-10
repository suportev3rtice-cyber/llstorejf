import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import {
  getProductBySlug,
  getRelatedProducts,
  type Product,
} from "../lib/products";
import { useCart } from "../context/CartContext";
import { formatBRL } from "../lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import {
  buildWhatsAppOrderUrl,
  formatPaymentSummary,
  PaymentSelector,
  type PaymentSelection,
} from "../components/PaymentSelector";
import { trackWhatsAppClick } from "../lib/whatsappClicks";

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { addItem } = useCart();

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [buyNowOpen, setBuyNowOpen] = useState(false);
  const [payment, setPayment] = useState<PaymentSelection>({
    method: null,
    changeFor: "",
    cardType: "",
  });
  const [paymentError, setPaymentError] = useState(false);

  useEffect(() => {
    let active = true;
    if (!slug) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    getProductBySlug(slug)
      .then(async (found) => {
        if (!active) return;
        setProduct(found);
        if (found) {
          setSelectedImage(0);
          setSelectedSize(found.sizes[0] ?? "M");
          setQuantity(1);
          const rel = await getRelatedProducts(found, 4);
          if (active) setRelated(rel);
        }
      })
      .catch((err: Error) => {
        if (active) {
          setProduct(null);
          setErrorMsg(err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="bg-background min-h-screen py-10 md:py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-screen-xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 animate-pulse">
            <div className="aspect-[4/5] w-full rounded-2xl bg-zinc-900" />
            <div className="space-y-6 py-4">
              <div className="h-4 w-32 rounded bg-zinc-800" />
              <div className="h-10 w-3/4 rounded bg-zinc-800" />
              <div className="h-8 w-32 rounded bg-zinc-800" />
              <div className="h-24 w-full rounded bg-zinc-900" />
              <div className="h-12 w-full rounded bg-zinc-800" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="bg-background min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4 rounded-2xl border border-red-500/40 bg-card p-8">
          <h1 className="text-xl font-black italic uppercase text-red-400">
            Erro ao carregar produto
          </h1>
          <p className="text-sm text-red-300 font-mono break-words">
            {errorMsg}
          </p>
          <Link
            to="/catalog"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Voltar ao Catálogo
          </Link>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-background min-h-[70vh] flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-black italic uppercase tracking-tighter text-primary">
            Produto não encontrado
          </h1>
          <p className="text-sm text-muted-foreground">
            Esta peça pode ter saído de estoque ou o link está incorreto.
          </p>
          <Link
            to="/catalog"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Voltar ao Catálogo
          </Link>
        </div>
      </div>
    );
  }

  const availableSizes = product.sizes.length > 0 ? product.sizes : ["Único"];
  const activeSize = selectedSize || availableSizes[0];
  const orderTotal = product.price * quantity;
  const isAvailable = product.in_stock;

  const handleAddToCart = () => {
    if (!isAvailable) return;
    addItem(product, activeSize, quantity);
  };

  const handleOpenBuyNow = () => {
    if (!isAvailable) return;
    setPayment({ method: null, changeFor: "", cardType: "" });
    setPaymentError(false);
    setBuyNowOpen(true);
  };

  const handlePaymentChange = (next: PaymentSelection) => {
    setPayment(next);
    if (next.method) {
      setPaymentError(false);
    }
  };

  const whatsappBuyNowUrl = payment.method
    ? buildWhatsAppOrderUrl(
        [
          {
            nome: product.name,
            tamanho: activeSize,
            quantidade: quantity,
            preco: product.price,
          },
        ],
        orderTotal,
        payment
      )
    : "#";

  return (
    <div className="bg-background min-h-screen py-10 md:py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-screen-xl space-y-16">
        <div>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Catálogo
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
          {/* Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
              {product.images[selectedImage] ?? product.images[0] ? (
                <img
                  src={product.images[selectedImage] ?? product.images[0]}
                  alt={product.name}
                  className={`h-full w-full object-cover ${
                    !isAvailable ? "opacity-60 grayscale-[35%]" : ""
                  }`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs font-bold uppercase tracking-widest text-zinc-600">
                  Sem foto
                </div>
              )}

              {!isAvailable && (
                <span className="absolute top-4 left-4 rounded-md bg-black/90 border border-white/20 px-3 py-1.5 text-xs font-black uppercase italic tracking-widest text-white">
                  ESGOTADO
                </span>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, index) => (
                  <button
                    key={`${img}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border transition-colors ${
                      selectedImage === index
                        ? "border-primary"
                        : "border-white/10 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="space-y-8">
            <div className="space-y-3 border-b border-white/10 pb-6">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs font-bold uppercase tracking-widest text-primary">
                  {product.brand ? `${product.brand} · ` : ""}
                  {product.category}
                </p>
                {!isAvailable && (
                  <span className="rounded bg-destructive/20 border border-destructive/40 px-2 py-0.5 text-[10px] font-black uppercase italic tracking-widest text-destructive">
                    ESGOTADO
                  </span>
                )}
              </div>
              <h1 className="text-3xl md:text-4xl font-black italic uppercase tracking-tighter leading-tight">
                {product.name}
              </h1>
              <div className="flex items-baseline gap-3 pt-1">
                <p className="text-2xl md:text-3xl font-black italic text-primary tabular-nums">
                  {formatBRL(product.price)}
                </p>
                {product.old_price && product.old_price > product.price && (
                  <p className="text-base text-muted-foreground line-through tabular-nums">
                    {formatBRL(product.old_price)}
                  </p>
                )}
              </div>
            </div>

            {product.description && (
              <p className="text-sm md:text-base text-zinc-400 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            )}

            {/* Size Selector */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase italic tracking-widest text-zinc-300">
                  Tamanho
                </span>
                <span className="text-xs text-muted-foreground">
                  Selecionado:{" "}
                  <strong className="text-white">{activeSize}</strong>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {availableSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => setSelectedSize(size)}
                    className={`h-11 min-w-[3.25rem] px-4 rounded-lg border text-xs font-black uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      activeSize === size
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-white/10 bg-card text-zinc-300 hover:border-primary/50 hover:text-primary"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity, Add to Cart & Buy Now */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-4">
                <div className="flex items-center rounded-lg border border-white/10 bg-card">
                  <button
                    type="button"
                    disabled={!isAvailable}
                    aria-label="Diminuir quantidade"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-12 w-10 flex items-center justify-center text-zinc-300 hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={!isAvailable}
                    aria-label="Aumentar quantidade"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="h-12 w-10 flex items-center justify-center text-zinc-300 hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={handleAddToCart}
                  className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingCart className="h-4 w-4" />
                  {isAvailable ? "Adicionar ao Carrinho" : "Esgotado"}
                </button>
              </div>

              <button
                type="button"
                disabled={!isAvailable}
                onClick={handleOpenBuyNow}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-primary/50 bg-primary/10 text-xs font-black uppercase italic tracking-widest text-primary hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-primary/10 disabled:hover:text-primary"
              >
                <Zap className="h-4 w-4" />
                {isAvailable ? "Comprar agora" : "Indisponível no momento"}
              </button>

              <Link
                to="/cart"
                className="flex h-11 w-full items-center justify-center rounded-lg border border-white/10 bg-card text-xs font-bold uppercase tracking-widest text-zinc-300 hover:border-primary/50 hover:text-primary transition-colors"
              >
                Ir para o Carrinho
              </Link>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="space-y-6 pt-8 border-t border-white/10">
            <h2 className="text-2xl font-black italic uppercase tracking-tighter">
              Você também pode curtir
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/product/${item.slug}`}
                  className="group block rounded-2xl border border-white/5 bg-card overflow-hidden transition-all duration-300 hover:border-primary/50"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-900">
                    {item.images[0] ? (
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-zinc-600">
                        Sem foto
                      </div>
                    )}
                    {!item.in_stock && (
                      <span className="absolute top-3 left-3 rounded-md bg-black/90 border border-white/20 px-2 py-0.5 text-[10px] font-black uppercase italic text-white">
                        ESGOTADO
                      </span>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                      {item.brand || item.category}
                    </p>
                    <h3 className="text-sm font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-sm font-black italic text-primary tabular-nums">
                      {formatBRL(item.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Buy Now Payment Dialog */}
      <Dialog open={buyNowOpen} onOpenChange={setBuyNowOpen}>
        <DialogContent className="bg-card border-white/10 text-foreground sm:max-w-md space-y-2">
          <DialogHeader>
            <DialogTitle className="font-black italic uppercase tracking-tighter text-xl">
              Comprar Agora
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {quantity}x {product.name} · Tam. {activeSize} ·{" "}
              <strong className="text-primary tabular-nums">
                {formatBRL(orderTotal)}
              </strong>
            </DialogDescription>
          </DialogHeader>

          <div className="pt-2">
            <PaymentSelector
              value={payment}
              onChange={handlePaymentChange}
              showError={paymentError}
            />
          </div>

          <div className="pt-2">
            {payment.method ? (
              <a
                href={whatsappBuyNowUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (payment.method) {
                    trackWhatsAppClick({
                      items: [
                        {
                          product_id: product.id,
                          name: product.name,
                          slug: product.slug,
                          size: activeSize,
                          quantity,
                          price: product.price,
                        },
                      ],
                      total: orderTotal,
                      paymentMethod: formatPaymentSummary(payment),
                    });
                  }
                  setBuyNowOpen(false);
                }}
                className="flex h-12 w-full items-center justify-center rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors text-center"
              >
                Finalizar pelo WhatsApp
              </a>
            ) : (
              <button
                type="button"
                aria-disabled="true"
                onClick={() => setPaymentError(true)}
                className="flex h-12 w-full items-center justify-center rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground opacity-50 cursor-not-allowed text-center"
              >
                Finalizar pelo WhatsApp
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
