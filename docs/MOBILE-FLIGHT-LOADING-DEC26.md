# Mobile — carregamento de Falcão e Freak (26/12/2026)

Mudança estritamente técnica: nenhum modelo, rig, geometria, textura, animação, direção de arte, poses, física, câmera ou regra de voo é substituído. Os mesmos arquivos aprovados e o mesmo runtime atendem desktop e mobile; pesquisa/novas referências visuais não se aplicam a esta correção de carregamento.

## Diagnóstico

- Falcão padrão: `carter-peregrine-pigeon-fullbody.glb` (2.811.728 bytes, 30.536 triângulos, quatro texturas 1024²) e `carter-peregrine-dudecon-fullbody.json` (~252 KiB). Antes, a transferência dos movimentos só começava após transferência e decodificação do GLB; a primeira transformação iniciava tudo a frio. O temporizador de 16 s podia interromper conexão móvel lenta.
- Freak padrão: `freak-native-fullbody-pigeon-smilodon.glb` (11.311.836 bytes, 180.504 triângulos, três texturas 2048², 1024² e 1536²; onze clipes). A primeira aproximação ao telhado ou tentativa de embarque iniciava o download inteiro. O custo de decodificação e primeira apresentação continua existindo.
- Os binários são os mesmos, confirmados por SHA-256: falcão `93cbaef31d381fe2b073ce853981a9919d646f98e15ef1f0ea901ddbdd64ec00`, movimentos `e15546c310c4417b915fa1dfa1056f01c3021b835d529b5080ea5b73fab4c28e`, Freak `a7a2ad7a14f26bf50eb33406c0a1369977110cdf85f68ecd50bb1ee60dc89bfa`.

## Intervenção

- Preload somente de bytes original/inalterados após entrada inicial, em sequência (Falcão, depois Freak). A API `prefetchAssets()` é silenciosa, não altera pose, controles, cena, texturas nem invoca WebGL. O carregamento interativo reutiliza o buffer/promise e libera a referência assim que decodifica. Falhas de preload permitem nova tentativa; sem requisições duplicadas para a mesma peça.
- Transferência simultânea do GLB e pequeno JSON do falcão; duas decodificações opcionais de flight GLB são serializadas em uma fila. Nada é decodificado por preload; uploads de GPU continuam no momento em que a criatura real é desenhada. Limite de fetch ampliado para 60 s (falcon) e 90 s (Freak), sem bloquear movimento humano.
- Freak preserva gate de rig e clipes, e não troca pelo modelo alternativo quando o carregamento ainda não foi concluído. O modo legado opt-in (`freakNative=0`) não sofre alterações.
- Diagnostics: `falconSpell.loadingStatus()` e `freakBot.nativeStatus().transfer` registram pedidos, bytes, tempo de transferência e reutilização; nenhuma telemetria remota nova.
- A redução adicional do arquivo de 11 MB pode ser estudada separadamente com compressão lossless (p.ex. Meshopt com quantização desativada), comparação de dados decodificados e testes WebKit; não troca de modelo/rig sem aprovação.

## QA

`node scripts/test-flight-asset-buffer.mjs`: deduplicação, tentativa após erro, abort/dispose, liberação de bytes e fila de decodificação. `node scripts/test-freak-native-view.mjs`: gate de rig, onze clipes, fases, takeoff e glide reais, disposição.

### Comparativo real do runtime (Chromium, iPhone 13 paisagem emulado)

Mesma entrada do jogo e mesmos GLBs; HTTP cache desabilitado, rede simulada de 8 Mbps e 120 ms de latência. O baseline é o commit público `1bc89b0`; a variante nova fez o preload de bytes antes de acionar a preparação real. Tempos da preparação até o rig pronto (não incluem duração da transformação/decolagem ou o primeiro desenho WebGL).

| Criatura | Frio anterior | Novo, após preload | Espera removida |
|---|---:|---:|---:|
| Falcão | 3,42 s | 0,043 s | 98,7% |
| Freak | 11,94 s | 0,447 s | 96,3% |

O preload consumiu 3,21 s e 11,54 s de rede em sequência. Nenhum modelo ficou pronto/decodificado antes da solicitação real; os três arquivos foram solicitados exatamente uma vez e suas referências de buffer ficaram zeradas após consumo. Falcão transformou-se e usou `dudecon · Flapping`; Freak exibiu o modelo original, selecionado e visível, onze clipes originais e ação EMBARCAR liberada. Zero erros JavaScript nos dois testes. É uma medição reproduzível do ambiente emulado, não teste físico do Safari no iPhone.
