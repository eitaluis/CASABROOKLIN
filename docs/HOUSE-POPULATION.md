# Moradores da Casa Brooklin · idades e rotinas

## Referência e limites
- [The Throne of Fire, Rick Riordan](https://rickriordan.com/book/the-throne-of-fire/): a Casa é um ponto de formação de jovens magos. O [excerto do capítulo 1](https://www.bookreporter.com/reviews/the-throne-of-fire-the-kane-chronicles-book-2/excerpt) apresenta os aprendizes e menciona os shabtis da biblioteca. Os moradores, seus figurinos específicos, poses e diálogos neste jogo são interpretação de produção.
- O [Walt no site do autor](https://rickriordan.com/character/walt-stone/) foi referência visual de postura jovem, não um rosto ou figurino para copiar.
- [Universal Base Characters, Quaternius](https://quaternius.com/packs/universalbasecharacters): CC0; formato glTF e rig humanoide; existem proporções adolescentes e adultas, não uma base infantil. O autor informa média de 13 mil triângulos. Não foi integrado: não substitui o elenco atual nem precisa ser baixado durante o jogo.

## Implementação
- Corpos infantis e adolescentes com proporções próprias de pernas, ombros, cabeça e rosto. Identidade, paleta, Carter, móveis, pergaminhos e shabtis existentes foram preservados.
- Mina segue os glifos no pergaminho; Samir e Maya se viram para conversar nos assentos; Tariq alterna prática e defesa com o shabti, e Yasmin circula e observa. O elenco ambiente fica separado da prova do Carter.
- Os NPCs continuam usando a geometria procedural instanciada já existente. Sem nova textura, GLB, luz, colisão ou chamada de renderização por personagem. Samir fica visível também no perfil touch. Visibilidade do ambiente, criação sob demanda e fontes originais são preservadas; não há nova entrada no manifesto.
- Revalidação local: `node scripts/validate-house-population.mjs /caminho/three.module.mjs` (mesma versão de Three.js especificada no import map). Mobile emulado não substitui experiência em um iPhone físico.


## Piloto de malhas importadas · Rocketbox
- Fontes: Microsoft Rocketbox (Microsoft Research / Rocketbox), commit `0943055db6ec570bcef9f2c8b41c9e5467c808f9`. Maya e Leo da Innerscene e os modelos Sketchfab não entraram.
- **Mina, Biblioteca:** [Female Child 02](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Female_Child_02), FBX original, nome da adaptação `mina.glb`; 1,22 m, 6.870 triângulos, 420.576 bytes.
- **Sami, Grande Salão:** [Male Child 01](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Children/Male_Child_01), FBX original, `child-02.glb`; 1,25 m, 6.660 triângulos, 407.164 bytes. Reaproveita um posto de caminhante de ambientação; não é Yasmin nem figura de combate.
- Ambas: skin humanoide Biped original com 80 juntas no GLB, dois materiais opacos, dois albedos JPEG 512 px, sem normal/especular nem clipes pesados armazenados. Encenação aplicada aos ossos existentes: Mina segue os sinais e usa o pergaminho existente; Sami caminha. Proporções originais preservadas, escalonamento uniforme para a unidade cênica, origem nos pés e frente +Z. [Licença MIT preservada](../licenses/microsoft-rocketbox-MIT.txt).
- Carrega apenas o personagem da sala aprovada quando ele está próximo, uma requisição de personagem por vez; erro mantém a representação anterior e não bloqueia a entrada. O Treino e a aula utilizam os sistemas anteriores e nunca solicitam esses dois arquivos. Os binários ficam em `assets/models/house-npcs/`.
- Reproduzir: fontes oficiais `<criança>/Export/<criança>.fbx` e os dois `<criança>/Textures/*_color.tga`; `blender -b -t 2 --python scripts/bake-rocketbox-npc.py -- /fontes /saída`. Incluir apenas os GLB finais, não os JPEG temporários.
- Validar orçamento, skin e roteamento: `node scripts/validate-imported-npcs.mjs /caminho/three.module.mjs`. A verificação usa as hierarquias reais dos GLBs com um loader de teste e não substitui a conferência visual do jogo em Safari/iPhone.
- **Adolescentes Ara:** a direção e as referências foram aprovadas, mas o piloto acima não inclui GLBs de adolescentes. Só registrar os assets quando exportados, otimizados e verificados no orçamento.

## Adolescentes Ara · piloto nas mesmas duas salas

Nour (Cool Kid) e Samir (Schoolboy) foram exportados com Ara 0.18.1, em GLB rigado e sem clips duplicados. O otimizador local remove acessórios e materiais internos não usados, remapeia a roupa, preserva os joints e reduz para 7.799/7.800 triângulos, aproximadamente 529/395 KB. Eles usam as poses de leitura e banco do sistema, não aumentam a população da sala de treinamento, e têm fallback. [Referência Ara](https://ara3dgen.com/docs/characters/) e [dados CC0](https://static.makehumancommunity.org/about/license.html).

## Piloto: prática ambiente com contato (11/12/2026)
- Mantém os shabtis e estudantes que já existiam na sala (dois pares no touch, três no desktop). A aula oficial de Carter e o treino de alvos continuam com a própria lógica e ocultam/pausam a prática ambiente. HA-DI e seus alvos não foram alterados.
- O estudante se aproxima, mantém a guarda entre avanços, acerta o torso ao alcance da ponta em três janelas, recua, e o shabti ambiente cai em fragmentos. Guardas, impactos e recuo usam um único relógio da dupla; sair da sala não avança nem reinicia um duelo. A próxima rodada recria o alvo só após intervalo com a área vazia.
- É interpretação jogável da formação dos aprendizes descrita no estudo da sala, não uma reprodução de uma luta específica do livro. O piloto reaproveita a malha instanciada, a madeira de treino, as cores e o lote geométrico existentes para os fragmentos, sem modelo, textura, luz, som, física ou chamadas de desenho adicionais.
- Teste isolado: `node scripts/validate-ambient-practice.mjs /caminho/three.module.mjs`. O teste cobre limite da ponta, contato, guarda, fragmentos, pausa e reset, inclusive sob a limitação de instâncias da versão touch. O teste de moradores original permanece aplicável. Revisão física e aprovação visual continuam independentes.
