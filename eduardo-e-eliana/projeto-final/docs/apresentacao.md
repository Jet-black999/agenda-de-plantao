# Roteiro da apresentação: Agenda de plantão

17/12/2026 · Eduardo e Eliana

A apresentação tem 4 minutos e mais 1 de perguntas, feita direto no navegador e no terminal, sem slides. Ela segue os 5 itens pedidos pelo coordenador no `feedback-laboratorio.md`. Cada parte tem a estrutura em tópicos, uma fala curta de exemplo e observações. Quem fala em cada parte é uma sugestão: troquem à vontade.

## Antes da aula

| Tempo | Parte | Quem fala |
| --- | --- | --- |
| 0:00–0:30 | 1. Problema e funcionalidade | Eliana |
| 0:30–1:45 | 2. Demonstração | Eduardo |
| 1:45–2:15 | 3. Testes ao vivo | Eduardo |
| 2:15–3:30 | 4. Discordância com o agente (M1) | Eliana |
| 3:30–4:00 | 5. O que faríamos diferente | Eduardo |

- [ ] Rodar `npm run db:seed` na pasta `projeto-final`, para começar com o banco limpo. O seed apaga escalas e pedidos de teste.
- [ ] Subir a aplicação com `npm run dev` e abrir http://localhost:3000/login.
- [ ] Deixar abas abertas, nesta ordem: o protótipo (`prototipo/Main.dc.html`), a aplicação no login e o terminal na pasta `projeto-final`.
- [ ] Aumentar o zoom do navegador e a fonte do terminal, para a turma enxergar.
- [ ] Ensaiar uma vez com cronômetro. A demonstração é a parte que mais estoura o tempo.
- [ ] Combinar quem passa a palavra para quem, e em que frase.

## 1. Problema e funcionalidade (0:00–0:30)

**Mostrar:** a aba do protótipo, `prototipo/Main.dc.html`.

- Uma unidade de plantão funciona 24 horas: manhã, tarde e noite, com 3 pessoas em cada turno, todos os dias.
- Montar essa escala à mão é lento, e é fácil errar: alguém fica sem descanso, ou trabalha numa folga aprovada.
- A Agenda de plantão gera a escala do mês respeitando as regras de descanso, a folga semanal e as folgas aprovadas.
- Três perfis: administrador, gestor da unidade e funcionário.

**Fala:**

> "Uma unidade de plantão precisa de 3 pessoas em cada turno, manhã, tarde e noite, todos os dias do mês. Hoje essa escala é feita à mão, e é fácil deixar alguém sem descanso. A nossa aplicação gera a escala do mês sozinha, respeitando o descanso, a folga semanal e as folgas que o gestor aprovou. Este é o protótipo que desenhamos antes de escrever o código."

**Observação:** fiquem só 30 segundos no protótipo. Ele serve para mostrar que o desenho veio antes do código, e a demonstração de verdade vem logo depois.

## 2. Demonstração rápida (0:30–1:45)

**Mostrar:** a aplicação em http://localhost:3000, aberta em 3 janelas, uma por perfil. A senha de todos é `plantao123`.

| Janela | Abrir | Perfil | Entrar como | Deixar em |
| --- | --- | --- | --- | --- |
| 1 | Chrome normal | Gestora da Unidade Centro | `marina.rocha` | Escala de janeiro de 2027 (`/escala?mes=2027-01`), **sem gerar** |
| 2 | Chrome anônimo (Ctrl+Shift+N) | Funcionária da Unidade Centro | `ana.souza` | Folgas, com um pedido *Pendente* no dia de janeiro combinado no ensaio |
| 3 | Firefox ou outro perfil do Chrome | Administrador | `admin` | Escala, já na Unidade Norte |

Cada perfil precisa de uma janela de navegador separada: as abas de uma mesma janela compartilham o login, e entrar com outro usuário numa aba derruba o login das outras. Façam o login depois do `npm run db:seed`, porque o seed recria os usuários.

1. Entrar como `marina.rocha`, gestora da Unidade Centro, que tem 12 funcionários.
2. Em **Escala**, clicar em **Gerar a escala de** *(mês)*. A grade aparece completa, sem vaga livre.
3. Clicar num dia da grade: os 3 turnos, cada um com 3 nomes.
4. Se sobrar tempo, abrir **Meus dados**: cada pessoa vê o próprio CPF, e o funcionário vê só o nome dos colegas.

**Fala:**

