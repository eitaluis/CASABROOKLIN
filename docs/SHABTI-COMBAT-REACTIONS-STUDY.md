# Estudo — reações de combate dos shabti

Data: 28/11/2026  
Projeto: CASABROOKLIN  
Status: abordagem A aprovada e integrada; QA visual/funcional desktop e mobile pendente.

## 1. Pedido e escopo

O usuário solicitou que os guerreiros shabti reajam visualmente aos movimentos de **F / USAR** quando Carter os atinge, e que, depois da sequência de combate, os shabti sejam destruídos de forma visível.

No controlador atual, F não representa um único golpe: chama `inventory.use()` no item equipado. Com o khopesh, Carter executa o combo armado e a Sala de Treinamento tenta atingir o shabti mais próximo. Com o cajado, F dispara o gesto de arremesso e a transformação do cajado em leopardo. A reação do leopardo é uma interação separada e não deve ser substituída pela animação de golpe do khopesh.

## 2. Base canônica — *The Throne of Fire*

Na aula Magic Problem-Solving 101 / “Whatever Works”, Carter desperta quatro estatuetas em guerreiros egípcios de tamanho humano, armados com espada e escudo. Ele descreve a pele como cerâmica vitrificada e o movimento como mais lento que o de humanos reais.

A cena traz exemplos de respostas físicas variadas:
- Julian envolve o punho em energia dourada e acerta um shabti; o guerreiro voa para trás contra a parede e racha.
- Alyssa faz o shabti errar repetidamente; ele perde a coordenação, tropeça, cambaleia até a parede e para.
- Felix acerta a cabeça do shabti com uma bola; ele perde o equilíbrio, cai, quebra o braço da espada e só depois é partido em pedaços.
- Walt causa uma propagação de rachaduras pelo corpo inteiro até o shabti desmoronar em pó.

A passagem sustenta impacto com deslocamento, perda de equilíbrio, rachaduras localizadas, quebra de membros e destruição final. Não fixa um número de golpes, duração de animação, física exata dos fragmentos nem uma cor universal para a energia. Esses detalhes são decisões de gameplay, não cânone.

Referência consultada:  
https://pubhtml5.com/hmeo/idjm/basic/51-100

## 3. Referência histórica de forma e material

**The Metropolitan Museum of Art — Shabti, Late Period, 664–343 BCE**, faiança, 19,2 × 5,4 × 4,2 cm, objeto 10.130.1049. A peça confirma a silhueta mumiforme, o acabamento de faiança vitrificada, o nemes e a inscrição frontal como referências históricas para a estatueta. Ela não determina como um shabti fictício deve lutar ou quebrar.

Registro: https://www.metmuseum.org/art/collection/search/553100  
A instituição identifica a imagem como Public Domain / Open Access na ficha do objeto.

Outra referência de faiança azul-turquesa:  
https://www.metmuseum.org/art/collection/search/561108

## 4. Prévia visual — referências reais

- The Met — Shabti em faiança vitrificada (forma estática e material): https://www.metmuseum.org/art/collection/search/553100
- KinemIQ — prévia 3D de **Hit to the head**: https://kinemiq.app/animations/?a=k:hit_head
- KinemIQ — prévia 3D de **Hit knockback**: https://kinemiq.app/animations/?a=k:hit_knockback
- KinemIQ — prévia 3D de **Death fall backwards**: https://kinemiq.app/animations/?a=k:death01
- KinemIQ — prévia 3D de **Hit to chest**: https://kinemiq.app/animations/?a=k:hit_chest

A página de biblioteca KinemIQ informa que as animações comunitárias podem ser baixadas em GLB e abertas no Studio para exportação em FBX, BVH ou glTF. O provedor permite uso em jogos/projetos comerciais, mas o crédito depende do campo de informação de cada animação. A prévia interativa exige JavaScript no navegador.

## 5. Pesquisa de animação e compatibilidade

Candidatos de movimento:
- **Hit to chest:** 0,3 s, 11 frames, 30 fps, in-place, FBX/GLB/BVH, CC0 1.0 (Quaternius).
- **Hit to head:** 0,4 s, 14 frames, 30 fps, in-place, FBX/GLB/BVH, CC0 1.0 (Quaternius).
- **Hit knockback:** 0,8 s, 26 frames, 30 fps, com root motion, FBX/GLB/BVH, CC0 1.0.
- **Death fall backwards:** 2,4 s, 73 frames, 30 fps, com root motion, FBX/GLB/BVH, CC0 1.0.

