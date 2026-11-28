# Freak — NPC companheiro e barco de papiro

**Projeto:** CASABROOKLIN  
**Data:** 28/11/2026  
**Status:** integrado no código; QA real de navegador pendente  
**Escopo:** construir Freak como bot e a embarcação separada. Voo e reboque não fazem parte desta fase.

## 1. Base narrativa

### Canônico textual
- Freak é um grifo egípcio com corpo de leão e cabeça de falcão.
- Sua aparência é ferrugem/vermelha e dourada, com asas posicionadas no dorso e descritas como incomuns, não como as asas laterais convencionais dos grifos medievais.
- Em *A Sombra da Serpente*, Freak transporta o grupo rebocando uma embarcação de papiro.
- A criatura e a embarcação são entidades distintas: Freak voa e puxa o barco.

### Interpretação de produção
- O tamanho exato da criatura e da canoa no jogo.
- O poleiro no patamar superior da escada helicoidal da Brooklyn House.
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
1. https://vinish-models.pages.dev/wildlife/lion.glb
2. https://models.vinish.dev/wildlife/lion.glb

A malha de cabeça do leão é ocultada, preservando o objeto/pivô Head para as animações. No pivô é montada uma cabeça original de falcão com bico curvo, olhos laterais, crista e penas de transição. A pelagem recebe tons ferrugem, e as asas dorsais ficam recolhidas sobre o dorso em repouso. Os clipes nativos Idle/Walk são usados quando o arquivo os fornece; Run fica disponível no catálogo, mas não é chamado pela IA desta fase.

**Limitação de proveniência:** o GLB permanece no CDN do autor e não está versionado localmente. O ambiente de trabalho não conseguiu resolver DNS do host do fornecedor para baixar o binário nesta sessão. A página original confirma os dados técnicos, mas o carregamento efetivo, CORS, hierarquia interna e compatibilidade visual devem ser validados no navegador.

## 3. IA e interação

- Spawn no patamar superior já existente da escada helicoidal, sem criar uma zona de jogo nova.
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

## 6. QA pendente

1. Confirmar carregamento do GLB e CORS no GitHub Pages.
2. Verificar a malha real no navegador: proporção da cabeça, junção com a juba, orientação e tamanho das asas, recoloração e escala de Freak em relação a Carter.
3. Confirmar que os clipes Idle e Walk estão presentes e que a mudança de estado não desliza nem deforma o corpo.
4. Testar a posição do NPC e o acompanhamento no patamar da escada, verificando colisões e limites.
5. Conferir a canoa, a água, o cabo de amarração e a distância em relação ao barco de chegada.
6. Repetir em desktop e celular paisagem, medir desempenho e testar os prompts E/INTERAGIR e mobile.
7. Não marcar nenhum dos dois como visualmente aprovado antes da inspeção real.

## 7. Fora do escopo atual

Montar Freak diretamente, embarcar Carter ou passageiros, ligar os cabos entre grifo e barco, rebocar, decolar, controlar altura/direção, planar, pousar ou construir qualquer HUD de voo. Esses sistemas serão estruturados numa fase posterior.
