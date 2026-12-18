# Revisão: o que foi aceito, corrigido ou rejeitado

> Registro pedido pela constituição (`.specify/memory/constitution.md`, P8),
> pelo `CLAUDE.md` ("Revisão do que o agente propõe") e pelo `docs/plano.md`
> ("Como usar este plano"): ao terminar cada tarefa, anotar o que foi aceito, corrigido ou
> rejeitado do que o agente de código propôs, e por quê.

## Índice

**Para a apresentação:**

- [Revisão final independente (tarefa 19)](#tarefa-19-revisão-final-independente-16122026): onde o achado M1 apareceu.
- [Correção do M1](#correção-do-achado-m1-rodízio-da-folga-semanal-com-folgas-aprovadas-16122026): a discordância com o agente. No design, o agente disse que o rodízio da folga saía sozinho. A dupla recusou afrouxar a regra na spec e pediu teste antes e correção.
- [Decisão sobre o M3](#decisão-sobre-o-achado-m3-cobrir-os-turnos-vem-antes-do-rodízio-16122026): com menos de 11 funcionários, cobrir os turnos vem antes do rodízio.
- [Conferência final (tarefa 21)](#tarefa-21-conferência-final-17122026): saída atual do `npm test`, com 332 testes.

**Resumo:**

- 21 tarefas feitas. As tarefas 0 e 1 vieram antes deste registro e não têm seção.
- Achados da revisão final:
  - M1: corrigido;
  - M2: coberto pelas tarefas 4 e 5;
  - M3: virou exceção na RN5;
  - m1 a m4: registrados e não corrigidos.

**Seções, na ordem em que foram escritas:**

| Seção | Assunto |
|---|---|
| [Tarefa 2](#tarefa-2-disponibilidade-junção-das-duas-versões-15122026) | Disponibilidade: junção das duas versões |
| [Tarefa 3](#tarefa-3-gerar-a-escala-completa-15122026) | Gerar a escala completa |
| [Tarefa 10](#tarefa-10-permissões-15122026) | Permissões |
| [Tarefa 11](#tarefa-11-banco-de-dados-15122026) | Banco de dados |
| [Tarefa 12](#tarefa-12-login-e-sessão-15122026) | Login e sessão |
| [Tarefa 13](#tarefa-13-gerar-a-escala-pela-tela-15122026) | Gerar a escala pela tela |
| [Tarefa 14](#tarefa-14-consultar-um-dia-16122026) | Consultar um dia |
| [Tarefa 17](#tarefa-17-meus-dados-16122026) | Meus dados |
| [Tarefa 6](#tarefa-6-vagas-livres-e-motivo-16122026) | Vagas livres e motivo |
| [Tarefa 8](#tarefa-8-antecedência-do-pedido-de-folga-16122026) | Antecedência do pedido de folga |
| [Tarefa 9](#tarefa-9-validar-cpf-16122026) | Validar CPF |
| [Tarefa 7](#tarefa-7-ajustar-um-dia-16122026) | Ajustar um dia |
| [Tarefa 15](#tarefa-15-admin-unidades-e-gestores-16122026) | Admin: unidades e gestores |
| [Tarefa 16](#tarefa-16-gestor-funcionários-e-folgas-16122026) | Gestor: funcionários e folgas |
| [Tarefa 18](#tarefa-18-pedido-de-folga-roteiro-da-tela-1815-escrito-antes-da-tela) | Pedido de folga: roteiro da tela, escrito antes da tela |
| [Tarefa 18](#tarefa-18-pedido-de-folga-16122026) | Pedido de folga |
| [Tarefa 19](#tarefa-19-revisão-final-independente-16122026) | Revisão final independente |
| [Fora do plano](#correção-do-achado-m1-rodízio-da-folga-semanal-com-folgas-aprovadas-16122026) | Correção do achado M1: rodízio da folga semanal com folgas aprovadas |
| [Tarefa 4](#tarefa-4-regras-de-descanso-em-meses-reais-16122026) | Regras de descanso em meses reais |
| [Tarefa 5](#tarefa-5-folga-semanal-rotativa-16122026) | Folga semanal rotativa |
| [Fora do plano](#decisão-sobre-o-achado-m3-cobrir-os-turnos-vem-antes-do-rodízio-16122026) | Decisão sobre o achado M3: cobrir os turnos vem antes do rodízio |
| [Tarefa 20](#tarefa-20-readme-16122026) | README |
| [Fora do plano](#documentação-design-e-plano-atualizados-16122026) | Documentação: design e plano atualizados |
| [Fora do plano](#feedback-da-aula-07-spec-com-os-termos-do-usuário-16122026) | Feedback da Aula 07: spec com os termos do usuário |
| [Fora do plano](#feedback-da-aula-07-constituição-com-5-princípios-16122026) | Feedback da Aula 07: constituição com 5 princípios |
| [Tarefa 21](#tarefa-21-conferência-final-17122026) | Conferência final |
| [Fora do plano](#produção-banco-no-turso-17122026) | Produção: banco no Turso |

## Tarefa 2. Disponibilidade: junção das duas versões (15/12/2026)

**Situação:** proposta, aguardando a revisão do Eduardo. Está na branch
`combina-disponibilidade` e não está no `master`.

**Contexto:** a dupla fez a tarefa 2 duas vezes, em paralelo, a partir do mesmo
commit (`67acc5b`):

- Eliana: `3ea0ab9` (10/12), guardado na branch local `backup/disponibilidade-eliana`;
- Eduardo: `d3a667c` (15/12), no `master`.

As duas versões passavam nos testes que o plano pede para a tarefa 2, mas
tinham formatos de dados e de funções diferentes. O agente comparou as duas, e
a Eliana decidiu juntá-las.

**Aceito da versão do Eduardo (mantido sem mudança):**

- `diasComPlantao` como fonte única para "já está escalado no dia" (1.4). Com
  uma lista só, não há como duas informações discordarem e deixar a mesma
  pessoa em dois turnos do mesmo dia.
- `diasSeguidosAntes` e `diasSeguidosDepois` exportadas e testadas. A primeira
  serve para o desempate da RN6 na geração (tarefa 3) e no ajuste (tarefa 7).
- Aceitar qualquer lista (`Iterable`), e não só um `Set`.
- Funcionário sem o campo `ativo` fica de fora da escala.
- Todos os testes do Eduardo.

**Aceito da versão da Eliana (trazido para a versão do Eduardo):**

- `somarDias` de volta em `datas.js`, exportada, com os 4 testes de virada de
  mês, de ano e de ano bissexto. O design geral põe as regras de data em
  `datas.js`, e a tarefa 8 (antecedência) vai precisar dela.
  `disponibilidade.js` usa essa função, em vez de ter uma cópia interna.
- Limite padrão de 6 dias seguidos (`TETO_DIAS_SEGUIDOS`, RN4). Na versão do
  Eduardo, esquecer o `limite` deixava todo mundo indisponível, e as vagas
  ficariam `LIVRE` com o motivo errado.

**Corrigido:**

- O teste de limite padrão da versão da Eliana conferia só o caso "04 a 09 não
  pega o dia 10", e esse caso passa mesmo sem limite padrão, porque aí ninguém
  fica disponível. Foi acrescentado o caso "05 a 09 pega o dia 10", que só
  passa se o padrão for 6.

**Rejeitado:**

- `escaladosNoDia` e `diasTrabalhados` como duas informações separadas (versão
  da Eliana), pelo risco de turno duplo descrito acima.
- O teste "conta dias seguidos do mês anterior" (versão da Eliana). Ele não
  entrou porque o formato da função mudou. O nome dele dava a entender o
  contrário da premissa do PRD ("o mês anterior não é considerado").

**Verificação:** o TDD foi seguido. Os 7 testes novos rodaram contra a versão
do Eduardo, e 6 falharam pelo motivo esperado (o "04 a 09" passou, e é por isso
que o caso "05 a 09" foi acrescentado). Com a implementação, os 30 testes
passam (eram 23), e `npm run lint` não acusa nada. Nenhum teste do Eduardo foi
apagado ou alterado.

## Tarefa 3. Gerar a escala completa (15/12/2026)

**Situação:** concluída na branch `tarefas-3-e-10`, a partir de
`combina-disponibilidade`. Ainda não está no `master`.

**Commits:** `52b1e86` (verificador de regras), `28deecb` (ordem da RN6) e
`be95717` (duas tentativas da D6, com a mensagem do plano).

**Aceito:**

- `tests/dominio/regras.js`: `violacoes(plantoes, contexto)`, que acusa
  RN1 (3 vagas por turno), RN2, RN3 e RN4 (limite de 6 por padrão), e
  `contarLivres`. Tem testes próprios, sobre uma escala montada à mão.
- `gerarEscala` reaproveita `estaDisponivel`, `diasSeguidosAntes` e
  `diasDoMes`, sem repetir lógica.
- `gerarTentativa` e `TENTATIVAS` exportadas. O plano pede um teste que compare
  a escala com "a tentativa B sozinha", e o design já diz que o algoritmo roda
  duas vezes. Não é uma regra nova.
- A ordem da RN6 nos dias 01 e 02 foi calculada à mão (11 funcionários): manhã
  de 01/01 = 1, 2, 3; manhã de 02/01 = 10, 11, 1.

**Corrigido / observado:**

- A vaga `LIVRE` sai com `motivo: null`. O motivo é da tarefa 6 do plano e não
  foi feito aqui.
- Uma sonda fora dos testes confirmou que os testes passam pelos dois caminhos
  da escolha entre as tentativas: sem folgas vale a A (0 vagas livres nas duas);
  com 2 folgas em 20/01, a A deixaria 4 vagas livres e a B nenhuma, então vale
  a B. Isso confere com o caso de borda da spec para 11 funcionários.

**Ambiente:** o terminal usava o Node 20.16, e o projeto exige 22.12 ou mais.
Com o Node 20, o Vitest quebra ao mostrar falhas (`Map.groupBy`). Os testes
foram rodados com o Node 24 pelo `fnm`. Nada foi mudado no projeto por causa
disso.

**Verificação:** 49 testes passando e `npm run lint` sem nada.

## Tarefa 10. Permissões (15/12/2026)

**Situação:** concluída na branch `tarefas-3-e-10`. Ainda não está no `master`.

**Commits:** `ca148cb` (escala), `b8a63ef` (cadastros), `a4b09bc` (folgas) e
`9d6f18f` (dados pessoais, com a mensagem do plano).

**Aceito:**

- `pode(usuario, acao, alvo)` em `src/lib/permissoes.js`, como função pura, com
  uma regra por linha da tabela de permissões do design. Ação fora da tabela é
  recusada.
- Nomes das ações, aprovados pela Eliana (os documentos não davam nomes):
  `CADASTRAR_UNIDADES_E_GESTORES`, `CADASTRAR_FUNCIONARIOS_E_FOLGAS`,
  `GERAR_ESCALA`, `DECIDIR_FOLGA`, `CONSULTAR_ESCALA`, `PEDIR_FOLGA`,
  `VER_DADOS_PESSOAIS` e `VER_PROPRIOS_DADOS`. `PEDIR_FOLGA` e `DECIDIR_FOLGA` já
  apareciam em `specs/004-pedir-folga/plan.md`.
- Dados de entrada: `usuario` = `{ id, perfil, unidadeId }`. `alvo` =
  `{ unidadeId }` nas ações sobre uma unidade, ou a pessoa (`{ id, perfil,
  unidadeId }`) em `VER_DADOS_PESSOAIS`. `PEDIR_FOLGA`,
  `CADASTRAR_UNIDADES_E_GESTORES` e `VER_PROPRIOS_DADOS` não usam alvo.

**Leitura da tabela de permissões (sem regra nova):**

- O administrador não cadastra funcionários nem folgas, e não pede nem decide
  folgas: a linha dele está vazia nessas ações.
- O gestor vê CPF, e-mail e telefone só de **funcionários** da própria unidade.
  Outro gestor, mesmo da mesma unidade, não entra.

**Corrigido:**

- A primeira versão buscava a regra com `REGRAS[acao]`. Isso também encontra
  nomes herdados de todo objeto JavaScript: `pode(admin, "constructor")`
  devolvia um valor verdadeiro, ou seja, uma ação que não existe era
  **permitida**. Um teste mostrou a falha (Red), e a correção usa
  `Object.hasOwn` e só aceita `true` como permissão.

**Verificação:** 69 testes passando (20 de permissões) e `npm run lint` sem nada.

## Tarefa 11. Banco de dados (15/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`, aguardando a
revisão da Eliana.

**Aceito:**

- **Prisma 7.10.1**, a última versão estável (a 8 ainda é RC), com o
  adaptador `@prisma/adapter-better-sqlite3`, que o Prisma 7 exige para o
  SQLite. A configuração fica em `prisma.config.mjs`. O banco padrão é
  `prisma/dev.db`, e `DATABASE_URL` troca o banco.
- **Gerador `prisma-client-js`**, que gera JavaScript em `src/generated/prisma`
  (fora do git; o `postinstall` roda `prisma generate`). O gerador novo,
  `prisma-client`, gera TypeScript, e o projeto é JavaScript.
- `src/lib/db.js`: `criarCliente(url)` e um cliente único (`db`) para a
  aplicação, guardado em `globalThis` em desenvolvimento.
- `prisma/schema.prisma` com o modelo do design, sem campo novo. Os valores
  fixos (perfil, origem, status, turno, motivo) viraram `enum`.
- **Restrições no banco:** CPF, e-mail e login únicos, inclusive entre
  desativados (5.2, D1). Apagar a escala apaga os plantões (1.6). A unidade com
  usuários ou escalas não pode ser apagada (RN15), como proteção extra além da
  tela da tarefa 15. `Folga` sem motivo (D-03) e sem restrição única em
  (usuário, data) (D-04 da História 4).
- **Uma escala por unidade e mês (decisão D7):** `@@unique([unidadeId, ano,
  mes])` em `Escala`. A regra não estava no design. O agente a propôs, porque
  pela RN8 gerar de novo substitui a escala anterior, e duas escalas do mesmo
  mês e unidade seriam sempre um defeito. O Eduardo aceitou, e a decisão foi
  registrada no `plano.md` (D7) e no modelo de dados do `design.md`.
- Seed em `prisma/dadosIniciais.js` (`semear(db)`, testável) e `prisma/seed.js`
  (`npm run db:seed`): 1 admin, 2 unidades, 1 gestor por unidade e 12
  funcionários na Unidade Centro. Apaga e regrava tudo numa transação, então
  rodar de novo não duplica nada. Senha de todos: `plantao123` (só para
  desenvolvimento). Nomes com Ana, Bruno e Carla (exemplos da spec) e os
  homônimos Ana Souza e Ana Lima (PRD).
- `bcryptjs` para o hash das senhas do seed. É o bcrypt do design escrito em
  JavaScript puro, sem compilação nativa. A tarefa 12 vai usar o mesmo pacote.
- Testes de integração em `tests/integracao/`: cada arquivo cria um banco
  SQLite temporário com as migrações aplicadas (`bancoDeTeste.js`), sem tocar
  no `dev.db`.

**Corrigido:**

- O `src/lib/db.js` importava o cliente por `@/generated/prisma`. O seed roda
  no Node puro, que não conhece o atalho `@/`, então o import passou a ser
  relativo.
- O lint acusava 10 avisos no código gerado pelo Prisma. A pasta
  `src/generated/` entrou nos ignorados do ESLint.

**Adiado para depois da tarefa 7 (decisão do Eduardo):** os CPFs do seed foram
gerados com os dígitos verificadores calculados por um script descartável,
conferido à mão com o CPF de exemplo 529.982.247-25. Depois da tarefa 7, quando
a tarefa 9 criar `cpfValido`, acrescentar ao `seed.test.js` um teste de que
todos os CPFs do seed são válidos.

**Instalação:** o npm bloqueia scripts de instalação de pacotes não aprovados.
Os três de que o projeto precisa (`prisma`, `@prisma/engines` e
`better-sqlite3`, que compila o driver do SQLite) estão aprovados em
`allowScripts` no `package.json`. Conferido com uma instalação do zero
(`rm -rf node_modules` e `npm ci`): nenhum script fica pendente, o cliente
Prisma é gerado pelo `postinstall` e os testes passam.

**Aviso do `npm audit` (aceito):** 3 alertas altos, todos da mesma origem, o
pacote `effect` usado pela leitura do `prisma.config` no CLI do Prisma (ReDoS,
GHSA-7589-6fvf-x4pw). Ele roda só nos comandos do Prisma em desenvolvimento,
não na aplicação, e não recebe dados de usuários. A correção sugerida
(`npm audit fix --force`) voltaria ao Prisma 6, então não foi aplicada. Rever
quando sair uma versão nova do Prisma 7.

**Verificação:** TDD seguido. `banco.test.js` (18 testes) e `seed.test.js`
(8 testes) falharam primeiro porque o banco e o seed não existiam. Do zero,
`npx prisma migrate dev` e `npm run db:seed` rodam sem erro. 95 testes passando
(eram 69) e `npm run lint` sem nada.

## Tarefa 12. Login e sessão (15/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`, aguardando a
revisão da Eliana.

**Aceito:**

- `src/lib/sessao.js`, como pede o plano: `verificarCredenciais` (bcrypt),
  `criarSessao`, `encerrarSessao` e `usuarioAtual`.
- **Cookie assinado sem dependência nova:** o token é `dados.assinatura`, com
  HMAC-SHA256 do `node:crypto`, comparado em tempo constante
  (`timingSafeEqual`). O guia do Next sugere `jose` ou `iron-session`, mas o
  design pede só um cookie assinado, e a constituição (P7) evita dependências
  que o design não pede. O cookie leva só o id do usuário e o vencimento, sem
  dado pessoal (LGPD). É `httpOnly`, `SameSite=lax`, `Secure` em produção e
  vale 8 horas (uma jornada).
- **Segredo** em `SESSAO_SEGREDO` (pelo menos 32 caracteres). Sem ele, a
  produção não sobe. Em desenvolvimento, sem a variável, vale um segredo fixo
  que não protege nada. Documentar no README (tarefa 20).
- **Mensagens e comportamento do protótipo** (`Main.dc.html`, `entrar()`):
  "Informe o usuário e a senha.", "Usuário ou senha incorretos." e "Este
  cadastro está desativado. Fale com o gestor da sua unidade.". O usuário não
  diferencia maiúsculas e ignora espaços nas pontas. O aviso de cadastro
  desativado só aparece para quem acertou a senha, então não revela quais
  logins existem. Pelo mesmo motivo, um login inexistente também passa pelo
  bcrypt (hash falso), e a resposta demora o mesmo tanto.
- `usuarioAtual` relê o usuário no banco a cada requisição: quem é desativado
  perde o acesso na hora, mesmo com o cookie ainda válido.
- Tela `/login` com `useActionState` (padrão do guia de autenticação do
  Next 16). A página inicial virou provisória: mostra quem está logado e o
  botão "Sair", até a tela da escala (tarefa 13) ocupar o lugar. Saíram o
  conteúdo de exemplo do `create-next-app` e os SVGs de `public/`. O layout
  passou a `lang="pt-BR"` e ganhou as cores do protótipo, com tema escuro.

**Corrigido:**

- O Next 16, com `cacheComponents`, recusa `Date.now()` durante a
  pré-renderização. A correção é a da documentação instalada
  (`functions/io.md`): `await io()` antes de ler a hora em `usuarioAtual`, que
  já fica dentro de um `<Suspense>` na página.
- A primeira versão de `verificarCredenciais` devolvia só `null` em qualquer
  falha. Ao comparar com o protótipo, os testes passaram a exigir o motivo
  (`VAZIO`, `INCORRETO` ou `DESATIVADO`), para a tela mostrar a mensagem certa.

**Para as tarefas 15 e 16:** como o login não diferencia maiúsculas, os
cadastros precisam gravar o login em minúsculas.

**Verificação:** TDD seguido. `tests/sessao.test.js` (12 testes) e
`tests/integracao/login.test.js` (8) falharam primeiro porque `sessao.js` não
existia. Depois, `next build` sem erros e um roteiro com o servidor de
desenvolvimento: a senha errada e os campos vazios mostram a mensagem sem criar
cookie; a senha certa cria o cookie `HttpOnly` e leva à página inicial com
"Olá, Ana Souza"; e um cookie adulterado volta para o `/login`. 115 testes
passando e `npm run lint` sem nada.

## Tarefa 13. Gerar a escala pela tela (15/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`, aguardando a
validação do Eduardo e a revisão da Eliana.

**Commits:** `06437ab` (a conferência das regras sai de `tests/` e vai para
`src/dominio/conferirEscala.js`) e o commit da tarefa, com a mensagem do plano.

**Aceito:**

- `src/lib/escala.js`, testável com um banco próprio:
  - `gerarEGravarEscala` confere `pode(GERAR_ESCALA)` e o mês, monta a entrada
    do gerador (só funcionários **ativos** da unidade, em ordem de cadastro, e
    só as folgas **aprovadas** do mês) e grava `Escala` e `Plantao`. Se o mês
    já tem escala, devolve `precisaConfirmar`. Confirmado, apaga a anterior e
    grava a nova na mesma transação (1.6, RN8, D7);
  - `buscarEscalaDoMes` confere `pode(CONSULTAR_ESCALA)` e devolve o que a tela
    precisa. O e-mail de cada pessoa só vai para quem pode vê-lo
    (`VER_DADOS_PESSOAIS`): o gestor e o administrador buscam por e-mail
    (5.3, 5.6), e o funcionário nunca o recebe (5.4). Quem foi desativado
    continua na lista dos meses em que tem plantão (D1).
- **Conferência antes de salvar** (caso de borda da spec): a escala gerada
  passa por `violacoes` (RN1 a RN4). Com alguma violação, nada é salvo e a
  escala anterior continua valendo. Para o servidor poder importar o
  verificador da Eliana, ele foi movido para `src/dominio/conferirEscala.js`.
  `tests/dominio/regras.js` reexporta a mesma função, e nenhum teste dela
  mudou. O teste usa um gerador com defeito, injetado por parâmetro (`gerar`).
- `hojeEmBrasilia(agora)` em `datas.js` (spec, Definições: "Hoje"), que define
  o mês padrão da tela. A tarefa 18 vai reaproveitá-la.
- `resumirMes` em `src/dominio/resumoMes.js`: dias completos, turnos
  incompletos e vagas livres, como no protótipo.
- Tela `/escala`, seguindo a alternativa B do protótipo (decisão do PRD):
  - navegação entre meses (`?mes=AAAA-MM`). O administrador escolhe a unidade
    (`?unidade=`); gestor e funcionário veem a própria;
  - botão "Gerar a escala de …" ou "Gerar de novo" só para quem pode gerar,
    com o estado de carregamento ("Gerando a escala de …", botão bloqueado), a
    caixa "Substituir a escala?" e a mensagem de erro;
  - resumo do gestor (dias completos, turnos incompletos, vagas livres) e do
    funcionário (seus plantões, dias sem plantão, próximo plantão);
  - lista por funcionário: turno por cor e letra (M, T, N), folga aprovada
    (F), total de plantões, linha "Vagas livres", fim de semana e hoje
    destacados, coluna dos nomes fixa e rolagem lateral só dentro do quadro;
  - busca sem acentos, por nome (todos) ou e-mail (gestor e administrador);
  - aviso de funcionários insuficientes com menos de 11 ativos (D2).
- Cabeçalho comum (`src/app/componentes/Cabecalho.js`) com o usuário, o perfil
  e "Sair". A página `/` e o login passam a levar à `/escala`.

**Pendências deixadas para outras tarefas:**

- Cada dia do cabeçalho da lista leva para `/escala/AAAA-MM-DD`, que é a
  tarefa 14 (até lá, a página não existe).
- As vagas `LIVRE` são gravadas com `motivo` vazio, porque o gerador ainda não
  preenche o motivo (tarefa 6, que não é deste recorte).

**Verificação:** TDD seguido. `tests/integracao/escala.test.js` (18 testes),
`tests/dominio/resumoMes.test.js` (2) e os 3 testes de `hojeEmBrasilia`
falharam primeiro porque as funções não existiam. Depois, `next build` sem
erros e um roteiro com o servidor de desenvolvimento e o seed:

- a gestora vê "Ainda não há escala de janeiro", gera, vê "31 de 31" dias
  completos e a lista. Gerar de novo pede confirmação, e confirmado substitui;
- a gestora é recusada na Unidade Norte;
- a funcionária vê "Seus plantões no mês: 23", não recebe o e-mail de nenhum
  colega nem o botão de gerar, e é recusada ao chamar a ação direto;
- o administrador gera a Unidade Norte (0 funcionários): aviso de funcionários
  insuficientes e 279 vagas livres.

O estado de carregamento e a caixa de confirmação rodam no navegador e não
foram vistos: nesta sessão não havia ferramenta de navegador. Conferir na
validação. 138 testes passando e `npm run lint` sem nada.

## Tarefa 14. Consultar um dia (16/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`, aguardando a
validação do Eduardo e a revisão da Eliana.

**Aceito:**

- `buscarDia(db, usuario, { unidadeId, data })` em `src/lib/escala.js`: confere
  `pode(CONSULTAR_ESCALA)` e a data (formato e calendário: `2026-02-30` é
  recusada), e devolve os três turnos com os nomes em ordem alfabética, as
  vagas livres e o motivo (2.1, 2.2). Dos colegas vão só o id e o nome (5.4).
- Página `/escala/AAAA-MM-DD`: título por extenso, unidade, voltar para o mês,
  dia anterior e seguinte, um quadro por turno, aviso de "Turno incompleto"
  com as vagas que faltam e o motivo, e a etiqueta "você". O administrador
  escolhe a unidade por `?unidade=`; para os outros perfis, o parâmetro é
  ignorado e vale a unidade da sessão.
- Os params da rota dinâmica ficam dentro de um `<Suspense>`, como pede a
  documentação do Next 16 com `cacheComponents` (`dynamic-routes.md`).

**Pendência da tarefa 6 (fora deste recorte):** o gerador grava as vagas
`LIVRE` sem motivo. Por isso, numa escala gerada de verdade, o turno
incompleto aparece com as vagas que faltam, mas sem o motivo. O teste do
critério 2.2 usa uma escala montada à mão, com o motivo gravado, e passa:
quando a tarefa 6 preencher o motivo, a tela já o mostra.

**Verificação:** TDD seguido. `tests/integracao/dia.test.js` (11 testes)
falhou primeiro porque `buscarDia` não existia. Depois, `next build` sem erros
e um roteiro com o servidor de desenvolvimento: a Ana vê "Terça, 20 de janeiro
de 2026" com 9 nomes nos três turnos e nenhum e-mail; a data `2026-02-30`
mostra "Data inválida."; um mês sem escala mostra o aviso; o administrador vê
os três turnos incompletos da Unidade Norte; e a Ana, pedindo a Unidade Norte
pelo endereço, continua vendo a própria. 149 testes passando e `npm run lint`
sem nada.

## Tarefa 17. Meus dados (16/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`, aguardando a
validação do Eduardo e a revisão da Eliana.

**Aceito:**

- `buscarMeusDados(db, usuario)` em `src/lib/usuarios.js`: confere
  `pode(VER_PROPRIOS_DADOS)` e devolve nome, CPF, e-mail, telefone, usuário de
  acesso, perfil e unidade, sem o hash da senha. O usuário vem sempre da
  sessão: a função não aceita outro id (5.5).
- `mascaraCpf` e `mascaraTelefone` em `src/dominio/mascaras.js`, como no
  protótipo. CPF e telefone continuam guardados só com dígitos. Ficaram fora de
  `cpf.js` para não disputar o arquivo com a tarefa 9.
- Página `/meus-dados` com os campos e a nota de cada perfil do protótipo, e o
  link "Meus dados" no cabeçalho.

**Verificação:** TDD seguido. `tests/dominio/mascaras.test.js` (4 testes) e
`tests/integracao/meusDados.test.js` (3) falharam primeiro porque as funções
não existiam. O telefone esperado da Ana, `11990000004`, foi contado à mão no
seed (admin 01, gestores 02 e 03, Ana é a primeira funcionária). Com o
servidor de desenvolvimento: a Ana vê "CPF 123.479.757-73" e "Telefone (11)
99000-0004"; o administrador vê "Unidade: Todas (administração)"; e sem login
a página leva ao `/login`. 156 testes passando, `npm run lint` sem nada e
`next build` sem erros.

## Tarefa 6. Vagas livres e motivo (16/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana` pelo Eduardo, que
assumiu as tarefas 6 a 9. Aguardando a revisão da Eliana, porque mexe no
gerador e no verificador dela.

**Aceito:**

- `src/dominio/vagaLivre.js`: `MINIMO_FUNCIONARIOS = 11` (D2) e
  `motivoVagaLivre(quantidadeAtivos)` (RN7). Serve à geração e ao ajuste
  (tarefa 7). A tela da escala passou a usar a mesma constante.
- `gerarTentativa` grava o motivo em toda vaga `LIVRE`. O motivo depende só de
  quantos funcionários **ativos** a unidade tem, então é o mesmo no mês
  inteiro. Um funcionário desativado não conta para o limite.
- `violacoes` (conferência) passou a acusar vaga `LIVRE` sem motivo e vaga
  `OCUPADO` com motivo (RN7). Com isso, a conferência antes de salvar (tarefa
  13) também barra uma escala sem motivo. Os testes da Eliana não mudaram;
  foram acrescentados dois.
- Resolve a pendência das tarefas 13 e 14: o turno incompleto de uma escala
  gerada agora mostra o motivo.

**Verificação:** TDD seguido. `tests/dominio/vagasLivres.test.js` (14 testes)
falhou primeiro porque `vagaLivre.js` não existia, e o teste novo de
`regras.test.js` falhou porque o verificador não olhava o motivo. A vaga livre
de 01/01 com 8 funcionários foi calculada à mão (manhã 1 a 3, tarde 4 a 6,
noite 7, 8 e uma livre). O teste "aceita vaga LIVRE com um dos dois motivos"
passou de primeira: ele é uma proteção contra a regra nova acusar demais, e
não um Red. 172 testes passando e `npm run lint` sem nada.

## Tarefa 8. Antecedência do pedido de folga (16/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`.

**Aceito:**

- `podePedirFolga(dataFolga, hoje)` e `ANTECEDENCIA_MINIMA_DIAS = 7` em
  `datas.js` (D-06 da História 4). A diferença é contada em dias de calendário
  entre duas datas `AAAA-MM-DD`, pelo `Date.UTC`, sem hora e sem fuso. O "hoje"
  de Brasília vem de `hojeEmBrasilia` (tarefa 13).
- Sem prazo máximo (D-18; a dúvida 3 da spec continua aberta).

**Verificação:** TDD seguido. Os 7 testes, com os casos da subtarefa 8.1 de
`specs/004-pedir-folga/tasks.md` e mais a virada de ano, falharam primeiro
porque a função não existia. Datas contadas à mão no calendário. 179 testes
passando e `npm run lint` sem nada.

## Tarefa 9. Validar CPF (16/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`.

**Aceito:**

- `cpfValido(cpf)` e `somenteDigitos(texto)` em `src/dominio/cpf.js`. Aceita o
  CPF com ou sem pontuação, exige 11 dígitos, recusa sequências de dígitos
  iguais e confere os dois dígitos verificadores (RN13, 5.1). `somenteDigitos`
  serve aos cadastros (tarefas 15 e 16), que guardam o CPF só com dígitos,
  como o seed.

**Verificação:** TDD seguido. Os 13 testes falharam primeiro porque `cpf.js` não
existia. Os dígitos verificadores dos CPFs de teste foram calculados à mão, e
as contas estão no comentário do teste. Um dos casos é o do resto 10, que
vira dígito 0 (`000.000.006-04`). 192 testes passando e `npm run lint` sem nada.

**Feito depois da tarefa 7:** o teste "todos os CPFs do seed são válidos e
diferentes", em `seed.test.js`, como o Eduardo decidiu na tarefa 11. Passa
com os 15 CPFs do seed.

## Tarefa 7. Ajustar um dia (16/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`.

**Aceito:**

- `ajustarDia(escala, data, funcionarioId)` em `src/dominio/ajustarDia.js`,
  com `escala = { ano, mes, plantoes, funcionarios, folgasAprovadas }` (D-09) e
  os 7 passos da seção 2.3.3 de `specs/004-pedir-folga/plan.md`:
  - quem não tem plantão no dia recebe a escala de volta, sem mudança;
  - os candidatos passam por `estaDisponivel` com o limite 6, contando antes e
    depois da data (D-10, D-22). Com isso, `disponibilidade.js` foi
    reaproveitado sem mudança;
  - o rodízio (RN5) é conferido só para o candidato (D-23);
  - a ordem é a RN6 do ajuste: menos plantões, menos dias seguidos antes, id;
  - sem candidato, a vaga fica `LIVRE` com `motivoVagaLivre` (tarefa 6). Nada
    é reorganizado em outros dias (D-24);
  - a escala recebida não é alterada; a função devolve uma nova.
- **Exemplo 4.5 calculado à mão** a partir da escala gerada com 12
  funcionários: em 20/01, os livres são o 1, o 2 e o 3, empatados em plantões
  (23) e em dias seguidos antes (5, de 15 a 19). Decide o id, e o 1 entra no
  lugar da "Carla" (o 10, primeira vaga da manhã, como no QA do protótipo).
- **Caso 7.9 montado à mão** em fevereiro de 2026, que começa num domingo: o
  candidato que a RN6 escolheria ficaria com as folgas só nos domingos, então
  entra o seguinte.

**Corrigido / observado:**

- **Desvio do protocolo:** o `tasks.md` pede Red e Green par a par (7.1/7.2 até
  7.11/7.12). Os testes foram escritos todos antes da implementação, e o único
  Red foi "a função não existe". Para compensar, foi feita uma **checagem de
  mutação**: cada regra foi desligada no código, uma por vez, e o teste dela
  falhou (RN5 → 7.9; limite 7 → Bruno de 11 a 16; cada critério da RN6 → o
  teste do critério; o retorno de 7.1 → 7.1; o motivo fixo → os dois testes de
  funcionários insuficientes). Depois, o arquivo foi restaurado.

**Verificação:** 16 testes novos. 208 testes passando e `npm run lint` sem nada.

## Tarefa 15. Admin: unidades e gestores (16/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`.

**Aceito:**

- **Regras do formulário de pessoa:** `src/dominio/cadastro.js` (`validarCadastro`,
  `normalizarCadastro`), com as regras e mensagens do `validar()` do protótipo:
  nome com 3 letras ou mais, `CPF inválido`, e-mail, telefone com DDD, login de
  3 caracteres ou mais e senha de 4 ou mais (só no cadastro novo). CPF e
  telefone são guardados só com dígitos; e-mail e login, em minúsculas (a
  pendência da tarefa 12).
- **Cadastros:** `src/lib/cadastros.js` traz `listarUnidades`, `salvarUnidade`,
  `excluirUnidade`, `listarPessoas`, `salvarPessoa`, `alternarAtivo` e
  `buscarPessoaParaEditar`. Toda função chama `pode(...)` antes de ler ou gravar:
  - unidades e gestores são só do ADMIN;
  - funcionários são do GESTOR da unidade. O código já serve à tarefa 16;
  - o cadastro do ADMIN não é editado por aqui.
- **Unicidade (5.2):** CPF, e-mail e login são conferidos contra todos os
  cadastros, desativados inclusive. Para o CPF de um cadastro desativado, a
  mensagem do protótipo sugere reativar (D1). Se duas gravações chegarem juntas,
  o índice único do banco recusa a segunda (`P2002`) e a mensagem certa é
  devolvida.
- **Exclusão de unidade (RN15):** recusada quando há usuários (desativados
  inclusive) ou escalas, dizendo quantos, com o texto do protótipo.
- **Na edição, perfil e unidade vêm do banco, não do formulário.** O funcionário
  fica sempre na unidade do gestor. Só a unidade do gestor é escolhida pelo
  ADMIN.
- **Telas:**
  - `/unidades`: criar, renomear na própria linha e excluir com confirmação em
    `<dialog>`;
  - `/pessoas`: o ADMIN vê todos com CPF, e-mail e telefone (5.6) e edita ou
    desativa só os gestores; busca sem acento, por nome, e-mail, login ou CPF;
  - `/pessoas/novo` e `/pessoas/[id]`: o formulário devolve o que foi digitado,
    menos a senha, quando há erro.
- O cabeçalho ganhou Unidades e Pessoas para o ADMIN, e Funcionários para o
  GESTOR.

**Verificação:**

- TDD: `cadastro.test.js` (6) e `admin.test.js` (24) falharam primeiro porque os
  módulos não existiam. `buscarPessoaParaEditar` entrou depois, com o Red dele.
- No servidor de desenvolvimento, por HTTP:
  - as listas e as máscaras estão certas;
  - o gestor é criado e redireciona com o aviso;
  - um CPF inválido mostra a mensagem e mantém os valores;
  - a edição mostra o CPF mascarado e não pede senha;
  - a gestora é mandada para fora de `/unidades`, e a funcionária, para fora de
    `/pessoas`;
  - chamando as ações direto: a exclusão do Centro é recusada com "13 usuários";
    a gestora não exclui e não desativa gestor; o ADMIN não desativa
    funcionária; desativar e reativar o Otávio funciona.
- 239 testes passando, `npm run lint` sem nada e `next build` OK.

**Não verificado:** nada foi visto num navegador. O `<dialog>` de exclusão e o
formulário de renomear na linha ficam para a conferência visual.

## Tarefa 16. Gestor: funcionários e folgas (16/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`.

**Aceito:**

- **Funcionários:** reaproveitam `src/lib/cadastros.js` (tarefa 15). O gestor cria, edita,
  desativa e reativa os funcionários da própria unidade (3.2) e vê o CPF e o contato
  deles (5.3).
  - O perfil e a unidade vêm do servidor. Mesmo que o formulário peça outra unidade, o
    funcionário fica na do gestor. O gestor não cria gestor nem administrador.
  - **Recontratar é reativar (D1).** O CPF de um funcionário desativado da unidade
    mostra o nome da pessoa e sugere reativar. Para o gestor de outra unidade,
    aparece só "Este CPF já está cadastrado.", sem o nome (princípio 6).
- **Folgas:** `src/lib/folgas.js`.
  - `cadastrarFolga` grava a folga já `APROVADA`, com origem `CADASTRADA_GESTOR`.
  - Se o mês tem escala, `ajustarEscalaDoDia` chama `ajustarDia` (tarefa 7) e grava a
    vaga trocada na mesma transação da folga (D-20).
  - A mensagem diz o efeito: quem entrou no lugar, que a vaga ficou livre com o
    motivo, que a pessoa não tinha plantão no dia, ou que a folga vale na próxima
    geração.
  - `ajustarEscalaDoDia` e `descreverAjuste` ficam prontos para a aprovação de pedidos
    (tarefa 18).
- **Tela `/folgas` do gestor:** escolhe um funcionário ativo e o dia, e lista as folgas
  da unidade só com o nome (D-16). O cabeçalho ganhou o link Folgas para o gestor.

**Decisões da dupla:** propostas nesta tarefa e confirmadas pelo Eduardo com a
Eliana na tarde de 18/12/2026.

- **Folga repetida:** se o funcionário já tem folga `APROVADA` no dia, o cadastro é
  recusado. Uma segunda folga não muda nada na escala.
- **Pedido pendente no dia:** a recusa diz "Aprove ou recuse o pedido". Assim, um
  pedido pendente não fica ao lado de uma folga aprovada para a mesma data. A spec
  não trata esse caso.
- **Funcionário desativado:** não recebe folga; a mensagem pede para reativar primeiro.
  Na confirmação, ficou anotada uma incoerência: aprovar o *pedido* de folga de um
  funcionário desativado ainda é aceito (achado m2 da tarefa 19). O código não
  mudou antes da apresentação.
- **Antecedência e datas passadas:** a antecedência de 7 dias (RN9) vale só para o
  pedido do funcionário, então o gestor cadastra folga em qualquer data, passada
  inclusive. Nenhuma regra proíbe; ver a dúvida 1 da spec da História 4.

**Verificação:**

- TDD: `tests/integracao/gestor.test.js` (21 testes) falhou primeiro porque
  `@/lib/folgas` não existia, e passou na primeira implementação.
- O caso do exemplo 4.5 com o seed foi calculado à mão: em 20/01, a Isabela (10ª do
  cadastro) sai da manhã, a Ana Souza (1ª) entra e só essa vaga muda no banco.
- Num servidor de produção separado, com banco de rascunho, por HTTP:
  - a gestora cria um funcionário pedindo a unidade 999 e ele fica no Centro;
  - a folga sem escala, a repetida e a data inválida mostram as mensagens certas;
  - com janeiro gerado, a folga em 20/01 troca a pessoa no dia;
  - a funcionária não entra em `/folgas`, e o gestor da Norte é recusado.
- 260 testes passando, `npm run lint` sem nada e `next build` OK.

**Não verificado:** nada foi visto num navegador.

## Tarefa 18. Pedido de folga: roteiro da tela (18.15, escrito antes da tela)

Roteiro para conferir em `/folgas` com os dados do seed (senha `plantao123`):

1. **Funcionário (`ana.souza`):**
   - o menu tem "Folgas";
   - o formulário tem só o campo da data, sem motivo, e avisa dos 7 dias de
     antecedência;
   - um pedido para daqui a 6 dias mostra "A folga precisa ser pedida com 7 dias
     de antecedência." e não aparece na lista;
   - um pedido para daqui a 10 dias aparece em "Meus pedidos" como Pendente;
   - pedir de novo o mesmo dia mostra a mensagem de pedido repetido.
2. **Gestora da unidade (`marina.rocha`):**
   - o pedido da Ana aparece em "Pedidos pendentes" com o nome, a data e o status,
     sem CPF, e-mail nem telefone;
   - "Aprovar" e "Recusar" aparecem só nos pendentes;
   - recusar move o pedido para a lista geral como Recusado, e a Ana o vê recusado;
   - aprovar, com o mês já gerado, mostra quem entrou no lugar. A consulta do dia
     mostra a troca.
3. **Gestor de outra unidade (`otavio.pires`):** não vê o pedido da Ana.
4. **Administrador (`admin`):** o menu não tem "Folgas", e abrir `/folgas` leva de
   volta para a escala. Não há ação de pedido.

## Tarefa 18. Pedido de folga (16/12/2026)

**Situação:** concluída na branch `aluno/eduardo-e-eliana`.

**Aceito:**

- **Regras puras (`src/dominio/folgas.js`, D-07):** `pedidoRepetido` conta só
  `PENDENTE` e `APROVADA` (D-08); `podeDecidirPedido` aceita só pendentes.
- **Banco (`src/lib/folgas.js`):**
  - `pedirFolga`: só o FUNCIONARIO pede, para si, sem motivo. "Hoje" é a data
    de Brasília, e são exigidos 7 dias de antecedência. A checagem do repetido e
    a gravação ficam numa transação (D-19).
  - `listarPedidos`: o funcionário vê os próprios pedidos; o gestor vê os da
    unidade, só com o nome; o admin, nada (D-14 a D-16).
  - `recusarPedido` não toca na escala.
  - `aprovarPedido` grava o status e o ajuste do dia numa transação (D-20) e não
    confere a antecedência (D-21). O ajuste reaproveita `ajustarEscalaDoDia`, da
    tarefa 16.
  - As mensagens são as da seção 2.4 do plan.
- **Tela `/folgas` por perfil:**
  - o funcionário pede e vê "Meus pedidos";
  - o gestor vê os pedidos pendentes com Aprovar e Recusar, o cadastro de folga
    (tarefa 16) e as folgas decididas da unidade;
  - o admin é levado para a escala, e o menu dele não tem "Folgas".

**Corrigido / observado:**

- **Desvio de arquivo:** o `tasks.md` põe as ações e a lógica em `src/app/folgas/`.
  A lógica ficou em `src/lib/folgas.js`, como em `escala.js` e `cadastros.js`, para
  ser testada com o banco de teste sem o Next. As ações de `src/app/folgas/acoes.js`
  só leem a sessão e chamam a lib.
- **Desvio de protocolo:** 18.5 a 18.14 foram escritos juntos, e o único Red foi
  "a função não existe". Checagem de mutação:
  - "hoje" em UTC derruba o teste do fuso;
  - aprovar fora da transação derruba o teste D-20.
- **Não coberto por teste:** a trava contra dois cliques simultâneos na decisão.
  O `updateMany` só muda o status se ele ainda for `PENDENTE`. Retirá-la não
  derruba nenhum teste, porque um teste sequencial não reproduz a corrida.
- O texto da tarefa 16 mudou de "Ela vale na próxima geração…" para "A folga vale
  na próxima geração…". Depois de "Pedido … aprovado.", o "Ela" ficaria ambíguo.
- Os exemplos com o seed:
  - CS-05: a Isabela Ramos faz o papel da Carla, porque na escala do seed a
    Carla Mendes está de folga semanal em 20/01;
  - CS-06: usa a Carla;
  - CE-09: a Larissa é desativada, e há 2 folgas aprovadas antes de gerar.

**Verificação:**

- `tests/dominio/folgas.test.js` (7) e `tests/integracao/pedidos.test.js` (29).
- O roteiro 18.15 foi conferido por HTTP num servidor de produção separado, com
  banco de rascunho, e todos os itens passaram:
  - o formulário da funcionária tem só a data, com `min` igual a hoje + 7;
  - o pedido a 6 dias é recusado com a mensagem da spec, e o de 10 dias fica
    pendente;
  - o pedido repetido é recusado;
  - a gestora vê o pedido sem CPF nem e-mail, e há um par de botões por pendente;
  - o gestor da Norte e o admin não veem o pedido e são recusados ao chamar a
    ação direto;
  - com o mês gerado, a aprovação mostra o efeito na escala, e decidir de novo é
    recusado;
  - a funcionária vê Aprovada e Recusada.
- 296 testes passando, `npm run lint` sem nada e `next build` OK.

**Não verificado:** o `tasks.md` pede que o roteiro seja conferido no navegador.
Foi conferido só por HTTP; falta a conferência visual do Eduardo.

## Tarefa 19. Revisão final independente (16/12/2026)

**Como foi feita:** um subagente que não escreveu o código revisou `src/` e
`tests/` contra a `spec.md`, a constituição, o design e o plano. Ele recebeu só a
pergunta, sem as conclusões de quem implementou. Ele não alterou nenhum arquivo.
O achado M1 foi reproduzido de novo, fora da revisão, antes de ser registrado.

**Saída do `npm test` (16/12/2026, commit 8174d8f):**

```
> agenda-plantao@0.1.0 test
> vitest run


 RUN  v5.1.2 /home/emporio/CODING/DiverseDev/cd/especificar-e-construir-com-ia/eduardo-e-eliana/projeto-final


 Test Files  23 passed (23)
      Tests  296 passed (296)
   Start at  14:45:34
   Duration  8.16s (tests 92%, import 6%, transform 2%)
```

`npm run lint` terminou sem nenhum aviso.

**Achados:**

- **Grave:** nenhum.
- **M1. Moderado, confirmado. Com folgas aprovadas, a geração pode quebrar a
  RN5.**
  - O que a spec diz: a RN5 vale para todos que têm 2 ou mais folgas semanais.
  - O que o código faz: o gerador não confere a RN5. O rodízio da folga semanal
    só aparece como efeito da ordem de escolha (D4). A conferência antes de
    salvar cobre só RN1 a RN4.
  - Caso reproduzido: 11 funcionários, setembro de 2026, com estas folgas
    aprovadas:
    - funcionário 5 em 01/09, 04/09 e 07/09;
    - funcionário 4 em 28/09;
    - funcionário 10 em 19/09;
    - funcionário 1 em 01/09.

    O gerador fica com a tentativa B, e o funcionário 5 tem as 3 folgas semanais
    na segunda-feira (14/09, 21/09 e 28/09).
  - Frequência: aconteceu em 6 de 3.000 meses sorteados, todos com 11
    funcionários. Sem folgas aprovadas, não aconteceu nenhuma vez.
  - **Ainda não corrigido.** Há dois caminhos, e a escolha é da dupla:
    - corrigir o gerador, que é a tarefa 3;
    - restringir a RN5 na spec ao caso sem folgas aprovadas.
- **M2. Moderado. Faltam testes:**
  - o critério 1.5 não tem teste na geração;
  - o 1.3 só é testado com 11 funcionários em janeiro. Faltam 12 e 15
    funcionários e os meses de 28 e 30 dias.

  São as tarefas 4 e 5, que ainda não têm dono. Na simulação do revisor, o código
  cumpre os dois critérios.
- **Menores:**
  - m1. O admin vê o CPF e o contato de funcionários na lista `/pessoas`, mas
    `/pessoas/<id>` de um funcionário responde "Cadastro não encontrado" para ele.
    O critério 5.6 fala em "abrir o cadastro".
  - m2. Aprovar o pedido de um funcionário desativado é aceito, mas cadastrar uma
    folga para ele é recusado. A spec não trata desse caso.
  - m3. `/pessoas?aviso=<texto>` mostra qualquer texto como aviso de sucesso. Não
    há XSS, porque o React escapa o texto.
  - m4 (a confirmar). Um `id` ou um `unidadeId` que não é número vira `NaN` antes
    de chegar ao Prisma, e o resultado pode ser um erro 500 em vez de uma recusa.
- **Verificado sem problema:**
  - todas as server actions conferem a sessão e a permissão;
  - a unidade e o perfil vêm do banco ou da sessão, nunca do formulário;
  - o funcionário só vê o nome dos colegas;
  - nenhum `.env` nem `.db` versionado. A senha do seed (`plantao123`) é só de
    desenvolvimento.

**Código fora da spec, vindo do protótipo:**

- busca na escala e em pessoas;
- resumo do mês;
- navegação entre dias;
- marca "F" das folgas aprovadas dos colegas na grade;
- validações de formato de telefone, e-mail, login e senha;
- nome de unidade único.

Nenhum desses extras quebra uma regra da spec.

**Divergências de documentação:**

- O `design.md` prevê as rotas `app/admin/` e `app/funcionarios/`, mas o código
  usa `app/unidades/` e `app/pessoas/`.
- O README ainda diz "bcrypt (planejado)". Fica para a tarefa 20.

## Correção do achado M1: rodízio da folga semanal com folgas aprovadas (16/12/2026)

**O que mudou:**

- `src/dominio/rodizio.js` (novo): `corrigirRodizio`, chamado no fim de
  `gerarTentativa`. O `cumpreRodizio` saiu de `ajustarDia.js` e veio para este
  arquivo, e agora a geração e o ajuste usam a mesma regra.
- `tests/dominio/regras.js`: recebeu `rodizioQuebrado`, que antes ficava dentro de
  `ajustarDia.test.js`. Os dois testes usam o mesmo verificador.
- `design.md`: novo parágrafo, "Correção do rodízio depois da geração".

**Teste antes (Red):** o caso de setembro de 2026 do achado M1 foi escrito
primeiro. Ele falhou com `expected [ 5 ] to deeply equal []`. Os outros dois
testes do bloco conferem que a escala continua sem violações de RN1 a RN4, sem
vagas livres, e que ninguém muda de total de plantões.

**Desvio do protocolo:** a primeira versão conferia cada troca com `violacoes`,
na escala inteira. Com 8 e 10 funcionários, muita gente fica fora do rodízio sem
troca possível, e o teste de 10 funcionários passou de 5 s e esgotou o tempo.
A versão final confere só o que a troca muda:
- RN2 e RN3 de Y no dia que ele recebe;
- RN4 de X e de Y;
- RN5 de X e de Y.

RN1 e RN7 não mudam, porque cada turno fica com as mesmas vagas.

**Checagem de mutação:**

- sem a chamada de `corrigirRodizio`, o teste de setembro falha;
- sem a checagem do teto, 3 testes falham;
- sem a checagem de RN2 e RN3 de Y, 3 testes falham;
- **não coberto:** sem a checagem da RN5 de Y, nenhum teste falha, e nenhum dos
  3.000 meses sorteados quebra. Ela fica como proteção para um caso raro, que
  nenhum teste reproduz.

**Verificação:**

- 299 testes passando (eram 296, e entraram 3 novos);
- `npm run lint` sem nenhum aviso;
- a simulação do revisor (3.000 meses, 11 a 15 funcionários, 0 a 11 folgas
  aprovadas) passou de 6 para 0 casos com a RN5 quebrada e continua sem
  violações de RN1 a RN4. Sem folgas aprovadas, a escala continua igual à de
  antes.

**Não feito:** os testes dos critérios 1.3 e 1.5 (achado M2, tarefas 4 e 5) e os
achados menores m1 a m4.

## Tarefa 4. Regras de descanso em meses reais (16/12/2026)

**O que foi feito:** `tests/dominio/descanso.test.js`, com 18 testes:

- 11, 12 e 15 funcionários;
- fevereiro de 2026 (28 dias), abril de 2026 (30) e janeiro de 2026 (31);
- sem folgas aprovadas, o teto é de 5 dias seguidos (1.3, 1.4, D6);
- com 4 folgas aprovadas fixas, o teto é de 6 dias seguidos, e ninguém trabalha
  na própria folga (1.2, 1.3, 1.4).

Cobre o achado M2 da revisão final, na parte do critério 1.3.

**Desvio de protocolo:** o teste nasceu verde, porque o código já cumpria a
regra. No lugar do Red, foi feita uma checagem de mutação: com a tentativa A
usando teto 6, 6 testes falham.

## Tarefa 5. Folga semanal rotativa (16/12/2026)

**O que foi feito:** `tests/dominio/folgaSemanal.test.js`, com 13 testes.

- **Critério 1.5:** com 11, 12 e 15 funcionários, sem folgas aprovadas, em meses
  de 28, 30 e 31 dias, as folgas semanais de cada um caem em pelo menos 2 dias da
  semana.
- **Caso de borda da RN5:** 12 funcionários em fevereiro de 2026, e o funcionário
  1 com folga aprovada de 07/02 a 28/02. Ele fica com menos de 2 folgas semanais,
  então a regra não se aplica a ele, e a escala passa na conferência.
- **`cumpreRodizio` testado direto:** com 0 ou 1 folga semanal, a regra é
  cumprida; com 2 folgas no mesmo dia da semana, é quebrada.

Cobre o achado M2 da revisão final, na parte do critério 1.5.

**Checagem de mutação:** tirar "menos plantões no mês" da escolha (RN6) não
derruba nenhum teste. Nos meses testados, o rodízio vem do teto de dias seguidos
(RN4, D6), e não da ordem de escolha.

**Achado M3, novo e em aberto: com menos de 11 funcionários disponíveis, a RN5
quebra para todos.**

- Com 10 pessoas para 9 vagas por dia e o teto de 6, cada uma cai num ciclo de 6
  dias de trabalho e 1 de folga. O ciclo tem 7 dias, e por isso a folga cai
  sempre no mesmo dia da semana.
- Nenhuma troca resolve: quem pega o dia de folga emenda dois blocos de 6 e
  passaria do teto.
- Acontece com 8, 9 e 10 funcionários sem folgas aprovadas, e com 11 quando um
  deles está de folga por semanas. Com 8 e 9, fevereiro de 2026 escapa.
- Vem do gerador desde a tarefa 3, não da correção do M1.
- A spec só exige o 1.5 com 11 ou mais, e abaixo de 11 a unidade já tem
  funcionários insuficientes (D2). Mas o texto da RN5 não abre essa exceção.
- Decisão da dupla: escrever a exceção na RN5 ou deixar vagas livres a mais para
  cumprir o rodízio. Ver a seção "Decisão sobre o achado M3", abaixo.

**Verificação:** 330 testes passando (eram 299, e entraram 31 novos), e
`npm run lint` sem nenhum aviso.

## Decisão sobre o achado M3: cobrir os turnos vem antes do rodízio (16/12/2026)

**Decisão do Eduardo, em call com a Eliana:** a RN5 ganhou uma exceção. Quando a
unidade tem menos de 11 funcionários disponíveis, por ter menos de 11 ativos ou
porque alguém está de folga aprovada por várias semanas, o rodízio não é exigido
naquele mês. Ter as pessoas mínimas em cada turno importa mais. A alternativa,
deixar vagas livres a mais para cumprir o rodízio, foi descartada.

**O que mudou:**

- `spec.md`: a exceção entrou no texto da RN5, e a tabela de casos de borda
  ganhou uma linha nova.
- `tests/dominio/folgaSemanal.test.js`: com 10 funcionários, a escala tem as
  mesmas vagas livres da tentativa com limite de 6, e o rodízio não cumprido é
  aceito.
- O código não mudou. O gerador já cobria o máximo de turnos nesse caso.

**Verificação:** 332 testes passando, e `npm run lint` sem nenhum aviso.


## Tarefa 20. README (16/12/2026)

**O que mudou no README:**

- **Situação:** tarefas 1 a 19 prontas, com 332 testes. Antes, o README dizia que
  nada estava implementado.
- **Tecnologias:** Prisma 7 com SQLite, bcryptjs e cookie de sessão assinado.
  Antes estavam como "planejado".
- **Tutorial:**
  - a URL de clone agora é a do repositório da turma, na branch da dupla. Antes
    apontava para outro repositório;
  - entraram os passos de banco, `prisma migrate deploy` e `db:seed`;
  - o primeiro login com `admin` e a primeira geração de escala.
- **Print** da tela da escala vista pelo administrador, em
  `docs/imagens/tela-admin.png`.
- **Guias:**
  - gerar a escala;
  - consultar um dia;
  - pedir folga;
  - aprovar ou recusar;
  - cadastrar folga como gestor;
  - unidades;
  - gestores e funcionários;
  - meus dados.
- **Referência:**
  - as 10 rotas, com quem acessa cada uma;
  - as variáveis `DATABASE_URL` e `SESSAO_SEGREDO`;
  - os usuários do seed;
  - os comandos novos;
  - a estrutura de pastas real.

  Saíram `docs/aulas/` e `public/`, que não existem.

**Verificação:**

- O tutorial foi seguido numa cópia limpa, clonada da branch:
  - `npm install` gera o cliente do Prisma;
  - `npx prisma migrate deploy` cria o banco;
  - `npm run db:seed` imprime a senha;
  - `npm test` dá 332 testes passando;
  - `/login` responde 200, e `/` leva para `/escala`.
- Cada guia foi conferido contra o código: rótulos dos botões, rotas,
  parâmetros `?mes=` e `?unidade=`, e quem acessa cada tela.
- Os links internos do README apontam para arquivos que existem.

**Corrigido durante a escrita:** o primeiro texto dizia que a aplicação de
produção "se recusa a iniciar" sem `SESSAO_SEGREDO`. Lendo `src/lib/sessao.js`,
a aplicação inicia normalmente, e o erro só aparece ao entrar no sistema. O texto
foi corrigido.

**Não verificado:** os guias foram conferidos lendo o código, não clicando no
navegador. A exceção é o print, tirado pelo Eduardo.

## Documentação: design e plano atualizados (16/12/2026)

**design.md:**

- **"Organização do código"** agora segue o código real:
  - os 12 arquivos de `src/dominio/`, incluindo `rodizio.js`, `conferirEscala.js`
    e `vagaLivre.js`;
  - as rotas `unidades/` e `pessoas/`, que substituíram as `admin/` e
    `funcionarios/` previstas no início;
  - os casos de uso em `src/lib/`;
  - as pastas `prisma/migrations` e o seed.

  Um parágrafo novo explica por que a lógica fica em `src/lib/`, e não em
  `src/app/`, e por que as pastas mudaram. Esses desvios já estavam registrados
  nas tarefas 15, 16 e 18, mas o design não os mostrava. Também era a divergência
  de documentação apontada pela revisão final.
- **Tecnologias:**
  - `bcryptjs`, com o motivo registrado na tarefa 11;
  - Prisma 7, com o adaptador do SQLite.

**plano.md:** a tarefa 21 apontava para `docs/aulas/10_Laboratorio_miniaplicacao.md`,
que não está no repositório. Agora ela diz que o checklist é material da
Aula 10.

**Verificação:** 332 testes passando, e `npm run lint` sem nenhum aviso.
Nenhuma menção a `app/admin`, `app/funcionarios` ou `docs/aulas` sobrou nos
documentos. As duas menções restantes a "bcrypt" falam do algoritmo, que o
`bcryptjs` implementa.

## Feedback da Aula 07: spec com os termos do usuário (16/12/2026)

**O que mudou na spec**, como pediu o feedback do professor:

- os códigos internos viraram termos de quem usa o sistema: `MANHA` virou
  "manhã", `OCUPADO` e `LIVRE` viraram "ocupada" e "livre",
  `FUNCIONARIOS_DE_FOLGA` virou "funcionários de folga", e o mesmo vale para
  `PENDENTE` e `FUNCIONARIO`;
- `America/Sao_Paulo` virou "horário de Brasília";
- "checadas no servidor" (RN14) e "a ação de gerar, chamada direto, é recusada"
  (3.1) passaram a dizer o mesmo sem termo técnico: valem também para quem tenta
  agir sem passar pela tela;
- "Na simulação da decisão D6 do plano", nos casos de borda, virou "Nas
  simulações da equipe".

Nenhuma regra mudou: só o vocabulário.

**design.md:** uma tabela no modelo de dados liga cada termo da spec ao valor no
código. Assim, quem lê o código acha a regra na spec.

**Verificação:**

- `grep` na spec não acha mais nenhum código interno, nem "servidor", nem
  "decisão D";
- 332 testes passando, e `npm run lint` sem nenhum aviso.

Os testes citam os critérios pelo número, e não pelo texto, então nenhum teste
mudou.

## Feedback da Aula 07: constituição com 5 princípios (16/12/2026)

**Decisão da dupla:** o Eduardo pediu a mudança em call com a Eliana, como
exige a seção "Como mudar esta constituição". A aula pede de 3 a 5 princípios,
e o professor sugeriu ficar com os princípios 1 a 6 ou juntar o 5 e o 6. A
dupla juntou os dois.

**O que mudou:**

- **`constituicao.md`:** ficaram 5 princípios.
  - Os princípios 1 a 4 não mudaram.
  - O 5, "Permissão e dado pessoal protegidos", junta o antigo 5 (permissão
    checada no servidor) e o antigo 6 (dado pessoal só para quem pode ver).
  - A numeração usada em `specs/004-pedir-folga/spec.md` (princípios 3, 4 e 5)
    continua apontando para a mesma regra.
- **`CLAUDE.md` (novo):** recebeu os antigos 7 a 10, que são convenções de
  trabalho, e não princípios do projeto: simplicidade, idioma, commits e revisão
  do que o agente propõe.
  - O texto do antigo 9 dizia `master`. Ele foi corrigido para a branch real da
    dupla, `aluno/eduardo-e-eliana`, e para a `main`, que exige a aprovação do
    professor (CODEOWNERS).
  - O `CLAUDE.md` importa o `AGENTS.md` do Next.js.
- **`src/lib/usuarios.js`:** o comentário "constituição, P6" virou "P5". Só
  mudou o comentário.
- **README:** o `CLAUDE.md` entrou na estrutura de pastas.

**Verificação:** 332 testes passando, e `npm run lint` sem nenhum aviso.

## Tarefa 21. Conferência final (17/12/2026)

**Checklist usado:** o `10_Laboratorio_miniaplicacao.md` não fica neste
repositório. A conferência usou os 8 entregáveis e o roteiro da apresentação do
`feedback-laboratorio.md` de 17/12, que vêm desse arquivo.

**Saída do `npm test` (17/12/2026, commit 7e2e8b5):**

```
> agenda-plantao@0.1.0 test
> vitest run


 RUN  v5.1.2 /home/emporio/CODING/DiverseDev/cd/especificar-e-construir-com-ia/eduardo-e-eliana/projeto-final


 Test Files  25 passed (25)
      Tests  332 passed (332)
   Start at  16:02:56
   Duration  8.03s (tests 93%, import 6%, transform 1%)
```

`npm run lint` terminou sem nenhum aviso. O feedback de 17/12 cita 296 testes,
que é a saída colada na tarefa 19. Depois dela entraram a correção do M1 (3
testes), a tarefa 4 (18), a tarefa 5 (13) e o caso da decisão M3 (2).

**Os 8 entregáveis:**

| # | Entregável | Conferido |
|---|---|---|
| 1 | Spec | `docs/spec.md` sem os códigos internos (`MANHA`, `OCUPADO`, `LIVRE` etc.) |
| 2 | Design | `docs/design.md` com a organização real do código |
| 3 | Protótipo | `prototipo/`: tela principal, alternativas A (grade) e B (lista) e simulações em `qa/` |
| 4 | Plano | `docs/plano.md` com as 21 tarefas marcadas como feitas |
| 5 | Código e testes | 332 testes e lint sem avisos (saída acima) |
| 6 | README | tutorial, guias, referência e explicação, com a tela do admin |
| 7 | Commits | 40 de 40 da pasta da dupla no padrão `tipo(escopo): descrição` |
| 8 | Revisão | uma seção por tarefa, menos a 0 e a 1, que vieram antes deste registro |

Nenhum `.env` nem `.db` versionado.

**Corrigido nesta conferência:**

- `README.md`: a situação ainda dizia "faltam as tarefas 20 e 21".
- `docs/plano.md`: só as tarefas 0 a 2 estavam marcadas como feitas.
- Cabeçalho deste arquivo: citava o "princípio 10" da constituição, que saiu
  quando ela caiu para 5 princípios. A regra agora fica no `CLAUDE.md`.

**Não feito, de propósito:** os achados menores m1 a m4 da tarefa 19, e a
conferência da RN5 antes de salvar uma escala, que hoje cobre só RN1 a RN4.
Mexer em código na véspera da apresentação traz mais risco que ganho.

**Para a apresentação:** a decisão em que a dupla discordou do agente é o achado
M1. No design (D4), o agente afirmou que a folga rotativa já saía da ordem de
escolha, e por isso o gerador nunca conferiu a RN5. A revisão independente achou
o furo e ofereceu dois caminhos: corrigir o gerador ou restringir a RN5 na spec.
A dupla não aceitou afrouxar a regra e pediu a correção com o teste antes.

## Produção: banco no Turso (17/12/2026)

Fora do plano. Para publicar a aplicação na Vercel, onde o disco não guarda
dados, o banco de produção passou a ser o Turso, um SQLite na nuvem.

**Aceito:**

- `src/lib/db.js` escolhe o adaptador pela `DATABASE_URL`: `file:...` usa o
  `better-sqlite3`, como antes; `libsql://...` usa o `@prisma/adapter-libsql`,
  com o token em `TURSO_AUTH_TOKEN`. O schema e as migrações são os mesmos, e
  os testes continuam no arquivo local.
- `prisma/migrar-turso.js` (`npm run db:migrar-turso`): o `prisma migrate` só
  trabalha com o arquivo local, então o roteiro executa os mesmos
  `migration.sql`, em ordem, e anota cada um na tabela `_migracoes_aplicadas`
  para não repetir.
- `SENHA_INICIAL` troca a senha do seed, para que o banco de produção não fique
  com a senha `plantao123`, que está no README.

**Não feito, de propósito:** testes do caminho do Turso. Eles precisariam de um
banco na nuvem e de um token; o caminho local, coberto pelos 332 testes, não
mudou. O roteiro de migração também não aplica cada migração numa transação:
se uma falhar no meio, é preciso conferir o banco antes de rodar de novo.

Os segredos de produção ficam em `.env.producao`, que está no `.gitignore`.
