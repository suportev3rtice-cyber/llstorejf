import React, { useRef, useState } from "react";
import { Loader2, Trash2, UploadCloud } from "lucide-react";
import {
  ADMIN_CATEGORIES,
  createProduct,
  uploadImage,
} from "../../lib/products";
import { cn } from "../../lib/utils";

interface DraftProduct {
  tempId: string;
  imageUrl: string;
  name: string;
  price: string;
  category: string;
  brand: string;
}

interface BatchUploadFormProps {
  onComplete: (createdCount: number) => void;
  onCancel: () => void;
}

function cleanFileName(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
}

export function BatchUploadForm({
  onComplete,
  onCancel,
}: BatchUploadFormProps) {
  const [drafts, setDrafts] = useState<DraftProduct[]>([]);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [savingAll, setSavingAll] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const files = Array.from(fileList);
    setUploadingCount((c) => c + files.length);

    try {
      const newDrafts: DraftProduct[] = [];
      for (const file of files) {
        const imageUrl = await uploadImage(file);
        newDrafts.push({
          tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          imageUrl,
          name: cleanFileName(file.name),
          price: "",
          category: ADMIN_CATEGORIES[0],
          brand: "",
        });
      }
      setDrafts((prev) => [...prev, ...newDrafts]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao enviar imagens."
      );
    } finally {
      setUploadingCount((c) => Math.max(0, c - files.length));
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const updateDraft = (
    tempId: string,
    field: keyof DraftProduct,
    value: string
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.tempId === tempId ? { ...d, [field]: value } : d))
    );
  };

  const removeDraft = (tempId: string) => {
    setDrafts((prev) => prev.filter((d) => d.tempId !== tempId));
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (drafts.length === 0) {
      setErrorMsg("Envie pelo menos uma foto para criar os rascunhos.");
      return;
    }

    for (let i = 0; i < drafts.length; i++) {
      const d = drafts[i];
      const parsed = Number(d.price.replace(",", "."));
      if (!d.name.trim()) {
        setErrorMsg(`Preencha o nome do item #${i + 1}.`);
        return;
      }
      if (!parsed || Number.isNaN(parsed) || parsed <= 0) {
        setErrorMsg(`Informe um preço válido para "${d.name}".`);
        return;
      }
    }

    setSavingAll(true);
    try {
      for (const draft of drafts) {
        const parsedPrice = Number(draft.price.replace(",", "."));
        await createProduct({
          name: draft.name.trim(),
          category: draft.category,
          brand: draft.brand.trim() || null,
          price: parsedPrice,
          sizes: ["P", "M", "G", "GG"],
          images: [draft.imageUrl],
          featured: false,
          in_stock: true,
        });
      }
      onComplete(drafts.length);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao salvar lote de produtos."
      );
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <form
      onSubmit={handleSaveAll}
      className="rounded-2xl border border-white/10 bg-card p-5 sm:p-8 space-y-6"
    >
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black italic uppercase tracking-tighter text-primary">
            Adicionar Vários (Lote)
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cada foto enviada vira um produto para você preencher nome, preço e
            categoria em uma única tela.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-3 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white transition-colors"
        >
          Voltar
        </button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFilesSelected(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors",
          dragOver
            ? "border-primary bg-primary/10"
            : "border-white/15 bg-background/60 hover:border-primary/60"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => void handleFilesSelected(e.target.files)}
        />
        {uploadingCount > 0 ? (
          <>
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Preparando e enviando {uploadingCount}{" "}
              {uploadingCount === 1 ? "foto" : "fotos"}...
            </p>
          </>
        ) : (
          <>
            <UploadCloud className="h-7 w-7 text-primary" />
            <p className="text-sm font-bold text-white">
              Selecione várias fotos da galeria de uma vez
            </p>
            <p className="text-xs text-muted-foreground">
              Todas vêm com tamanhos P, M, G, GG pré-marcados (você pode editar
              depois).
            </p>
          </>
        )}
      </div>

      {drafts.length > 0 && (
        <div className="space-y-4">
          {drafts.map((draft, idx) => (
            <div
              key={draft.tempId}
              className="flex flex-col sm:flex-row gap-4 rounded-xl border border-white/10 bg-background p-4"
            >
              <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-900 mx-auto sm:mx-0">
                <img
                  src={draft.imageUrl}
                  alt={`Rascunho ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Nome do produto *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) =>
                      updateDraft(draft.tempId, "name", e.target.value)
                    }
                    placeholder="Ex: Camisa High Preta"
                    className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Preço (R$) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={draft.price}
                    onChange={(e) =>
                      updateDraft(draft.tempId, "price", e.target.value)
                    }
                    placeholder="99.90"
                    className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Categoria
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      updateDraft(draft.tempId, "category", e.target.value)
                    }
                    className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {ADMIN_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Marca (opcional)
                  </label>
                  <input
                    type="text"
                    value={draft.brand}
                    onChange={(e) =>
                      updateDraft(draft.tempId, "brand", e.target.value)
                    }
                    placeholder="Ex: Nike, Polo, Corteiz, High"
                    className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeDraft(draft.tempId)}
                    className="inline-flex h-10 items-center gap-1.5 px-3 rounded-lg border border-white/10 text-xs font-bold uppercase text-zinc-400 hover:border-red-500/40 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-400"
        >
          {errorMsg}
        </p>
      )}

      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-12 px-6 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-widest text-zinc-300 hover:text-white transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={savingAll || uploadingCount > 0 || drafts.length === 0}
          className="flex-1 flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {savingAll && <Loader2 className="h-4 w-4 animate-spin" />}
          {savingAll
            ? "Salvando produtos..."
            : `Salvar ${drafts.length} ${
                drafts.length === 1 ? "Produto" : "Produtos"
              }`}
        </button>
      </div>
    </form>
  );
}
