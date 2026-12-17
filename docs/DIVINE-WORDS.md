# Grimório de Carter · dez feitiços
Abra com B/GRIMÓRIO, após olhar para o alvo. Alvo errado, fora de alcance ou obstruído não consome energia. N’DAH, HA-DI, HI-NEHM e o Avatar de Hórus não são substituídos; HEH-SIEH não está incluído. Selos na doca e no terraço despertam shabtis de treino voluntário. Combate, fecho e braseiro funcionam fora da aula.

| Palavra | Magia | Efeito jogável | Fonte e adaptação |
|---|---:|---|---|
| A’MAX | 17 | Acender braseiro ou aquecer faiança até dano atrasado | *O Trono de Fogo*, glossário e kit oficial Disney: significado de queimar. Cena/caster específico não confirmado. |
| HAH-RI | 13 | Pausa curta do shabti | Sadie diz a palavra de silêncio em *A Pirâmide Vermelha*; duração e imobilização são jogáveis. |
| HA-TEP | 12 | Desarma intenção de atacar, sem prender as pernas | Carter acalma Freak no início de *O Trono de Fogo*. |
| HEQAT | 5 | Traz às mãos o cajado já guardado, sem criar uma cópia | Sadie identifica como seu comando habitual de convocação em *O Trono de Fogo*, cap. 11. |
| L’MUN | 14 | Quebra perseguição por 4 s; ataque cancela véu | *O Trono de Fogo* documenta ocultação aplicada inclusive a um tecido. Jogador e duração são adaptações. |
| W’PEH | 8 | Abre fechos encantados e a porta de vidro se fechada | Sadie toca a estela em *O Trono de Fogo*, cap. 10. O jogo não transforma portas comuns em portais. |
| TAS | 16 | Ata os pés de um shabti, que ainda golpeia ao alcance | Sadie lança barbante encantado contra Wayne em *A Pirâmide Vermelha*. |
| HA-WI | 19 | Impacto distante abre a guarda e causa um estágio de dano | Carter afasta Bloodstained Blade com um punho azul em *A Sombra da Serpente*, cap. 15. |
| KHEFA | 25 | Punho forte de curto alcance, dois estágios de dano | Carter usa em *O Filho de Sobek*, crossover canônico. Alcance e dano são design do jogo. |
| TYET | 22 | Selo por 5 s protege contra o ataque dos shabtis | Sadie combina o Nó de Ísis com um círculo no cap. 11 de *O Trono de Fogo*; o efeito não é garantido no texto. |

