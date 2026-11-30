# Freak — NPC companheiro e barco de papiro

**Projeto:** CASABROOKLIN  
**Data:** 28/11/2026  
**Status:** integrado no código; QA real de navegador pendente  
**Escopo:** construir Freak como bot e a embarcação separada. Voo e reboque não fazem parte desta fase.

## 1. Base narrativa

### Canônico textual
- Freak é um grifo egípcio com corpo de leão e cabeça de falcão.
- Em *O Trono de Fogo*, Carter descreve a versão egípcia com asas sobre o dorso, longas, horizontais e eriçadas como escovas metálicas invertidas; o friso apresenta vestígios de vermelho e dourado no pelo.
- A asa dorsal não deve ser substituída por um par de asas laterais abertas no estilo dos grifos medievais.
- Em *A Sombra da Serpente*, Freak transporta o grupo rebocando uma embarcação de papiro.
- A criatura e a embarcação são entidades distintas: Freak voa e puxa o barco.

### Interpretação de produção
- O tamanho exato da criatura e da canoa no jogo.
- O poleiro no patamar de saída ampliado no lado leste (+X) do telhado, posição aproximada [28,55; 13,10; 11,0].
- A escada termina orientada para leste, para o espaço aberto; a passarela do portal permanece conectada pela borda oeste do novo patamar.
- A reação de reconhecimento e a alternância entre esperar e acompanhar Carter apenas no nível elevado do telhado.
- A estrutura aberta da canoa, os assentos, os dois olhais frontais, a amarração e o ponto de atracação.
- A cabeça de falcão e as asas dorsais são complementos 3D originais, não artwork oficial.

## 2. Freak — asset e adaptação

