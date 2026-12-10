import { Link } from "react-router-dom";

export function AboutPage() {
  return (
    <div className="bg-background min-h-screen py-12 md:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl space-y-10">
        <div className="space-y-3 border-b border-white/10 pb-8">
          <p className="text-[10px] font-black uppercase italic tracking-widest text-primary">
            Institucional
          </p>
          <h1 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter leading-none">
            SOBRE NÓS
          </h1>
        </div>

        <div className="space-y-6 text-zinc-300 leading-relaxed text-base md:text-lg">
          <p className="text-white font-semibold text-lg md:text-xl">
            Bem-vindo à LLSTORE! Somos mais do que uma loja, somos um movimento.
            Nascemos da paixão pela cultura urbana e da busca por um estilo que
            une qualidade, conforto e autenticidade.
          </p>

          <div className="space-y-3 pt-2">
            <h2 className="text-xl font-black italic uppercase tracking-tight text-primary">
              Nossa Missão
            </h2>
            <p className="text-zinc-400 text-base leading-relaxed">
              Nossa missão é oferecer peças selecionadas com acabamento superior,
              modelagens atuais e atendimento próximo e transparente, conectando
              você às principais referências do streetwear nacional e
              internacional sem abrir mão do custo-benefício e da confiança em
              cada entrega.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <h2 className="text-xl font-black italic uppercase tracking-tight text-primary">
              Agradecimento
            </h2>
            <p className="text-zinc-400 text-base leading-relaxed">
              Agradecemos a cada cliente, parceiro e amigo que veste a camisa da
              LLSTORE JF no dia a dia. É por vocês que seguimos evoluindo,
              trazendo novidades constantes e fortalecendo a cena urbana.
            </p>
          </div>
        </div>

        <div className="pt-4">
          <Link
            to="/catalog"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-7 text-xs font-black uppercase italic tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Conhecer o Catálogo
          </Link>
        </div>
      </div>
    </div>
  );
}
