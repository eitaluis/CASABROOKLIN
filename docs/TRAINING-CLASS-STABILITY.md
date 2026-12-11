# Estabilidade da aula de treinamento

## Sintoma e escopo

A entrada na sala funciona, mas o travamento relatado começa depois de ativar a aula no quadro, com os shabtis já atacando. Isso é diferente do incidente anterior na entrada da sala. Nenhum modelo, material, animação, número de combatentes ou regra da aula foi trocado.

- Os detalhes opacos rígidos dos quatro shabtis são renderizados juntos por material e por grupo articulado. As peças originais ficam disponíveis para se fragmentarem individualmente.
- Nenhuma nova busca de scan do museu inicia durante as aulas. Se uma busca já estava em andamento, o encaixe do modelo aguarda o fim da aula; a malha aprovada segue disponível fora da aula.
- Fragmentos de combate usam apenas as peças visíveis do guerreiro, não a estátua de museu oculta ou os lotes usados para renderizar.
- O diagnóstico local agora informa a fase (aula, alvos ou sala ociosa) antes de desenhar a primeira imagem da fase e inclui a contagem de shabtis durante a aula. Não há telemetria externa.

## Verificação

Com Three 0.165 e o quadro real da aula no teste isolado, os quatro guerreiros ativos passaram de 188 para 92 malhas elegíveis para desenho, com os mesmos 69.236 triângulos. É contagem do grafo, sem medir câmera, GPU ou FPS do jogo completo. O teste exercita os quatro combatentes, acerto em Carter, vitória, reinício, fragmentos, prática de alvos e adiamento dos scans. Não equivale a reproduzir ou descartar o travamento no iPhone físico.

```sh
node --experimental-default-type=module scripts/validate-training-class.mjs /caminho/three.mjs /caminho/versao-anterior/training-room.js src/training-room.js
```
