import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Loader2,
  Package,
  RefreshCw,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Undo2,
} from "lucide-react";
import type { Product } from "../../lib/products";
import {
  deleteWhatsAppClick,
  getWhatsAppClicks,
  updateWhatsAppClickSold,
  type ReportPeriod,
  type WhatsAppClickRecord,
} from "../../lib/whatsappClicks";
import { formatBRL } from "../../lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";

const PERIOD_OPTIONS: { id: ReportPeriod; label: string }[] = [
  { id: "today", label: "Hoje" },
  { id: "7d", label: "7 dias" },
  { id: "30d", label: "30 dias" },
  { id: "all", label: "Tudo" },
];

interface ReportsTabProps {
  products: Product[];
}

function formatDateTime(iso: string): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizePaymentGroup(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (lower.startsWith("pix")) return "Pix";
  if (lower.startsWith("dinheiro")) return "Dinheiro";
  if (lower.startsWith("cart")) return "Cartão";
  return raw.trim() || "Não informado";
}

export function ReportsTab({ products }: ReportsTabProps) {
  const [period, setPeriod] = useState<ReportPeriod>("30d");
  const [clicks, setClicks] = useState<WhatsAppClickRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [togglingSoldId, setTogglingSoldId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<WhatsAppClickRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadClicks = useCallback(async (selectedPeriod: ReportPeriod) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await getWhatsAppClicks(selectedPeriod);
      setClicks(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao carregar relatórios."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClicks(period);
  }, [period, loadClicks]);

  const productLookup = useMemo(() => {
    const byId = new Map<string, Product>();
    const bySlug = new Map<string, Product>();
    for (const p of products) {
      byId.set(p.id, p);
      if (p.slug) bySlug.set(p.slug, p);
    }
    return { byId, bySlug };
  }, [products]);

  const analytics = useMemo(() => {
    const totalClicks = clicks.length;
    let totalCartValue = 0;
    let soldCount = 0;
    let soldValue = 0;

    const productMap = new Map<
      string,
      {
        productId: string;
        name: string;
        image: string;
        ordersCount: number;
        units: number;
        soldUnits: number;
      }
    >();

    const kitMap = new Map<
      string,
      {
        comboKey: string;
        productNames: string[];
        ordersCount: number;
        soldCount: number;
      }
    >();

    const paymentMap = new Map<string, number>();
    const sizeMap = new Map<string, number>();

    for (const click of clicks) {
      totalCartValue += click.total;
      if (click.sold) {
        soldCount += 1;
        soldValue += click.total;
      }

      const payGroup = normalizePaymentGroup(click.payment_method);
      paymentMap.set(payGroup, (paymentMap.get(payGroup) ?? 0) + 1);

      const seenProductsInClick = new Set<string>();
      const kitProductNames = new Map<string, string>();

      for (const item of click.items) {
        const pid = item.product_id || item.slug || item.name;
        const catalogProduct =
          productLookup.byId.get(item.product_id) ??
          productLookup.bySlug.get(item.slug);

        const itemName = item.name || catalogProduct?.name || "Produto";
        const itemImage = catalogProduct?.images[0] ?? "";
        const qty = Math.max(0, item.quantity || 0);

        if (!productMap.has(pid)) {
          productMap.set(pid, {
            productId: pid,
            name: itemName,
            image: itemImage,
            ordersCount: 0,
            units: 0,
            soldUnits: 0,
          });
        }

        const entry = productMap.get(pid)!;
        if (!entry.image && itemImage) {
          entry.image = itemImage;
        }
        if (!seenProductsInClick.has(pid)) {
          entry.ordersCount += 1;
          seenProductsInClick.add(pid);
        }
        entry.units += qty;
        if (click.sold) {
          entry.soldUnits += qty;
        }

        if (item.size) {
          sizeMap.set(item.size, (sizeMap.get(item.size) ?? 0) + qty);
        }

        if (pid) {
          kitProductNames.set(pid, itemName);
        }
      }

      // Kits: combinações com 2 ou mais produtos diferentes
      if (kitProductNames.size >= 2) {
        const key =
          click.combo_key || Array.from(kitProductNames.keys()).sort().join("+");
        if (!kitMap.has(key)) {
          kitMap.set(key, {
            comboKey: key,
            productNames: Array.from(kitProductNames.values()),
            ordersCount: 0,
            soldCount: 0,
          });
        }
        const kit = kitMap.get(key)!;
        kit.ordersCount += 1;
        if (click.sold) {
          kit.soldCount += 1;
        }
      }
    }

    const conversionRate =
      totalClicks > 0 ? (soldCount / totalClicks) * 100 : 0;

    const productRanking = Array.from(productMap.values()).sort(
      (a, b) => b.ordersCount - a.ordersCount || b.units - a.units
    );

    const kitRanking = Array.from(kitMap.values()).sort(
      (a, b) => b.ordersCount - a.ordersCount || b.soldCount - a.soldCount
    );

    const paymentStats = Array.from(paymentMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

    const totalSizeUnits = Array.from(sizeMap.values()).reduce(
      (sum, c) => sum + c,
      0
    );
    const sizeStats = Array.from(sizeMap.entries())
      .map(([size, count]) => ({ size, count }))
      .sort((a, b) => b.count - a.count);

    return {
      totalClicks,
      totalCartValue,
      soldCount,
      soldValue,
      conversionRate,
      productRanking,
      kitRanking,
      paymentStats,
      sizeStats,
      totalSizeUnits,
    };
  }, [clicks, productLookup]);

  const handleToggleSold = async (click: WhatsAppClickRecord) => {
    setTogglingSoldId(click.id);
    setErrorMsg(null);
    try {
      const updated = await updateWhatsAppClickSold(click.id, !click.sold);
      setClicks((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao atualizar venda."
      );
    } finally {
      setTogglingSoldId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteWhatsAppClick(deleteTarget.id);
      setClicks((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao excluir registro."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Period Filter & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`h-9 px-4 rounded-lg text-xs font-black uppercase italic tracking-wider transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-white/10 bg-card text-zinc-300 hover:border-primary/50 hover:text-primary"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadClicks(period)}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-white/10 bg-card px-3.5 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-primary/50 hover:text-primary transition-colors disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-mono text-red-400 break-words"
        >
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      ) : clicks.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-card p-12 text-center space-y-3">
          <BarChart3 className="h-10 w-10 text-muted-foreground mx-auto" />
          <p className="text-base font-black italic uppercase">
            Nenhum clique registrado neste período
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Quando clientes clicarem em &quot;Finalizar pelo WhatsApp&quot; no carrinho ou
            em &quot;Comprar agora&quot;, os pedidos aparecerão aqui.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-white/10 bg-card p-4 space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Total de cliques
              </p>
              <p className="text-2xl font-black italic text-white tabular-nums">
                {analytics.totalClicks}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-card p-4 space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Valor dos carrinhos
              </p>
              <p className="text-xl sm:text-2xl font-black italic text-primary tabular-nums">
                {formatBRL(analytics.totalCartValue)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-card p-4 space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Vendas marcadas
              </p>
              <p className="text-2xl font-black italic text-green-400 tabular-nums">
                {analytics.soldCount}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-card p-4 space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Valor vendido
              </p>
              <p className="text-xl sm:text-2xl font-black italic text-green-400 tabular-nums">
                {formatBRL(analytics.soldValue)}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/10 bg-card p-4 space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-primary" />
                Conversão
              </p>
              <p className="text-2xl font-black italic text-primary tabular-nums">
                {analytics.conversionRate.toFixed(1).replace(".", ",")}%
              </p>
            </div>
          </div>

          {/* Product Ranking & Kits Ranking */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Ranking por Produto */}
            <section className="rounded-2xl border border-white/10 bg-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-sm font-black italic uppercase tracking-wider text-primary flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4" />
                  Ranking por Produto
                </h2>
                <span className="text-[11px] font-bold text-muted-foreground">
                  {analytics.productRanking.length} itens
                </span>
              </div>

              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {analytics.productRanking.map((item, idx) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-background/70 p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-black italic text-primary w-5 shrink-0 tabular-nums">
                        #{idx + 1}
                      </span>
                      <div className="h-12 w-10 shrink-0 overflow-hidden rounded-md bg-zinc-900 border border-white/10">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[9px] text-zinc-600">
                            -
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-white truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {item.ordersCount}{" "}
                          {item.ordersCount === 1 ? "pedido" : "pedidos"} ·{" "}
                          {item.units} un.
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-black italic text-green-400 tabular-nums">
                        {item.soldUnits} vend.
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Ranking de Kits */}
            <section className="rounded-2xl border border-white/10 bg-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-sm font-black italic uppercase tracking-wider text-primary flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Ranking de Kits (2+ produtos)
                </h2>
                <span className="text-[11px] font-bold text-muted-foreground">
                  {analytics.kitRanking.length} kits
                </span>
              </div>

              {analytics.kitRanking.length === 0 ? (
                <p className="text-xs text-muted-foreground py-8 text-center">
                  Nenhuma combinação com 2 ou mais produtos diferentes neste
                  período.
                </p>
              ) : (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {analytics.kitRanking.map((kit, idx) => (
                    <div
                      key={kit.comboKey}
                      className="rounded-xl border border-white/5 bg-background/70 p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                          <span className="text-primary font-black italic mr-2">
                            #{idx + 1}
                          </span>
                          {kit.productNames.join(" + ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground tabular-nums">
                        <span>
                          <strong className="text-white">
                            {kit.ordersCount}
                          </strong>{" "}
                          {kit.ordersCount === 1 ? "vez pedido" : "vezes pedido"}
                        </span>
                        <span>·</span>
                        <span className="text-green-400 font-semibold">
                          {kit.soldCount}{" "}
                          {kit.soldCount === 1 ? "vendido" : "vendidos"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Payment Methods & Top Sizes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-white/10 bg-card p-5 space-y-4">
              <h2 className="text-sm font-black italic uppercase tracking-wider text-primary border-b border-white/10 pb-3">
                Formas de Pagamento
              </h2>
              <div className="space-y-3">
                {analytics.paymentStats.map((stat) => {
                  const pct =
                    analytics.totalClicks > 0
                      ? Math.round((stat.count / analytics.totalClicks) * 100)
                      : 0;
                  return (
                    <div key={stat.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">
                          {stat.label}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {stat.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-card p-5 space-y-4">
              <h2 className="text-sm font-black italic uppercase tracking-wider text-primary border-b border-white/10 pb-3">
                Tamanhos Mais Pedidos
              </h2>
              <div className="space-y-3">
                {analytics.sizeStats.map((stat) => {
                  const pct =
                    analytics.totalSizeUnits > 0
                      ? Math.round((stat.count / analytics.totalSizeUnits) * 100)
                      : 0;
                  return (
                    <div key={stat.size} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white uppercase">
                          Tam. {stat.size}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {stat.count} un. ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Recent Orders List */}
          <section className="rounded-2xl border border-white/10 bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-sm font-black italic uppercase tracking-wider text-primary">
                Pedidos Recentes no WhatsApp
              </h2>
              <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
                {clicks.length} registros
              </span>
            </div>

            <div className="space-y-3">
              {clicks.map((click) => (
                <div
                  key={click.id}
                  className="rounded-xl border border-white/10 bg-background/70 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-zinc-300 tabular-nums">
                        {formatDateTime(click.created_at)}
                      </span>
                      <span className="rounded bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-300">
                        {click.payment_method}
                      </span>
                      {click.sold && (
                        <span className="inline-flex items-center gap-1 rounded bg-green-500/15 px-2 py-0.5 text-[10px] font-black uppercase italic text-green-400">
                          <CheckCircle2 className="h-3 w-3" />
                          Vendido
                        </span>
                      )}
                    </div>

                    <span className="text-base font-black italic text-primary tabular-nums">
                      {formatBRL(click.total)}
                    </span>
                  </div>

                  <ul className="space-y-1 text-xs text-zinc-300">
                    {click.items.map((item, idx) => (
                      <li key={`${click.id}-${idx}`}>
                        • {item.quantity}x <strong>{item.name}</strong> — Tam.{" "}
                        {item.size} ({formatBRL(item.price * item.quantity)})
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-white/5">
                    <button
                      type="button"
                      disabled={togglingSoldId === click.id}
                      onClick={() => void handleToggleSold(click)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-black uppercase italic tracking-wider transition-colors disabled:opacity-50 ${
                        click.sold
                          ? "border border-white/10 bg-card text-zinc-300 hover:text-white"
                          : "bg-primary text-primary-foreground hover:bg-primary/90"
                      }`}
                    >
                      {togglingSoldId === click.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : click.sold ? (
                        <Undo2 className="h-3.5 w-3.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {click.sold ? "Desfazer" : "Marcar como vendido"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(click)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-card px-3 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:border-red-500/40 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="bg-card border-white/10 text-foreground sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black italic uppercase tracking-tighter text-xl">
              Excluir registro?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground pt-1">
              Tem certeza que deseja excluir este clique de{" "}
              <strong className="text-white">
                {deleteTarget ? formatBRL(deleteTarget.total) : ""}
              </strong>
              ? Essa ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="h-10 px-4 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-red-600 px-5 text-xs font-black uppercase italic tracking-wider text-white hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              {deleting ? "Excluindo..." : "Sim, excluir"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