Referências editoriais: [Kit Disney-Hyperion](https://rickriordan.com/wp-content/uploads/2016/04/Kane-Chronicles-Celebration-Kit.pdf#page=7), [A Pirâmide Vermelha](https://rickriordan.com/book/the-red-pyramid/), [O Trono de Fogo](https://rickriordan.com/book/the-throne-of-fire/), [A Sombra da Serpente](https://rickriordan.com/book/the-serpents-shadow/) e [confirmação do crossover pelo autor](https://rickriordan.com/about/frequently-asked-questions/).

Nenhuma arte, tipografia, reprodução de página ou efeito do livro foi importado. São geometria procedural Three.js e os gestos/cajado já existentes. Ícones luminosos não reproduzem arte de edição. Cores, intervalos, custos e interações novos são design do jogo.

## Fotografia e controles do Grimório
As teclas **1–0** conjuram, em ordem: A’MAX, HAH-RI, HA-TEP, HEQAT, L’MUN, W’PEH, TAS, HA-WI, KHEFA, TYET. Números não mudam Carter de ambiente. A lista de locais continua clicável no menu, inclusive o telhado de Freak. **B** ainda abre o livro no teclado; toque continua pelo mesmo botão e cartões, sem teclado físico.

| Palavra | Novo efeito |
| --- | --- |
| A’MAX | Chama esculpida em volume com os mesmos mapas e shader da lareira, mais faíscas e fumaça; o braseiro mantém fogo e luz durante seu tempo normal. |
| HAH-RI | Névoa fria e cristais de gelo crescem em volta do alvo imóvel. |
| HA-TEP | Raio âmbar suave e partículas descem sobre o alvo; não é raio de dano. |
| HEQAT | Corrente de luz quente converge sobre Carter enquanto o cajado surge. |
| L’MUN | Camadas de névoa violeta cobrem Carter no início da ocultação. |
| W’PEH | Fio de energia turquesa percorre a distância e solta um clarão no fecho. |
| TAS | Duas tranças incandescentes sobem pelos pés do shabti, sem bloquear seus braços. |
| HA-WI | Impulso azul direcional e impacto curto com brilho e poeira no alvo. |
| KHEFA | Punho 3D com a malha CC0 remodelada como energia, trilha e clarão curto. |
| TYET | Nó luminoso, névoa baixa e partículas marcam o alcance de proteção. |

Dois pontos de luz compartilhados, uma camada principal transitória, contagens de partículas reduzidas no toque, geometrias e texturas reaproveitadas. Custos, regras de alvo, tempos, shabtis, portas, posição do jogador e movimentação não foram redesenhados. A arte usada no novo passe está identificada em [licenças](../licenses/GRIMOIRE-CINEMATIC-ASSETS.md). Não altera a lareira original, usada como referência visual.

### L’MUN · véu compartilhado
No guia de sobrevivência o comando aparece na lista de palavras de **ocultar**; em *O Trono de Fogo* Carter descreve um véu de sombras por onde se enxerga de dentro para fora. A duração de jogo (10 segundos), a fumaça lilás herdada do efeito que já existia e o Carter translúcido para quem joga são decisões de legibilidade, não afirmações sobre a cor ou duração no livro. O véu desvia atenção e mira, não torna o corpo invulnerável nem teletransporta o personagem. O leopardo mantém os alvos de treino existentes; alvos com papel oculto são inelegíveis para busca e bote.

A nuvem violeta do L’MUN (1,12 s) reaproveita os sprites de fumaça e névoa já presentes. O [Teleport Smoke Puff](https://www.particlefx.studio/effects/teleport-smoke-puff) é só referência visual: seu download requer cadastro, nenhum arquivo do ParticleFX é incorporado. A versão própria usa dissipação sem flashes, mantém o foco no ponto da conjuração e não sinaliza a posição posterior de Carter ou Walt.

A refração de Carter usa apenas o [MeshPhysicalMaterial nativo do Three.js](https://threejs.org/examples/webgl_materials_physical_transmission.html), com transmissão, espessura e desvio baixos: sem efeito de ondas, brilho forte ou texturas de rosto. A cena continua visível através de Carter. No perfil de gráficos reduzidos, mantém-se só uma silhueta translúcida leve e dispensa-se o passe de transmissão; Walt continua completamente oculto no duelo.

A forma de Carter passa para a transmissão nativa em 0,68 s sob a nuvem. A caça perde o alvo aos 0,46 s, perto do auge da fumaça, e o tempo oculto completo conta a partir desse ponto. O reaparecimento leva 0,37 s. Walt perde opacidade antes de sumir e não faz a esquiva durante a rampa, evitando que o rastro denuncie para onde foi.

O selo inicial é um desenho do caractere U+13005, A421 (*jmn*, ocultar), baseado no contorno da fonte **Noto Sans Egyptian Hieroglyphs** ([OFL](https://github.com/notofonts/egyptian-hieroglyphs)) e na leitura do [Thot Sign List](https://thotsignlist.org/mysign?id=848) e [TLA](https://thesaurus-linguae-aegyptiae.de/lemma/26030). É uma representação histórica aprovada como referência, não a transcrição canônica do feitiço ficcional. Fica onde apareceu e se apaga quando a fumaça começa.

A preparação utiliza o recorte de 21 quadros (0,6667 s) de [Action – bandaging](https://kinemiq.app/animations/action-bandaging/), de Quaternius, distribuído pela KinemIQ sob CC0. Fonte GLB `bandage_loop`, SHA-256 `6de834a0570ad3e7b9436b65ae51e3d3a8133151d6322c992b36307ea5ec83b4`. Retarget Ara dos braços apenas, sem deslocamento de tronco/pés nem mistura da sequência comum de feitiços. A miniatura é uma cópia rígida do **shabti terracota de combate** já aprovado, com braços junto ao corpo e pés alinhados. Assenta na palma esquerda enquanto a direita passa mais perto dela; não há faixa animada. A malha de combate em si não muda. Perto do fim do gesto aparecem o A421 e seu som, seguidos pela fumaça já existente. No romance, Carter usa linho preto e dois shabtis de cera; o objeto único sem faixa no jogo é uma adaptação de leitura e duração.

A miniatura usa exatamente o modelo-base `training-shabti-terracotta.glb` (SHA-256 `dc052f7d3280ae33a3be3286f53093ae47668bec5f17c305d76ada4071216553`), na pose fechada aplicada em malha estática, 7.296 triângulos, 17,5 cm, três mapas do original reduzidos para 512 px. Não importa os 23 ossos ou os clipes de batalha (nem altera o Shabti combatente, outros feitiços ou mecânicas da sala).

Na versão de contato, a miniatura é apoiada no triângulo da **pele que realmente deforma na mão esquerda**, com margem de 1 mm, em vez de flutuar a uma distância fixa de uma junta. Os dedos se fecham junto à base durante o preparo. O doador CC0 do gesto de envolver continua o mesmo; [Action – pick up from a table](https://kinemiq.app/animations/action-pick-up-from-a-table/) e [Child Of](https://docs.blender.org/manual/en/latest/animation/constraints/relationship/child_of.html) são referências para vínculo/coerência de um prop, não animações ou código importados. Uma inclinação contida do torso e do rosto, com flexão pequena e correção para manter os pés apoiados, só ocorre durante L’MUN e devolve a postura original ao terminar.