> "Aqui eu entro como a gestora da Unidade Centro, que tem 12 funcionários. Clico em gerar a escala do mês e todos os dias aparecem preenchidos, 3 pessoas por turno. Se eu abro um dia, vejo os três turnos e quem está em cada um. Antes de salvar, a aplicação confere de novo as regras de descanso. Se alguma falhar, nada é gravado."

**Observações:**

- Escolham um mês que ainda não tem escala. Depois do `npm run db:seed` nenhum mês tem, então o botão mostra **Gerar**, e não **Gerar de novo**.
- Se der tempo, mostrem a **Unidade Norte** como administrador (`admin`). Ela não tem funcionários, e as vagas saem livres com o motivo "funcionários insuficientes na unidade". Isso mostra que a aplicação explica o que não conseguiu cobrir.
- Evitem abrir o cadastro de um funcionário como administrador: ele cai no achado conhecido m1 ("Cadastro não encontrado").

## 3. Testes ao vivo (1:45–2:15)

**Mostrar:** o terminal na pasta `projeto-final`, com o comando `npm test` já digitado.

- Rodar `npm test`. O resultado esperado é **332 testes passando, em 25 arquivos, em cerca de 8 segundos**.
- Os testes de domínio cobrem meses de 28, 30 e 31 dias, com 11, 12 e 15 funcionários, com e sem folgas aprovadas.
- Os testes de integração usam um banco SQLite temporário, criado a cada teste.

**Fala:**

> "Agora os testes, ao vivo. São 332 testes. Eles conferem as regras da spec em meses de 28, 30 e 31 dias, com equipes de 11, 12 e 15 pessoas. Sempre que deu, escrevemos o teste antes do código e vimos ele falhar."

**Observações:**

- Deixem o comando digitado antes. Enquanto ele roda, dá para falar a frase acima.
- Se perguntarem: `npm run lint` também termina sem nenhum aviso.
- A saída literal está colada no `docs/revisao.md`, na seção da tarefa 21.

## 4. A decisão em que discordamos do agente: o rodízio da folga, achado M1 (2:15–3:30)

**Mostrar:** o `docs/revisao.md` aberto no índice, com o link "Correção do M1". Se quiserem mostrar o código, abram `src/dominio/rodizio.js`.

1. **O que o agente afirmou.** No design (decisão D4), o agente escreveu que a folga semanal rotativa "sai sozinha" da ordem de escolha do gerador. Por isso, o gerador nunca conferiu a RN5, a regra que impede a folga de cair sempre no mesmo dia da semana.
2. **O que a revisão achou.** A revisão final independente, um agente que não escreveu o código, simulou 3.000 meses sorteados. Em 6 deles, todos com 11 funcionários e folgas aprovadas, alguém ficou com todas as folgas semanais na segunda-feira. Exemplo: setembro de 2026, funcionário 5, folgas em 14/09, 21/09 e 28/09.
3. **O que o agente ofereceu.** Dois caminhos: corrigir o gerador ou restringir a RN5 na spec aos meses sem folgas aprovadas, ou seja, afrouxar a regra.
4. **O que a dupla decidiu.** Não afrouxar a regra. Primeiro, um teste com o caso de setembro, que falhou (`expected [ 5 ] to deeply equal []`). Depois, a correção: no fim da geração, quem ficou fora do rodízio troca um dia com um colega, e ninguém muda de total de plantões. Resultado: de 6 casos para 0.
5. **O desfecho.** Testando mais, apareceu o achado M3: com menos de 11 funcionários disponíveis, o rodízio é impossível. A dupla decidiu que cobrir os turnos vem antes, e a RN5 ganhou essa exceção na spec.

**Fala:**

> "A decisão em que discordamos do agente foi o rodízio da folga semanal. O agente escreveu no design que o rodízio sairia sozinho da ordem de escolha, e por isso o gerador nunca conferia essa regra. Na revisão final, um agente independente simulou 3.000 meses e achou 6 em que uma pessoa folgava sempre na segunda-feira. O agente ofereceu dois caminhos: corrigir o gerador ou afrouxar a regra na spec. A gente não aceitou afrouxar a regra. Escrevemos primeiro um teste com o caso real, vimos ele falhar e só então corrigimos: de 6 casos para zero. Depois descobrimos que, com menos de 11 pessoas, o rodízio é impossível. Aí decidimos que cobrir os turnos vem primeiro, e escrevemos isso na spec."

**Observações:**

