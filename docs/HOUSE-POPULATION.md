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
