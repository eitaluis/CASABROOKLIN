# Esqueletos de Walt · dano e HI-NEHM
- Reutiliza o GLB Duznot já aprovado e as animações nativas de impacto, queda,
  guarda, soco, chute e caminhada. Não há novo download, malha de substituição
  ou mudança da elegibilidade dos moradores.
- Dois pontos de vida por invocação (mesmo valor anterior). A’MAX agora causa
  dano no contato e mantém a queima retardada; HA-DI aplica impacto e deslocamento,
  HA-WI resolve cada pulso individual no alvo atingido, e golpes de khopesh,
  mãos livres/KHEFA, guardião e leopardo/milhafre usam os mesmos alvos hostis.
  Uma defesa/erro de mira não vira dano no rival. Magias defensivas ou de abertura
  não recebem dano fictício.
- Flash branco breve e dois pequenos segmentos de vida aparecem apenas ao sofrer
  impacto. Cada corpo tem seu próprio material (texturas originais compartilhadas).
- Ao derrotar, captura a postura real da malha skinned. As 18 partes anatômicas
  (crânio, mandíbula, costelas, pelve, braços, pernas, mãos, pés, etc.) derivam dos
  pesos e triângulos do próprio Duznot, com UV preservado. Espaço limitado a três
  invocações e seus fragmentos prealocados. Não há rigid body físico de cada osso.
- Após queda, os fragmentos permanecem por 8 s e desaparecem em 1,1 s.
  Desaparecer pelo limite de duração não conta como derrota reparável.
- HI-NEHM é selecionável no grimório de duelo, sem alterar os quatro espaços
  padrão. Revalida fragmentos derrotados/versão, direção, distância 4,5 m e
  linha livre no momento do gesto (custo 16 da energia do duelo, recarga 2,4 s).
  Não pode converter vivo, aliado, resto já desfeito ou alvo fora de alcance.
  Os ossos convergem para a pose capturada em ordem escalonada, retomando a
  malha e a animação corporal nativas como aliado; círculo dourado discreto.
  O aliado passa a perseguir e acertar Walt pelos mesmos limites de círculo,
  escudo e vida do sistema de duelo. Seus ataques não ferem Carter/Sadie.
- Testes: `test-walt-skeleton-remains.mjs` carrega a geometria/skin/clipes do
  GLB real em CPU (omissão de referências de textura apenas no teste Node),
  valida 18 partes/5623 triângulos, HP, flash, duas quebras, recomposição
  exclusivamente após derrota, ataque do aliado ao rival, fim de vida e fade.
  `test-walt-skeleton-duel.mjs` confirma círculos/vida/energia/recarga dos dois lados.
  Testes anteriores de A’MAX/HA-DI alternativos e HUD continuam passando.
