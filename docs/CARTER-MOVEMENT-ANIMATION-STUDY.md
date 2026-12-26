# Carter Kane — corrida, salto e combate

Data da implementação: 27/11/2026  
Status: **os oito clipes selecionados foram baixados, retargetados para Ara, validados no pack e conectados ao runtime compartilhado. A inspeção visual final em navegador desktop e mobile ainda está pendente.**

## Decisão de movimento

A corrida agachada sugerida na pesquisa anterior foi rejeitada pelo usuário e não é mais usada. O jogo utiliza as duas corridas indicadas diretamente pelo usuário: o sprint normal sem objeto e o sprint com objeto. A locomoção é uma interpretação de gameplay, não uma afirmação sobre uma postura canônica descrita nos livros.

## Clipes aprovados e integrados

| Estado/ação | ID KinemIQ | Clip Ara no jogo | Duração | Uso |
|---|---|---|---:|---|
| Sprint sem objeto | [Run — sprint](https://kinemiq.app/animations/run-sprint/) | `carter-moves/sprint_loop` | 0,67 s | Loop de corrida normal quando não há arma equipada |
| Sprint com objeto | [Run — sprint with a shield](https://kinemiq.app/animations/run-sprint-with-a-shield/) | `carter-moves/sprint_shield_loop` | 0,67 s | Loop de corrida com objeto quando cajado ou khopesh está em mãos; o jogo não cria um escudo |
| Salto | [Jump — ninja take-off](https://kinemiq.app/animations/?q=jump&a=k%3Aninjajump_start) | `carter-moves/ninjajump_start` | 0,96 s | Impulso inicial do salto |
| Entrada da proteção | [Block — with the shield](https://kinemiq.app/animations/block-with-the-shield/) | `carter-moves/protection_block` (fonte GLB `idle_shield_break`) | 1,10 s | Entrada da pose AP3 |
| Guarda compacta | [Idle — crouching](https://kinemiq.app/animations/idle-crouching/) | `carter-moves/protection_crouch` (fonte GLB `crouch_idle_loop`) | 2,90 s | Sustentação da pose AP3 |
| Aterrissagem | [Jump — landing](https://kinemiq.app/animations/jump-landing/) | `carter-moves/jump_land` | 1,27 s | Absorção da aterrissagem após contato físico |
| Combo desarmado | [Punch — combo of punches and kicks](https://kinemiq.app/animations/punch-combo-of-punches-and-kicks/) | `carter-moves/melee_combo` | 2,27 s | Ataque sem item equipado |
| Combo com arma | [Sword — heavy combo](https://kinemiq.app/animations/sword-heavy-combo/) | `carter-moves/sword_heavy_combo` | 4,33 s | Ataque com cajado ou khopesh |

Todos os oito arquivos são identificados nas respectivas fichas KinemIQ como **CC0-1.0**, provenientes da Universal Animation Library ou da Universal Animation Library 2 de Quaternius. As licenças e URLs individuais estão registradas em `assets/animations/carter-movement-source-credits.json`. A página geral de fontes explica que o catálogo KinemIQ também contém outros movimentos CC BY 3.0 e CC BY 4.0; essas licenças não se aplicam aos seis clipes selecionados aqui.

## Integração ao rig e ao controlador

- Os seis GLBs são convertidos num Ara content pack com ID `carter-moves`; os clipes passam a ser endereçados como `carter-moves/<clip>`.
- `src/character.js` carrega o pack e seleciona `sprint_loop` ou `sprint_shield_loop` conforme o inventário informa se o cajado/khopesh está equipado.
- A caminhada permanece no ciclo `walk`; o clip de sprint é usado no estado de corrida rápida. A física horizontal do jogador continua no controlador, com `rootMotion: false`.
- O salto inicia `ninjajump_start` (Ninja take-off, 0,96 s), selecionado pelo usuário; a aterrissagem continua em `jump_land`, enquanto `src/third-person.js` calcula impulso, gravidade, altura e colisões. A pose final do clip se mantém até o contato real com o piso; nesse instante começa `jump_land`. O retorno ao idle/locomoção só ocorre quando a aterrissagem termina.
- A tecla **F** e o botão de ataque/uso do inventário no mobile chamam a mesma ação: sem arma equipada, `melee_combo`; com cajado ou khopesh, `sword_heavy_combo`.
- O cajado/khopesh permanece ligado ao osso da mão direita, para acompanhar a animação da mão em vez de usar root motion independente.
- Desktop e mobile compartilham o mesmo rig, clips, física e ações; mudam apenas teclado/mouse ou joystick/botões de toque.

## Proveniência e build

- Pack runtime: `assets/animations/carter-movement.ara-pack.json`.
- Créditos por clip: `assets/animations/carter-movement-source-credits.json`.
- Build reprodutível: `scripts/build-carter-motion-pack.mjs`.
- Validação Ara: `npx ara3d pack check assets/animations/carter-moves.ara-pack.json`, executada pelo workflow `.github/workflows/build-carter-motion-pack.yml`.
- Documentação Ara: [locomoção](https://ara3dgen.com/docs/library/), [animações](https://ara3dgen.com/docs/animations/) e [content packs](https://ara3dgen.com/docs/packs/).

## QA pendente — não presumir aprovação visual

A validação automática prova a estrutura e o retarget do pack, não a aparência do Carter no jogo. Ainda falta conferir no navegador real:

- Frente, costas, lateral e 3/4 da corrida com e sem objeto.
- Pés no chão, cadência do sprint, transição walk → sprint → idle e ausência de deslocamento duplicado.
- Posição/pegada do cajado e do khopesh na mão durante corrida, curvas e combo.
- Arco do salto em piso plano e escadas, contato do pé, clipping e recuperação após aterrissar.
- Desktop e celular em paisagem, incluindo a tecla F e o botão de ataque móvel.

Até essa inspeção, a implementação está integrada e a validação automatizada passou, mas o movimento não deve ser marcado como visualmente aprovado.

## 9. Correção de ciclo, velocidade e ataque — 27/11/2026

Após o teste do usuário, foi identificada uma translação longitudinal oscilante no track de posição do osso `Hips` de `sprint_loop`: o personagem acumulava deslocamento para a frente dentro do ciclo e voltava ao início no fechamento do loop, enquanto o controlador já deslocava o root externo. Isso produzia o efeito visual de avançar/retornar e dessincronizava o corpo da câmera.

Correções integradas:

- No clipe `sprint_loop`, apenas a componente longitudinal local do `Hips` foi zerada. Permanecem os balanços verticais e laterais do quadril, bem como as rotações completas de pernas, braços e tronco. O controlador de terceira pessoa continua sendo a única fonte de deslocamento no mundo.
- O sprint sem arma usa a velocidade natural de corrida Ara (3,7 m/s escalada pela altura do Carter), em vez de 4,2 m/s. A corrida com cajado mantém os 4,2 m/s aprovados pelo usuário e seu clip original `sprint_shield_loop` permanece intocado.
- A caminhada foi ajustada para 98% da velocidade natural de caminhada Ara. Assim, ela permanece abaixo do ponto em que o blend começava a misturar o sprint sem arma ao ciclo de walk.
- O script de build agora aplica a mesma correção ao gerar novamente o pack, para que o defeito não retorne numa regeneração.
- Os ataques do pack deixaram de usar `hero.playSequence()` do Ara, cuja tabela de loops só reconhece IDs nativos e tratava os IDs customizados como loops infinitos. `melee_combo` e `sword_heavy_combo` agora são tocados pelo Three.js com `LoopOnce`, `clampWhenFinished` e retorno à locomoção após o evento `finished`. Uma segunda chamada de ataque enquanto o combo está em execução é ignorada.

O salto, a aterrissagem e a corrida com cajado não foram modificados. A verificação do pack confirma o track corrigido; ainda é necessária a inspeção visual no navegador para avaliar a cadência dos pés e a transição da câmera em movimento real.


## 10. Correção da corrida com objeto e faixa do joystick mobile — 28/11/2026

Após o teste do usuário, foi confirmado que a corrida sem objeto estava corrigida, mas a corrida com cajado ainda apresentava deslocamento longitudinal interno. O mesmo princípio foi aplicado ao track local de posição do osso `Hips` em `sprint_shield_loop`: somente o eixo longitudinal foi zerado em todos os frames. O balanço vertical/lateral e as rotações que formam a pose de corrida com objeto permanecem preservados. O clipe sem objeto, já corrigido, não foi alterado nesta etapa.

No mobile, a faixa do joystick dedicada à caminhada foi ampliada: a transição progressiva para corrida agora começa em 70% do curso frontal do joystick e chega à corrida máxima nos 100%. Antes, a transição começava em 48%, fazendo o Carter correr com um deslocamento relativamente pequeno do controle. A velocidade continua sendo progressiva; não foi criado um botão adicional nem alterado o controle desktop.

O script de build aplica a normalização longitudinal aos dois clipes de sprint para evitar regressão quando o pack for reconstruído. A mudança não altera salto, aterrissagem, combate, corrida sem objeto já corrigida ou a pose do cajado. A confirmação visual final ainda depende do teste no navegador, especialmente em mobile paisagem.


## 10. Novo impulso e guarda defensiva — 29/11/2026

- O clipe de impulso foi substituído por **Jump — ninja take-off** (`ninjajump_start`), escolhido pelo usuário no catálogo KinemIQ: https://kinemiq.app/animations/?q=jump&a=k%3Aninjajump_start
- A aterrissagem `jump_land` não foi alterada.
- A gravidade, velocidade vertical inicial (4,6 m/s), detecção de superfície, colisões e root motion continuam no controlador `src/third-person.js`. A mudança é somente a animação do impulso.
- A proteção usa dois clipes CC0: `block_with_shield` como entrada e `idle_crouching` como sustentação AP3. Ambos são retargetados para o Carter Ara.
- O pack passa de seis para oito clipes e mantém os dois sprints, os dois combos e a aterrissagem existentes.

QA visual real ainda pendente: perfil/frente/3-4 do salto e da proteção; altura do salto e contato com o chão; pegada da varinha; postura AP3; formação e dissipação da cúpula; desktop e mobile paisagem.

## 26/12/2026 — salto duplo ninja (aprovado)

O duplo salto é uma interpretação do gameplay de duelo e da agilidade de combate do Carter, não uma habilidade textual nomeada nos livros. Usa os mesmos assets e rig Ara, sem substituir a identidade do personagem. Referências de acrobacia do mesmo banco: [Ninja Take-off](https://kinemiq.app/animations/jump-ninja-take-off/), [Ninja Double](https://kinemiq.app/animations/jump-ninja-double/) e [Ninja Landing](https://kinemiq.app/animations/jump-ninja-landing/), Quaternius CC0 1.0. As duas novas animações são de 28 e 39 frames (30 fps), GLBs de 138.176 e 167.108 bytes, convertidos com ara3d 0.18.1 e integrados ao pack já existente (aproximadamente 49 KiB extras; sem novas malhas ou texturas). O salto original inicia no chão; o segundo pressionamento aplica um único novo impulso vertical e muda para o clipe acrobático. Terceiros toques no ar não reiniciam a animação nem a física. A aterrissagem ninja é sincronizada ao contato real com a superfície; o clipe de aterrissagem anterior ainda é usado pela metamorfose em falcão. Desktop (Espaço) e mobile (Saltar) compartilham a ação. A mira continua no adversário durante a subida, com recuo de enquadramento adicional para o ápice do segundo salto.
