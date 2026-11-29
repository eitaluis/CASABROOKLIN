# Carter Kane — proteção V2 / E3 / AP3

Data da integração: 29/11/2026  
Status: **código integrado ao runtime compartilhado; inspeção visual real em desktop e mobile ainda pendente.**

## Base canônica

A página oficial de Rick Riordan sobre magia egípcia descreve a varinha como uma peça curva, geralmente feita de marfim de hipopótamo, usada como instrumento defensivo. Pode repelir feitiços e inimigos e ser erguida para produzir um escudo mágico.

Em *A Pirâmide Vermelha*, Zia explica a Carter que a varinha é normalmente usada para defesa, enquanto o cajado é mais associado ao ataque.

Em *A Sombra da Serpente*, Carter produz uma proteção azul usando o khopesh fincado no chão. Essa cena sustenta a referência cromática e a ideia de uma barreira que resiste a uma força externa, mas não descreve a varinha usada para erguer uma cúpula segmentada.

Fontes:
- https://rickriordan.com/extra/about-egyptian-magic/
- https://www.jkmedina.com/uploads/1/3/2/3/13236122/rick_riordan_-_kane_chronicles_1_-_the_red_pyramid.pdf
- https://archive.org/details/serpentsshadow00rick

## Separação entre cânone e interpretação

### Canônico textual / editorial
- Varinha curva, geralmente de marfim de hipopótamo, com função defensiva.
- A varinha pode ser erguida para criar escudos mágicos.
- A cena de campo de força azul em *A Sombra da Serpente* usa o khopesh, não a varinha.

### Referência histórica
- Metropolitan Museum of Art, objeto 30.8.218: varinha apotropaica de marfim de hipopótamo, peça inteira, curvada e gravada.
- Metropolitan Museum of Art, objeto 32.8.5: fragmento semicircular de varinha apotropaica com figuras protetoras incisas.
- Os objetos fundamentam a silhueta e o material de inspiração; não provam que a varinha específica de Carter tenha os mesmos motivos.

Referências:
- https://www.metmuseum.org/art/collection/search/545740
- https://www.metmuseum.org/art/collection/search/544238

## Elementos implementados

### Varinha V2
- Geometria original de meia presa achatada e curva, com espessura e chanfro.
- Marfim envelhecido; pequenas linhas gravadas originais, sem apresentar os desenhos como hieróglifos canônicos.
- Presa temporariamente à mão direita durante a proteção.
- Visível somente durante a ativação.
- Geometria procedural nativa do Three.js; não é um modelo 3D histórico reaproveitado.

### Cúpula E3
- Cúpula elipsoidal com 69 placas hexagonais curvas independentes, pequenas aberturas, membrana interna muito transparente e aro luminoso na base.
- A construção aparece da base para a coroa e desaparece em fade.
- O impacto acende a placa mais próxima e emite uma onda luminosa local.
- A cúpula bloqueia impactos recebidos de todas as direções enquanto estiver ativa.
- A mesma geometria e a mesma lógica são usadas em desktop e mobile; não há asset diferente para celular.

### Pose AP3
- Entrada: clipe KinemIQ/Quaternius **Block — with the shield**, 1,1 s, CC0 1.0.
- Sustentação: clipe **Idle — crouching**, 2,9 s, CC0 1.0, em loop.
- Ambos são retargetados para o rig Ara no pack `carter-moves`.
- A animação de bloqueio é apenas a entrada da defesa; o escudo não é renderizado como escudo físico. A varinha acompanha a mão direita.
- O retorno à locomoção ocorre ao terminar ou desativar a proteção.

Fontes das animações:
- Página pública Block — with the shield: https://kinemiq.app/animations/block-with-the-shield/ (ID interno/GLB: `idle_shield_break`).
- Página pública Idle — crouching: https://kinemiq.app/animations/idle-crouching/ (ID interno/GLB: `crouch_idle_loop`).
- https://kinemiq.app/sources/

## Mecânica atual — interpretação de gameplay
- Desktop: tecla Q.
- Mobile: botão PROTEGER.
- Custo: 18 pontos de energia.
- Duração: 3,4 segundos.
- Recarga curta após dissipar.
- Bloqueio de impactos recebidos pelo callback de dano do jogador durante a janela ativa.
- Energia, duração, raio da cúpula, transparência e regra de bloqueio são parâmetros do jogo, não números canônicos.

## Implementação e proveniência
- `src/protection-system.js`: geometria da varinha, painéis da cúpula, impactos, duração, consumo de energia e bloqueio.
- `src/character.js`: transição de animação para bloqueio e guarda compacta.
- `src/main.js`: integração com comando Q, botão mobile e callback de dano.
- `assets/animations/carter-movement.ara-pack.json`: pack Ara gerado pelo workflow.
- `assets/animations/carter-movement-source-credits.json`: créditos e URLs por clipe.
- `scripts/build-carter-motion-pack.mjs`: download, validação e publicação reproduzível.
- `assets/manifest.json`: proveniência e histórico.

## QA
- [x] Direções V2, E3 e AP3 aprovadas.
- [x] Licenças e formatos dos dois clipes usados na pose confirmados como CC0.
- [x] Geometria e runtime escritos para a cena compartilhada.
- [ ] Workflow Ara de download/retarget/check concluído.
- [ ] Conferir orientação e pegada da varinha em navegador.
- [ ] Conferir formação, transparência, impacto e bloqueio da cúpula em navegador.
- [ ] Conferir desktop e mobile paisagem com o mesmo conteúdo.
- [ ] Confirmar que Carter não atravessa a cúpula nem perde a pose durante os impactos.

Não declarar a proteção visualmente aprovada até a inspeção em navegador e a confirmação do usuário.
