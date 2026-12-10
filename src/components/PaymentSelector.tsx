import { Banknote, CreditCard, QrCode } from "lucide-react";
import { cn, formatBRL } from "../lib/utils";

export type PaymentMethod = "pix" | "dinheiro" | "cartao";
export type CardType = "credito" | "debito" | "";

export interface PaymentSelection {
  method: PaymentMethod | null;
  changeFor: string;
  cardType: CardType;
}

export interface WhatsAppOrderItem {
  nome: string;
  tamanho: string;
  quantidade: number;
  preco: number;
}

const WHATSAPP_NUMBER = "5532991558695";

export function formatPaymentSummary(selection: PaymentSelection): string {
  if (selection.method === "pix") {
    return "Pix";
  }
  if (selection.method === "dinheiro") {
    const cleaned = selection.changeFor.trim();
    if (!cleaned) return "Dinheiro";
    const normalized = cleaned.toLowerCase().startsWith("r$")
      ? cleaned
      : `R$ ${cleaned}`;
    return `Dinheiro — troco para ${normalized}`;
  }
  if (selection.method === "cartao") {
    if (selection.cardType === "credito") return "Cartão de crédito";
    if (selection.cardType === "debito") return "Cartão de débito";
    return "Cartão";
  }
  return "";
}

export function buildWhatsAppOrderUrl(
  items: WhatsAppOrderItem[],
  total: number,
  selection: PaymentSelection
): string {
  const itemLines = items.map(
    (item) =>
      `• ${item.quantidade}x ${item.nome} — Tam. ${item.tamanho} — ${formatBRL(
        item.preco * item.quantidade
      )}`
  );

  const lines = [
    "Olá, LLSTORE! Quero finalizar meu pedido:",
    "",
    ...itemLines,
    "",
    `Total: ${formatBRL(total)}`,
    `Forma de pagamento: ${formatPaymentSummary(selection)}`,
  ];

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    lines.join("\n")
  )}`;
}

interface PaymentSelectorProps {
  value: PaymentSelection;
  onChange: (next: PaymentSelection) => void;
  showError?: boolean;
}

const OPTIONS: {
  id: PaymentMethod;
  label: string;
  icon: typeof QrCode;
}[] = [
  { id: "pix", label: "Pix", icon: QrCode },
  { id: "dinheiro", label: "Dinheiro", icon: Banknote },
  { id: "cartao", label: "Cartão", icon: CreditCard },
];

export function PaymentSelector({
  value,
  onChange,
  showError = false,
}: PaymentSelectorProps) {
  const selectMethod = (method: PaymentMethod) => {
    onChange({
      method,
      changeFor: method === "dinheiro" ? value.changeFor : "",
      cardType: method === "cartao" ? value.cardType : "",
    });
  };

  return (
    <div className="space-y-3">
      <p className="text-xs font-black uppercase italic tracking-widest text-zinc-200">
        Como você vai pagar?
      </p>

      <div
        role="radiogroup"
        aria-label="Como você vai pagar?"
        className="grid grid-cols-3 gap-2.5"
      >
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = value.method === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => selectMethod(option.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-2 rounded-xl border px-3 py-3.5 text-center transition-colors",
                selected
                  ? "border-primary bg-primary/10 text-white"
                  : "border-white/10 bg-background/60 text-zinc-300 hover:border-white/25 hover:text-white"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5",
                  selected ? "text-primary" : "text-zinc-400"
                )}
              />
              <span className="text-xs font-bold uppercase tracking-wider">
                {option.label}
              </span>
            </button>
          );
        })}
      </div>

      {value.method === "dinheiro" && (
        <div className="space-y-1.5 pt-1">
          <label
            htmlFor="change-for-input"
            className="block text-xs font-medium text-zinc-400"
          >
            Precisa de troco para quanto?
          </label>
          <input
            id="change-for-input"
            type="text"
            value={value.changeFor}
            onChange={(e) =>
              onChange({ ...value, changeFor: e.target.value })
            }
            placeholder="Ex: R$ 300 (opcional)"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      )}

      {value.method === "cartao" && (
        <div className="space-y-1.5 pt-1">
          <span className="block text-xs font-medium text-zinc-400">
            Crédito ou Débito
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "credito", label: "Crédito" },
                { id: "debito", label: "Débito" },
              ] as const
            ).map((cardOpt) => {
              const active = value.cardType === cardOpt.id;
              return (
                <button
                  key={cardOpt.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      cardType: active ? "" : cardOpt.id,
                    })
                  }
                  className={cn(
                    "h-9 rounded-lg border text-xs font-bold uppercase tracking-wider transition-colors",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-white/10 bg-background/60 text-zinc-300 hover:border-white/25"
                  )}
                >
                  {cardOpt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {showError && !value.method && (
        <p role="alert" className="text-xs font-semibold text-red-500">
          Selecione a forma de pagamento
        </p>
      )}
    </div>
  );
}
