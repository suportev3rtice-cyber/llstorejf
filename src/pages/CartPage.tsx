import { useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatBRL } from "../lib/utils";
import {
  buildWhatsAppOrderUrl,
  formatPaymentSummary,
  PaymentSelector,
  type PaymentSelection,
} from "../components/PaymentSelector";
import { trackWhatsAppClick } from "../lib/whatsappClicks";

export function CartPage() {
  const { items, totalItems, totalPrice, updateQuantity, removeItem, clearCart } =
    useCart();

  const [payment, setPayment] = useState<PaymentSelection>({
    method: null,
    changeFor: "",
    cardType: "",
  });
  const [paymentError, setPaymentError] = useState(false);

  const handlePaymentChange = (next: PaymentSelection) => {
    setPayment(next);
    if (next.method) {
      setPaymentError(false);
    }
  };

  const whatsappUrl = payment.method
    ? buildWhatsAppOrderUrl(items, totalPrice, payment)
    : "#";

  const handleTrackWhatsApp = () => {
    if (!payment.method || items.length === 0) return;
    trackWhatsAppClick({
      items: items.map((item) => ({
        product_id: item.productId,
        name: item.nome,
        slug: item.slug,
        size: item.tamanho,
        quantity: item.quantidade,
        price: item.preco,
      })),
      total: totalPrice,
      paymentMethod: formatPaymentSummary(payment),
    });
  };

  return (
    <div className="bg-background min-h-screen py-10 md:py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-screen-xl space-y-10">
        <div className="flex items-end justify-between border-b border-white/10 pb-6">
          <div className="space-y-1">
            <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-primary leading-none">
              CARRINHO
            </h1>
            <p className="text-sm text-muted-foreground">
              {totalItems}{" "}
              {totalItems === 1 ? "item selecionado" : "itens selecionados"}
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-destructive transition-colors"
            >
              Limpar carrinho
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-card p-12 text-center space-y-5">
            <ShoppingBag className="h-12 w-12 text-muted-foreground mx-auto" />
            <div className="space-y-2">
              <h2 className="text-xl font-black italic uppercase tracking-tight">
                Seu carrinho está vazio
              </h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Explore nosso catálogo e escolha as peças que combinam com o seu
                estilo.
              </p>
            </div>
            <Link
              to="/catalog"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-8 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Explorar Catálogo
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.tamanho}`}
                  className="flex gap-4 sm:gap-6 rounded-2xl border border-white/10 bg-card p-4 sm:p-5"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    className="relative h-28 w-24 sm:h-32 sm:w-28 shrink-0 overflow-hidden rounded-xl bg-zinc-900"
                  >
                    <img
                      src={item.imagem}
                      alt={item.nome}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <Link
                          to={`/product/${item.slug}`}
                          className="text-sm sm:text-base font-bold text-foreground hover:text-primary transition-colors line-clamp-2"
                        >
                          {item.nome}
                        </Link>
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Tamanho: <span className="text-white">{item.tamanho}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId, item.tamanho)}
                        aria-label={`Remover ${item.nome}`}
                        className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center rounded-lg border border-white/10 bg-background">
                        <button
                          type="button"
                          aria-label="Diminuir quantidade"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.tamanho,
                              item.quantidade - 1
                            )
                          }
                          className="h-8 w-8 flex items-center justify-center text-zinc-300 hover:text-primary transition-colors"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold tabular-nums">
                          {item.quantidade}
                        </span>
                        <button
                          type="button"
                          aria-label="Aumentar quantidade"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.tamanho,
                              item.quantidade + 1
                            )
                          }
                          className="h-8 w-8 flex items-center justify-center text-zinc-300 hover:text-primary transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-base font-black italic text-primary tabular-nums">
                        {formatBRL(item.preco * item.quantidade)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/10 bg-card p-6 space-y-6 lg:sticky lg:top-24">
              <h2 className="text-lg font-black italic uppercase tracking-tight border-b border-white/10 pb-4">
                Resumo do Pedido
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Itens ({totalItems})</span>
                  <span className="tabular-nums">{formatBRL(totalPrice)}</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Entrega</span>
                  <span className="text-xs uppercase font-bold">
                    A combinar no WhatsApp
                  </span>
                </div>
                <div className="border-t border-white/10 pt-3 flex items-center justify-between">
                  <span className="font-black uppercase italic">Total</span>
                  <span className="text-2xl font-black italic text-primary tabular-nums">
                    {formatBRL(totalPrice)}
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

              <div className="space-y-3">
                {payment.method ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleTrackWhatsApp}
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
                <Link
                  to="/catalog"
                  className="flex h-10 w-full items-center justify-center rounded-lg border border-white/10 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:border-primary/50 hover:text-primary transition-colors"
                >
                  Continuar Comprando
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
