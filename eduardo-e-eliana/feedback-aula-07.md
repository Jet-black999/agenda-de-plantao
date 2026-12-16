# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Eduardo e Eliana · **Projeto:** Agenda de plantão para telemarketing · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- **`projeto-final/docs/spec.md`** (versões de 09/12 a 14/12) com todas as partes pedidas:
  - **O quê** e **Por quê** (escala feita à mão em planilha, erro que só aparece quando o turno fica descoberto);
  - **definições** e **regras RN1 a RN15**;
  - **5 jornadas** com prioridade (P1 a P3);
  - **critérios** em tabelas Dado | Quando | Então, com datas e quantidades concretas, e uma tabela de casos de borda;
  - **fora do escopo**.
- **Em 15/12**, a Eliana fez a história 4 no formato Spec Kit (`specs/004-pedir-folga/` com `spec.md`, `plan.md` e `tasks.md`).
- **Constituição** (`docs/constituicao.md`) com princípios claros: "a especificação manda", "teste antes do código", "nenhuma regra quebrada em silêncio".

## O que falta

1. **Detalhes técnicos na spec:**
   - os códigos internos `MANHA`, `OCUPADO`, `LIVRE` e `FUNCIONARIOS_DE_FOLGA` (para quem lê, são "manhã", "ocupada", "livre" e "funcionários de folga");
   - o fuso `America/Sao_Paulo` (basta "horário de Brasília");
   - "checadas no servidor" (RN14) e "a ação de gerar, chamada direto, é recusada" (3.1);
   - "Na simulação da decisão D6 do plano", nos casos de borda.
2. **A constituição tem 10 princípios.** A aula pediu 3 a 5. Os princípios 8 e 9 (nomes em português, `npm test`, `git pull`, `master`) são convenções de trabalho, não princípios do projeto.

## Recomendações didáticas

- **Reescrevam os critérios com os termos do usuário.** Exemplo do 4.5:
  ```
  Então a vaga dela fica livre, com o motivo "funcionários de folga"
  ```
  Os nomes no código (`LIVRE`, `FUNCIONARIOS_DE_FOLGA`) ficam no `design.md`.
- **Reduzam a constituição aos princípios 1 a 6** (ou fundam o 5 e o 6 num de "dados e permissões"). As convenções de commit e nomenclatura vão para um `CLAUDE.md`.

## Resumo

A spec é completa e muito verificável, e a história 4 já está no formato Spec Kit. Falta trocar os códigos internos pelos termos do usuário e enxugar a constituição.
