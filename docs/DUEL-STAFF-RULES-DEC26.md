# Cajado e conjuração no duelo — 26/12/2026

## Decisão aprovada
Carter só pode lançar A’MAX e HA-DI no duelo quando o cajado está equipado, disponível e fora de uma transição. Não se consome energia se o comando é rejeitado por falta de cajado. L’MUN, N’DAH, o shabti de cera e a invocação/recuperação de itens não exigem cajado. A regra vale no duelo, não muda a conjuração livre fora da arena.

O cajado transformado em leopardo não está na mão, então projéteis ficam indisponíveis até recuperá-lo. O mesmo se aplica se estiver no Duat ou sendo equipado. A bola de fogo de Carter deve nascer no ponto físico da ponta do cajado, sem fallback na palma; o hieróglifo de HA-DI do mago fica na ponta, mantendo a marca de impacto e a explosão pré-existentes.

A pose usa os clips aprovados de Spell Start/Cast/End e o cajado Vinish já integrado, com alinhamento da mão direita/ponta no instante de liberação. A versão armada de HA-DI é restrita ao duelo. Não se adicionou asset novo neste ciclo. Para melhorar o gesto, estas opções de referência foram apresentadas em 26/12, aguardando escolha:
- [MotionSmith Staff Cast](https://cosindra.ai/motionsmith/motions/staff-cast): 90 quadros, 30 fps, 3 segundos, UE5 Manny, formatos FBX/GLB/BVH. Referência visual apenas: [licença](https://cosindra.ai/terms) não permite republicar os assets da biblioteca em repositório público.
- [PlayerMotion Staff Point Forward](https://playermotion.games/animations/fantasy-staff-wand-and-focus/staff-point-forward): duas mãos, 2,2 segundos, pago.
- [KinemIQ Spell Cast](https://kinemiq.app/animations/spell-cast/): nosso banco já utiliza esse movimento do Universal Animation Library, CC0; precisa da adaptação de empunhadura.
Os rivais continuam com suas animações atuais neste estágio. O ajuste de empunhaduras/poses dos rivais deve passar por curadoria visual, compatibilidade de rig e validação, sem eliminar sua habilidade de atacar.

## Contexto dos livros
O [guia de Rick Riordan sobre magia egípcia](https://rickriordan.com/extra/about-egyptian-magic/) trata do cajado como instrumento ofensivo principal, da varinha como instrumento de proteção e da animação de figuras de cera. Não exige um cajado para todas as ações mágicas nos livros. A obrigação em duelo é uma interpretação de gameplay. [Manual do Mago da Casa Brooklyn](https://books.disney.com/book/brooklyn-house-magicians-manual/) e [glossário da Disney](https://rickriordan.com/wp-content/uploads/2016/04/Kane-Chronicles-Celebration-Kit.pdf#page=7) são fontes complementares.

- A Pirâmide Vermelha: HA-DI abre uma porta por destruição; HI-NEHM recompõe prato quebrado; [Doughboy](https://www.readriordan.com/2018/04/05/spotlight-on-doughboy/) é shabti. [Estudo acadêmico com referências às cenas](https://journals.ub.uni-heidelberg.de/index.php/aegyp/article/view/105657/106137).
- O Trono de Fogo: Sadie usa varinha e hieróglifos para abrir cadeado e estátua no museu, ambiente contém proteções contra portais e shabtis; Walt tem especialidade em amuletos, Jaz em cura. [Excerto](https://www.bookreporter.com/reviews/the-throne-of-fire-the-kane-chronicles-book-2/excerpt).
- A Sombra da Serpente: Sadie recompõe objetos, Félix invoca pinguins, Alyssa movimenta vasos por magia terrestre; há inscrições que permitem enxergar Duat. [Excerto oficial](https://a.dolimg.com/explore/PMPages/Printable/Kane_Chronicles_Serpents_Shadow_Chap1.pdf). HA-WI projeta uma mão de energia contra Bloodstained Blade segundo o estudo preexistente [MAGIC-SPELLS-STUDY.md](MAGIC-SPELLS-STUDY.md). Restauração de ordem MA’AT e ritual de sombras contra Apófis são magia avançada, não mero projétil.

## QA
Testes isolados de regra do cajado, clipe e janela de liberação foram adicionados; a experiência final de combate armado completo ainda precisa de QA visual real com oponente e cajado equipado.
