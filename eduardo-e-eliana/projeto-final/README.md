# Agenda de Plantão

Aplicação web que gera a escala mensal de plantões de uma operação de
telemarketing: 3 turnos por dia (manhã, tarde e noite), com pelo menos 3
funcionários por turno, respeitando as folgas pedidas, a folga semanal
rotativa e o limite de 6 dias seguidos de trabalho.

> Projeto didático do laboratório do Módulo 2 (Ada), feito em dupla por
> Eduardo e Eliana.

## O problema

Hoje a escala é montada à mão, em planilha, pelo gestor de cada unidade. Ele
precisa cruzar as folgas pedidas, contar os dias seguidos de cada pessoa e
evitar que alguém fique sempre com a folga no mesmo dia da semana. É fácil
errar, e o erro só aparece quando um turno fica descoberto ou alguém é
escalado num dia em que pediu folga.

A Agenda de Plantão gera a escala seguindo essas regras, mostra antes do mês
começar onde faltará gente e permite que cada funcionário consulte a escala.
Os requisitos completos estão em [`docs/prd.md`](docs/prd.md), e as regras
exatas, com exemplos, em [`docs/spec.md`](docs/spec.md).

## Situação do projeto

**Em desenvolvimento.** Especificação, design e plano estão prontos. O
projeto Next.js com a suíte de testes já está criado (tarefa 0 do plano). A
geração da escala, o login e as telas ainda não foram implementados: o
andamento está em [`docs/plano.md`](docs/plano.md).

## Tecnologias

| Camada | Escolha |
|---|---|
| Linguagem | JavaScript |
| Ambiente | Node.js 24 |
| Framework | Next.js 16 (App Router) |
| Testes | Vitest 5 |
| Banco de dados | SQLite com Prisma (planejado, ainda não instalado) |
| Senhas | bcrypt (planejado, ainda não instalado) |

## Comece aqui (tutorial)

### Pré-requisitos

- **Node.js 22.12 ou mais** (o projeto usa a versão 24). O Vitest 5 não roda
  em versões anteriores. O arquivo `.node-version` indica a versão para
  gerenciadores como o `fnm`.
- **npm**, que vem com o Node.js.
- **Git**.

Para conferir a versão instalada:

```bash
node -v
```

### Instalar e rodar pela primeira vez

1. Clone o repositório e entre na pasta:

   ```bash
   git clone https://github.com/Jet-black999/modulo2.git
   cd modulo2
   ```

2. Instale as dependências:

   ```bash
   npm install
   ```

3. Rode os testes para confirmar que tudo está funcionando:

   ```bash
   npm test
   ```

4. Suba a aplicação em modo de desenvolvimento:

   ```bash
   npm run dev
   ```

5. Abra http://localhost:3000 no navegador. Por enquanto aparece a página
   inicial padrão do Next.js: as telas da agenda ainda serão construídas.

## Como fazer (guias)

### Gerar a escala do mês

A definir. A geração da escala é a funcionalidade principal e ainda não foi
implementada (tarefas 1 a 14 de [`docs/plano.md`](docs/plano.md)).

### Consultar um dia da escala

A definir (tarefa 14 do plano).

### Rodar os testes

Uma vez:

```bash
npm test
```

Em modo de observação, rodando de novo a cada arquivo salvo:

```bash
npm run test:watch
```

Os testes ficam na pasta `tests/` e seguem o padrão `*.test.js`.

### Gerar a versão de produção

```bash
npm run build
npm start
```

## Referência

### Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências |
| `npm run dev` | Sobe a aplicação em modo de desenvolvimento, em http://localhost:3000 |
| `npm test` | Roda todos os testes uma vez (`vitest run`) |
| `npm run test:watch` | Roda os testes a cada alteração (`vitest`) |
| `npm run build` | Gera a versão de produção |
| `npm start` | Sobe a versão de produção (depois do `build`) |
| `npm run lint` | Confere o código com o ESLint |

### Variáveis de ambiente

A definir. Serão necessárias quando o banco de dados (Prisma) e a sessão de
login forem implementados (tarefas 11 e 12 do plano).

### Perfis de acesso

| Perfil | O que pode fazer |
|---|---|
| Administrador | Cadastra unidades e gestores; gera e consulta a escala de qualquer unidade |
| Gestor de unidade | Cadastra funcionários e folgas da sua unidade, aprova ou recusa pedidos de folga, gera e consulta a escala |
| Funcionário | Consulta a escala da unidade, pede folgas e consulta os próprios dados |

As permissões detalhadas estão em [`docs/design.md`](docs/design.md#permissões).

### Estrutura de pastas

```
.
├── docs/
│   ├── constituicao.md   ← princípios que valem para toda tarefa
│   ├── prd.md            ← requisitos: histórias e critérios de aceite
│   ├── spec.md           ← regras exatas e exemplos verificáveis
│   ├── design.md         ← decisões técnicas e alternativas consideradas
│   ├── plano.md          ← tarefas de implementação
│   └── aulas/            ← material de referência do laboratório
├── prototipo/
│   ├── Main.dc.html      ← protótipo navegável (canvas de design do Claude)
│   ├── AlternativaA-grade.dc.html  ← alternativa A da escala: grade mensal
│   ├── AlternativaB-lista.dc.html  ← alternativa B da escala: lista por funcionário
│   ├── canvas.json       ← índice do canvas
│   └── qa/               ← QA do protótipo: `npm run qa:prototipo` e simulações da decisão D6
├── public/               ← arquivos estáticos
├── src/
│   └── app/              ← páginas do Next.js
├── tests/                ← testes do Vitest
├── .node-version         ← versão do Node.js usada no projeto
├── AGENTS.md             ← instruções do Next.js para agentes de código
├── package.json
└── vitest.config.mjs
```

As pastas que ainda serão criadas, como `src/dominio/` (regra da escala),
`src/lib/` e `prisma/`, estão descritas em
[`docs/design.md`](docs/design.md#organização-do-código).

## Por que funciona assim (explicação)

As decisões técnicas estão em [`docs/design.md`](docs/design.md). As principais:

- **A regra da escala é uma função pura** (`gerarEscala`), sem banco e sem
  tela. Assim, cada critério de aceite do PRD vira um teste de unidade.
- **Algoritmo guloso, dia a dia:** para cada turno, escala quem tem menos
  plantões no mês entre os disponíveis. O design descarta um solver de
  restrições porque ele seria mais difícil de entender e testar.
- **A regra nunca é quebrada em silêncio:** quando não há gente suficiente, a
  vaga fica livre e mostra o motivo, em vez de alguém ser escalado fora das
  regras.
- **Next.js com SQLite:** front e back no mesmo projeto e um banco em arquivo
  local, sem servidor para instalar.
- **Permissões checadas no servidor:** esconder um botão na tela não basta.
  O servidor recusa a ação de quem não tem o perfil certo.

## Como contribuir

1. Antes de começar, atualize sua cópia: `git pull`.
2. Escolha a próxima tarefa em [`docs/plano.md`](docs/plano.md).
3. Escreva o teste primeiro (TDD), veja falhar, implemente e veja passar.
4. Confira que `npm test` e `npm run lint` passam.
5. Faça o commit no padrão [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):
   `tipo(escopo): descrição curta`. Por exemplo: `feat(dominio): gera a escala do mês`.
6. Registre em `docs/revisao.md` o que foi aceito, corrigido ou rejeitado do
   que o agente de código propôs.
