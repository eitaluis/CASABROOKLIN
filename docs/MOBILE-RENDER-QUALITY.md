# Nitidez móvel
O modo toque começava em 0,8 pixels do canvas por pixel CSS. A tela em 844 × 390 tinha só 675 × 312 pixels renderizados. Agora começa em 1,0; sobe para 1,15 após folga sustentada entre quadros e desce gradualmente para 0,8 se ficar lento, sem trocar texturas, câmera, geometria, iluminação, física ou controles. O perfil excepcional de recuperação WebGL permanece em 0,65. Desktop é inalterado. Não ativa Retina integral, MSAA ou pós-processamento móvel. O ajuste não muda a direção de arte.

Cenas internas pesadas podem permanecer no perfil leve. Confirme `brooklynPerformance()` no aparelho para avaliar o custo. `node scripts/test-adaptive-resolution.mjs` verifica transições, tolerância a oscilações e ajustes do tamanho do canvas.

Na sala de treinamento, a resolução volta para 1,0 ao entrar, sem herdar a redução da doca. Pode cair se o atraso persistir; a volta para o modo equilibrado aceita quadros estáveis ao redor de 30 fps. A ponte não é submetida ao render apenas com a câmera dentro da sala opaca e a abertura fora do enquadramento; acima da sala, na soleira ou quando a abertura está visível, a ponte mantém a renderização normal.
