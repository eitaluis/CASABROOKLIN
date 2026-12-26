# Candidato à atualização do duelo — 26/12/2026

- A’MAX: flipbooks CC0 Unity Labs, brasas, iluminação localizada sobre chão, atacante e alvo; contato distinto em escudo (onda sobre a superfície), acerto e esquiva. Impacto humano: Hit Stomach CC0, com dobra do abdômen; somente acerto real.
- Salto: KinemIQ/Quaternius CC0 take-off normal seguido de Jog into a Flip, com segundo impulso físico para escapar de projéteis.
- HUD mobile: Atacar central; Saltar no botão auxiliar menor; quatro magias configuradas no grimório. Cajado equipado: Atacar executa HA-WI; item contextual separado invoca leopardo (cajado) ou guardião (cera). Sem cajado, ataque corporal/khopesh mantém as regras existentes. Os quatro feitiços selecionados não se duplicam.
- HA-WI: um combo original de quatro swings; um único pulso maior da OpenVFX por swing, 4 de energia/6 de vida por impacto, rastro Vinish junto ao cajado, só acerta quando a trajetória alcança o alvo. Recoloração/quadros recentralizados creditados. A onda anterior em múltiplas cristas foi rejeitada e removida do runtime.
- Câmera: restaurado enquadramento anterior preferido por Luis, com aproximação leve sem deslocar foco do adversário.
- NPCs: pés e sola de 20 residentes e Walt corrigidos; shabtis ancorados no piso. 21 modelos humanos passaram no teste de fixação do cajado e ponta real; lógica compartilhada aplica salto normal/acrobático, esquiva e reações ao impacto. Roster existente preservado.
- QA: jogo real em WebKit emulado confirma HUD, quatro pulsos e quatro bloqueios reais; desktop confirmou salto duplo de Walt, Tariq e Zara e retorno ao piso, sem dano ao esquivar. A versão física do iPhone ainda precisa de teste pelo usuário. Não confundir emulação com dispositivo real.

Publicação: aguardar avaliação e aprovação de Luis.

Regressão abrangente: executadas 119 rotinas automatizadas. 112 aprovadas (incluindo dois testes de shabti rerodados com argumento de caminho correto). Sete falhas já se reproduzem de forma idêntica no checkout anterior a HA-WI/paridade: bedroom-annex, boat-camera-control, carter-field-outfit, exterior-flight-altitude, house-route-map, khufu-marker-geometry e training-shabti-repair. Não são contadas como aprovadas e não foram ocultadas; pertencem a fluxos anteriores, não aos novos testes do duelo. Revisar em etapa específica.

QA adicional do candidato combinado (WebKit iPhone 13 emulado): Walt equipou o cajado real, conjurou A’MAX com pose aplicada e três dimensões de ponto de saída válidas, disparou quatro HA-WI numerados com origens distintas; duelo permaneceu ativo, zero erros de página. O teste separado de esquiva NPC confirmou primeiro e segundo impulso, A’MAX perdido por esquiva física e retorno ao piso. Nenhum teste foi executado no iPhone físico.
