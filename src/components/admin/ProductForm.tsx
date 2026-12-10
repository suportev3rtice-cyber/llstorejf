import React, { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  ADMIN_CATEGORIES,
  createProduct,
  slugify,
  updateProduct,
  uploadImage,
  type Product,
} from "../../lib/products";
import { cn } from "../../lib/utils";

const LETTER_SIZES = ["P", "M", "G", "GG", "XG"];
const NUMBER_SIZES = ["38", "39", "40", "41", "42", "43", "44"];

interface ProductFormProps {
  initialProduct?: Product | null;
  onSaved: (product: Product) => void;
  onCancel: () => void;
}

export function ProductForm({
  initialProduct,
  onSaved,
  onCancel,
}: ProductFormProps) {
  const isEditing = Boolean(initialProduct);

  const [name, setName] = useState(initialProduct?.name ?? "");
  const [category, setCategory] = useState(
    initialProduct?.category ?? ADMIN_CATEGORIES[0]
  );
  const [brand, setBrand] = useState(initialProduct?.brand ?? "");
  const [description, setDescription] = useState(
    initialProduct?.description ?? ""
  );
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : ""
  );
  const [oldPrice, setOldPrice] = useState(
    initialProduct?.old_price ? String(initialProduct.old_price) : ""
  );
  const [sizes, setSizes] = useState<string[]>(
    initialProduct?.sizes ?? ["P", "M", "G", "GG"]
  );
  const [images, setImages] = useState<string[]>(initialProduct?.images ?? []);
  const [featured, setFeatured] = useState(initialProduct?.featured ?? false);
  const [inStock, setInStock] = useState(initialProduct?.in_stock ?? true);

  const [uploadingCount, setUploadingCount] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    const files = Array.from(fileList);
    setUploadingCount((c) => c + files.length);

    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const url = await uploadImage(file);
        uploadedUrls.push(url);
      }
      setImages((prev) => [...prev, ...uploadedUrls]);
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

  const moveImage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const setAsCover = (index: number) => {
    if (index === 0) return;
    setImages((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      return [chosen, ...next];
    });
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsedPrice = Number(price.replace(",", "."));
    const parsedOldPrice = oldPrice.trim()
      ? Number(oldPrice.replace(",", "."))
      : null;

    if (!name.trim()) {
      setErrorMsg("Informe o nome do produto.");
      return;
    }
    if (!parsedPrice || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg("Informe um preço válido maior que zero.");
      return;
    }
    if (uploadingCount > 0) {
      setErrorMsg("Aguarde o envio das fotos terminar antes de salvar.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        brand: brand.trim() || null,
        description: description.trim() || null,
        price: parsedPrice,
        old_price:
          parsedOldPrice && !Number.isNaN(parsedOldPrice)
            ? parsedOldPrice
            : null,
        sizes,
        images,
        featured,
        in_stock: inStock,
      };

      const saved = isEditing && initialProduct
        ? await updateProduct(initialProduct.id, payload)
        : await createProduct(payload);

      setSuccessMsg(
        isEditing
          ? "Produto atualizado com sucesso!"
          : "Produto cadastrado com sucesso!"
      );
      onSaved(saved);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao salvar produto."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-card p-5 sm:p-8 space-y-6"
    >
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black italic uppercase tracking-tighter text-primary">
            {isEditing ? "Editar Produto" : "Novo Produto"}
          </h2>
          {name.trim() && !isEditing && (
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Link: /product/{slugify(name)}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-3 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-white/30 hover:text-white transition-colors"
        >
          Voltar
        </button>
      </div>

      {/* Photos Upload */}
      <div className="space-y-3">
        <label className="block text-xs font-black uppercase italic tracking-widest text-zinc-200">
          Fotos do Produto
        </label>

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
              <p className="text-xs font-bold text-primary uppercase tracking-wider">
                Otimizando e enviando {uploadingCount}{" "}
                {uploadingCount === 1 ? "foto" : "fotos"}...
              </p>
            </>
          ) : (
            <>
              <UploadCloud className="h-7 w-7 text-primary" />
              <p className="text-sm font-bold text-white">
                Toque para escolher fotos ou arraste aqui
              </p>
              <p className="text-xs text-muted-foreground">
                Envie várias fotos de uma vez. Elas são comprimidas
                automaticamente para carregar rápido.
              </p>
            </>
          )}
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {images.map((url, index) => (
              <div
                key={`${url}-${index}`}
                className={cn(
                  "rounded-xl border bg-background overflow-hidden flex flex-col",
                  index === 0 ? "border-primary" : "border-white/10"
                )}
              >
                <div className="relative aspect-[4/5] w-full bg-zinc-900">
                  <img
                    src={url}
                    alt={`Foto ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {index === 0 && (
                    <span className="absolute top-2 left-2 rounded bg-primary px-2 py-0.5 text-[10px] font-black uppercase italic text-primary-foreground">
                      Capa
                    </span>
                  )}
                </div>

                <div className="p-2 flex items-center justify-between gap-1 bg-card border-t border-white/10">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveImage(index, index - 1)}
                      aria-label="Mover para esquerda"
                      className="h-7 w-7 flex items-center justify-center rounded bg-white/5 text-zinc-300 hover:text-primary disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === images.length - 1}
                      onClick={() => moveImage(index, index + 1)}
                      aria-label="Mover para direita"
                      className="h-7 w-7 flex items-center justify-center rounded bg-white/5 text-zinc-300 hover:text-primary disabled:opacity-30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {index !== 0 && (
                    <button
                      type="button"
                      onClick={() => setAsCover(index)}
                      title="Definir como capa"
                      className="h-7 px-2 flex items-center gap-1 rounded bg-white/5 text-[10px] font-bold uppercase text-zinc-300 hover:text-primary"
                    >
                      <Star className="h-3 w-3" />
                      Capa
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label="Remover foto"
                    className="h-7 w-7 flex items-center justify-center rounded bg-white/5 text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="aspect-[4/5] rounded-xl border border-dashed border-white/15 bg-background/40 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary/60 hover:text-primary transition-colors"
            >
              <ImagePlus className="h-6 w-6" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                + Mais fotos
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Main Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5 sm:col-span-2">
          <label
            htmlFor="prod-name"
            className="block text-xs font-bold uppercase tracking-wider text-zinc-300"
          >
            Nome do Produto *
          </label>
          <input
            id="prod-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Camisa Azul High"
            className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="prod-category"
            className="block text-xs font-bold uppercase tracking-wider text-zinc-300"
          >
            Categoria *
          </label>
          <select
            id="prod-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {(initialProduct?.category &&
            !ADMIN_CATEGORIES.includes(initialProduct.category)
              ? [initialProduct.category, ...ADMIN_CATEGORIES]
              : ADMIN_CATEGORIES
            ).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="prod-brand"
            className="block text-xs font-bold uppercase tracking-wider text-zinc-300"
          >
            Marca (para busca)
          </label>
          <input
            id="prod-brand"
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Ex: Nike, Polo, Corteiz, High..."
            className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="prod-price"
            className="block text-xs font-bold uppercase tracking-wider text-zinc-300"
          >
            Preço (R$) *
          </label>
          <input
            id="prod-price"
            type="text"
            inputMode="decimal"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Ex: 149.90"
            className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="prod-old-price"
            className="block text-xs font-bold uppercase tracking-wider text-zinc-300"
          >
            Preço antigo (opcional / riscado)
          </label>
          <input
            id="prod-old-price"
            type="text"
            inputMode="decimal"
            value={oldPrice}
            onChange={(e) => setOldPrice(e.target.value)}
            placeholder="Ex: 189.90"
            className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring tabular-nums"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label
            htmlFor="prod-desc"
            className="block text-xs font-bold uppercase tracking-wider text-zinc-300"
          >
            Descrição
          </label>
          <textarea
            id="prod-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detalhes do tecido, modelagem, estampa..."
            className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      {/* Sizes Chips */}
      <div className="space-y-3">
        <span className="block text-xs font-black uppercase italic tracking-widest text-zinc-200">
          Tamanhos disponíveis
        </span>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {LETTER_SIZES.map((s) => {
              const active = sizes.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSize(s)}
                  className={cn(
                    "h-10 min-w-[3rem] px-3.5 rounded-lg border text-xs font-black uppercase transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-white/10 bg-background text-zinc-300 hover:border-primary/50"
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            {NUMBER_SIZES.map((s) => {
              const active = sizes.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSize(s)}
                  className={cn(
                    "h-10 min-w-[2.75rem] px-3 rounded-lg border text-xs font-black tabular-nums transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-white/10 bg-background text-zinc-300 hover:border-primary/50"
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Checkboxes */}
      <div className="flex flex-col sm:flex-row gap-4 pt-1">
        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-background px-4 py-3 cursor-pointer flex-1">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="h-4 w-4 accent-orange-500 rounded"
          />
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-white">
              Destaque na home
            </p>
            <p className="text-[11px] text-muted-foreground">
              Aparece na faixa/carrossel principal
            </p>
          </div>
        </label>

        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-background px-4 py-3 cursor-pointer flex-1">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => setInStock(e.target.checked)}
            className="h-4 w-4 accent-orange-500 rounded"
          />
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-white">
              Em estoque
            </p>
            <p className="text-[11px] text-muted-foreground">
              Desmarque para exibir &quot;ESGOTADO&quot;
            </p>
          </div>
        </label>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-400"
        >
          {errorMsg}
        </p>
      )}

      {successMsg && (
        <p className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-xs font-semibold text-green-400">
          {successMsg}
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
          disabled={saving || uploadingCount > 0}
          className="flex-1 flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Salvando..." : "Salvar Produto"}
        </button>
      </div>
    </form>
  );
}