- Este é o centro da apresentação. Se o tempo apertar, cortem a demonstração, não esta parte.
- A discordância é com o caminho de afrouxar a regra, e com a afirmação do design de que o rodízio "sai sozinho". No M3, a dupla concordou com a recomendação do agente: não apresentem o M3 como discordância.

## 5. O que faríamos diferente (3:30–4:00)

**Mostrar:** nada novo. Pode ficar na tela do `revisao.md` ou voltar para a escala gerada.

- **Testar a regra, e não confiar num efeito do algoritmo.** O rodízio dependia de um comportamento que "sai sozinho", sem teste. O teste do critério 1.5 era a tarefa 5, que ficou sem dono até o fim.
- **Simular desde o começo.** Quem achou o M1 foi a simulação de 3.000 meses, e não um caso de exemplo. Ela poderia ter entrado na tarefa 3, a do gerador.
- **Regras configuráveis por tipo de unidade.** Hoje os 3 turnos de 8 horas, as 3 pessoas por turno, o teto de 6 dias e o mínimo de 11 funcionários estão fixos no código, em vários arquivos. Com as regras configuráveis, a aplicação serviria para um hospital com plantões de 12 horas (regime 12x36) ou para outras jornadas.
- **Um chatbot para o gestor.** Para quem tem pouco letramento digital, um assistente de IA em que o gestor escreve, por exemplo, "aprova a folga do Bruno" ou "quem trabalha na noite de sexta?". Ele usaria *tool calling*: o modelo chama as mesmas funções da aplicação, com as mesmas permissões, e não acessa o banco diretamente.

**Fala:**

> "Se fizéssemos de novo, testaríamos cada regra da spec, mesmo quando o algoritmo parece cumprir sozinho, e rodaríamos a simulação desde a primeira versão do gerador. Também deixaríamos as regras da escala configuráveis: hoje os 3 turnos de 8 horas estão fixos no código, e com regras configuráveis a mesma aplicação serviria para um hospital com plantões de 12 horas. E, pensando em acessibilidade, faríamos um chatbot para o gestor que tem pouca familiaridade com sistemas: ele pede em texto, e a IA usa tool calling para chamar as funções da aplicação, respeitando as mesmas permissões."

**Outras lições, se sobrar tempo ou se perguntarem:**

- Conferir na fase da spec se cada regra é possível de cumprir. O M3 era uma conta: com menos de 11 pessoas, o rodízio não fecha.
- Fazer os testes do domínio antes das telas. As tarefas 4 e 5 vieram depois das telas.
- Usar a revisão independente a cada tarefa, e não só no fim.

## Perguntas prováveis (1 minuto)

| Pergunta | Resposta curta |
| --- | --- |
| Por que não usaram um solver de restrições? | Seria bem mais difícil de entender e de testar. O gerador guloso, com duas tentativas (decisão D6), cobre os turnos nos casos simulados. A alternativa está descartada no design. |
| E se a unidade tiver menos de 11 funcionários? | A escala sai com vagas livres, e cada uma mostra o motivo, "funcionários insuficientes na unidade". O rodízio da folga não é exigido nesse caso. |
| Como vocês controlaram o que o agente fez? | Cada sugestão do agente foi registrada no `docs/revisao.md` como aceita, corrigida ou rejeitada, com o motivo. |
| O funcionário vê o CPF dos colegas? | Não. Ele vê só os nomes. O CPF aparece para a própria pessoa, para o gestor da unidade e para o administrador. |
| O que acontece quando o gestor aprova uma folga com a escala já gerada? | Só aquele dia muda. A pessoa sai do turno e outra disponível entra. Sem ninguém disponível, a vaga fica livre com o motivo "funcionários de folga". |
| Ficou algo sem corrigir? | Quatro achados menores, de m1 a m4, registrados no `revisao.md`. Decidimos não mexer no código perto da apresentação. |

## Observações gerais

- **Plano B:** se a aplicação não subir na hora, mostrem a imagem `docs/imagens/tela-admin.png` do README e sigam para os testes.
- **Números para ter de cabeça:** 21 tarefas, 332 testes, 3 perfis, 3 turnos com 3 pessoas cada, e 3.000 meses simulados.
- **Não digam:** "o agente errou". Digam: "o agente fez uma suposição sem teste, e a revisão mostrou que ela não valia sempre". É mais justo, e é o que mostra o uso crítico do agente.
- A versão editável deste roteiro, para a dupla ajustar junto, é o documento compartilhado no Claude. Este arquivo é a cópia no repositório.
