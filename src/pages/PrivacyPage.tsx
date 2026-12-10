export function PrivacyPage() {
  return (
    <div className="bg-background min-h-screen py-12 md:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl space-y-10">
        <div className="space-y-3 border-b border-white/10 pb-8">
          <p className="text-[10px] font-black uppercase italic tracking-widest text-primary">
            Institucional
          </p>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter leading-none">
            PRIVACIDADE
          </h1>
        </div>

        <div className="space-y-8 text-zinc-400 text-base leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">
              Compromisso com os seus Dados
            </h2>
            <p>
              A LLSTORE JF respeita a sua privacidade e trata todas as informações
              fornecidas com total confidencialidade, em conformidade com a Lei
              Geral de Proteção de Dados (LGPD).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">
              Uso das Informações
            </h2>
            <p>
              Os dados informados durante o atendimento via WhatsApp (nome,
              endereço de entrega e telefone) são utilizados exclusivamente para
              processamento, envio e acompanhamento do seu pedido. Não
              compartilhamos nem comercializamos dados de clientes com terceiros.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">
              Armazenamento Local
            </h2>
            <p>
              Nosso site utiliza armazenamento local do navegador (localStorage)
              apenas para manter os itens adicionados ao seu carrinho de compras
              salvos durante a sua navegação.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black italic uppercase tracking-tight text-white">
              Fale Conosco
            </h2>
            <p>
              Para dúvidas ou solicitações relacionadas aos seus dados pessoais,
              fale com nossa equipe pelo WhatsApp{" "}
              <a
                href="https://wa.me/5532991558695"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary font-bold hover:underline"
              >
                (32) 99155-8695
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
