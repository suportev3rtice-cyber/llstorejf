import { Link } from "react-router-dom";
import { Instagram, ShieldCheck } from "lucide-react";

function WhatsAppIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function PixBadgeIcon() {
  return (
    <div
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-zinc-300"
      title="Pagamento via Pix"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4 text-primary"
        aria-hidden="true"
      >
        <path d="M12 2L2 12l10 10 10-10L12 2z" />
        <path d="M8.5 12l3.5-3.5 3.5 3.5-3.5 3.5L8.5 12z" />
      </svg>
      <span className="text-[10px] font-black uppercase tracking-wider">Pix</span>
    </div>
  );
}

function CardBadgeIcon() {
  return (
    <div
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-zinc-300"
      title="Cartão de Crédito e Débito"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4 text-primary"
        aria-hidden="true"
      >
        <rect width="20" height="14" x="2" y="5" rx="2" />
        <line x1="2" x2="22" y1="10" y2="10" />
      </svg>
      <span className="text-[10px] font-black uppercase tracking-wider">Cartão</span>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="bg-card text-card-foreground border-t border-border/40 w-full overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          <div className="space-y-4">
            <Link className="inline-block" to="/">
              <img
                alt="LLSTORE Logo"
                loading="lazy"
                width={150}
                height={45}
                className="h-10 md:h-12 w-auto object-contain"
                style={{ color: "transparent" }}
                src="https://i.postimg.cc/gj6TPR9j/Whats-App-Image-2026-01-17-at-23-18-51-removebg-preview-Copia.png"
              />
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Somos uma loja especializada em moda urbana, oferecendo qualidade,
              estilo e conforto em cada peça.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="font-black uppercase italic tracking-widest text-[10px] text-primary">
              Institucional
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  className="text-muted-foreground hover:text-white transition-colors"
                  to="/about"
                >
                  Sobre Nós
                </Link>
              </li>
              <li>
                <Link
                  className="text-muted-foreground hover:text-white transition-colors"
                  to="/policy"
                >
                  Troca e Devolução
                </Link>
              </li>
              <li>
                <Link
                  className="text-muted-foreground hover:text-white transition-colors"
                  to="/privacy"
                >
                  Privacidade
                </Link>
              </li>
              <li>
                <Link
                  className="text-muted-foreground hover:text-white transition-colors"
                  to="/faq"
                >
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-black uppercase italic tracking-widest text-[10px] text-primary">
                Atendimento
              </h3>
              <div className="space-y-2 text-sm">
                <a
                  href="https://wa.me/5532991558695"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-muted-foreground hover:text-white transition-colors"
                >
                  <WhatsAppIcon className="h-4 w-4 text-primary" />
                  <span>(32) 99155-8695</span>
                </a>
                <p className="text-muted-foreground text-xs uppercase font-medium">
                  Seg. à Sex. das 9h às 18h
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <a
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram LLSTORE JF"
                className="p-2 bg-white/5 rounded-full hover:bg-white/10 hover:text-primary transition-colors"
                href="https://www.instagram.com/llstorejf/"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp LLSTORE JF"
                className="p-2 bg-white/5 rounded-full hover:bg-white/10 hover:text-primary transition-colors"
                href="https://wa.me/5532991558695"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-1 gap-6">
            <div className="space-y-4">
              <h3 className="font-black uppercase italic tracking-widest text-[10px] text-primary">
                Pagamento
              </h3>
              <div className="flex items-center gap-3">
                <PixBadgeIcon />
                <CardBadgeIcon />
              </div>
            </div>
            <div className="space-y-4">
              <h3 className="font-black uppercase italic tracking-widest text-[10px] text-primary">
                Segurança
              </h3>
              <div className="flex items-center gap-2 text-green-500">
                <ShieldCheck className="h-5 w-5" />
                <p className="text-[10px] font-black uppercase italic">
                  Compra Segura
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          data-orientation="horizontal"
          role="none"
          className="shrink-0 h-[1px] w-full my-10 bg-white/5"
        />

        <div className="text-center text-[10px] text-muted-foreground uppercase font-black italic tracking-widest opacity-60">
          <p>© {new Date().getFullYear()} – LLSTORE JF. TODOS OS DIREITOS RESERVADOS.</p>
        </div>
      </div>
    </footer>
  );
}
