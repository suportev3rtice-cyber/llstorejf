export function PolicyPage() {
  return (
    <div className="bg-background min-h-screen py-12 md:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl space-y-10">
        <div className="space-y-3 border-b border-white/10 pb-8">
          <p className="text-[10px] font-black uppercase italic tracking-widest text-primary">
            Institucional
          </p>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter leading-none">
            TROCA E DEVOLUÇÃO
          </h1>
        </div>

        <div className="space-y-8 text-zinc-400 text-base leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">
              Primeira Troca por Conta da Loja
            </h2>
            <p>
              Na LLSTORE JF, a sua primeira troca é gratuita e por conta da
              loja. Queremos que você tenha total segurança ao escolher o
              tamanho e o estilo ideais.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">
              Prazo e Condições para Troca
            </h2>
            <p>
              Você tem até <strong className="text-white">7 dias corridos</strong>{" "}
              após o recebimento do pedido para solicitar a troca. Para que a
              troca seja aprovada, o produto deve estar{" "}
              <strong className="text-white">
                sem sinais de uso, com a etiqueta original fixada e na embalagem
                original
              </strong>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">
              Direito de Arrependimento e Devolução (Art. 49 CDC)
            </h2>
            <p>
              Conforme o <strong className="text-white">Art. 49 do Código de Defesa do Consumidor (CDC)</strong>,
              você pode solicitar a devolução por arrependimento em até{" "}
              <strong className="text-white">7 dias corridos</strong> a contar da
              data de recebimento do produto, desde que a peça esteja sem uso,
              com etiqueta e embalagem intactas.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">
              Reembolso
            </h2>
            <p>
              Após o recebimento e conferência da peça em nosso centro de
              distribuição, o reembolso é processado{" "}
              <strong className="text-white">
                na mesma forma de pagamento
              </strong>{" "}
              utilizada na compra (estorno no cartão de crédito ou devolução via
              Pix).
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-card p-6 space-y-2">
            <h2 className="text-sm font-black italic uppercase tracking-widest text-primary">
              Como Solicitar
            </h2>
            <p className="text-sm text-zinc-300">
              Entre em contato pelo nosso WhatsApp{" "}
              <a
                href="https://wa.me/5532991558695"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary font-bold hover:underline"
              >
                (32) 99155-8695
              </a>{" "}
              informando seu nome completo e o item adquirido para receber as
              instruções de postagem.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
