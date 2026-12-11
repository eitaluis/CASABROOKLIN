# Vida e magia de Carter

- Vida: 3 pontos por segundo após quatro segundos sem dano real. Um novo golpe reinicia a espera; um bloqueio bem-sucedido não reinicia a espera nem conta como golpe para a aula.
- Magia: mantém 8 pontos por segundo. A recuperação começa 1,25 s depois do último gasto, seja HA-DI, proteção, Avatar de Hórus ou orbe de prática.
- A vida volta devagar mesmo na mesma sala; às pausas de aba/contexto gráfico não passa tempo de simulação. As barras não excedem 100.
- A postura ferida entra com 50 ou menos e sai com 55 ou mais. Carter não se agacha automaticamente: usa a espera em pé e o andar inclinado que já vinham da Ara, com a velocidade reduzida e sem correr. A defesa agachada do projeto continua sendo uma ação separada.
- A aula lê a vida real. Seus golpes continuam tirando 20 pontos. A derrota com zero interrompe a aula; nenhuma recuperação passiva revive Carter. Apenas reiniciar explicitamente no quadro restaura a vida depois da derrota, como já ocorria no contador da própria aula.
- Nenhum modelo ou novo clipe foi integrado. O andar inclinado do Ara não é a animação assimétrica de mancar; um clipe novo precisa seguir a aprovação do projeto.

## Verificação

```sh
node scripts/validate-player-vitals.mjs
node --experimental-default-type=module scripts/validate-training-class.mjs /caminho/three.mjs /caminho/versao-anterior/training-room.js src/training-room.js src/main.js src/player-vitals.js
```
