# HA-WI: pulso mágico (onda única)
Após o teste do Sonic Wave, Luis rejeitou as múltiplas cristas e solicitou uma única onda maior.
- [Sword Wave](https://openvfx.ai/effects/slash/crescent-wave/) — OpenVFX Contributors, licença [Zlib](https://openvfx.ai/license.txt). Atlas original e JSON de proveniência foram preservados. Os 13 quadros de voo originais foram recentralizados e usados individualmente para representar uma única onda (sem repetição) sincronizada ao trajeto físico de cada golpe. O efeito anterior foi removido do runtime.
- [Sword Slash Arc](https://vinish.dev/free-vfx/sword-slashes-and-trails) — Vinish.dev, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), atlas original 1024, rastro curto junto ao cajado.
- [Hit Flash and Impact Ring](https://vinish.dev/free-vfx/hit-flashes-and-impacts) — Vinish.dev, CC BY 4.0, atlas original 512, anel retimado e tingido de azul, orientado à superfície quando bloqueado.

Créditos no menu. Eventos reais determinam colisão, esquiva e escudo; os efeitos não aplicam dano. As texturas são carregadas somente durante o duelo equipado e liberadas ao sair.

## Khopesh — rastro físico da lâmina
A mesma atlas original **Sword Slash Arc** (Vinish.dev, CC BY 4.0, fonte acima, SHA-256 documentado no manifest) também é usada na malha transitória do golpe de khopesh. As coordenadas do atlas são remapeadas sobre a trajetória efetivamente amostrada no pivô `Sword` da lâmina aprovada; interpolação visual, coloração e opacidade são adaptações desta apresentação. O ativo PNG não foi alterado. A khopesh não dispara a onda Sword Wave do HA-WI, nem há segunda colisão/dano.
