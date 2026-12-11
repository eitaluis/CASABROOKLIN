# Cajado → leopardo · Casa Brooklin

## Escopo aprovado
Esta revisão evolui a magia existente e preserva o Carter Ara, o cajado Polyfork, o leopardo Vinish e a lógica da aula dos Shabtis. Ela não modifica a transformação de Carter em falcão. A [apresentação de magia egípcia de Rick Riordan](https://rickriordan.com/extra/about-egyptian-magic/) dá referência para cajados e magia animal; o material promocional oficial não define a coreografia nem a cor da dissolução. O arremesso com rastro dourado e a reaparição no chão são direção aprovada para o jogo, não uma descrição citada do livro.

## Fontes e adaptação
- [Overhand Throw](https://kinemiq.app/animations/action-overhand-throw/), Quaternius Universal Animation Library via KinemIQ, CC0 1.0. [GLB de origem](https://kinemiq.app/wp-content/kinemiq-app/library/clips/overhandthrow.glb): 172.408 bytes, 41 quadros a 30 fps, um clipe de 1,33 s. O pipeline do projeto retargeta o movimento para o rig Ara; a física do cajado é disparada no quadro 12, depois da extensão visível do braço no original. O gesto preexistente do Ara é preservado como fallback quando o clipe específico não está disponível.
- [Leopard, Vinish](https://vinish.dev/free-3d-models/big-cats), CC BY 4.0, já vendorizado em `assets/models/leopard-vinish.glb`. Geometria, textura, escala e animações nativas preservadas. O material usa máscaras e borda emissiva originais, inspiradas no [efeito aprovado de Jatin Chopra](https://github.com/JatinChopra/emissive-dissolve-effect), projeto que declara MIT. Nenhum código do exemplo foi importado.
- [Particle Pack, Kenney](https://kenney.nl/assets/particle-pack), CC0: as texturas de faísca e fumaça usadas por HA-DI já estavam no jogo e são reaproveitadas; não há segunda cópia do GLB nem dos sprites. A textura de fumaça usada é do Particle Pack existente, não uma nova textura do pacote Smoke Particles.
- [Spell Start](https://kinemiq.app/animations/spell-start/), também CC0 e disponível em GLB, foi proposto para a concentração antes da metamorfose de Carter em falcão; não é necessário reproduzi-lo no arremesso do cajado.

## Validação
Testar F na doca e em uma sala interior, soltura do cajado após o gesto, materialização e rugido, retorno sem mudar a escala corporal, recolhimento e repetição de uso. Conferir separadamente o treino de alvo HA-DI, que mantém o caminho imediato anterior. A aula real dos Shabtis não foi redesenhada por esta alteração. Paridade lógica desktop/mobile, mas duração e alinhamento exatos da mão, aparência e FPS exigem validação em jogo/aparelho.
