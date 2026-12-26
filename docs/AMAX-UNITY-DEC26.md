# A’MAX — avaliação visual e integração, 26/12/2026

Prévia local, sem publicação. Base: release combinado mobile/HUD e esquiva com pulo duplo.

## Assets reais
Unity Labs Paris, Thomas Iché, 2016, CC0, catálogo oficial: https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks. FireBall02 e FireBall03 (64 células cada) e Explosion02 (25 células com alfa), convertidos para WebP. Total 452.452 bytes; carregamento sob demanda no primeiro feitiço, não no boot. Não são modelos de fogo procedurais em substituição aos assets: as principais imagens em movimento são os flipbooks originais; brasas, luz e hieróglifo de fogo complementam a composição. As fontes específicas, licenças e hashes estão em assets/manifest.json.

## Comportamento
- Conjuração acompanha a ponta do cajado equipado de Carter; rival usa seu ponto de conjuração.
- Projétil percorre o ponto fixado no lançamento. Cada conjurador tem efeito independente.
- Atingir corpo ou superfície sólida dispara a explosão dos flipbooks no contato; mantém reação, áudio e queima reais existentes.
- N’dah/círculo recebe apenas brilho de bloqueio. A esquiva faz passar o projétil; nenhum flash de contato ou queima é inventado.
- Texturas e partículas são reutilizadas; redução de partículas touch; GPU inativa pode ser liberada após 10s fora da sala de treino.
- Sem alteração nos danos, alcance, câmera, controles ou física de esquiva.

## Verificações
- Oito scripts focados em A’MAX, áudio, movimento, staff, duelo e esqueletos passaram.
- WebGL Chromium: carregamento e quadros de conjuração, projétil, impacto e bloqueio renderizados sem erros.
- WebKit emulado iPhone 13: duelo ativo, disparo real do NPC, salto duplo no botão de toque, evento de esquiva sem dano e sem erros.
- WebKit emulado na versão combinada: os três atlas carregaram no primeiro cast; estados charge → flight → explosion confirmados pelo evento real de contato, empurrão de 0,64 m e queima; efeito encerrou; nenhum erro ou warning. Também confirmado em framebuffer Chromium: conjuração de Walt, projétil e explosão no corpo de Carter com reação; segundo teste com cajado equipado confirmou pose exata, brasas concentradas na ponta, lançamento sincronizado e esquiva de Walt sem contato. Nenhum erro de página. Teste em iPhone físico ainda não realizado.

### Refinamento aprovado visualmente pelo Luís (ainda não publicado)
- Referência de formato Shooting Fireball (ParticleFX Studio); arquivos de redistribuição não confirmada não foram incorporados. Mantido Unity CC0 com núcleo quente e cauda mais longa.
- Luz quente acompanha cajado/mão, projétil, superfície de bloqueio e impacto confirmado. Maior alcance e intensidade; luz ativa priorizada no limite iOS existente, sem aumentar o máximo de luzes.
- Bloqueio pessoal: contato na superfície geométrica de N'dah, fogo achatado na tangente, partículas que se dispersam para os lados e ondulação MIT adaptada de gennai; sem queima/empurrão do ator. Círculo: mesmo efeito sobre o limite real.
- Câmera do duelo próxima (preserva enquadramento de dois personagens e as alturas do salto); impulso/render-only, feedback diferente para lançamento, bloqueio, acerto e dano recebido. Flash branco leve e único; respeita reduced-motion. Nenhuma alteração na câmera de exploração.
- Desktop Chromium: conjuração com luz móvel, voo em direção ao escudo, bloqueio físico sem queima e impacto direto comprovados. O ponto do escudo fica à frente de Carter; luz e onda ficam no contato, não no corpo. Testes de enquadramento de retrato/paisagem e saída sem desvio da câmera passaram. WebKit emulado iPhone 13 paisagem: os três atlas carregaram, luz dinâmica e reação de escudo/impacto rodaram, sem erros ou avisos. Limite iOS de seis luzes pontuais e duas spots testado com a luz ativa do feitiço priorizada.

### Integração do segundo pulo
- Asset CC0 Jog into a Flip instalado na mesma versão; salto normal, impulso acrobático original, terceiro toque bloqueado e aterrissagem confirmados em Chromium desktop e mobile emulado. 
- Duelo real combinado no Chromium: fogo de Walt lançado, Carter executou primeiro pulo normal e o segundo acrobático, projétil passou abaixo, evento miss/evaded, nenhum dano, duelo permanece ativo, sem erros. Quinze scripts de regressão focados passaram.
- Duelo combinado no WebKit (iPhone 13 paisagem emulado): segundo toque reproduziu o clipe acrobático, esfera passou abaixo, miss/evaded, sem push/dano e duelo ativo. Zero erros e warnings; ainda não é teste físico.