As animações são referências reais e úteis para o ritmo de impacto e queda, mas **não podem ser conectadas diretamente à malha atual**: os guerreiros do projeto são grupos procedurais de meshes e articulações, não personagens skinned com o esqueleto humanoide esperado por esses clipes. Importar os arquivos sem resolver o rig produziria incompatibilidade ou exigiria um trabalho de rig/retarget separado.

O repositório já registra o pacote KinemIQ de animações CC0 como analisado, mas não importado para os shabti por essa razão. A abordagem de menor risco para a cena atual é adaptar os tempos e a leitura dos movimentos dessas referências para keyframes sobre os grupos procedurais existentes, mantendo a mesma geometria e o mesmo runtime no desktop e no mobile. Uma solução com rig novo fica como alternativa, caso o preview aprovado mostre que a animação articulada procedural não alcança a qualidade necessária.

## 6. Diagnóstico do comportamento atual

- O shabti tem `health: 2`.
- Um acerto de arma reduz vida e ativa `hitAt = 0.48`; a reação atual é um pequeno giro lateral do grupo e movimento simples do braço da espada.
- Ao esgotar a vida, `completeShabti` remove a colisão e encolhe o guerreiro para a estatueta em 2,4 s. Essa rota não gera fragmentos visíveis.
- HA-DI usa outra rota: cria fragmentos a partir dos meshes visíveis e os faz desaparecer depois. Essa lógica deve continuar própria do feitiço e não deve ser silenciosamente reutilizada para todos os golpes de arma.
- O comando SA-PER também possui uma sequência distinta: o guerreiro erra, cambaleia em direção à parede e se desfaz.

Código observado: `src/inventory.js`, `src/training-room.js`, `src/main.js` e `src/magic-system.js`.

## 7. Proposta de sequência para F / khopesh

### Primeiro golpe — impacto e perda de equilíbrio
1. O combo do Carter chega ao ponto de contato.
2. O shabti recebe um impulso na direção oposta ao golpe: peito/cabeça recuam, ombros giram, braço da espada e escudo reagem com atraso físico.
3. Um ou dois passos curtos de desequilíbrio deslocam o corpo para trás; as pernas tentam recuperar apoio.
4. Rachaduras localizadas aparecem no ponto de impacto, sem destruir o guerreiro ainda.
5. O shabti retorna à guarda de combate após a recuperação, mantendo a vida restante.

### Golpe final — fratura e destruição
1. O segundo golpe (preservando provisoriamente os atuais dois pontos de vida) causa uma reação mais forte.
2. As rachaduras se espalham pela cerâmica vitrificada; o braço/arma pode se soltar antes do tronco, quando coerente com a direção do impacto.
3. O guerreiro cai ou é projetado para trás, com fragmentos de faiança atingindo o piso.
4. Os fragmentos permanecem temporariamente visíveis e depois desaparecem; ao reiniciar a aula, a estatueta pode reaparecer no estado miniatura já previsto pelo ciclo atual.

O número de golpes, a permanência dos fragmentos e a devolução da miniatura são decisões de gameplay. A preservação provisória de dois golpes mantém a regra atual de saúde enquanto a aparência da resposta é refinada.

## 8. Alternativas de implementação para aprovação

**A — Animação procedural sobre os grupos atuais (recomendada).** Keyframes para torso, ombros, braços, escudo, quadris e pernas; impulsos de root motion; rachaduras e fragmentos gerados a partir das peças existentes. Vantagem: adapta-se à hierarquia atual e mantém baixo custo, sem introduzir outro esqueleto. Desvantagem: exige compor as curvas de movimento à mão e validar a naturalidade.

**B — Rig humanoide dedicado + clips externos.** Criar um esqueleto para os guerreiros e retargetar os clipes KinemIQ. Vantagem: animações de impacto/queda mais próximas de mocap. Desvantagem: mais custo de produção, rigging, retargeting, ajuste das proporções dos shabti e manutenção mobile; ainda não há compatibilidade direta com os meshes atuais.

Recomendação de pesquisa: **A**, usando as prévias KinemIQ como referência de ritmo, não como clips importados. Preservar o aspecto de faiança azul-esverdeada atual e a separação entre arma, HA-DI, SA-PER e leopardo do cajado.

