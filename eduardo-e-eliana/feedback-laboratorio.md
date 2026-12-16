# Situação do laboratório

**Dupla:** Eduardo e Eliana · **Projeto:** Agenda de plantão · **Revisão:** 16/12/2026

Este feedback compara o que está no repositório com os 8 entregáveis do laboratório final (`10_Laboratorio_miniaplicacao.md`). Ainda faltam as Aulas 08 (plano), 09 (execução) e 10 (pendências, revisão final, README e apresentação).

**Os testes não foram executados nesta revisão.** Os números vêm do que vocês registraram no repositório. Na apresentação da Aula 10, a saída dos testes é mostrada ao vivo.

Legenda: ✅ atende · ⚠️ existe, com ressalvas · ❌ não existe.

## Os 8 entregáveis

| \# | Entregável | Situação |
| :---- | :---- | :---- |
| 1 | Spec | ✅ completa, com tabelas Dado/Quando/Então; mais a `specs/004-pedir-folga/` no formato Spec Kit |
| 2 | Design | ✅ |
| 3 | Protótipo | ✅ Claude Design, com as alternativas A e B e a escolha registrada |
| 4 | Plano | ✅ 6 fases, com tarefas numeradas |
| 5 | Código e testes | ✅ **296 testes passando**, segundo o `revisao.md` (com `lint` e `build` sem erros) |
| 6 | README | ⚠️ tem a estrutura Diátaxis, mas está **desatualizado**: diz que "a geração da escala, o login e as telas ainda não foram implementados" e que Prisma e bcrypt estão "planejados" |
| 7 | Commits | ✅ 33 de 33 no padrão |
| 8 | Revisão | ✅ 702 linhas, uma seção por tarefa; falta colar a saída literal do `npm test` |

## Quanto falta

Cerca de 10%.

## O que falta

1. **Atualizar o README** para o estado real do projeto.
2. **Colar a saída do `npm test`** no `revisao.md`. Hoje há só a frase "296 testes passando".
3. Na spec, trocar os códigos internos (`MANHA`, `OCUPADO`, `FUNCIONARIOS_DE_FOLGA`) pelos termos do usuário, e enxugar a constituição (hoje 10 princípios).
4. Conferir se cada critério de aceite tem teste (o checklist de entrega pede isso) e se não há código fora da spec.

## Como será a apresentação (Aula 10)

Cada dupla tem **4 minutos de apresentação e 1 minuto de perguntas**. Roteiro sugerido:

1. **Problema e funcionalidade**, com o protótipo (30 segundos).
2. **Demonstração rápida** da aplicação funcionando.
3. **Saída dos testes ao vivo** (`pytest -q` ou `npm test`).
4. **Uma decisão em que a dupla discordou do agente**, e por quê.
5. **O que fariam diferente.**

O tempo é curto: escolham antes o fluxo da demonstração, deixem a aplicação e o terminal abertos e testem tudo antes da aula. O item 4 sai direto do `docs/revisao.md`.
