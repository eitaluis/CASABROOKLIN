# Cajado → leopardo · Casa Brooklin

## Escopo aprovado
Esta revisão evolui a magia existente e preserva o Carter Ara, o leopardo Vinish e a lógica da aula dos Shabtis. Ela não modifica a transformação de Carter em falcão. A [apresentação de magia egípcia de Rick Riordan](https://rickriordan.com/extra/about-egyptian-magic/) dá referência para cajados e magia animal; o material promocional oficial não define a coreografia nem a cor da dissolução. O arremesso com rastro dourado e a materialização no ar são direção do jogo, não uma descrição citada do livro. A revisão da materialização preserva clipe e leopardo. A troca visual do cajado é independente e foi aprovada separadamente.

## Fontes e adaptação
- [Overhand Throw](https://kinemiq.app/animations/action-overhand-throw/), Quaternius Universal Animation Library via KinemIQ, CC0 1.0. [GLB de origem](https://kinemiq.app/wp-content/kinemiq-app/library/clips/overhandthrow.glb): 172.408 bytes, 41 quadros a 30 fps, um clipe de 1,33 s. O pipeline do projeto retargeta o movimento para o rig Ara; a física do cajado é disparada no quadro 12, depois da extensão visível do braço no original. O gesto preexistente do Ara é preservado como fallback quando o clipe específico não está disponível.
- [Leopard, Vinish](https://vinish.dev/free-3d-models/big-cats), CC BY 4.0, já vendorizado em `assets/models/leopard-vinish.glb`. Geometria, textura, escala e animações nativas preservadas. O material usa máscaras e borda emissiva originais, inspiradas no [efeito aprovado de Jatin Chopra](https://github.com/JatinChopra/emissive-dissolve-effect), projeto que declara MIT. Nenhum código do exemplo foi importado.
- [Particle Pack, Kenney](https://kenney.nl/assets/particle-pack), CC0: as texturas de faísca e fumaça usadas por HA-DI já estavam no jogo e são reaproveitadas; não há segunda cópia do GLB nem dos sprites. A textura de fumaça usada é do Particle Pack existente, não uma nova textura do pacote Smoke Particles.
- [Spell Start](https://kinemiq.app/animations/spell-start/), também CC0 e disponível em GLB, foi proposto para a concentração antes da metamorfose de Carter em falcão; não é necessário reproduzi-lo no arremesso do cajado.

## Novo modelo do cajado
[Rune Staff, Vinish.Dev](https://vinish.dev/free-3d-models/wands-and-staffs), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), aprovado pelo Luís com a pedra azul original. [GLB de origem](https://vinish-models.pages.dev/wands-and-staffs/rune-staff.glb) preservado em `assets/models/rune-staff-vinish.glb`, 440.188 bytes, 5.198 triângulos, 1,707 m, oito texturas JPEG embutidas; não precisa de decodificador. A empunhadura medida foi centralizada com deslocamento Y de −0,91 m no osso WeaponR. O mesmo grupo vive na mão, durante o arremesso, no chão e de volta à mão; não há troca de malha nessas etapas. Na falha de carregamento, o botão oferece nova tentativa; nunca equipa o modelo antigo.

## Materialização em voo
A borda dourada do efeito aprovado dissolve o cajado enquanto revela o leopardo em escala normal, com faíscas e fumaça Kenney já disponíveis. Ambos seguem o mesmo arco; o leopardo pousa formado e só então procura alvos. Perto de uma parede, o componente horizontal para no último ponto livre sem cortar a queda. Se o GLB ainda não estiver pronto, o cajado permanece recolhível; o modelo não surge atrasado do chão.

## Validação
Testar F na doca e em uma sala interior, soltura do cajado após o gesto, materialização e rugido, retorno sem mudar a escala corporal, recolhimento e repetição de uso. Conferir separadamente o treino de alvo HA-DI, que mantém o caminho imediato anterior. A aula real dos Shabtis não foi redesenhada por esta alteração. Paridade lógica desktop/mobile, mas duração e alinhamento exatos da mão, aparência e FPS exigem validação em jogo/aparelho.

Regressão local: `node scripts/validate-airborne-staff.mjs /caminho/three-0.165.0.mjs` cobre arremesso em ambos os perfis de ambiente, sobreposição dos dissolves em voo, colisão, pouso, acerto, retorno e GLB atrasado.
