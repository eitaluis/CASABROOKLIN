# Fontes abertas e proveniência

## Regra geral

Todo novo objeto ou espaço deve seguir [ASSET-FIRST-ROOM-BUILDING.md](ASSET-FIRST-ROOM-BUILDING.md). Fontes e licenças são verificadas por asset individual; um repositório que hospeda um ficheiro não substitui a licença original do autor. A proveniência atual e os ficheiros locais ficam em assets/manifest.json.

## Personagem Carter — runtime híbrido

**Ara 3D Gen** — https://github.com/olatunde85/3d-gen — pacote JavaScript MIT; os dados de personagem usam MakeHuman CC0 e os clips de captura de movimento vêm da base CMU, livres para uso comercial conforme a licença/documentação do projeto.
- O corpo, rosto, cabelo, rig e clips principais preservam o Carter aprovado no share salvo do Ara.
- src/character.js carrega idle/walk e o pack `carter-moves`, com sprint normal/com objeto, impulso Ninja Jump Take-off, aterrissagem, entrada defensiva Block with the Shield, guarda Idle Crouching e dois combos. O inventário seleciona o clip adequado; a tecla F e o botão mobile compartilham a mesma ação. O clipe Ara Point serve como base do gesto HA-DI; a extensão do dedo médio é uma adaptação procedural original do projeto.
- Os oito clipes KinemIQ do pack são CC0-1.0 da Universal Animation Library/Universal Animation Library 2 de Quaternius; as páginas e licenças individuais estão em `assets/animations/carter-movement-source-credits.json`.
- Novo pack `carter-airflip`: [Jump — take-off](https://kinemiq.app/animations/jump-take-off/) no primeiro impulso e [Move — jog into a flip](https://kinemiq.app/animations/move-jog-into-a-flip/) no segundo, Quaternius CC0-1.0. Hashes e fontes GLB em `assets/animations/carter-airflip-source-credits.json`; recorte do trecho aéreo original e remoção do root travel para preservar a física.
- src/character.js sobrescreve o item carregado do share Ara com `carry: 'none'`, removendo a mochila original.
- Em 27/11/2026, `src/character-accessories.js` recebeu uma revisão estrutural: bolsa no Hips, trecho superior da alça no Spine2/Spine1, trecho inferior no Hips e corrente/medalhão no osso torácico. A faixa e a corrente usam raycast no SkinnedMesh deformado para encontrar a superfície da camisa/corpo. As dimensões-alvo da bolsa são 202 × 158 × 76 mm e a largura da alça é 22 mm.
- Estado atual: o GLB Innerscene CC0 foi baixado e versionado em `assets/models/carter/innerscene-crossbody-bag.glb`; o corpo e ferragens são preservados, e a alça original é ocultada e substituída por fita customizada presa à superfície/ossos do Carter.
- O colar usa corrente e medalhão projetados na superfície da camisa e presos ao osso torácico. O módulo compartilhado é `src/character-accessories.js`; a validação visual final ainda está pendente no navegador.
- O estudo e a distinção entre cânone e interpretação estão em `docs/CARTER-ACCESSORIES-REFERENCE-STUDY.md`.
- A peça preta visível no ombro no screenshot não é criada por `src/character-accessories.js`; sua origem no share Ara ainda precisa ser localizada antes de removê-la. Não apagar peças do personagem-base por aproximação.
- O runtime carrega o GLB CC0 da Innerscene e mantém geometria procedural como fallback caso o arquivo falhe.
- assets/models/carter/blender/create_carter_accessories.py é a fonte editável de lookdev no Blender; ainda não é um .blend nem um asset carregado em runtime.
- src/main.js direciona o olhar para o objeto examinado por E/INTERAGIR.
- src/third-person.js suaviza aceleração, curvas, inclinação e câmera; o mesmo controlador e os mesmos assets são usados no desktop e mobile.
- Os protótipos externos de acessórios que não correspondiam à direção aprovada foram rejeitados; a bolsa runtime usa o GLB Innerscene CC0. Em contraste, os seis movimentos Quaternius escolhidos pelo usuário fazem parte do runtime no pack `carter-moves`.

## Grande Salão — modelos e efeitos

### Sofa 03 — Poly Haven
- Página original: https://polyhaven.com/a/sofa_03
- Autor: Fran Calvente.
- Licença: CC0-1.0.
- Dimensões nativas catalogadas: 2,731 × 0,925 × 1,118 m.
- 8.004 triângulos, dois materiais PBR; o GLB local inclui mapas de base color, normal e roughness.
- Ficheiro: assets/models/polyhaven-sofa-03.glb. O carregamento utiliza GLTFLoader e MeshoptDecoder do Three.js.
- A escala atual no salão é 0,72; a largura final aproximada no eixo longo é 1,97 m. O código normaliza o pivot pela bounding box e mantém um fallback proporcional se o GLB falhar. O modelo é um asset real, não uma geometria procedural que imita um sofá.

### Fogo volumétrico — Housz
- Repositório: https://github.com/Housz/ThreeVolumetricFire
- Licença MIT. O aviso original está preservado em licenses/THREE-VOLUMETRIC-FIRE-MIT.txt.
- A classe fonte foi adaptada do shader WebGL para GLSL3/WebGL2 e vendorizada em src/vendor/volumetric-fire.js.
- As texturas nzw.png e firetex.png vêm do exemplo do repositório original e permanecem em assets/fire/.
- A cena combina o volume de fogo com lenha, brasas, faíscas e luzes pontuais locais.
- A adaptação deve continuar atribuída ao autor original e não deve remover o aviso MIT.

### Materiais PBR — Poly Haven e ambientCG

Todos os conjuntos listados abaixo são CC0-1.0 e estão empacotados localmente com mapas de cor, normal e roughness:
- Poly Haven Walnut Veneer 02 — https://polyhaven.com/a/walnut_veneer_02 — assets/textures/wood-walnut/.
- Poly Haven Beige Wall 001 — https://polyhaven.com/a/beige_wall_001 — assets/textures/plaster-smooth-beige/.
- ambientCG Tiles139 (calcário bege) — https://ambientcg.com/a/Tiles139 — assets/textures/tile-limestone-beige/.
- ambientCG Marble012 — https://ambientcg.com/a/Marble012 — assets/textures/marble-white/.
Os mapas estão locais para que a sala não dependa de downloads de textura em tempo de execução.

### Escultura de Thoth
- Referência histórica/visual: Thoth, c. 644 BCE–30 CE, Minneapolis Institute of Art, via Sketchfab: https://sketchfab.com/3d-models/thoth-c-644-bce-30-ce-394a94722862460e8cefab54b4bed7bf — referência CC0 identificada na página.
- O modelo escaneado não foi importado. A escultura figurativa no jogo é geometria original: corpo humano, pernas, kilt shendyt com pregas, faixa diagonal, colar largo, cabeça e bico de íbis, papiro aberto e estilete de escriba.
- A estátua mantém albedo negro original e recebe mapas PBR CC0 de normal/roughness para conservar os reflexos e reforçar o micro-relevo.
- O vetor `assets/decor/per-ankh.svg` é original do projeto e representa visualmente a composição dos sinais de casa (O1) e vida/ankh (S34). Não é apresentado como transcrição epigráfica atestada.

### Iconografia decorativa — Game-icons (CC BY 3.0)

- Repositório: https://github.com/game-icons/icons.
- A documentação de contribuição do repositório informa que a maioria dos ícones é CC BY 3.0; os autores individuais são preservados. Os sete ícones aqui selecionados são tratados como CC BY 3.0.
- Autores e fontes: Delapouite — `eye-of-horus.svg`, `harp.svg`, `drum.svg`, `flute.svg`; Lorc — `spears.svg`, `crossed-chains.svg`, `padlock.svg`.
- Os ficheiros adaptados estão em `assets/decor/game-icons/`: foi removido o fundo preto e os glifos foram recoloridos em dourado. São decals SVG, não modelos 3D.
- A atribuição por autor, ligações aos SVGs originais e descrição das alterações ficam em `assets/decor/README.md`.

### Portas, instrumentos e interação no Grande Salão

- A porta dupla, moldura, correntes e seis cadeados são geometria original sob medida. O Eye of Horus, crossed chains e padlock usam SVGs Game-icons CC BY 3.0; o conjunto tem collider e interação de inspeção que informa o estado trancado. A mecânica de destrancar ainda não foi implementada.
- Harpas, tambores, lanças e khopeshes são geometria original com walnut PBR CC0 e metais locais. Foram mantidos porque nenhum GLB de instrumento egípcio de alta qualidade, estilo compatível e licença comprovada foi encontrado nesta pesquisa. Os SVGs Game-icons servem apenas como identificação visual nas placas.
- A flauta é uma peça complementar original, com collider e prompt de inspeção; os sinais de flauta vêm do SVG CC BY 3.0.
- A parede envidraçada usa Three.js `MeshPhysicalMaterial` e moldura de bronze original. Os painéis têm colisores para impedir atravessamento.
- Os sofás usam o GLB Poly Haven Sofa 03 CC0 em escala 0,72. Collider e inspeção estão integrados; sentar/levantar continua como interação futura.

### Geometria original do ambiente
- Tapete de escamas de serpente, mesa baixa, colunas de lótus, capitéis, escadarias, corrimãos e painéis de relevo são construções próprias para encaixar na arquitetura do Grande Salão.
- Instrumentos e armas de parede — harpas arqueadas, tambores de pele, lanças e khopeshes — são geometrias originais sob medida porque não foi encontrado um pack high-detail com licença verificada e estilo compatível. Recebem nogueira PBR CC0 e bronze próprio; não são creditadas como modelos Poly Haven.
- O seu uso de materiais PBR abertos não significa que a geometria seja de Poly Haven/ambientCG. Outras peças secundárias continuam listadas como lacunas na matriz asset-first.

## Ferramentas e motor

**Three.js** — https://github.com/mrdoob/three.js — MIT. A versão usada é 0.165.0.
- GLTFLoader e MeshoptDecoder carregam o GLB Sofa 03 comprimido.
- O EffectComposer, SSAO e UnrealBloomPass compõem o lookdev compartilhado; perfis de qualidade são diferenciados por dispositivo, sem criar cenas diferentes.

## Movimento — referências futuras

- Mesh2Motion: https://github.com/Mesh2Motion/mesh2motion-app — ferramenta aberta para rigging/retarget de GLB; ainda não integrada.
- Quaternius Universal Animation Library: https://quaternius.itch.io/universal-animation-library — clips CC0, possível fonte futura; não integrada.



### Televisão de plasma
- As páginas Poly Haven Television 01 (Gabriel Radić) e Television 02 (Benny Weimer) foram verificadas como assets CC0, mas ambas são televisores CRT antigos e não correspondem à televisão de plasma descrita no livro.
- Mantivemos uma geometria original de tela plana, com vidro físico refletivo, moldura metálica e toggle de energia integrado à inspeção por proximidade. Os modelos CRT não foram baixados/importados.
- Fontes avaliadas: https://polyhaven.com/a/Television_01 e https://polyhaven.com/a/television_02.


## Estudo visual/técnico — água do East River

- [mqnc/cheapwater](https://github.com/mqnc/cheapwater) — MIT. Referência de estudo para superfícies de água Three.js com normais animadas e baixo custo. **Não foi incorporado código, textura ou shader deste repositório**; a superfície da Brooklyn House usa um mapa de altura procedural original documentado em `src/exterior.js`.


## Biblioteca subterrânea — pesquisa de referências (26/11/2026)

### Referência oficial do universo
- Rick Riordan — página oficial da série: https://rickriordan.com/series/kane-chronicles/.
- A sinopse oficial de *The Throne of Fire* descreve Brooklyn House como centro de treinamento dos jovens magos. A página não fornece uma planta ou imagem oficial específica da biblioteca subterrânea; portanto, não deve ser usada como referência visual direta para a câmara.
- Disney Books — catálogo oficial de *The Kane Chronicles*: https://books.disney.com/kane-chronicals/. Confirma os títulos e materiais oficiais da série, mas não apresenta concept art da biblioteca.
- Diretriz: a arquitetura circular, cúpula de Nut, piso de Geb, distribuição dos nichos e organização dos shabtis continuam identificadas como reconstrução de level design, salvo confirmação textual mais específica. Fan art não é fonte canônica.

### Papiro aberto — candidato de estudo, não integrado
- Página do modelo: https://tevy.dev/models/open-parchment-scroll.
- GLB com 7.772 triângulos (LOD0), 986 KB, dimensões declaradas de 0,2 × 0,02 × 0,23 m e três níveis de detalhe.
- Licença declarada na página: CC0 1.0.
- A descrição informa que a folha contém glifos inventados e classifica o modelo em tags de fantasia/RPG/medieval. Por isso, não foi integrado como artefato egípcio. Pode ser avaliado futuramente apenas como referência de malha, com material e grafismo substituídos, após inspeção do GLB.

### Shabtis — referência de forma, não integrada
- Catálogo: https://www.artheonmuseum.org/artwork/ushabti-figures-cf0631.
- O catálogo identifica duas figuras do Archaeological Museum in Kraków, digitalizadas pelo projeto Virtual Museums of Małopolska, e declara CC0.
- A página original do modelo, a disponibilidade do arquivo, a topologia, as dimensões e a licença na fonte primária ainda precisam ser confirmadas. Não importar nem atribuir CC0 ao runtime até essa verificação.
- Uso atual: referência de pesquisa para proporção, pose mumiforme, ferramentas e acabamento de shabtis históricos; não substitui os quatro modelos existentes.


## Refinamento de escala do waterfront

- NYC DOT — Williamsburg Bridge: https://www.nyc.gov/html/dot/html/infrastructure/williamsburg-bridge.shtml. Referência oficial para comprimento total, vão principal, clearance de navegação, altura das torres e quatro cabos principais. Os dados orientam proporção; não foram importados modelos ou desenhos técnicos.
- NYC Department of Records and Information Services — arquivo fotográfico: https://www.archives.nyc/blog/tag/Williamsburg%2BBridge. Referência visual histórica para a estrutura de aço, as margens e o tecido industrial; nenhuma foto foi importada.
- Poly Haven Red Brick: https://polyhaven.com/a/red_brick — CC0, Rob Tuytel. Candidato para futuro passe PBR do armazém; não está carregado no runtime.
- Poly Haven Brick Wall 001: https://polyhaven.com/a/brick_wall_001 — CC0. Alternativa avaliada, não carregada.
- Poly Haven Broken Brick Wall: https://polyhaven.com/a/broken_brick_wall — CC0. Referência para danos localizados, não carregada.
- Kits de cidade low-poly e galpão contemporâneo em aço foram avaliados e rejeitados para as peças principais por incompatibilidade de linguagem visual e do edifício descrito no romance.
- O estudo detalhado e as fichas estão em docs/BROOKLYN-HOUSE-EXTERIOR.md. A geometria da ponte, skyline e barco é original; as páginas acima são referências, não assets runtime.


## Sala de Treinamento — revisão asset-first (26/11/2026)

**Geometria de produção própria — `src/training-room.js`.** Nenhum pacote de modelos externos foi importado para este espaço. As referências abaixo orientam silhueta, iconografia e material; não são modelos carregados no runtime.

### Referências de narrativa e iconografia

- Rick Riordan — [The Throne of Fire](https://books.disney.com/book/the-throne-of-fire/) (fonte narrativa primária). A sala usa piso de madeira, teto abobadado com arte egípcia, estátuas de divindades, cestas solares de Rá e a aula Magic Problem-Solving 101 / Whatever Works. A sequência dos shabtis apresenta quatro estatuetas que crescem em guerreiros com espada e escudo, a solução hieroglífica SA-PER e a solução da bola de basquete.
- [Brooklyn House — Riordan Wiki](https://riordan.fandom.com/wiki/Brooklyn_House) (fonte secundária para o resumo espacial e localização do cômodo).
- The Met — [Statuette of Re-Harakhty](https://www.metmuseum.org/art/collection/search/551042), Período Ptolemaico, faiança. A ficha identifica o deus de cabeça de falcão coroado com um disco solar simples; referência para a leitura visual de Rá. A estátua do jogo é uma composição original, não uma cópia do objeto.
- The Met — [Stela fragment depicting Pay adoring Re-Harakhty](https://www.metmuseum.org/art/collection/search/546627). Referência adicional para a figura falconiforme, kilt, disco solar e uraeus.
- Sir John Soane's Museum — [Ushabti figure A47](https://collections.soane.org/object-a47). A ficha documenta faiança com esmalte azul vivo, detalhes em relevo e pequena escala; referência de material/silhueta para as miniaturas shabti. O modelo do jogo é original e mais complexo porque se transforma em guerreiro.
- The Met — [Head of an anthropomorphic falcon god](https://www.metmuseum.org/art/collection/search/549699). Referência para a leitura do falcão antropomórfico, peruca estriada e possível disco solar.

### Referências históricas de escultura (somente pesquisa visual)

- The Metropolitan Museum of Art — [Statuette of Re-Harakhty](https://www.metmuseum.org/art/collection/search/551042): referência iconográfica para a figura de cabeça de falcão e disco solar.
- The Metropolitan Museum of Art — [Head of an anthropomorphic falcon god](https://www.metmuseum.org/art/collection/search/549699): referência para crânio, bico e nemes estriado.
- The Metropolitan Museum of Art — [Stela with man offering to Re-Harakhty](https://www.metmuseum.org/art/collection/search/553249): referência para a representação sentada em trono de bloco, cabeça de falcão, disco solar com uraeus e peruca tripartida.
- Sir John Soane's Museum — [Ushabti figure A47](https://collections.soane.org/object-a47): referência de pequena escala e faiança azul vitrificada.
- National Gallery of Victoria — [Ushabti figure, 44-D1](https://www.ngv.vic.gov.au/explore/collection/work/1388/): referência especialmente próxima para plinto, pilar dorsal, peruca estriada, barba postiça trançada, braços cruzados e coluna hieroglífica.
- Smarthistory — [Meet an Ushabti](https://smarthistory.org/ushabti-ancient-egyptian-afterlife/): referência para silhueta mumiiforme, braços cruzados e faiança azul-esverdeada.
- Australian Museum — [Shabti](https://australian.museum/learn/cultures/museum-archives/egyptian-collection/shabti/): consulta complementar sobre atributos e iconografia de ushabtis.
- Art Institute of Chicago — [About Shabtis and Ushabtis](https://www.artic.edu/articles/1012/about-shabtis-and-ushabtis): referência para variação de forma e atributos dos shabtis.

Essas páginas foram usadas como referência de pesquisa. Nenhuma digitalização, fotografia ou malha 3D desses acervos foi importada para o runtime. A geometria de Rá, dos shabtis e dos relevos é original do projeto; não há licença de terceiros atribuída a esses modelos. A pose mumiiforme, o plinto, o pilar dorsal, a peruca e a barba pertencem à referência histórica dos ushabtis; espada e escudo surgem apenas na transformação ficcional do guerreiro de treinamento descrito em The Throne of Fire.

### Texturas PBR locais

- [Poly Haven Walnut Veneer 02](https://polyhaven.com/a/walnut_veneer_02) — CC0-1.0. Os mapas locais de normal e roughness em `assets/textures/wood-walnut/` são usados no piso de madeira; a cor das tábuas e as juntas continuam num mapa procedural criado para a quadra.
- [Poly Haven Beige Wall 001](https://polyhaven.com/a/beige_wall_001) — CC0-1.0. Os mapas locais de cor, normal e roughness em `assets/textures/plaster-smooth-beige/` são usados nas paredes como reboco mineral bege-creme. A alvenaria procedural de calcário é mantida como fallback caso o carregamento do mapa de cor falhe.
- [ambientCG Wood Floor 001](https://ambientcg.com/view?id=WoodFloor001) — CC0-1.0; referência visual avaliada, mas não carregada no runtime.

### Assets e interações da sala

- Piso: tábuas cor de mel, junta e veio procedural, roughness/normal PBR local, acabamento de verniz leve, moldura de nogueira e filetes de bronze.
- Paredes: reboco mineral bege-creme com PBR local, paredes de fundo em calcário quente, fallback procedural de calcário, rodapés, cornijas e pilastras. As fachadas que atravessavam o cômodo são ocultadas; a parede leste com portal é reconstruída uma única vez. Os acabamentos foram afastados dos planos de alvenaria para reduzir z-fighting.
- Arandelas: suporte de bronze, motivo de lótus, taça de óleo, pavio e chama emissiva com luz quente.
- Efígies de Rá: figuras sentadas reconstruídas em perfis escultóricos contínuos, com diorito escuro, pernas, kilt, braços, colar, cabeça de falcão, bico, olhos, nemes, uraeus e disco solar vertical. O aro interno tem 45 cm de abertura e borda superior a 3,05 m. A pontuação verifica a passagem da bola pelo plano vertical.
- Bola: 24 cm de diâmetro, pega e arremessa por proximidade; o lançamento pode receber assistência para a cesta ou para a cabeça de um shabti ativo.
- Shabtis: estatuetas mumiiformes de faiança azul-esverdeada, com rosto, barba postiça, nemes estriado, uraeus, braços cruzados, pilar dorsal e inscrição. Ao despertar, abrem os braços e revelam as pernas, a espada curva e o escudo; a IA fica limitada à área útil central para não atravessar os relevos nem os muros.
- SA-PER: ao interagir com um shabti ativo, Carter pode fazê-lo errar e correr até a parede, reproduzindo a solução hieroglífica descrita na aula do romance.
- Quadro Magic Problem-Solving 101 / Whatever Works: informa os comandos de início, combate, SA-PER e basquete. Avisos contextuais aparecem perto de objetos interativos e adaptam as instruções aos controles de toque.
- Relevos laterais: placas arqueadas de alto-relevo, com cabeça e atributos iconográficos específicos; foram afastadas da espessura dos muros para evitar que apareçam embutidas na alvenaria.
- Alvos de magia, placar e portas duplas permanecem como interações da reconstrução; o treino de precisão com projéteis mágicos é um complemento de gameplay, não uma mecânica apresentada como canônica.
- A revisão removeu caixas arquitetônicas duplicadas e ajustou a área de navegação dos shabtis. A validação visual final ainda depende de navegador real.

A documentação separa elementos narrativos confirmados, referências históricas de material/iconografia e interpretações de level design. A revisão no código não equivale a aprovação visual: é obrigatório conferir escala, iluminação, mapas UV, sombras, colisões e FPS em navegador real no desktop e em celular paisagem.



## Magia HA-DI — pesquisa e proveniência (26/11/2026)

### Fonte canônica
- Rick Riordan, The Red Pyramid, p. 87 na edição consultada: https://www.jkmedina.com/uploads/1/3/2/3/13236122/rick_riordan_-_kane_chronicles_1_-_the_red_pyramid.pdf — Sadie aponta com dois dedos e o polegar; os hieróglifos dourados aparecem sobre o cadeado e a porta explode. A execução por Carter no jogo é uma adaptação de gameplay.
- Frances Foster, “Shabti Robots and Hieroglyphic Spells: Rick Riordan’s Egyptians”: https://api.repository.cam.ac.uk/server/api/core/bitstreams/b07e467d-c970-425f-a484-64a37605f589/content — identifica a grafia ḥḏ como 𓉔𓆓 e discute a ligação entre palavra, inscrição e ação.
- Gardiner sign list: https://www.egyptianhieroglyphs.net/gardiners-sign-list/ — referência de sinais para validação epigráfica.

### Referências técnicas avaliadas
- **ThreeJS VFX** — https://github.com/majidmanzarpour/threejs-vfx — MIT. Estudo de técnicas de partículas, shaders e efeitos procedurais de magia. Nenhum código, textura ou asset foi copiado para o runtime.
- **Ara 3D Gen** — https://github.com/olatunde85/3d-gen — MIT para o código do pacote; dados e clips seguem as licenças próprias documentadas pelo projeto. O runtime já utilizado pela CASABROOKLIN fornece o clipe Point como base corporal; a adaptação de dois dedos é código original em src/character.js.
- **Noto Sans Egyptian Hieroglyphs** — https://github.com/notofonts/egyptian-hieroglyphs — SIL OFL 1.1. A família é carregada via Google Fonts CSS para renderizar 𓉔𓆓 no Canvas; a fonte não foi copiada para o repositório.
- **Three.js** — https://github.com/mrdoob/three.js — MIT, versão 0.165.0 já fixada no projeto. Na primeira iteração, hieróglifo, pulso dourado, anéis, impacto e fragmentos eram inteiramente procedurais. A segunda iteração adicionou somente sprites CC0 do Kenney; os sistemas de movimento, materiais e composição continuam em código original, sem biblioteca de partículas adicional.

### Limites da primeira implementação
- HA-DI atinge somente Shabtis despertos na Sala de Treinamento, conforme a decisão de gameplay do usuário.
- A inscrição é a sequência Unicode 𓉔𓆓. Noto Sans Egyptian Hieroglyphs é solicitado como primeira fonte no Canvas, mas ainda não foi empacotado localmente; verificar cobertura em cada navegador antes de considerar o glifo aprovado.
- A fragmentação usa as malhas do Shabti existente e lascas geométricas originais. Não foi importado modelo histórico de ushabti nem asset de fragmentação de terceiros.


### Segunda iteração visual do HA-DI (26/11/2026)

- **Kenney Particle Pack** — https://kenney.nl/assets/particle-pack — CC0 1.0. Sprites originais magic_01, smoke_03, circle_03, spark_07 e slash_02 foram armazenados em `assets/vfx/` (PNG codificado em Base64) e decodificados no navegador. Uso: halo/energia, fumaça, círculo mágico, faíscas e corte luminoso. O arquivo `assets/vfx/README.md` documenta os nomes locais e a conversão.
- **Kenney Smoke Particles** — https://kenney.nl/assets/smoke-particles — CC0 1.0. Referência visual complementar para a camada de fumaça/poeira da explosão; o sprite runtime de fumaça é o `smoke_03` do Particle Pack.
- **three.quarks** — https://github.com/Alchemist0823/three.quarks — MIT. Estudo de lifetime e emissão de partículas, trilhas e fumaça. Não incluído como dependência runtime; os efeitos atuais usam sprites Three.js leves e código original.
- **ThreeJS VFX** — https://github.com/majidmanzarpour/threejs-vfx — MIT. Estudo de efeitos procedurais em camadas, shaders e expansões de impacto. Nenhum código do repositório foi copiado.
- **three-procedural-locomotion** — https://github.com/PabloMesquida/three-procedural-locomotion — MIT. Referência para pose procedural, flexão de pernas, quadril e tronco; não importado para runtime.
- **Ara 3D Gen** — https://github.com/olatunde85/3d-gen — referência ao esqueleto e ao clipe Point já utilizados no personagem. A pose de ataque é composta por offsets locais originais sobre o clip.

As fontes externas são registradas separadamente do código de integração. Só os cinco sprites Kenney CC0 são assets de terceiros carregados no runtime; os materiais, geometrias complementares, animação do efeito, parâmetros de fade e composição corporal são código original CASABROOKLIN.


### Referências museológicas — sala de treinamento (26/11/2026)

- **Ra-Horakhty AA-016 — ArchaeoArchive / Omar Atabany:** https://archaeoarchive.com/view/ra-horakhty — scan fotogramétrico de objeto em granodiorito fotografado no National Museum of Egyptian Civilization, 56 fotos-fonte, 46.826 faces, textura 4K; downloads GLB, STL, PLY, 3MF e OBJ. Licença declarada CC BY 4.0. A identificação histórica e proveniência seguem o registro da etiqueta de galeria; número de inventário do museu e escala real ainda não confirmados no próprio registro. **Candidato real para a efígie de Rá; não importado ainda.**
- **Wikimedia Commons — STL do Ra-Horakhty de Tanis:** https://commons.wikimedia.org/wiki/File:Statue_of_Ra-Horakhty,_3D_photogrammetry_scan_(STL).stl — versão sem textura, CC BY-SA 4.0; usar apenas se a obrigação ShareAlike for compatível com a distribuição do projeto. Preferir o GLB AA-016 sob CC BY 4.0.
- **The Metropolitan Museum of Art — Statuette of Re-Harakhty:** https://www.metmuseum.org/art/collection/search/551042 — faiança ptolemaica, 332–30 BCE; deus com cabeça de falcão, disco solar simples e postura sentada. Referência iconográfica/visual, não scan 3D aberto.
- **The Metropolitan Museum of Art — Head of an anthropomorphic falcon god:** https://www.metmuseum.org/art/collection/search/549699 — diorito, New Kingdom–Late Period; cabeça, peruca estriada e encaixe superior para ornamento solar perdido. Referência específica para cabeça e escala do disco.
- **Global Egyptian Museum — SR 341:** https://www.globalegyptianmuseum.org/record.aspx?id=14804 — Re-Horakhty sentado em trono baixo, peruca tripartida, peitoral, shendyt, mão com ankh; granodiorito/granito cinza polido. Referência para pose sentada.
- **Kelsey Museum / University of Michigan — Ushabti Figurine 0000.00.4645:** https://diskoproject.kelsey.lsa.umich.edu/object/ushabti/ — faiança azul-esverdeada, 13,5 cm, com barba, toucado e inscrição; página fornece STL para download.
- **Liverpool World Museum / Virtual Cuneiform — 3D Interactive Shabti:** https://virtualcuneiform.org/shabtiModels.html — modelo em point cloud/mesh e downloads PLY/STL em duas resoluções.
- **Factum Foundation — Recording fragments from the Tomb of Seti I:** https://factumfoundation.org/our-projects/digitisation/the-theban-necropolis-preservation-initiative/the-tomb-of-seti-i/recording-fragments-from-the-tomb-of-seti/ — documentação fotogramétrica de dois ushabtis do túmulo de Seti I, mostrando a diferença entre faiança azul original e superfície 3D.
- Nenhum dos modelos de Rá ou shabti acima foi adicionado ao runtime nesta iteração; os links foram registrados para escolha e verificação de escala/pose antes da integração.


### Iteração escultórica da sala de treinamento — 27/11/2026

**Shabtis para os nichos**

- **Virtual Museums of Małopolska / Artheon — Ushabti figures, MAK/AS/2206 e MAK/AS/2207:** https://www.artheonmuseum.org/artwork/ushabti-figures-cf0631 — scan 3D creditado ao projeto Virtual Museums of Małopolska, CC0 (domínio público), disponibilizado via Sketchfab. Referência para forma mumiforme, posição dos braços, toucado e proporções de estatuetas funerárias.
- **The Watt Institution — Shabti figure, cat. 1987.317:** https://sketchfab.com/3d-models/shabti-figure-8161d0bfc36348ecaa5a59fcb38e8644 — scan 3D de composição vítrea azul-esverdeada, inscrição frontal e bolsa de sementes no verso; licença CC BY. Referência secundária para pátina e detalhe de superfície.
- **Virtual Cuneiform / World Museum Liverpool — Shabti:** https://virtualcuneiform.org/shabtiModels.html — modelo fototexturizado de um shabti histórico, com point cloud/mesh e versões PLY/STL; referência para a leitura da superfície escaneada.
- **Smarthistory — Ushabti:** https://smarthistory.org/ushabti/ — referência de iconografia funerária, braços cruzados, ferramentas agrícolas e inscrição.

**Rá / Re-Horakhty**

- **The Metropolitan Museum of Art — Statuette of Re-Harakhty:** https://www.metmuseum.org/art/collection/search/551042 — figura sentada com cabeça de falcão e disco solar; referência para a relação espacial entre cabeça e disco.
- **The Metropolitan Museum of Art — Head of an anthropomorphic falcon god:** https://www.metmuseum.org/art/collection/search/549699 — cabeça em diorito com peruca estriada; referência para volume de crânio, olhos e encaixe do ornamento solar.
- **ArchaeoArchive — Ra-Horakhty AA-016:** https://archaeoarchive.com/view/ra-horakhty — scan fotogramétrico com versões texturizadas e sem textura. O registro indica disponibilização CC BY 4.0 após publicação; a versão STL no Wikimedia Commons tem licença CC BY-SA 4.0: https://commons.wikimedia.org/wiki/File:Statue_of_Ra-Horakhty,_3D_photogrammetry_scan_(STL).stl.

**Implementação:** nesta iteração, os scans acima foram usados como referência, não distribuídos dentro do repositório. A cabeça de Rá, disco solar, aro funcional, nichos e modelos decorativos de shabti são geometrias originais implementadas no Three.js. Isso evita atribuir procedência arqueológica falsa a uma reconstrução procedural.


### HA-DI — correção de desempenho e animação (27/11/2026)

- **Ara 3D Gen — catálogo de animações:** https://github.com/olatunde85/3d-gen/blob/main/docs/animations.md. A categoria Shooter documenta `throw_grenade` com duração de 2,2 s e liberação do objeto em 0,82 s. O HA-DI reutiliza o movimento de corpo inteiro como gesto de lançamento, sem exibir a granada.
- **Ara 3D Gen — API de personagens:** https://github.com/olatunde85/3d-gen/blob/main/docs/library.md. A aplicação solicita somente os clips necessários; `throw_grenade` é adicionado à lista filtrada pelo catálogo exportado `ANIMATIONS`, em vez de carregar os 261 clips.
- **Origem e licença dos movimentos:** o README upstream identifica os dados de movimento como gravações retargetadas da CMU Motion Capture Database e documenta as condições de uso comercial e de não revenda isolada.
- **Three.js 0.165:** VFX de HA-DI reorganizados em pools persistentes, com três `InstancedMesh` para raios/faíscas/fumaça. Não foi incluída dependência adicional.
- **Pré-compilação:** os shaders dos materiais do feitiço são preparados via `WebGLRenderer.compileAsync` antes de liberar o jogo, reduzindo o trabalho no primeiro disparo.


### HA-DI — fighting stance + point (27/11/2026)

- **Ara 3D Gen — Fighting stance:** https://github.com/olatunde85/3d-gen/blob/main/src/core/anim/clips/combat.ts. ID real `fight_idle`, duração 2 s, loop. A definição oficial põe o pé esquerdo à frente, joelhos suaves, tronco com leve rotação e guarda com punhos à altura do queixo.
- **Ara 3D Gen — Point:** https://github.com/olatunde85/3d-gen/blob/main/src/core/anim/clips/emotes.ts. ID `point`, duração 1,4 s. O gesto estende o indicador direito durante 0,5 s e mantém o apontamento até o fim.
- **Composição:** captura local dos ossos do braço esquerdo durante `fight_idle`; transição de ação para `point` mantém a guarda esquerda enquanto a camada de corpo reconstrói a base de combate no rig do Carter. A sequência usa o mesmo game rig Ara; nenhum novo rig ou dependência é carregado.
- **Alternativa externa verificada:** https://github.com/Kinemiq/free-game-animations — 35 clips humanoides CC0 1.0 (GLB/FBX), derivados da Universal Animation Library de Quaternius. Não importada porque o Ara já oferece os movimentos necessários no próprio esqueleto.
- **HA-DI:** o projétil foi removido. O método `trainingRoom.applyHaDi` e a explosão são disparados diretamente no Shabti aos 0,82 s, sincronizados com a extensão do Point.


### Scans arqueológicos integrados à sala de treinamento — 27/11/2026

Os seguintes modelos foram integrados no runtime por GLTFLoader, com URL do mirror fixada ao commit `502f84adbc9a71d1434e7cc5ab61422bfd92c781` do projeto público `storystage/backstage-assets`. Os arquivos desse mirror são cópias preparadas/otimizadas, não os downloads originais sem alteração. O README do mirror registra o autor, a página de origem, a licença e a redução de polígonos. A CASABROOKLIN mantém a atribuição abaixo e não reivindica autoria dos scans.

| Asset no runtime | Objeto / instituição | Licença | Uso |
|---|---|---|---|
| `bronze-horus.glb` | Bronze Statue of the god Horus — The Hunt Museum, Sketchfab por The Hunt Museum; modelo original de 230.817 reduzido a 7.997 triângulos | CC0 | Estátua divina em nicho lateral |
| `horus-falcon.glb` | Horus, c. 2000–1570 BCE — Minneapolis Institute of Art, Sketchfab por artsmia; 64.556 reduzido a 8.000 triângulos | CC0 | Estátua/figura divina em nicho lateral |
| `thoth-baboon.glb` | Limestone Statue of god Thoth as a Baboon — The Hunt Museum, Sketchfab por The Hunt Museum; 178.180 reduzido a 7.863 triângulos | CC0 | Estátua divina em nicho lateral |
| `shabti-of-ramose.glb` | Shabti of Ramose — Fitzwilliam Museum, Sketchfab por Fitzwilliam Museum; 180.000 reduzido a 7.998 triângulos | CC BY 4.0 | Forma de estatueta dos quatro shabtis interativos |

**Páginas de origem e proveniência**
- Bronze Horus: https://sketchfab.com/3d-models/bronze-statue-of-the-god-horus-84542ab14ce84929b44266f1c98fae07 — The Hunt Museum, CC0.
- Horus falcon: https://sketchfab.com/3d-models/horus-c-2000-1570-bce-839a29d2f176467991d6f5f2ccb6a410 — Minneapolis Institute of Art, CC0.
- Thoth baboon: https://sketchfab.com/3d-models/limestone-statue-of-god-thoth-as-a-baboon-ea511ed3b3b343da892b64656d0d5c21 — The Hunt Museum, CC0.
- Shabti of Ramose: https://sketchfab.com/3d-models/shabti-of-ramose-37128a12fc4d4c5e842a872f4085664d — Fitzwilliam Museum, CC BY 4.0.

**Mirror técnico**
- Repositório: https://github.com/storystage/backstage-assets/tree/502f84adbc9a71d1434e7cc5ab61422bfd92c781/models/sketchfab-history/Prop
- Auditoria de créditos/licenças: https://github.com/storystage/backstage-assets/blob/502f84adbc9a71d1434e7cc5ab61422bfd92c781/originals/sketchfab-history/README.md
- Base URL usada pelo GLTFLoader: `https://cdn.jsdelivr.net/gh/storystage/backstage-assets@502f84adbc9a71d1434e7cc5ab61422bfd92c781/models/sketchfab-history/Prop/`
- Os GLBs não foram copiados para o repositório CASABROOKLIN; carregam sob demanda pelo CDN. A cena mantém fallback procedural se uma requisição falhar.

**Referências de fidelidade adicionais**
- The Met, Statue of Horus as a falcon protecting King Nectanebo II (360–343 BCE), metagraywacke, 72 cm, Open Access/Public Domain: https://www.metmuseum.org/art/collection/search/544887. É uma referência museológica de altíssima relevância para escala monumental e para o tratamento escultórico do falcão; não foi importada para o runtime nesta iteração.
- The Met, nota pública de 26/02/2026 sobre mais de 100 modelos 3D em alta resolução e licença CC0 para a maioria: https://www.metmuseum.org/press-releases/3-d-models-announcement-2026.
- Artheon, índice de 358 scans egípcios sob licenças abertas, útil para futuras substituições por estátuas específicas de Ísis, Sekhmet e outras divindades: https://www.artheonmuseum.org/3d/culture/egyptian. Artheon é uma plataforma independente e credita as instituições de origem.

**Limites e notas**
- O scan de Shabti of Ramose é de madeira pintada e não de faiança azul; a referência direta à história descreve os guerreiros como cerâmica vitrificada. O scan fornece forma e detalhes escultóricos à miniatura, mas a superfície visual pode ser ajustada para sugerir o esmalte azulado da ficção sem alterar o scan-base, caso a leitura no jogo exija isso.
- Os scans de Horus/Thoth são peças de museu em pequena escala. O jogo normaliza os modelos para a composição da parede; a escala de exibição é uma decisão artística do cenário e não a escala arqueológica original.


### Scans adicionais para os expositores laterais (27/11/2026)

Estes três GLBs foram adicionados à cena a partir de versões otimizadas do projeto público Atrium Earth, fixadas ao commit `28aefba9209eab48535ee7a193bea310fde10f47`. A distribuição é feita pelo CDN jsDelivr a partir de arquivos publicados no repositório-fonte. Os originais e os metadados de proveniência são mantidos pelo projeto Atrium; as versões carregadas no jogo são derivados otimizados. As licenças declaradas nos registros são CC BY 4.0.

| Arquivo carregado | Objeto / proveniência | Licença e observações |
|---|---|---|
| `jackal-statuette-art-institute-chicago/preview.glb` | Statuette of a Jackal, Art Institute of Chicago, c. 664–525 BCE; cobre/ligas de cobre; accession 1920.252; H 9,5 × W 17,5 × D 5,1 cm. Modelo do Art Institute of Chicago, otimizado pelo Atrium. | CC BY 4.0. O registro permite a leitura como chacal associado a Anúbis ou Wepwawet; o projeto evita escolher uma identidade sem evidência mais específica. |
| `horus-falcon-british-museum/preview.glb` | Horus Falcon, British Museum, EA1226; Abu Qir, Egito; depois de 600 BCE; granodiorito com incrustações de marfim e betume; altura 45,8 cm. Modelo por jwexler, otimizado pelo Atrium. | CC BY 4.0. O registro de digitalização observa que a textura da cabeça tem baixo detalhe, embora o corpo e a base estejam completos. |
| `falcon-headed-sphinx-abu-simbel-british-museum/preview.glb` | Falcon-headed Sphinx from Abu Simbel, British Museum, EA13; 19ª Dinastia; arenito; modelo por artfletch, otimizado pelo Atrium. | CC BY 4.0. A dimensão física ainda não foi confirmada; a revisão da fonte relata a representação completa do objeto preservado em todas as faces. |

**Páginas de origem**
- Jackal statuette — Art Institute of Chicago: https://www.artic.edu/artworks/78159/statuette-of-a-jackal. Modelo: https://sketchfab.com/3d-models/9aba58c860c7453c8bcea37dd614c288.
- Horus Falcon — British Museum EA1226: https://www.britishmuseum.org/collection/object/Y_EA1226. Modelo: https://sketchfab.com/3d-models/034dc69ab0a7412f97368607f378c037.
- Falcon-headed Sphinx — British Museum EA13: https://www.britishmuseum.org/collection/object/Y_EA13. Modelo: https://sketchfab.com/3d-models/0047be934a22442fa9ed9cc0a119acd2.

**Mirror e arquivos de runtime**
- Repositório de origem, commit fixado: https://github.com/never-nude/atrium.earth/tree/28aefba9209eab48535ee7a193bea310fde10f47/public/models/previews/egyptian
- Base URL no runtime: `https://cdn.jsdelivr.net/gh/never-nude/atrium.earth@28aefba9209eab48535ee7a193bea310fde10f47/public/models/previews/egyptian/`
- Os modelos permanecem hospedados no repositório-fonte e são carregados via CDN; não foram copiados para `assets/models/` nesta atualização.

### Referência GLSL para silhuetas sem contorno quadrado — HA-DI (27/11/2026)

- **ThreeJS VFX — https://github.com/majidmanzarpour/threejs-vfx — MIT.** O sistema de partículas do projeto usa silhuetas proceduralmente recortadas em GLSL (soft, smoke, streak, chip, ring), em vez de depender exclusivamente do alpha de sprites. Referência técnica para a máscara orgânica implementada em src/magic-system.js; nenhum código foi copiado e nenhuma dependência foi adicionada.
- No CASABROOKLIN, máscaras originais com ruído FBM são injetadas em map_fragment via Material.onBeforeCompile: núcleo/fumaça orgânicos, faíscas e corte afilados e sigilo anelar. As texturas Kenney CC0 continuam como detalhes internos e são protegidas pela máscara adicional.

### Sala de Treinamento — pesquisa específica da efígie de Rá (27/11/2026)

**Candidato 3D avaliado e rejeitado**
- Polygonal Mind / ToxSam — [God Ra Art, coleção Tomb Chaser 1](https://models.codelove.in/models/tomb-chaser-1-god-ra-art/); [arquivo no repositório CC0](https://github.com/ToxSam/cc0-models-Polygonal-Mind/tree/main/projects/tomb-chaser-1).
- A ficha da fonte declara GLB/glTF 2.0, CC0 1.0, 34 KB, 1.650 triângulos, 1.365 vértices, 2 materiais, 3 texturas, altura de 2,68 m e malha estática sem rig.
- Preview inspecionado: personagem low-poly com olhos verdes e disco laranja. Embora leve e compatível com GLTFLoader/Three.js, a linguagem visual não corresponde à escultura monumental de diorito e o modelo não contém a abertura-cesta integrada à coroa solar.
- **Status: rejeitado, não baixado e não integrado.** A geometria procedural em src/training-room.js foi preservada e remodelada para atender à descrição narrativa.

**Referências históricas para a forma**
- The Met — [Head of an anthropomorphic falcon god](https://www.metmuseum.org/art/collection/search/549699): cabeça em diorito, peruca estriada e encaixe superior que pode ter sustentado um disco solar; a instituição relaciona a peça a Re/Re-Harakhty. Referência visual para a cabeça e o encaixe, não um asset importado.
- RISD Museum — [Temple god / Seated Horus](https://risdmuseum.org/art-design/collection/temple-god-38207): bronze escurecido, figura sentada e trono de bloco. Referência de pose e relação cabeça/corpo/trono; a peça representa Horus, não Rá.
- Nenhuma malha, textura ou fotografia dos museus foi copiada para o runtime.


## Carter — quarterstaff Polyfork (27/11/2026)
- **Asset:** [Monk's Quarterstaff](https://polyfork.dev/asset/monk-s-quarterstaff-cbdadd), de Lucas Martinic / Polyfork.
- **Arquivo carregado:** https://polyfork.dev/cdn/monk-s-quarterstaff-cbdadd.glb
- **Formato e compatibilidade:** GLB/glTF 2.0; a página do autor fornece exemplo direto com `GLTFLoader` para Three.js; o asset é web-ready, sem texturas externas.
- **Dimensões e malha:** 0,08 × 1,8 × 0,08 m; origem no chão; eixo longitudinal vertical; 496 triângulos; 1 material; arquivo de 57 KB.
- **Visual:** haste de madeira, ponteiras de ferro e duas faixas de tecido para empunhadura. O runtime preserva o modelo e os materiais originais; sem retintura ou alteração de silhueta.
- **Licença:** Polyfork declara uso comercial/hotlink permitido sem atribuição para uso direto. A licença CC BY 4.0 aplica-se à redistribuição do mesh; neste momento o jogo usa o GLB diretamente da CDN do autor, sem redistribuir o ficheiro. Página/condições: https://polyfork.dev/asset/monk-s-quarterstaff-cbdadd
- **Adaptação de socket:** o Ara Rigging define `WeaponR` no centro da mão fechada, com eixo `+Y` saindo pelo topo do punho. A malha vertical e com origem no chão é deslocada em Y −0,9 m para que o centro do cajado coincida com esse socket. Referência técnica: https://ara3dgen.com/docs/rigging/
- **Fallback local:** em falha de CDN/CORS, o item mantém uma haste procedural de madeira com ponteiras de ferro e duas faixas de tecido. O fallback não é considerado substituto visual aprovado do GLB.
- **Estado:** runtime importado em `src/inventory.js`; jogo e `character-preview.html` usam o mesmo módulo. Inspeção visual da empunhadura no navegador ainda pendente.

## Grande Salão — Thoth, bancos curvos, escadaria e interações (27/11/2026)

### Texto-fonte e iconografia

- **Canônico textual:** *The Red Pyramid*, Rick Riordan, capítulo da primeira visita dos Kane à mansão. Thoth é a estátua central do Grande Salão: corpo humano, cabeça/pescoço longos de íbis, bico comprido, mármore negro, kilt, faixa, colar, estilete e pergaminho aberto com Per Ankh; escala aproximada de 30 pés (9,1 m).
- **Canônico visual/editorial:** *The Red Pyramid: The Graphic Novel*, Disney Books, arte de Orpheus Collar. A prancha “First Floor — The Great Room” foi usada para composição espacial e relação entre a estátua, galerias e mobiliário. Nenhum painel foi importado, recortado ou copiado para o runtime.
- **Referência histórica:** The Metropolitan Museum of Art, “Striding Thoth” (faiança, período ptolomaico, 332–30 BCE), Public Domain. Usado para a silhueta de corpo humano/cabeça de íbis e proporções iconográficas; não prova escala monumental, mármore negro ou os atributos exatos da estátua descrita no romance. https://www.metmuseum.org/art/collection/search/544092
- **Referência histórica CC0:** Minneapolis Institute of Art / Sketchfab, “Thoth c. 644 BCE–30 CE”, modelo de bronze com cabeça de íbis. Usado como comparação histórica; não importado. https://sketchfab.com/3d-models/thoth-c-644-bce-30-ce-394a94722862460e8cefab54b4bed7bf

### Asset de assentos curvos — aprovado e adaptado

- **Fonte:** Innerscene, “Curved Modular Seating, 3 Modules”. https://www.innerscene.com/tools/library/3d-parts/curved-modular-seating-3-modules-1f4a9531
- **Autor:** Innerscene (modelo original).
- **Licença declarada:** CC0-1.0.
- **Formato publicado:** GLB, 127 KB.
- **Dimensões publicadas:** aproximadamente 4,446 × 1,330 × 0,440 m.
- **Uso nesta versão:** referência aprovada de escala e linguagem modular curva. O arquivo GLB binário não pôde ser recuperado/inspecionado nesta sessão; não foi salvo em `assets/` nem carregado no runtime. A estrutura atual é geometria Three.js original, feita sob medida para a planta, os vãos de circulação e o pedestal existente. Portanto, não creditar o mesh original à Innerscene nem afirmar que o GLB foi importado.
- **Adaptação implementada:** dois bancos em arcos/crescentes laterais contínuos, estrutura em calcário, almofada de couro, encosto curvo estofado, apoios de braço e acabamentos de bronze. A face frontal e a face posterior permanecem abertas. Altura superior do assento: cerca de 0,485 m acima do piso principal.

### Escadaria monumental — Museum Grand Stair como referência aprovada

- **Fonte:** Tevy, “Museum Grand Stair”. https://tevy.dev/models/museum-grand-stair
- **Autor:** Tevy.
- **Licença declarada:** CC0-1.0.
- **Formato publicado:** GLB, com três LODs; LOD0 416 KB e cerca de 12.064 triângulos.
- **Dimensões publicadas:** aproximadamente 6,16 × 4,81 × 6,63 m; descrição do modelo indica 18 degraus e elevação de cerca de 3 m.
- **Uso nesta versão:** referência aprovada para linguagem construtiva, laterais de sustentação, degraus, corrimãos, balaústres e newels. O binário GLB não pôde ser recuperado e inspecionado nesta sessão; não foi guardado em `assets/` ou importado. O runtime usa geometria Three.js original adaptada às larguras, alturas e coordenadas dos três níveis existentes. A escadaria externa e os dados de rampas/patamares compartilhados não foram substituídos.
- **Adaptação implementada:** espelhos verticais, focinhos de degrau com bronze, paredes laterais contínuas de calcário, coroamento inclinado, corrimãos contínuos, balaústres torneados, newels e patamares. A geometria preserva o conjunto de rampas e superfícies caminháveis do controlador.

### Animação e interação de Carter

- **Runtime escolhido:** Ara 3D Gen, versão 0.18.1 já usada no projeto; o personagem Carter Ara aprovado foi preservado.
- **Clips requisitados:** `sit_down`, `sit_idle` e `stand_up`, consultados na lista `ANIMATIONS` do Ara e incluídos apenas se presentes no catálogo carregado. O código-fonte do Ara define `stand_up` como um clip derivado por `reversed(SIT_DOWN, 'stand_up', ...)`; por isso a integração chama o ID nativo `stand_up`.
- **Implementação upstream do retorno a pé:** o código Ara [`src/core/anim/clips/index.ts`](https://github.com/olatunde85/3d-gen/blob/025894503533e59fcaa4dd32e37f0c86f824618c/src/core/anim/clips/index.ts) declara `SIT_DOWN` a partir do take CMU e registra `stand_up` com `reversed(SIT_DOWN, 'stand_up', 'Stand up (chair)')`. Isso confirma o ID nativo e o retarget sem criar uma inversão manual no jogo.
- **Ação de inspeção:** `look_around` para a estátua de Thoth, sem substituir o rig nem a malha de Carter.
- **Comportamento:** E/INTERAGIR posiciona Carter num ponto de assento, trava o movimento durante `sit_down` e mantém `sit_idle` em loop. A segunda interação executa o clip nativo `stand_up`, posiciona Carter na âncora externa e libera a locomoção. Se algum dos três IDs não estiver disponível, Carter volta à posição anterior e o jogo informa a indisponibilidade.
- **Alternativa pesquisada:** Quaternius Universal Animation Library, CC0-1.0, inclui animações humanoides de sentar/repousar/levantar. Não foi importada porque o Ara do projeto já oferece clips nativos retargetados para o rig ativo; evita-se introduzir uma dependência externa redundante de animações.
- **Licença dos clips Ara:** os dados de animação permanecem sujeitos aos termos upstream de Ara/CMU listados no bloco `ara3d-js` do manifest. Não redistribuímos clips.

### Estado desta integração

- **Implementado em código:** anatomia refinada de Thoth, dois bancos curvos contínuos, escadaria apoiada e detalhada, interação de assento/saída e inspeção da estátua.
- **Referência aprovada, mas GLB não importado:** Innerscene Curved Modular Seating e Tevy Museum Grand Stair. As geometrias de runtime são originais e não cópias binárias dos modelos.
- **QA pendente:** testar os clips no carregamento Ara real; conferir assento/altura/raiz, pose, alinhamento de pés e saída; subir e descer cada lance; verificar colisões, materiais, desempenho e paridade visual no navegador desktop e em celular paisagem.


## Avatar de Combate de Hórus — 27/11/2026

- **Fonte canônica:** Rick Riordan, The Red Pyramid, capítulo 38, “The House Is in the House”. No combate contra Set, Carter e Hórus agem em uníssono; o Avatar de Combate se forma ao redor de Carter, eleva-o do chão e o envolve em energia dourada; o guerreiro com cabeça de falcão imita seus movimentos. Referência textual digital consultada: https://www.jkmedina.com/uploads/1/3/2/3/13236122/rick_riordan_-_kane_chronicles_1_-_the_red_pyramid.pdf (a paginação varia por edição).
- **Referência de forma:** Gor Game Ready — https://www.renderhub.com/andryuha1981/gor-game-ready-1. Usado apenas como referência visual de proporção humanoide/falconídea. Não comprado, baixado nem importado; a armadura ornamentada não foi reproduzida.
- **Base de animação:** Ara 3D Gen já aprovado para Carter — https://github.com/olatunde85/3d-gen. O Avatar usa SkeletonUtils.clone(hero.scene) da malha aprovada e recebe a transformação local de cada osso e morph target de Carter a cada frame. Não há mixer independente nem segundo conjunto de animações; caminhada, corrida, salto, socos e reações acompanham a mesma pose.
- **Cabeça de falcão:** geometria original do projeto (crânio, bico, olhos e penas curtas da nuca), vinculada ao osso Head da cópia do rig. É uma interpretação visual inspirada na iconografia de Hórus, não um scan arqueológico.
- **Material:** MeshStandardMaterial dourado com emissão e transparência aditiva; Carter permanece no centro, visível através do avatar. Não há armadura detalhada, asas ou textura externa importada.
- **Controle:** H no desktop e botão HÓRUS no mobile; 40 pontos de energia para invocar e o mesmo comando para desfazer. Custo e toggle são adaptações de gameplay, não regras canônicas.
- **Compatibilidade:** a mesma geometria, cópia do rig e lógica são compartilhadas por desktop e mobile; apenas o acionamento difere.
- **QA:** sintaxe e JSON validados; leitura da cabeça, escala, transparência e sincronização ainda precisam ser inspecionadas no navegador desktop e em celular paisagem.


## Grande Salão — parede opaca atrás das portas do Olho de Hórus (27/11/2026)

- Geometria: painel original Three.js de calcário, opaco, atrás das duas folhas e da moldura; ocupa o antigo vão central da fachada frontal e continua verticalmente até próximo da cobertura.
- Material: o material PBR opaco de calcário já utilizado no Grande Salão (mapa de cor/normal/roughness CC0 local); não usa `transparent:true`, `opacity<1` nem transmissão.
- Colisão: colisor das folhas realinhado ao novo plano de fachada; colisor adicional para a porção alta da alvenaria.
- Estado: integrado em `src/grand-salon.js`; a vista externa precisa de QA visual no browser.


## Biblioteca subterrânea monumental — assets avaliados e uso em 27/11/2026

A implementação aprovada foi construída com geometria e texturas originais do projeto; os candidatos abaixo foram usados como referências e estudos, não como modelos binários importados.

| Fonte | Licença/formato | Uso e estado |
|---|---|---|
| [Tevy — Dungeon Stone Stairs](https://tevy.dev/models/dungeon-stone-stairs) | CC0-1.0, GLB, 22.170 triângulos | Referência de proporção e desgaste de degraus. Não importado: a escada final precisa seguir a curva circular e o caminho de altura próprio. |
| [Tevy — Vault Stairs](https://tevy.dev/models/vault-stairs) | CC0-1.0, GLB, 11.698 triângulos | Referência de linguagem pétrea e arquitetura abobadada. Não importado. |
| [KinemIQ — Free Game Animations](https://github.com/Kinemiq/free-game-animations) | CC0-1.0, GLB/FBX; 35 clips; esqueleto humanoide de 66 ossos a 30 fps | Avaliado para as tarefas dos pequenos servos. Não importado porque as estatuetas atuais são geometrias procedurais articuladas por componentes, sem skeleton/skin weights compatíveis. O movimento atual é procedural; retarget exige rigar/reconstruir as figuras. |
| [Noto Sans Egyptian Hieroglyphs](https://github.com/notofonts/egyptian-hieroglyphs) | SIL Open Font License 1.1 | Fonte usada pelo projeto para renderizar sinais no atlas mural. O arquivo de fonte não foi copiado para assets; segue o carregamento tipográfico já existente no HTML. |
| [The Met — Scribe's Palette and Brushes](https://www.metmuseum.org/art/collection/search/544302) | The Met Open Access / domínio público | Referência histórica para paleta de madeira, bolos de pigmento e pincéis de junco. Os objetos de runtime são geometria própria; o scan não foi importado. |
| [Ancient Scroll Map — Sketchfab](https://sketchfab.com/3d-models/ancient-scroll-map-1fb49d10ada34e889704348b77e350b5) | CC BY | Referência de forma para papiro aberto. Não importado; as folhas e rolos da mesa foram modelados no projeto. |
| [The Narmer Palette — Sketchfab](https://sketchfab.com/3d-models/the-narmer-palette-cdd70f3f6c0a4c8ab99db6ec9194f7da) | CC BY-NC-SA | Referência de silhueta/relief apenas. Não importado nem redistribuído; a peça de jogo é uma representação simplificada original. |
| [Stone Altar — Sketchfab](https://sketchfab.com/3d-models/stone-altar-3d4f2edb18e4424cabb41b60aa160cb5) | CC BY | Referência de desgaste e massa pétrea. Não importado; a mesa foi construída sob medida. |

### Implementação local resultante

- src/library.js gera a parede mural, mapa alpha de aberturas, cavidades, cápsulas pneumáticas, escada, estatuetas, animações procedurais de tarefa e estação de escriba.
- src/third-person.js recebe os pontos da escada pela propriedade walkableCurves, compartilhando a mesma trajetória física no desktop e no mobile.
- src/interior-details.js conserva a cúpula de Nut e o piso de Geb redimensionados. As imagens figurativas finais foram adiadas explicitamente e não foram geradas nesta etapa.
- Os mapas PBR de calcário já existentes no projeto são reutilizados; não foi criado hotlink ou download remoto de texturas.
- O atlas mural contém composições originais. As sequências de hieróglifos são decoração interpretativa, não uma tradução acadêmica nem texto literal do romance.

**QA:** os módulos passaram pela checagem estática de sintaxe e o manifest JSON foi validado. Ainda não houve inspeção visual em navegador real no desktop ou em celular paisagem.

## Quarto de Carter — modelos CC0 e referência histórica — 27/11/2026

| Fonte | Licença / dados | Uso e estado |
|---|---|---|
| [Tevy Double Bed](https://tevy.dev/models/double-bed) | CC0-1.0; v1 | GLB remoto, LOD1 desktop / LOD2 mobile; fallback local |
| [Tevy Nightstand](https://tevy.dev/models/nightstand) | CC0-1.0; v2 | GLB remoto, LOD1 / LOD2; fallback local |
| [Tevy TV Stand](https://tevy.dev/models/tv-stand) | CC0-1.0; v2 | GLB remoto; tela recebe conteúdo do jogo |
| [Tevy Office Desk](https://tevy.dev/models/office-desk) | CC0-1.0; v2 | GLB remoto; estação de computador |
| [Tevy Kitchen Sink Base](https://tevy.dev/models/kitchen-base-unit-sink) | CC0-1.0; v1 | GLB remoto; kitchenette |
| [Tevy Kitchen Drawers](https://tevy.dev/models/kitchen-base-unit-drawers) | CC0-1.0; v1 | GLB remoto; kitchenette |
| [Tevy Bathroom Vanity](https://tevy.dev/models/bathroom-vanity) | CC0-1.0; v1 | GLB remoto; banheiro privativo |
| [Tevy Bathtub](https://tevy.dev/models/bathtub) | CC0-1.0; v1 | GLB remoto; banheiro privativo |
| [Tevy Toilet](https://tevy.dev/models/toilet) | CC0-1.0; v1 | GLB remoto; banheiro privativo |
| [Tevy Bookshelf Speaker](https://tevy.dev/models/bookshelf-speaker) | CC0-1.0; v1 | Duas instâncias no sistema de som |
| [Innerscene Undercounter Fridge](https://www.innerscene.com/tools/library/3d-parts/undercounter-fridge-bef8ea56) | CC0-1.0; GLB 452 KB; 0,598 × 0,548 × 0,820 m | Carregamento direto tentado; CORS ainda não validado; fallback local |
| [Grand Egyptian Museum — Lions Headrest #270](https://gem.eg/en/collection/artefacts/lions-headrest) | Referência histórica oficial | Orienta silhueta de marfim, Shu ajoelhado, leões e apoio curvo; nenhum modelo ou imagem do museu foi importado |
| [Tevy asset documentation](https://tevy.dev/docs) | Documentação técnica do fornecedor | HTTPS, CORS aberto, GLB Meshopt + KTX2, loaders requeridos e versões fixadas |

**Nota de entrega:** os GLBs Tevy permanecem hospedados nas URLs de origem e não foram copiados para assets/models. A implementação usa URLs versionadas e fallbacks locais. As fontes e licenças estão registradas em assets/manifest.json; a inspeção de rede e carregamento ainda depende de teste no navegador.


**Amplificador/receiver estéreo:** geometria original de projeto em src/bedroom.js, CC0 não aplicável; o objeto é inteiramente modelado proceduralmente e completa as duas caixas acústicas Tevy CC0. O romance confirma o aparelho de som, sem especificar o design do receiver.


## Avatar de Combate de Hórus — animação e reconstrução falconídea — 28/11/2026

| Fonte | Licença / formato | Uso e estado |
|---|---|---|
| [KinemIQ animation library](https://kinemiq.app/animations/) | A página da biblioteca informa uso comercial gratuito; algumas entradas podem exigir crédito. Exportação GLB/glTF/FBX/BVH. | Referência para “Idle - in the air”, “Move - launched into the air”, “Jump - take-off” e “Spell - start”. Nenhum clip binário foi importado; a sequência atual é procedural. Conferir a informação de crédito na entrada individual antes de redistribuir qualquer exportação. |
| [Gor Game Ready — RenderHub](https://www.renderhub.com/andryuha1981/gor-game-ready-1) | Modelo pago; licença de compra não adquirida. | Referência de silhueta falconídea apenas; modelo ornamentado demais e não integrado. |

**Implementação:** o corpo dourado é geometria procedural original ligada à hierarquia óssea Ara clonada. As malhas humanas do clone ficam ocultas; Carter original é preservado. Não há novo modelo externo no runtime.


## Armas aprovadas de Carter — correção de integração — 28/11/2026

| Asset | Criador / licença | Integração |
|---|---|---|
| [Monk's Quarterstaff](https://polyfork.dev/asset/monk-s-quarterstaff-cbdadd) | Lucas Martinic / Polyfork; uso comercial direto permitido; redistribuição do mesh sob CC BY 4.0 | GLB de 1,8 m e 496 triângulos. Material de runtime uniformizado para bege quente `#CDBB98`; atributo de cor por vértice removido para evitar multiplicação e manchas. Silhueta e escala mantidas. |
| [Khopesh](https://vinish.dev/free-3d-models/swords) | Vinish.dev; CC BY 4.0, com atribuição | GLB `khopesh.glb`; pivô `Sword`; escala anisotrópica `0.70 × 0.40 × 0.22`, comprimento nominal aproximado de 42 cm. |

**Estado:** integração de código na branch de correção. O GLB da khopesh é carregado pela URL pública do autor; é necessário validar CORS, eixo/pivô e leitura na mão no navegador. O cajado continua com 1,8 m e não altera o rig Ara. QA visual e teste em mobile ainda pendentes.


## Cajado de Carter → leopardo animado Vinish.dev — 28/11/2026

| Fonte | Criador / licença | Dados técnicos | Uso e estado |
|---|---|---|---|
| [Free Big Cat 3D Models — Leopard](https://vinish.dev/free-3d-models/big-cats) | vinish.dev; CC BY 4.0; atribuição obrigatória: "Leopard" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | GLB 2.4 MB; 61.765 triângulos; 0,46 × 1,83 × 0,73 m; rig quadrúpede; +Y para cima, frente +Z, patas em y=0 | Asset aprovado pelo usuário. O runtime usa `assets/models/leopard-vinish.glb` no mesmo domínio do jogo. O workflow `.github/workflows/vendor-leopard-model.yml` baixa o binário pelo endereço oficial do autor e abre um PR dedicado para incluí-lo no repositório; a cópia local preserva o arquivo original e a atribuição CC BY 4.0. |

**Canon textual:** em *A Pirâmide Vermelha*, capítulo 13 / trecho do duelo de treinamento, Sadie arremessa seu cajado e ele se transforma numa leoa que investe contra Carter. A cena não atribui essa transformação a Carter nem descreve um leopardo invocado por ele. O leopardo de Carter neste jogo é, portanto, uma adaptação de gameplay aprovada pelo usuário, não um fato canônico. Fonte de referência do trecho: [The Red Pyramid — excerpt](https://www.jkmedina.com/uploads/1/3/2/3/13236122/rick_riordan_-_kane_chronicles_1_-_the_red_pyramid.pdf). O kit oficial de Rick Riordan para a série serve como referência de vocabulário e contexto mágico: [Egyptian Celebration Kit](https://rickriordan.com/resource/egyptian-celebration-kit/).

**Clipes existentes no GLB:** Idle, Walk, Trot, Run, Sit e Roar. O modelo não fornece clipe de bote/ataque, farejar ou deitar. A implementação combina Run e Roar com deslocamento procedural para o bote; farejar e repouso usam poses adicionais sobre o rig, com Sit como base do repouso. Essas poses dependem dos nomes reais dos ossos e precisam de inspeção visual no navegador antes de serem consideradas aprovadas.

**Comportamento nesta fase:** a invocação é limitada ao exterior da Brooklyn House (zona dock); dentro dos ambientes o inventário bloqueia o arremesso antes da animação. Sem alvos elegíveis, o felino fareja, repousa e volta ao cajado no chão, que Carter recolhe com E/INTERAGIR. A perseguição/combate com Shabtis fica para uma etapa posterior. O fluxo usa a mesma cena e lógica em desktop e mobile.

**Limitações e QA:** asset ainda depende de rede externa; o runtime tenta primeiro o link direto publicado pelo autor (vinish-models.pages.dev) e depois models.vinish.dev. CORS, carregamento real do GLB, nomes de ossos e poses customizadas, alinhamento ao piso, colisão, desempenho e inspeção visual desktop/mobile paisagem ainda não foram verificados em navegador. Não declarar o leopardo visualmente aprovado antes dessa revisão.

## Freak — grifo egípcio companheiro e barco de papiro — 28/11/2026

**Atualização 11/12/2026 (uso no jogo):** [Peregrine Falcon](https://vinish.dev/free-3d-models/eagles-hawks-and-owls) por **vinish.dev**, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [GLB original](https://vinish-models.pages.dev/eagles-hawks-and-owls/peregrine-falcon.glb). A adaptação compacta preserva triângulos de cabeça e asas, materiais, UVs, pesos, matrizes de bind e valores dos clipes nativos; foram removidas faces/partes não usadas e o encaixe com o Lion é resolvido por soquetes e ajuste de pose no jogo. Binário local: `assets/models/vinish-freak-head-and-dorsal-wings-native-bind.glb` (1.601.164 bytes; SHA-256 `923f50621b71d7a939601b7d865afb0b92b8bb1713b940c91f66886dd4f67f6a`). Lion continua como corpo de Freak. Fly/Glide são usados só enquanto o Freak reboca a canoa de papiro na rota piloto guiada. O componente anterior está arquivado, não importado pelo runtime. As seções seguintes descrevem o histórico.


| Fonte | Criador / licença | Dados técnicos | Uso e estado |
|---|---|---|---|
| [Lion — Free Wildlife 3D Models](https://vinish.dev/free-3d-models/wildlife) | vinish.dev; CC BY 4.0; atribuição: "Lion" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | GLB 1,7 MB; 30.859 triângulos; 0,79 × 2,31 × 1,41 m; +Y para cima; frente +Z; origem no chão; nós Head, Tail e membros separados; clipes Idle, Walk e Run; rig por animação de nós, sem skinning | Corpo leonino de Freak. Binário original versionado localmente em `assets/models/vinish-lion-freak.glb`; Idle/Walk/Run são usados pelo NPC. O pivô `Head` permanece na hierarquia, mas sua malha é ocultada para receber a cabeça do falcão. Sem dependência do CDN no runtime. |
| [Peregrine Falcon — Eagles, Hawks and Owls](https://vinish.dev/free-3d-models/eagles-hawks-and-owls) | vinish.dev; CC BY 4.0; atribuição: "Peregrine Falcon" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | GLB fonte 2,7 MB; 55.758 faces; 54 nós; uma malha skinned/um skin; materiais Plumage, Feather, Beak, Eyelid e Eye_Dark; clipes Idle, Walk, Peck, Call, Fly e Glide | Fonte das partes falconídeas. O script Blender `scripts/extract-freak-falcon-parts.py` separa por pesos dos grupos `Head`, `Neck1`, `Neck2`, `Jaw`, `Wing_*`, `Prim`, `Sec` e `Ter`. A cabeça/pescoço/mandíbula (12.021 faces) e as 15.136 faces de penas permanecem skinned; os sub-rigs `Wing_Arm_L/R` recebem reposicionamento de descanso no dorso e socket runtime compensatório, mantendo as animações nativas. O GLB derivado é `assets/models/vinish-peregrine-head-and-dorsal-wings.glb`; o corpo inteiro do pássaro não é exibido. |
| [Egyptian Papyrus Reed Boat — referência Vinish.dev](https://vinish.dev/free-3d-models/viking-and-ancient-ships) | vinish.dev; CC BY 4.0 | GLB 277 KB; 8.312 triângulos; 1,54 × 9,81 × 2,59 m; malha única com toldo, remo e pás | Referência material de feixes amarrados e casco de papiro. Não importado: toldo e acessórios não correspondem à canoa aberta de reboque. O barco de Freak é geometria original no módulo `src/freak-papyrus-boat.js`; não substitui o barco de chegada de `src/papyrus-boat.js`. |

**Cânone textual:** em *O Trono de Fogo*, Freak é um grifo egípcio: corpo de leão, cabeça de falcão, pelagem cor de ferrugem e asas dorsais descritas de forma incomum, distintas das grandes asas laterais de um grifo medieval convencional. Em *A Sombra da Serpente*, Freak transporta o grupo rebocando uma embarcação de papiro. Essas descrições fundamentam a silhueta felina/falconídea, as penas dorsais e a separação entre criatura e barco.

**Interpretação de produção:** a escala exata no jogo, o poleiro no patamar superior da escada, o gesto de reconhecimento, a alternância entre esperar e acompanhar Carter naquele patamar, a forma aberta do barco, os assentos, os pontos de reboque e a posição de atracação são decisões de gameplay/encenação. A cabeça e as asas são complementos originais; não são um modelo oficial/editorial. A malha de leão é uma base técnica, não uma representação canônica pronta.

**Comportamento nesta fase:** Freak aparece no novo patamar aberto no lado leste da escada, em [28.55, 13.10, 11.0], de frente para Carter. O corpo usa o GLB Lion local (Idle/Walk/Run); a cabeça falconídea e as penas dorsais usam a malha skinned extraída do Peregrine (Idle/Walk/Call). O reconhecimento aciona Call; a interação alterna entre permanecer no poleiro e acompanhar Carter apenas dentro da área segura do telhado. Não há ataque, voo, montaria ou caminho autônomo por interiores.

A nova canoa fica atracada perto do East River, separada do barco de chegada de Carter e Sadie. Possui casco por feixes de papiro, piso/assentos de esteira e dois olhais na proa reservados para cabos futuros. A amarra visível serve somente para mantê-la no píer. Ainda não há embarque, cordas ligadas a Freak, simulação de reboque nem voo.

**Limitações e QA:** o GLB do leão não foi armazenado localmente porque o ambiente de trabalho não conseguiu resolver o host do fornecedor durante esta sessão; por isso o runtime tenta dois endereços oficiais do mesmo autor. A página do fornecedor confirma dimensões, nós e clipes, mas o binário ainda precisa ser carregado e inspecionado no navegador. CORS, aparência da cabeça substituta, materiais, proporção, posição no patamar, animações e desempenho em desktop/mobile permanecem pendentes de QA real. Não marcar Freak ou o barco como visualmente aprovados antes dessa revisão.


**Correção da escada e do carregamento — 28/11/2026:** o último degrau agora termina voltado para leste (+X), longe da parede. O patamar de saída foi ampliado para 8,0 × 5,4 m e conectado à passarela do portal; patamar inferior, superior e passarela estão registrados como superfícies caminháveis. O controlador usa o topo físico dos degraus e compara a superfície da espiral com a plataforma, evitando que Carter seja puxado para baixo ou caia na transição. Freak foi movido para o lado aberto do patamar, em frente ao ponto de chegada da escada.

**Limitações e QA:** os dois GLBs são locais no repositório e não dependem de CORS/CDN durante o jogo. Ainda é necessário revisar em navegador a escala/alinhamento da cabeça no pescoço do Lion, a posição e leitura dorsal das penas, a recoloração, as transições Idle/Walk/Call e o desempenho em desktop e celular paisagem. Não marcar Freak como visualmente aprovado até essa inspeção.


## Carter — varinha defensiva, cúpula e salto (29/11/2026)

- A varinha V2 é geometria original do projeto, inspirada nas varinhas apotropaicas de marfim de hipopótamo do Metropolitan Museum of Art (objetos 30.8.218 e 32.8.5). Não é cópia de um modelo histórico; as linhas gravadas são interpretação visual original.
- A cúpula E3 é construída no runtime Three.js com painéis hexagonais curvos, membrana transparente, aro de base e respostas locais de impacto. Os repositórios externos de escudo foram consultados, mas nenhum código foi copiado sem licença reutilizável verificável.
- A pose AP3 usa dois clipes KinemIQ/Quaternius CC0-1.0: Block with the Shield (entrada) e Idle Crouching (sustentação).
- O novo impulso é KinemIQ `ninjajump_start`, escolhido pelo usuário, da Universal Animation Library 2 de Quaternius. A aterrissagem e a física do controlador permanecem inalteradas.
- A correção da bolsa mantém o GLB Innerscene CC0 e a fita personalizada; apenas a orientação local do corpo foi ajustada para alinhar seu eixo maior ao chão, sem substituir malha, alça ou encaixe.

- Identificadores de origem dos dois clipes defensivos: `idle_shield_break` (Block — with the shield) e `crouch_idle_loop` (Idle — crouching). Os IDs internos vieram dos links de abertura no KinemIQ Studio; não usar os slugs legíveis das páginas como nomes de GLB.

### Rune Staff de Carter

«Rune Staff» por [Vinish.Dev](https://vinish.dev/free-3d-models/wands-and-staffs), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Arquivo original](https://vinish-models.pages.dev/wands-and-staffs/rune-staff.glb), vendorizado sem alterar o binário em `assets/models/rune-staff-vinish.glb`. Deslocamento de empunhadura e efeito temporário de dissolução são aplicados no jogo; materiais e pedra azul originais em repouso. Este substitui o anterior Polyfork no jogo.


## Avatar de Hórus C — forma monumental aprovada

- **Corpo:** [The Powerlifter](https://ara3dgen.com/app/#preset=The%20Powerlifter), gerado no Ara 3D Gen a partir dos [dados de personagem MakeHuman CC0](https://ara3dgen.com/docs/characters/). Mantém 69 juntas, uma malha de silhueta/pés e 2.810 triângulos, sem texturas nem clipes. Os ombros são ampliados localmente em runtime; Carter não é trocado.
- **Cabeça:** [Falcão — Mint Modeler](https://mint.gg/pt/modelos-3d-gratis/falcao), modelo CC0 segundo a página oficial; recorte derivado, fechado e reduzido de cabeça/pescoço. 3.256 triângulos, sem texturas ou clipes; segue o osso Head.
- Ambos os derivados são GLB locais e usam [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/); juntos pesam 193.680 bytes e têm 6.066 triângulos. Os hashes, dimensões de origem e caminhos estão em `assets/manifest.json`. Não inclui ferramenta proprietária do fornecedor nem reutiliza a malha de Carter transformado em falcão ou as asas de Freak.
- **Cânone vs. jogo:** no episódio do túmulo de Zia em *The Throne of Fire*, o avatar dourado em combate tem três vezes o tamanho de Carter. C é uma adaptação de direção visual, com leitura de aproximadamente 6,4 m na doca e ajuste sob o teto em interiores. A aparição posterior de quinze pés não é a base dessa escala. Ver [estudo Hórus C](HORUS-AVATAR-C.md).

## Primeiros quarteirões da orla de Manhattan (piloto)

- [Brick Building With Water Tower](https://vinish.dev/free-3d-models/usa-cities/new-york-midtown#brick-building-with-water-tower), por vinish.dev, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). O GLB local tem 954.088 B, 2.230 triângulos, materiais com JPEGs embutidos, node separado para a caixa d'água.
- [Limestone Office Building](https://vinish.dev/free-3d-models/usa-cities/new-york-midtown#limestone-office-building), por vinish.dev, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). O GLB local tem 386.852 B, 362 triângulos, materiais com JPEGs embutidos.
- Apenas os dois modelos individuais aprovados; os GLBs são idênticos aos originais. O jogo adapta implantação, escala e orientação de cada instância; preserva as fachadas, piso de base e materiais. Lotes são interpretação inspirada na orla do Lower East Side, não digitalização geográfica ou descrição canônica. Referências de contexto: [The Throne of Fire](https://rickriordan.com/book/the-throne-of-fire/), [East River Park · NYC Parks](https://nycgovparks.org/parks/east-river-park) e [East River Waterfront Esplanade · NYCEDC](https://edc.nyc/project/east-river-waterfront-esplanade). Nenhuma foto de referência foi importada.

### Filipe da Macedônia — prévia do terraço

- Modelo original [Nile Crocodile (Crocodylus niloticus) Animated](https://sketchfab.com/3d-models/nile-crocodile-crocodylus-niloticus-animated-e1c06a4e9d7044a1a72f4e5933b1a5a2) por Animal Animator, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (crédito: [animalanimator.com](https://animalanimator.com/free-3d-adult-male-nile-crocodile/)). A adaptação de Filipe muda cor para marfim e íris para rosa, reduz as texturas para 1K e usa LOD de 55.299 triângulos, com o mesmo esqueleto de 97 juntas e as animações originais. O movimento do salto e a trajetória do bacon no terraço são coreografia do jogo, não clipes originais. As fontes de leitura são [A Pirâmide Vermelha](https://rickriordan.com/book/the-red-pyramid/) e [A Sombra da Serpente](https://rickriordan.com/book/the-serpents-shadow/).
- O comprimento de aproximadamente 3,82 m neste piloto é uma adaptação provisória à bacia existente. O tamanho descrito no terceiro livro (~6,1 m) exige uma piscina maior para nado e curva naturais. Não é uma mudança no cânone nem uma nova piscina.

## Khufu — residente animal

- [Página oficial do personagem](https://rickriordan.com/character/khufu/) e *A Pirâmide Vermelha*: babuíno que joga basquete. A rotina de ler um pergaminho invertido é uma adaptação da cena do livro invertido em *A Sombra da Serpente*. A passagem pela varanda usa Filipe como referência; as batidas de fala e leitura são indicações da rotina, não animações dedicadas prontas.
- Malha e mapas: [Mint Olive Baboon](https://mint.gg/free-3d-models/olive-baboon), CC0, escolhida pelo usuário. O Mint original não traz esqueleto. Rig local de 29 ossos, peso em até quatro ossos por vértice, sem troca das texturas ou da geometria da malha. Novo andar usa alvos de contato com passadas mais extensas, a mesma distância animada e velocidade do trajeto. A prévia não usa Tripo, créditos, chamadas remotas para modelo nem nova roupa.
- Para diagnosticar use `?khufuPrototype=model`; `?khufuPrototype=1` conserva o diagnóstico de ponto temporário. Carregamento tardio apenas quando o personagem fica visível. Se falhar, fica invisível na experiência padrão. O modo de diagnóstico mantém o ponto temporário. A trajetória de basquete é de diagnóstico e não aparece na experiência padrão.
- O projeto preserva a regra de não ocupar vaga entre os 21 humanos, desocupar a quadra, não interferir no duelo nem pontuar no basquete do jogador. Mãos, mandíbula, basquete animado, leitura em pose própria e grito articulado continuam a refinar.
- O guarda-corpo do telhado é contornado a pé, sem remover a geometria ou a colisão. A varanda só entra na rotina com a porta existente realmente aberta; o treino entra após carregar pelo jogo. A rota da biblioteca e dos quartos permanece em diagnóstico até validar o trajeto integrado. Em bloqueio persistente ele volta pelos próprios passos e tenta outra rota. O trajeto não é um teleporte.

## Água da varanda e East River — CheapWater

- [CheapWater, Mirko Kunze](https://github.com/mqnc/cheapwater), MIT de 2024, com licença completa em `licenses/CHEAPWATER-MIT.txt`. Textura original (256 × 256 RGB, 145.592 bytes) armazenada localmente. O estudo usa três camadas de normais com 120° entre si; não importa o panorama, cubemap, sprites ou a segunda cena do exemplo.
- A piscina canônica da varanda abriga Filipe; o East River continua sendo o grande corpo d'água da paisagem, não uma piscina ampliada. Os parâmetros de cor, amplitude, escala e distância são interpretação visual do jogo. A piscina recebe ondulação curta, acetinada e de tom verde-água; o rio permanece cinza-azulado, com ondulação mais espaçada e perda gradual de detalhe à distância.
- `src/cheap-water.mjs` aplica o mesmo material base aos dois usos; não altera superfície física, colisões, altura, geometria ou margens. As ondas e o respingo do Filipe, do nado, entrada de bacon e salto continuam sendo os existentes. Nenhuma mudança em controle ou áudio. O ganho de aparência não cria cena secundária ou render target adicional.

## N’dah — animação Shield Bash

[Shield - bash, KinemIQ](https://kinemiq.app/animations/shield-bash/) (Quaternius, Universal Animation Library, CC0 1.0; 26 quadros, 30 fps, sem deslocar a posição do personagem). A versão original liderava com a esquerda. A adaptação local espelha o mesmo clipe para a direita, onde está a varinha, e mantém a apresentação e as regras atuais de N’dah. Também vale para um lançamento aceito de Carter no duelo de Walt, sem trocar os movimentos de Walt. Nenhum VFX novo foi incluído.

### N’dah — setor frontal e contato localizado na borda do duelo

- Referência técnica: [Simple Energy Shield](https://godotshaders.com/shader/simple-energy-shield/) por MinusZero (o código publicado é CC0). Só o princípio Fresnel é referenciado; sem texturas, modelos, capturas, sprites ou conteúdo de terceiros no jogo. O setor curvo, o desenho da borda e o pulso localizado são procedurais do projeto. A geometria sempre deixa o centro legível.
- O Shield Bash de Carter e o vínculo da varinha à sua mão direita foram preservados. Ângulo real de bloqueio: ±53 graus em relação ao personagem, no plano do chão. O efeito e a regra olham para a mesma direção; quem bate por trás ou pelo lado continua atingindo.
- O painel de contato do círculo é um elemento separado e só aparece no segmento que recebe um contato real. O painel dura 1,62 s e não substitui o círculo plano nem muda o raio físico. A mesma instância do componente comporta quatro impactos simultâneos, sem alocar uma malha a cada acerto.

- Khufu: o modelo Mint CC0 já aprovado ganhou um trote quadrúpede original no mesmo rig, com ciclo calibrado pela distância, sem mudança no modelo/texturas. Ele trota só em segmentos planos e largos da varanda e da quadra livre; não acelera nas escadas, junto ao jogador, nos corredores estreitos ou durante o duelo. Ao notar Carter à frente, levanta a cabeça e pode dar um pulo baixo quando a margem física está livre; vocalizações reais espacializadas (registro CC0 de babuíno-chacma de jordaan) e foley original de contato. Ver `assets/audio/CREDITS.md` para proveniência e recortes.

### Família compartilhada: miniatura de terracota
A geometria pequena é a versão nativa já licenciada e existente de `ritual-shabti-terracotta-mini.glb`; ela é derivada de `training-shabti-terracotta.glb` e seu [registro de adaptação](../assets/models/ritual-shabti-terracotta-mini-credits.json) identifica o SHA e a geometria de origem. Preserva textura e pose, alterando somente tamanho, posição e a largura transversal já aprovada.
Treinamento, mão de L’MUN, inventário e Arsenal usam a mesma miniatura. A biblioteca usa a miniatura quando inativa e o rig de terracota já instalado quando o servo realmente se desloca, com a caminhada nativa `walk_formal_loop`; nenhum clipe de outro esqueleto foi apresentado como KinemIQ. O rig e a lógica de combate, molde de cera e ajudante adulto da enfermaria não são substituídos.

### Caminhada KinemIQ dos shabtis interativos da biblioteca
- [Walk — forwards (2)](https://kinemiq.app/animations/walk-forwards-2/), `k:walk_fwd_loop`, Quaternius Universal Animation Library 2 via KinemIQ, CC0 1.0. É o doador já aprovado no [estudo do Walt](WALT-KINEMIQ-WALK.md), SHA-256 a6212b5f39e546f421f72b3e7b628db4d83e59c66e3affea83664bc507aa2118. Foram amostrados os deltas de pose originais a 30 fps, sem os dados geométricos ou movimento horizontal do doador. O mesmo adaptador de 22 juntas recalibra apoio do pé e ritmo para a altura da terracota. A [corrida Sprint Loop](https://kinemiq.app/animations/run-sprint/) já aprovada permanece byte a byte a mesma; nenhum movimento do Carter ou das rotas humanas foi substituído.

- **26/12/2026, duplo salto:** [Jump – ninja double](https://kinemiq.app/animations/jump-ninja-double/) e [Jump – ninja landing](https://kinemiq.app/animations/jump-ninja-landing/) (Quaternius, CC0 1.0), retarget Ara por ara3d 0.18.1; fontes, GLB bytes e hashes no arquivo de créditos do pack.

### Freak — cruise body wave (26/12/2026)

- Visual study: Jonathan Symmonds, [Dragon Animation Flight Cycle 52f](https://vimeo.com/235764194), [original author's download page](https://jonathansymmonds.com/downloads_section/). The author provides the Maya scene as an educational reference. The underlying Truong/Jaemin rig permits non-commercial uses, not unrestricted redistribution. **No Maya file, keyframe data, rig, or geometry from either creator is embedded.**
- Original new motion layer `src/freak-flight-wave.mjs` animates 10 bones already present in the approved Freak rig. Existing [Pigeon](https://sketchfab.com/3d-models/animated-bird-pigeon-797d27b68af3453e865149435df6aa30) and [Smilodon](https://sketchfab.com/3d-models/smilodon-game-animations-a9cdecb78b4a479488b3dd9e523b4ea0) CC BY 4.0 motion clips remain intact. Existing credits see `licenses/freak-pigeon-smilodon-CC-BY.md`.

## A’MAX — Unity Labs Paris, 26/12/2026

- Fonte oficial: https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks — Thomas Iché / Unity Labs Paris, CC0.
- Flipbooks originais FireBall02, FireBall03 e Explosion02; conversão para WebP preservando células e transparência. Os ZIPs originais não são distribuídos.
- O primeiro e o segundo atlas são aditivos (fundo preto); o terceiro preserva alfa para impacto confirmado. As brasas mágicas são composição original do projeto. Sem explosão falsa em esquiva ou bloqueio.

- **A’MAX — reação de impacto:** [Hit Stomach, Quaternius](https://kinemiq.app/animations/hit-stomach/) CC0 1.0, 0,6667 s/21 frames. Reutiliza o donor original que já reage ao leopardo (`src/kinemiq-resident-summon-hits.mjs`, SHA-256 GLB `0ea8071c7da6a7804b8d60a107d93fd1b456a5dc2149810e314aeaebbb982f08`) em Carter e alvos humanos. Não é o asset Premium `b:620`. Nenhum arquivo de animação novo.

## A’MAX — estocada KayKit (26/12/2026)
- **Kay Lousberg / KayKit**, [Character Animations](https://kaylousberg.com/game-assets/character-animations), CC0 1.0. KinemIQ preview `melee_1h_attack_stab`; original do autor em [KayKit Character Pack Adventures / Knight](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/tree/672074b73ba276876a19e8816ecdc5241817ab47), clipe `1H_Melee_Attack_Stab`. Somente as rotações retargetadas; nenhum modelo/material do Knight distribuído.

## Sadie Kane — private approved visual preview (26 December)

- Native Ara 0.28 / MakeHuman CC0 character assets from https://ara3dgen.com/docs/characters/; license captured in `assets/models/sadie/ARA-LICENSE.txt`. Embedded CMU motion data acknowledged there; not for direct resale.
- Exact owner-approved `sadie-kane-compact.glb` (5,543,560 bytes, SHA256 recorded in manifest). Distinct 69-joint Sadie humanoid, 34 morphs, 32,720 source triangles, 20,928 compacted vertices. Native source/config retained locally. This is a private preview, not public release approval.
- The native jacket is a provisional approximation of previously approved jacket A, whose exact downloaded model is still pending; no substitution claimed final. Carter assets, proportions, accessories and spells remain out of Sadie's rig. Kite transformation and white staff are separately pending approval/integration.

### Approved natural standing poses (2026-12-26)
- **A — Idle Neutral:** The 100STYLE Dataset, Ian Mason, Sebastian Starke and Taku Komura (2022), original [Neutral_ID BVH dataset](https://www.ianxmason.com/100style/), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retrieved as [KinemIQ's public neutral_id GLB](https://kinemiq.app/animations/idle-neutral/) and retargeted from its 6.2 s motion to the existing Ara and Sadie rigs.
- **B — Idle Relaxed:** Quaternius, [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), original Idle_Loop, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Retrieved as [KinemIQ's public idle_loop GLB](https://kinemiq.app/animations/idle-relaxed/), 2.5 s. In Brooklyn this is the more alert stance, not the common idle.
- Game-only derivatives are the independent Carter motion packs plus Sadie native bind-retargeted and NPC world-relative joint banks. Only original motion is used; no source models/textures enter the game. A retains CC BY 4.0 and attribution, B remains CC0. Existing animation licenses are unchanged. C/Ready To Relax was rejected and is not included. Original standing, seated, walking, stairs, casts, weapon-specific grips and injury poses remain available.
