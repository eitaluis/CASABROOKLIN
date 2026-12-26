# HUD de exploração mobile · 26/12/2026

Aprovação visual explícita: proposta da doca e Grande Salão, com comparativo do HUD atual. A interface é interpretação de produção, não elemento canônico dos romances; as referências canônicas de magias, itens e ambientes permanecem em `DIVINE-WORDS.md`, `MAGIC-SPELLS-STUDY.md` e nos estudos dos ambientes. A direção visual deriva do HUD de duelo V2 já aprovado: verde profundo, dourado, bordas circulares, ícones de traço originais. Nenhum asset, ilustração comercial, textura, modelo ou animação foi importado.

## Implementação

- Aplica-se exclusivamente a display touch, app pronto e exploração real; exclui duelo/treino de combate, cinemática formal, transformação/voo e embarque. Desktop mantém interface anterior.
- A localização e os valores reais de vitalidade/energia integram um cartão superior esquerdo. Os avisos originais continuam usando as mensagens e a duração do jogo, em um bloco compacto e rolável abaixo; a área do personagem fica livre.
- Os botões originais continuam os mesmos e usam os mesmos callbacks: Grimório, mapa e ambientes no alto à direita; mochila e corrida próximas ao joystick; salto duplo com número real de saltos restantes; proteção e falcão (somente área atualmente habilitada), ação de item somente quando o inventário original disponibiliza, interação contextual com texto real do jogo.
- Indicação de equipamento aparece apenas para massa de cera, cajado e khopesh que estejam nas mãos. O controle de criação do guardião mantém o callback do inventário. Nenhuma magia, arma, coleta, movimentação ou física foi criada/alterada.
- Controles de 44 CSS px ou mais, bordas em safe areas, layout compacto em paisagem e retrato. Ícones são SVG/CSS originais, não imagens de outros jogos. A imagem de proposta do Grande Salão exemplifica estado condicional, não afirma que a cera já estava equipada na captura de fundo.
- Cache GitHub Pages: novo módulo `exploration-hud.mjs?v=exploration-hud-20261226`, CSS correspondente e nova versão da entrada `main.js`.

## QA

- `node scripts/test-exploration-hud.mjs`: modo de apresentação, números reais limitados a 0–100, estado de item e número de saltos.
- Fixture de layout com index/CSS reais no Chromium (iPhone 13 paisagem e retrato): 11 controles, incluindo contexto e item simultâneos, todos visíveis, dentro da viewport, ≥44×44 CSS px e sem interseção.
- WebKit real runtime, iPhone 13 paisagem emulado: entrada na doca, Grimório/mapa/mochila abertos e fechados pelos botões originais, salto 2→1→2, navegação para Grande Salão, cera realmente equipada, botão condicional Criar guardião e indicador Cera equipada presentes, interação real com Estátua de Thoth confirmada pela mensagem. Falcão oculto no salão.
- Segunda sessão WebKit, versão final: abrir Ambientes com mochila aberta fechou a mochila (drawers exclusivos); sala de treinamento e duelo com Walt (fixture de posicionamento/início da arena real), HUD de exploração oculto, HUD de duelo existente e quatro magias presentes, retorno à exploração após sair. Falcão transformado por toque real, controles de voo anteriores visíveis e HUD de exploração oculto; após retorno, exploração restaurada. Freak embarcado e decolou pelos botões reais, HUD de exploração oculto em ambos. Zero erros JavaScript na sessão final.
- Chromium desktop real: HUD anterior permaneceu visível; B e I abriram os painéis existentes, navegação ao Grande Salão e gate do novo HUD confirmados. A captura de screenshot desktop excedeu o timeout sob renderização por software concorrente; não se afirma captura desktop completa. iPhone físico não testado.
