import { X, CheckCircle2 } from "lucide-react";
import { useCart } from "../context/CartContext";

export function Toaster() {
  const { toasts, dismissToast } = useCart();

  return (
    <div
      role="region"
      aria-label="Notifications (F8)"
      tabIndex={-1}
      style={{ pointerEvents: "none" }}
    >
      <ol
        tabIndex={-1}
        className="fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px] gap-2"
      >
        {toasts.map((toast) => (
          <li
            key={toast.id}
            style={{ pointerEvents: "auto" }}
            className="flex items-start justify-between gap-3 rounded-lg border border-white/10 bg-card p-4 text-card-foreground shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold leading-none">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-muted-foreground">
                    {toast.description}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Fechar notificação"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
