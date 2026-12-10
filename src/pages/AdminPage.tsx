import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Edit3,
  Layers,
  Loader2,
  LogOut,
  Package,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  deleteProduct,
  getProducts,
  updateProduct,
  type Product,
} from "../lib/products";
import { supabase } from "../lib/supabase";
import { formatBRL } from "../lib/utils";
import { ProductForm } from "../components/admin/ProductForm";
import { BatchUploadForm } from "../components/admin/BatchUploadForm";
import { ReportsTab } from "../components/admin/ReportsTab";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";

type AdminView = "list" | "create" | "edit" | "batch" | "reports";

export function AdminPage() {
  const navigate = useNavigate();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [view, setView] = useState<AdminView>("list");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [searchFilter, setSearchFilter] = useState("");
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setIsAuthed(Boolean(data.session));
      setUserEmail(data.session?.user?.email ?? null);
      setAuthChecked(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setIsAuthed(Boolean(session));
        setUserEmail(session?.user?.email ?? null);
        if (!session) {
          navigate("/admin/login", { replace: true });
        }
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [navigate]);

  const loadProducts = useCallback(async () => {
    setLoadingList(true);
    setErrorMsg(null);
    try {
      const data = await getProducts({ sort: "newest", includeZeroPrice: true });
      setProducts(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao carregar produtos."
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthed) {
      void loadProducts();
    }
  }, [isAuthed, loadProducts]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/admin/login", { replace: true });
  };

  const handleQuickToggleStock = async (product: Product) => {
    setTogglingId(product.id);
    setErrorMsg(null);
    try {
      const updated = await updateProduct(product.id, {
        in_stock: !product.in_stock,
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao atualizar estoque."
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteProduct(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setBannerMsg(`"${deleteTarget.name}" foi apagado.`);
      setDeleteTarget(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao apagar produto."
      );
    } finally {
      setDeleting(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="bg-background min-h-[75vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthed) {
    return <Navigate to="/admin/login" replace />;
  }

  const filteredProducts = products.filter((p) => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.category} ${p.brand ?? ""}`.toLowerCase().includes(q);
  });

  return (
    <div className="bg-background min-h-screen py-8 md:py-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-screen-xl space-y-6">
        {/* Top Admin Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-[10px] font-black uppercase italic tracking-widest text-primary">
              Administração · {userEmail}
            </p>
            <h1 className="text-3xl md:text-4xl font-black italic uppercase tracking-tighter">
              GERENCIAR PRODUTOS
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setBannerMsg(null);
                setView("create");
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-black uppercase italic tracking-wider text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Novo Produto
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setBannerMsg(null);
                setView("batch");
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-primary/50 bg-primary/10 px-4 text-xs font-black uppercase italic tracking-wider text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              <Layers className="h-4 w-4" />
              Adicionar vários
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-card px-4 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-red-500/40 hover:text-red-400 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </button>
          </div>
        </div>

        {/* Admin Section Tabs: Produtos | Relatórios */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-4">
          <button
            type="button"
            onClick={() => setView("list")}
            className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-black uppercase italic tracking-wider transition-colors ${
              view !== "reports"
                ? "bg-primary text-primary-foreground"
                : "border border-white/10 bg-card text-zinc-300 hover:border-primary/50 hover:text-primary"
            }`}
          >
            <Package className="h-4 w-4" />
            Produtos
          </button>

          <button
            type="button"
            onClick={() => {
              setBannerMsg(null);
              setView("reports");
            }}
            className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-black uppercase italic tracking-wider transition-colors ${
              view === "reports"
                ? "bg-primary text-primary-foreground"
                : "border border-white/10 bg-card text-zinc-300 hover:border-primary/50 hover:text-primary"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Relatórios
          </button>
        </div>

        {bannerMsg && (
          <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-xs font-semibold text-green-400 flex items-center justify-between">
            <span>{bannerMsg}</span>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              className="text-green-300 hover:text-white text-xs font-bold"
            >
              Fechar
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-400">
            {errorMsg}
          </div>
        )}

        {view === "reports" ? (
          <ReportsTab products={products} />
        ) : view === "create" || view === "edit" ? (
          <ProductForm
            initialProduct={view === "edit" ? editingProduct : null}
            onSaved={() => {
              setBannerMsg(
                view === "edit"
                  ? "Produto atualizado com sucesso!"
                  : "Produto cadastrado com sucesso!"
              );
              setView("list");
              setEditingProduct(null);
              void loadProducts();
            }}
            onCancel={() => {
              setView("list");
              setEditingProduct(null);
            }}
          />
        ) : view === "batch" ? (
          <BatchUploadForm
            onComplete={(count) => {
              setBannerMsg(
                `${count} ${
                  count === 1 ? "produto cadastrado" : "produtos cadastrados"
                } com sucesso!`
              );
              setView("list");
              void loadProducts();
            }}
            onCancel={() => setView("list")}
          />
        ) : (
          <div className="space-y-4">
            {/* Search & Count Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filtrar produtos..."
                  className="flex h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "produto" : "produtos"}
              </p>
            </div>

            {loadingList ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-card p-10 text-center space-y-4">
                <p className="text-base font-black italic uppercase">
                  Nenhum produto encontrado
                </p>
                <p className="text-xs text-muted-foreground">
                  Clique em &quot;Novo Produto&quot; ou &quot;Adicionar vários&quot; para
                  começar.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/10 bg-card p-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-900 border border-white/10">
                        {product.images[0] ? (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-600">
                            Sem foto
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                            {product.category}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase italic ${
                              product.in_stock
                                ? "bg-green-500/15 text-green-400"
                                : "bg-red-500/15 text-red-400"
                            }`}
                          >
                            {product.in_stock ? "Em estoque" : "Esgotado"}
                          </span>
                          {product.featured && (
                            <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-black uppercase italic text-primary">
                              Destaque
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm sm:text-base font-bold text-white truncate">
                          {product.name}
                        </h3>

                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-black italic text-primary tabular-nums">
                            {formatBRL(product.price)}
                          </span>
                          {product.old_price &&
                            product.old_price > product.price && (
                              <span className="text-xs text-muted-foreground line-through tabular-nums">
                                {formatBRL(product.old_price)}
                              </span>
                            )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 border-t border-white/5 pt-3 sm:border-t-0 sm:pt-0">
                      {/* Quick In-Stock Switch */}
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={product.in_stock}
                          disabled={togglingId === product.id}
                          onClick={() => void handleQuickToggleStock(product)}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                            product.in_stock ? "bg-primary" : "bg-zinc-700"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              product.in_stock ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                        <span className="text-xs font-bold text-zinc-300">
                          Em estoque
                        </span>
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            setBannerMsg(null);
                            setView("edit");
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-background px-3 text-xs font-bold uppercase tracking-wider text-zinc-200 hover:border-primary/50 hover:text-primary transition-colors"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-background px-3 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:border-red-500/40 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Apagar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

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
              Apagar produto?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground pt-1">
              Tem certeza que deseja apagar{" "}
              <strong className="text-white">{deleteTarget?.name}</strong>? Essa
              ação não pode ser desfeita.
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
              {deleting ? "Apagando..." : "Sim, apagar"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