## 9. Limites e aprovação pendente

- [x] Verificar a passagem de *The Throne of Fire* e separar o que o texto mostra das decisões de gameplay.
- [x] Inspecionar a implementação atual de F / khopesh / cajado e o ciclo de vida dos shabti.
- [x] Identificar referências históricas de faiança e animações reais para impacto/queda.
- [x] Comparar compatibilidade das animações externas com a hierarquia procedural atual.
- [x] Apresentar o storyboard visual do primeiro impacto e da destruição final.
- [x] Receber aprovação explícita do usuário para a abordagem A e a sequência de dois impactos.
- [ ] Depois de aprovação e integração, testar o mesmo comportamento em desktop e celular paisagem.

**Não aprovado para implementação ainda:** este documento registra pesquisa e proposta. Não houve download, criação de asset, mudança no código de combate ou commit de runtime nesta etapa.


## Esclarecimento de escopo do comando F — 28/11/2026

A análise completa do caminho de entrada confirma que F / USAR pode alcançar os shabti por duas rotas equipadas:

- **Khopesh:** `inventory.use()` toca o combo armado de Carter e chama `trainingRoom.onWeaponUse()`, que acerta o guerreiro mais próximo dentro do alcance.
- **Cajado:** F inicia a animação de arremesso e invoca o leopardo; quando o leopardo atinge um shabti, `staffLeopard` encaminha o alvo a `trainingRoom.hitLeopardTarget()`, que reutiliza a função de dano `hitShabti()`.

Portanto, a proposta de reação e destruição deve contemplar **os dois tipos de impacto**, sem torná-los a mesma animação: golpe de lâmina do khopesh e investida/ataque corporal do leopardo. A rota de HA-DI continua independente, assim como SA-PER. Nenhuma destas rotas foi alterada nesta etapa.


## 10. Implementação aprovada — 28/11/2026

A abordagem A foi aprovada pelo usuário (“pode seguir”) e integrada ao runtime, sem importar um novo modelo ou clipe externo.

- **Primeiro golpe de khopesh:** reação curta com recuo do tronco, deslocamento para trás, abertura da guarda e tentativa de recuperar o apoio; surgem fissuras escuras localizadas na frente do corpo.
- **Primeiro golpe do leopardo:** reação própria de maior intensidade, com deslocamento mais amplo, maior abertura de braços/escudo e desequilíbrio compatível com uma investida corporal.
- **Segundo impacto:** em vez de encolher imediatamente, o shabti passa por uma animação curta de queda; em seguida a malha visível é convertida em fragmentos e lascas de faiança. A direção da dispersão recebe viés do impacto (khopesh ou leopardo).
- **Persistência e retorno:** os fragmentos ficam no cenário por cerca de dez segundos antes do fade. A estatueta retorna depois da janela de limpeza, ou o guerreiro pode ser respawnado durante uma prova que ainda esteja ativa.
- **Rotas preservadas:** HA-DI continua usando sua própria explosão/fragmentação; SA-PER continua com o movimento de cambalear até a parede; o cajado continua se transformando no leopardo.
- **Paridade:** a alteração está no módulo compartilhado da Sala de Treinamento e recebe a direção de impacto do módulo do leopardo. Desktop e mobile usam a mesma lógica e os mesmos meshes.

**Arquivos alterados:** `src/training-room.js`, `src/staff-leopard.js`, `src/main.js`, `index.html`, `assets/manifest.json` e esta ficha. Os tokens de cache do módulo de treinamento, do leopardo e do script principal foram atualizados conforme a regra do projeto.

### Validação pendente

- [ ] Testar F com khopesh: primeiro impacto, rachaduras, recuperação, segundo impacto, queda e fragmentação.
- [ ] Testar F/cajado: leopardo atinge o shabti, resposta de maior impulso e sequência final.
- [ ] Confirmar que HA-DI e SA-PER continuam com suas sequências próprias.
- [ ] Confirmar remoção do collider durante a queda/destruição e retorno da estatueta após o fade.
- [ ] Testar a mesma sequência em desktop e celular paisagem; medir FPS, estabilidade e limpeza de geometrias/materiais.
- [ ] Fazer inspeção visual frontal, lateral e em três-quartos no enquadramento real de jogo.

A integração no código não significa que os movimentos já foram vistos ou aprovados no navegador. O estado permanece **integrado, com QA real pendente**.
