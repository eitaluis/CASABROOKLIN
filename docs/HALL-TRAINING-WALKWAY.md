# Circulação a pé · Casa Brooklyn

Abra a Casa normalmente. Os caminhos contínuos estão ativados por padrão.
Os atalhos do menu e as teclas 1 a 5 continuam disponíveis. Se precisar
comparar com o traçado anterior, use explicitamente `?walkableHouse=0`.
Ao sair ou recarregar a página sem essa opção, o trajeto normal volta.

O caminho para o treino começa no
primeiro balcão do salão (altura 16,875), lado **Sala de Treinamento**.
Siga em linha reta sob a verga, sem apertar **Interagir**. As duas folhas
estão abertas junto à parede, deixando o piso e a quadra à vista. Para
voltar, atravesse o mesmo corredor em sentido oposto.

- O corredor de calcário tem piso, forro, ombreiras e folhas de nogueira
  construídos no mesmo espaço dos dois cômodos; não é um transporte ou
  atalho. O centro transitável permanece em z≈0.
- Junto à porta, a outra sala pode ser vista sem executar sua própria aula,
  interações ou luzes durante a visita ao cômodo atual. No toque essa
  sobreposição ocupa uma faixa menor; em recuperação, só a sala atual
  é desenhada para preservar o limite gráfico.
- O chão e o movimento do Carter, direção de câmera e entrada de teclado/
  joystick continuam ao cruzar. Portas das demais áreas e o menu de atalhos
  foram preservados, mas ainda não receberam esse tratamento.
- O aquecimento da outra sala parte da aproximação na altura do balcão.
  Em recuperação, não antecipa a construção pesada do treino.
- `HALL_TRAINING_WALKWAY` exporta a altura, a abertura e os pontos inicial/
  final para personagens que, no futuro, percorram o mesmo corredor.

Teste do controlador real e da geometria desta passagem usando o módulo
Three.js na versão do jogo:

```sh
node scripts/validate-hall-training-walkway.mjs /path/to/three.module.mjs
```

## Rede de circulação

- **Doca ↔ Grande Salão:** siga o pátio até a escada de aço visível à
  direita do galpão, suba três lances e siga o passadiço até a entrada.
  No alto a mansão se revela sem virar a câmera, a folha maciça de
  madeira sobe e o piso de pedra atravessa o vão até o próprio salão.
  O bloqueio duplo que antes tapava o mesmo vão por dentro fica fora
  deste modo; a ombreira e o restante da fachada continuam no lugar.
  Para retornar, volte pela mesma porta e desça a mesma escada.
- **Grande Salão ↔ Treinamento:** primeiro balcão, porta do lado oeste.
- **Grande Salão ↔ Quarto de Carter:** segundo balcão, passagem do lado
  leste. Mantém o corredor físico e a abertura que já existiam; a
  sala vizinha aparece pela porta na aproximação.
- **Grande Salão ↔ Biblioteca:** arco norte no térreo, corredor de
  escadas em calcário, patamar alto da biblioteca e escadaria interna
  existente. A zona `archive` representa somente o corredor; não é
  um teleporte ou outra sala. Os dois extremos preservam o chão.
- Quarto de Sadie permanece apenas uma porta trancada no quarto de
  Carter, sem área jogável construída atrás dela. Terraços e portas
  próprias não foram removidos ou representados como cômodos novos.

```sh
node scripts/validate-roof-house-walkway.mjs /path/to/three.module.mjs
```

O teste de tomada de caminho em Chromium feito durante o piloto usa o
jogo, Carter/Ara e a geometria completa. O avanço de quadros foi manual
para separar a física de software lento; não é benchmark nem teste em
telefone físico.
