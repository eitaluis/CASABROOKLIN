# iPhone: memória de malha animada
Após a ordenação anterior, o último marcador físico mudou de quadro 43 para antes do quadro 20. Isso não isola uma causa no aparelho. A revisão encontrou vários primitivos do Carter compartilhando toda a tabela de vértices e 34 morph targets, apesar de alguns usarem apenas dezenas de vértices. O WebGL do Three.js cria uma textura de morph por geometria dimensionada pela tabela inteira, inclusive nesses acessórios.

No iOS, depois do figurino aplicado e antes da primeira submissão, cada primitivo visível passa a conter apenas os vértices referenciados por seus próprios índices. Mantidos os triângulos/ordem, pesos e ossos, dados normalizados, morphs/expressões, materiais, UV, volumes, grupos e malhas compartilhadas. Não são descartados graus de detalhe, expressões ou fontes aprovadas. Geometrias não suportadas permanecem intactas; nenhuma geometria compartilhada é descartada à força. O desktop não usa esta redução, e a resolução fixa iOS segue em 0,5×.

As métricas do teste representam o limite inferior bruto da memória de morphs no WebGL, não o consumo total de memória do Safari. Navegador emulado não valida o iPhone físico.
