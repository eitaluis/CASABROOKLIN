# Moradores: inventário e piloto de expressão

Referência do levantamento: main `0a44ad50528ed89515309988894e12659992d660`. São 20 moradores humanos e 3 shabtis de prática ambiente no desktop, sem contar Carter, Freak ou os quatro shabtis próprios da aula. No touch, o perfil pré-existente omite Omar, Farid, Layla, Nabil e shabti C: 16 humanos e 2 alvos ambientes. As identidades e falas dos moradores são interpretação jogável, não afirmações sobre o elenco do livro.

| Sala-base | Modelos aprovados que já existem | Moradores ainda procedurais, com substituição visual pendente |
|---|---|---|
| Grande Salão | Samir (`samir.glb`, Ara Schoolboy), Sami (`child-02.glb`, Rocketbox Male Child 01) | Nadia, Amir, Maya, Leila, Ibrahim, Yasmin, Omar |
| Biblioteca | Mina (`mina.glb`, Rocketbox Female Child 02), Nour (`nour.glb`, Ara Cool Kid) | Hana, Salim, Amina, Rami |
| Treinamento | Nenhum modelo humano aprovado para esta sala | Tariq, Zara, Farid, Layla, Nabil |

O carregamento atual disponibiliza cada modelo só em sua sala/atividade prevista para respeitar o orçamento. Nour já circula, então nem todas as suas aparições usam automaticamente o GLB. Samir está no banco; Sami caminha; Mina estudava o pergaminho em ciclo. As rotas intersalas existentes são de Nour, Hana, Yasmin, Amir, Omar e Amina (as duas últimas não estão habilitadas no perfil touch). Os demais têm posto ou gesto local. Os 16 rostos ainda procedurais precisam de opções visuais, licenças e aprovação própria; não está autorizado reaproveitar a face de Mina/Sami/Nour/Samir como substituto desses personagens. Os shabtis são um conjunto técnico separado na sala; não entram no lote de rostos humanos.

## Mina: primeiro piloto sem arte nova

- Lê por linhas, olha brevemente quando Carter se aproxima, reage quando ele conversa e depois retoma do mesmo ponto; não cataloga falas genéricas ou alterações nas rotas dos demais.
- O pergaminho e os sinais continuam usando o lote instanciado existente. A ponta do dedo direito e o apoio esquerdo usam os ossos já presentes no Rocketbox, com alvos calculados no mesmo plano da folha. Ao falar Mina levanta só a mão direita; a esquerda continua sustentando a folha. A folha não vira um novo item de inventário.
- A reação roda por cima da atividade da sala e desativa ao sair. Não cria GLB, textura, chamada de rede, caminhos, áudio, luz ou dependência nova.
- Validação: `node --test scripts/validate-resident-expression.mjs`; `node scripts/validate-imported-npcs.mjs /caminho/three.module.mjs` usa os próprios rigs; o teste de população existente verifica o fallback, as interações e as rotas. Aprovação visual e teste físico não são presumidos.

## Próximas etapas para todo o elenco

1. Biblioteca: aplicar ciclo focado e marca física do lugar de leitura também a Nour, Hana e Salim; distinguir quem ensina, procura e pergunta. Amina e Rami não devem só sincronizar braços: o outro precisa reagir ou trocar o foco.
2. Grande Salão: ampliar Samir/Maya e Sami em atividades com início e fim (escutar, responder, levantar ou retomar uma tarefa); manter caminhos e assentos existentes. Dar objetivos curtos aos outros nomes antes de expandir a rota.
3. Treinamento: unir estados de preparação, observação e prática aos moradores já nomeados; a aula de Carter continua separada. Os detalhes do duelo ambiente ficam no patch próprio.
4. Em paralelo, apresentar os 16 rostos por sala/faixa etária numa prancha antes de trocar o visual. Fazer QA de um conjunto por vez, com orçamento por distância e a mesma identidade do morador em cada aparição.
