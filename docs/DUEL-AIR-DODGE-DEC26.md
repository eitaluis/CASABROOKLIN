# Esquiva aérea no duelo — A’MAX

Pedido: tornar o duplo salto útil para escapar de magia, sem imunidade automática. O projétil visual do A’MAX já tem ponto de destino fixado quando a animação libera a chama, mas a resolução antiga usava o alvo e a mira novamente no momento do impacto. Isso podia fazer Carter receber dano mesmo quando o efeito passou por baixo dele.

A resolução de duelo jogável agora fixa o ponto de mira no instante de liberação (mesmo momento que o disparo do cajado). Colisão usa os pés e o volume corporal do alvo com raio do projétil. Altura e desvio lateral podem evitar o contato real. Se pular cedo, o atacante ainda pode apontar para a posição elevada antes do disparo; um salto não concede invulnerabilidade. O círculo mágico ativo continua absorvendo o projétil na sua borda, e a proteção frontal continua funcionando; HA-DI mantém a marca de área e o alcance vertical existentes. Sem alteração de animações, modelos, VFX ou HUD.

O tempo de voo é ajustado pela distância, de 0,48 a 0,70 s, limitado pela recuperação já existente, para que o jogador possa reagir ao disparo com a física atual do salto (impulsos 4,6 e 4,05 e gravidade 9,3). Lançamento visual e resolução compartilham ponto de destino e tempo do evento. A configuração é restrita ao duelo jogável; simulações de outras entidades não mudam.

## Verificação
- Testes unitários: alvo parado, salto baixo ainda atingido, duplo salto depois da liberação realmente evita o impacto usando os impulsos físicos existentes, salto antecipado ainda pode ser atingido, círculo recebe carga, HA-DI mantém marca, duelo permanece ativo. Outros testes de duelo aéreo, NPC tático, mobile, KO, esqueletos e guardião de cera passaram.
- Revisão mobile em navegador em andamento; não publicar antes de QA e autorização do usuário.
- WebKit com perfil emulado de iPhone 13 paisagem, runtime real via espelho local: teste controlado iniciou o duelo, avançou o relógio de ambos escudos, manteve o NPC automático desativado só no harness e disparou A’MAX pelo mesmo resolvedor. Botão de salto real foi tocado duas vezes. Altura: 0,762 m no primeiro salto, 1,582 m no segundo, 1,520 m quando o projétil errou. Evento `miss: evaded`, sem `push`, duelo ainda ativo; sem erros de página/avisos. O teste de saúde formal unitário confirma HP 100 ao esquivar, 76 ao receber o ataque. Validação física do iPhone pendente.
