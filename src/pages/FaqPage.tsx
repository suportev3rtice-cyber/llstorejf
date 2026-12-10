import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../components/ui/accordion";

const FAQ_ITEMS = [
  {
    value: "prazo-entrega",
    question: "Qual é o prazo de entrega?",
    answer:
      "O prazo de entrega varia de acordo com a sua região e a modalidade escolhida. Em Juiz de Fora e região, realizamos entregas rápidas em até 1 a 2 dias úteis. Para demais cidades do Brasil, o envio é feito via Correios ou transportadora com prazo médio de 3 a 8 dias úteis após a confirmação do pagamento.",
  },
  {
    value: "como-trocar",
    question: "Como funciona a troca de produtos?",
    answer:
      "A primeira troca é por conta da loja! Você tem até 7 dias corridos após o recebimento para solicitar a troca pelo nosso WhatsApp (32) 99155-8695. Basta que a peça esteja sem uso, com a etiqueta e embalagem originais.",
  },
  {
    value: "formas-pagamento",
    question: "Quais são as formas de pagamento aceitas?",
    answer:
      "Aceitamos pagamentos via Pix (com aprovação imediata) e cartões de crédito e débito. Ao finalizar seu pedido pelo WhatsApp, nossa equipe envia as instruções rápidas e seguras para concluir a compra.",
  },
  {
    value: "acompanhar-pedido",
    question: "Como posso acompanhar o meu pedido?",
    answer:
      "Assim que o seu pedido for despachado, enviamos o código de rastreamento diretamente no seu WhatsApp para que você acompanhe cada etapa até a entrega.",
  },
  {
    value: "garantia",
    question: "Os produtos possuem garantia?",
    answer:
      "Sim! Todas as peças da LLSTORE JF passam por rigorosa conferência de qualidade antes do envio e contam com garantia contra defeitos de fabricação. Caso note qualquer inconformidade ao receber, entre em contato imediatamente pelo nosso atendimento.",
  },
];

export function FaqPage() {
  return (
    <div className="bg-background min-h-screen py-12 md:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl space-y-10">
        <div className="space-y-3 border-b border-white/10 pb-8">
          <p className="text-[10px] font-black uppercase italic tracking-widest text-primary">
            Dúvidas Frequentes
          </p>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter leading-none">
            FAQ
          </h1>
        </div>

        <Accordion type="single" collapsible className="w-full">
          {FAQ_ITEMS.map((item) => (
            <AccordionItem key={item.value} value={item.value}>
              <AccordionTrigger className="text-base font-bold text-white">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="text-zinc-400 leading-relaxed">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
}