**Base:** [Lion — Vinish.dev Wildlife](https://vinish.dev/free-3d-models/wildlife)  
**Autor/licença:** vinish.dev, CC BY 4.0  
**Crédito obrigatório:** "Lion" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0  
**Formato:** GLB; 1,7 MB; 30.859 triângulos; 0,79 × 2,31 × 1,41 m; +Y up; frente +Z; origem no chão.  
**Partes e animações segundo o fornecedor:** Head, Tail e membros separados; Idle, Walk e Run; animação por nós, sem skinning.  
**URLs do runtime:**
1. https://models.vinish.dev/wildlife/lion.glb — endereço conferido no botão oficial "Download GLB" da página Wildlife.
2. https://vinish-models.pages.dev/wildlife/lion.glb — segunda tentativa de origem.

A malha de cabeça do leão é ocultada, preservando o objeto/pivô Head para as animações. No pivô é montada uma cabeça original de falcão com bico curvo, olhos laterais, crista e penas de transição. A pelagem recebe tons ferrugem, e as asas dorsais ficam recolhidas sobre o dorso em repouso. Os clipes nativos Idle/Walk são usados quando o arquivo os fornece; Run fica disponível no catálogo, mas não é chamado pela IA desta fase.

Se ambos os hosts remotos falharem, o módulo constrói um corpo quadrúpede de contingência com volumes orgânicos, juba, patas, cauda, a mesma cabeça falconídea e as asas dorsais. Esse modo utiliza movimento procedural simples das pernas. É apenas uma garantia de visibilidade e interação; não substitui a fidelidade, as proporções e a animação do GLB aprovado.

**Situação inicial (superada em 29/11/2026):** na primeira integração o Lion ainda era carregado pelo CDN e o GLB não estava versionado. A seção 9 registra a aquisição local do Lion e do Peregrine Falcon, a extração por pesos do esqueleto e a substituição dos hotlinks. A proveniência e os créditos CC BY 4.0 permanecem os mesmos.

### Aquisição local dos binários — em andamento

- O relatório de hierarquia confirmou que o GLB Peregrine contém uma única malha com skin e 54 nós. O workflow agora usa Blender para separar faces pelos pesos dos grupos `Head`/`Neck1`/`Neck2`/`Jaw` e `Wing_*`/`Prim`/`Sec`/`Ter`, preservando o rig e os materiais. A validação da extração continua pendente.

- Composição aprovada: Lion de Vinish.dev para o corpo e Peregrine Falcon de Vinish.dev como fonte de cabeça e penas.
- O workflow `.github/workflows/vendor-freak-models.yml` foi preparado para baixar os dois GLBs diretamente dos links oficiais para `assets/models/`, validar o cabeçalho GLB 2.0 e registrar quantidade de nós, meshes, skins e clipes.
- A integração do runtime permanece pendente até que os binários sejam efetivamente armazenados e a hierarquia/nomeação do GLB do falcão seja inspecionada. Não assumir que a cabeça está em um nó separado sem essa inspeção.
- O pipeline instala também `python3-numpy` no runner Blender, dependência obrigatória do importador glTF do Blender 5; valida explicitamente a saída do GLB extraído antes do commit.
- O importer do Blender pode dividir um mesh glTF em mais de um objeto de cena; o extrator agora seleciona a malha com modificador Armature e registra os objetos importados para auditoria.
- Resultado da primeira extração real no Blender 5.0.1: 12.021 faces para cabeça/pescoço e 15.136 faces para asas/penas, sem faces com pesos mistos entre as duas partes; o GLB separado ficou com 1.755.376 bytes. A publicação automática foi rejeitada porque o `main` avançou enquanto o job estava em execução; os binários originais permanecem versionados e a rotina será repetida sobre a revisão atual.
- O workflow gera também uma prévia renderizada do conjunto Lion + partes Peregrine para conferir alinhamento de cabeça/pescoço e escala antes da revisão no runtime Three.js. A renderização de revisão usa Cycles/CPU no runner, porque a compilação Blender disponível não inclui EEVEE_NEXT. A prévia usa Cycles/CPU a 720×540 e 8 samples; aplica o Idle do Peregrine no frame médio (o Lion é animado por nós e permanece na pose neutra). O pipeline gera dois arquivos separados — vista frontal e traseira — e falha se qualquer um não existir; o tint ferrugem/ocre de revisão destaca cabeça e penas dorsais. A versão anterior girava manualmente os roots das asas e aplicava o Armature, mas a prévia mostrou uma massa de penas junto à juba. Isso foi descartado. O novo extrator preserva os pesos de skin e o rig original nas duas partes; o Peregrine usa seus clipes nativos `Idle`, `Walk` e `Call` para recolher as penas sobre o dorso, conforme a descrição do autor. `Fly` e `Glide` continuam desativados nesta fase. No runtime, o conjunto do falcão é alinhado ao pivô Head do Lion com deslocamento de +0,12 m em Y e +0,42 m no eixo frontal local. O extrator mantém o esqueleto original sem offset manual; o runtime desloca somente a malha skinned `FreakDorsalWings` em +0,08 m em Y e −0,50 m em Z, preservando as animações dos ossos. A prévia mostra os limites das malhas, posições dos ossos e close-up da cabeça.
- Depois da aquisição, a montagem prevista é: corpo/locomoção do Lion; cabeça e cera/bico do falcão; conjuntos de penas/asa do falcão reorganizados sobre o dorso no formato dorsal descrito no livro. Não exibir o falcão inteiro, não duplicar o corpo e não manter as cápsulas procedurais anteriores como substituto final.


## 3. IA e interação

- Spawn no patamar superior ampliado, no lado leste da escada, em [28.55, 13.10, 11.0]. A escada foi reorientada para terminar voltada para +X, longe da parede do armazém.
- O patamar tem 8,0 m de largura, permanece aberto na borda oeste para a passarela do portal e recebe guarda-corpos nas três bordas externas.
- E/INTERAGIR ou botão mobile chama Freak.
- Primeira interação ativa o acompanhamento limitado ao patamar do telhado; a seguinte faz Freak permanecer no poleiro.
- Freak olha para Carter quando ele está próximo, movimenta discretamente as asas recolhidas e abre a mandíbula durante a reação.
- O acompanhamento só ocorre quando Carter está a menos de 1,45 m de diferença vertical e na região dock/hall; o movimento fica restrito ao patamar seguro. Não há navegação para interiores, combate ou voo.

## 4. Canoa de papiro

**Módulo:** `src/freak-papyrus-boat.js`  
**Construção:** geometria original Three.js; feixes longitudinais de papiro, bordas erguidas, laços transversais, piso e assentos de esteira, dois olhais de reboque na proa e cabo de amarração ao cabeço já existente no píer.  
**Separação:** o novo objeto não substitui `src/papyrus-boat.js`, o barco de chegada de Carter e Sadie.  
**Referência material:** [Egyptian Papyrus Reed Boat — Vinish.dev](https://vinish.dev/free-3d-models/viking-and-ancient-ships). O GLB de referência tem toldo, remo, pás e uma única malha, por isso não foi importado.

A canoa é inspecionável pelo prompt E/INTERAGIR. A oscilação é apenas uma animação leve de barco atracado. Os olhais são pontos de conexão reservados para a fase de reboque, não uma ligação funcional com Freak.

## 5. Ficheiros integrados

- `src/freak-bot.js`
- `src/freak-papyrus-boat.js`
- `src/main.js`
- `index.html`
- `assets/manifest.json`
- `docs/OPEN-SOURCES.md`
- `docs/ARCHITECTURE.md`
- `docs/ROADMAP-CHECKLIST.md`

A cena, o NPC, o barco, a lógica de interação e as animações são compartilhados entre desktop e mobile. Os cache-busters de módulos e o import principal foram atualizados.

## 6. Correção da escada e do carregamento — 28/11/2026

- O giro total da escada passou de 5,5π para 6,5π; mantendo o mesmo início, o último degrau termina no quadrante sul do eixo circular e a tangente final aponta para leste (+X), afastando Carter da parede do armazém.
- O patamar superior passou a ser uma plataforma de 8,0 × 5,4 m, centralizada em [26.5, 13.0, 11.0], com guarda-corpos nas bordas norte, sul e leste. A borda oeste se sobrepõe à passarela para o portal.
- As superfícies caminháveis do patamar inferior, patamar superior e passarela foram declaradas no controlador. O patamar inferior usa altura 0,16 m; o superior 13,10 m; a passarela 13,16 m.
- O solver da escada passou a usar as alturas do topo físico dos degraus (centro do primeiro degrau + 0,11 m), em vez da coordenada do centro da malha. Quando escada e patamar se sobrepõem, o controlador escolhe a superfície verticalmente mais próxima da posição atual.
- Freak foi deslocado para o lado aberto do novo patamar, em [28.55, 13.10, 11.0], orientado para oeste, de frente para Carter ao chegar.
- O loader agora tenta primeiro a URL confirmada pelo link oficial "Download GLB": https://models.vinish.dev/wildlife/lion.glb. Se os dois hosts falharem, entra o corpo quadrúpede local de contingência, em vez de deixar o NPC invisível.
- Os cache-busters de world.js, third-person.js, freak-bot.js, main.js e index.html foram atualizados.

## 7. Correção do solver e atalho direto para Freak — 29/11/2026

- Diagnóstico: o patamar inferior (altura lógica 0,16 m) se sobrepunha em X/Z ao anel inteiro da escada. Como o solver escolhia sempre a plataforma verticalmente mais próxima, Carter permanecia no patamar e não subia.
- Correção: quando a superfície helicoidal calculada está a até 0,42 m da altura atual de Carter, ela tem prioridade sobre a plataforma sobreposta. A margem cobre a diferença de altura entre degraus sucessivos (aprox. 0,167 m); fora dessa faixa, a comparação normal entre patamar e escada continua ativa.
- O menu de navegação ganhou “Freak · Telhado”, disponível no desktop e no menu de ambientes do mobile. A tecla 6 (ou Numpad6) executa o mesmo atalho.
- O teleporte restaura primeiro a zona externa (dock) e posiciona Carter em [25.9, 13.10, 11.0], de frente para Freak em [28.55, 13.10, 11.0]. Isso preserva a camada visual externa e a interação existente do companheiro.
- Nenhum modelo, textura, asset, personagem ou desenho de cenário foi modificado; a pesquisa visual/canônica não se aplica a esta correção técnica de locomoção e navegação.
- Desktop e mobile usam o mesmo controlador, posição de chegada e lógica; somente a forma de acionar difere (tecla/menu).

## 8. Refinamento visual de Freak — 29/11/2026

### Referência textual e seleção de assets
- A descrição usada como base vem de *The Throne of Fire* (capítulo inicial da ida ao Brooklyn Museum): corpo de leão, cabeça de falcão e asas no alto do dorso, longas, horizontais e eriçadas. O friso conserva vestígios de vermelho e dourado. A passagem está disponível no excerto publicado por Bookreporter: https://www.bookreporter.com/reviews/the-throne-of-fire-the-kane-chronicles-book-2/excerpt
- A página oficial de Rick Riordan identifica *The Throne of Fire: The Graphic Novel* como adaptação de Orpheus Collar; não foi encontrada nela uma imagem oficial isolada de Freak, portanto não se atribui um desenho específico ao autor gráfico: https://rickriordan.com/book/the-throne-of-fire-the-graphic-novel/
- O asset Lion de Vinish.dev permanece a base corporal aprovada (CC BY 4.0, 30.859 tris, GLB 1,7 MB). Nenhum novo binário externo foi incluído.
- O Griffin de Vinish.dev foi analisado como alternativa: 79.867 tris, GLB 3,3 MB, CC BY 4.0, mas tem cabeça de águia e asas de penas convencionais; não corresponde à anatomia dorsal descrita no livro e não foi integrado.
- O Griffin High Detail do Grab3D foi rejeitado: 800 mil tris, GLB 28 MB, 4K, pose estática sem rig, cabeça de águia, asas douradas convencionais e peitoral ornamental; custo e desenho inadequados para esta versão mobile-first.

### Mudanças no código
- Reduzida a massa escura da juba no fallback; as mechas passaram de esferas isoladas para penas/tufo alongado assentado atrás da cabeça.
- Reconstruída a cabeça para leitura de falcão: crânio estreito, máscara facial, cera do bico, bico superior longo e curvo, mandíbula inferior móvel, olhos âmbar laterais e crista curta voltada para trás.
- Substituídas as duas hastes douradas por um par de asas-escova baixas e horizontais no dorso, com duas fileiras de cerdas finas em ferrugem, marrom e ocre.
- Refeito o corpo local de contingência: tronco leonino contínuo, ombros e coxas diferenciados, quatro patas com pivôs de articulação, jarretes traseiros, dedos e garras menores, cauda afilada com penas terminais.
- A mesma cabeça e o mesmo conjunto de asas são usados na base GLB aprovada; a recoloração do corpo foi aquecida para tons ferrugem e castanho-avermelhados.
- Voo, montaria, mudança de proporções de Carter, barco e lógica de interação não foram alterados. Desktop e mobile compartilham a mesma geometria e animação.

## 9. Montagem asset-first com Lion + Peregrine Falcon — 29/11/2026

### Assets locais adquiridos e extração validada
- Os binários originais foram baixados diretamente dos links oficiais do autor e agora estão versionados no projeto:
  - `assets/models/vinish-lion-freak.glb` — Lion, 1.731.920 bytes, 11 nós/meshes, materiais de pelagem e clipes Idle/Walk/Run.
  - `assets/models/vinish-peregrine-falcon.glb` — Peregrine Falcon, 2.747.968 bytes, 54 nós, uma malha skinned/um skin e clipes Idle/Walk/Peck/Call/Fly/Glide. Mantido como fonte arquivada; não é exibido inteiro.
- A extração foi executada com sucesso no Blender 5.0.1 usando o modificador Armature e os pesos de skin:
  - Cabeça/pescoço/mandíbula: grupos Head, Neck1, Neck2 e Jaw; 12.021 faces.
  - Asas/penas: grupos Wing_Arm, Wing_Fore, Wing_Hand, Prim, Sec e Ter nos dois lados; 15.136 faces.
  - Nenhuma face foi classificada simultaneamente nas duas partes; o GLB derivado ficou com 1.755.376 bytes.
- O arquivo derivado é `assets/models/vinish-peregrine-head-and-dorsal-wings.glb`. A cabeça/pescoço/mandíbula preserva skin weights e rig; os conjuntos de penas são extraídos por seus grupos, girados sobre o dorso (+90° em Y no lado L, −90° no lado R) e têm a deformação do Armature aplicada, resultando em uma malha estática dorsal. Assim a cabeça continua animável e as penas permanecem na configuração egípcia horizontal, sem abrir como asas de voo nesta fase.
- Atribuições CC BY 4.0 estão em `assets/models/VINISH-MODELS-CC-BY-4.0.txt`; dados técnicos e contagens estão no manifesto e em `assets/models/freak-component-extraction.json`.

### Integração no runtime
- O módulo `src/freak-bot.js` agora carrega os GLBs locais do mesmo domínio, sem depender do CDN do fornecedor.
- O Lion fornece o corpo, a cauda, as quatro pernas e a locomoção. A malha original da cabeça leonina fica oculta, preservando o pivô Head e suas animações.
- O conjunto extraído do Peregrine fornece cabeça, pescoço, mandíbula e penas das asas; a cabeça é alinhada ao pivô Head do Lion. Os mapas e materiais originais são mantidos, com tint ferrugem/ocre.
- Idle/Walk/Call do Peregrine acionam a cabeça, o pescoço e a mandíbula; Idle/Walk/Run do Lion controlam corpo, patas e cauda. As penas dorsais ficam na pose egípcia já preparada na extração; Fly/Glide não são usados nesta etapa.
- A mesma cena, os mesmos modelos locais e as mesmas animações são compartilhados em desktop e mobile; não existe cópia visual específica por dispositivo.
- O antigo fallback procedural de esferas/cápsulas deixa de ser o modelo principal. Se algum dos dois GLBs locais não carregar, Freak fica oculto e envia uma mensagem de erro em vez de exibir a geometria improvisada anterior.
- O spawn, a IA de acompanhar Carter, a interação E/mobile, a canoa e a escada não foram alterados nesta integração.

## 10. QA pendente

1. Testar no navegador a subida completa, chegada ao último degrau, saída para leste, giro no patamar e caminho de retorno pela passarela.
2. Confirmar que Carter não cai nem é puxado para a altura da escada quando já está no patamar/passarela.
3. Confirmar carregamento dos três GLBs locais no GitHub Pages e garantir que o NPC só fique visível após corpo e partes falconídeas carregarem.
4. Verificar no navegador a junção da cabeça/pescoço ao Lion, a altura do bico, a posição longitudinal das penas já giradas sobre o dorso, materiais e escala de Freak em relação a Carter.
5. Confirmar os clipes Idle/Walk/Run do Lion e Idle/Walk/Call da cabeça do Peregrine, verificando neck/jaw; conferir que as penas estáticas permanecem sobre o dorso sem clipping.
6. Repetir o percurso e a interação em desktop e celular paisagem, medindo desempenho.
7. Conferir a canoa, a água, o cabo de amarração e a distância em relação ao barco de chegada.
8. Não marcar nenhum dos dois como visualmente aprovado antes da inspeção real.

## 11. Fora do escopo atual

Montar Freak diretamente, embarcar Carter ou passageiros, ligar os cabos entre grifo e barco, rebocar, decolar, controlar altura/direção, planar, pousar ou construir qualquer HUD de voo. Esses sistemas serão estruturados numa fase posterior.
