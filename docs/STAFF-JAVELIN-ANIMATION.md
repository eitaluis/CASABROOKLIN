# Arremesso do cajado — 0 A.D. Javelin Attack (aprovado 26/12)
Carter e Sadie recebem o clipe autêntico de arremesso de lança (javelin) aprovado,
não uma estocada nem o Overhand Throw antigo. O doador Wildfire Games
é [attack_ranged.dae](https://github.com/0ad/0ad/blob/master/binaries/data/mods/public/art/animation/biped/infantry/javelinist/attack_ranged.dae),
exportado 19/08/2019, CC BY-SA 3.0. O arquivo não é a variante pilum de novembro.
A malha original não foi distribuída. Dois arquivos separados de animação,
incluindo a compilação nativa para Sadie, mantêm CC BY-SA 3.0 e a atribuição em
`licenses/0ad-javelin-cc-by-sa-3.0.txt`.

O Ara CLI retargeta as matrizes nativas (24 fps, 98 quadros, 4,0417 s) para
122 amostras e 20 ossos. O jogo reproduz a mesma sequência em 2,222935 s.
Na amostra 1,12 s o braço já cruza o ombro e segue adiante, com liberação
do cajado real no centro da mão e eixo da haste a aproximadamente 34° para cima.
O marcador corresponde a ~2,036 s na fonte. O membro de inventário não
dispara antes desse marcador. O restante da trajetória permanece independente do
clipe, e o corpo continua a retração original. Ajuste mínimo da sola por
contato real, sem alterar a posição do controlador. Em indisponibilidade do
novo clipe, mantém-se o arremesso existente como fallback de compatibilidade.
