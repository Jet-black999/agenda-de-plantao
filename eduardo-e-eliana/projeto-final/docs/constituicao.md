# Constituição do projeto: Agenda de plantão

> Princípios que valem para toda tarefa do projeto, feita pela dupla ou pelo
> agente de código. Quando uma tarefa entrar em conflito com um princípio, o
> princípio vence, e a tarefa é revista.

## Princípios

1. **A especificação manda.** O que construir está em `prd.md` e `spec.md`.
   Mudou uma regra? Atualize primeiro o PRD e a spec, depois o código. Nada
   fora do escopo entra no código.

2. **Teste antes do código.** Toda regra de negócio nasce de um teste que
   falha. Cada critério de aceite tem pelo menos um teste. Valores esperados
   são calculados à mão, nunca copiados da saída da função. Um teste nunca é
   apagado nem afrouxado só para passar.

3. **Regra de negócio isolada.** A geração e o ajuste da escala, as datas, o
   CPF e as permissões ficam em funções puras, sem banco e sem tela. A mesma
   entrada gera sempre o mesmo resultado.

4. **Nenhuma regra quebrada em silêncio.** Se não há gente para uma vaga, ela
   fica livre e mostra o motivo. Ninguém é escalado fora das regras de
   descanso para completar um turno.

5. **Permissão e dado pessoal protegidos.** Esconder um botão não protege
   nada: toda ação confere o perfil e a unidade do usuário antes de executar.
   CPF, e-mail e telefone aparecem só para o próprio usuário, o gestor da
   unidade e o administrador, e nunca vão para logs. Senha só como hash.
   Segredos e arquivos `.env` não vão para o repositório.

As convenções de trabalho (simplicidade, idioma, commits e revisão do que o
agente propõe) estão em [`CLAUDE.md`](../CLAUDE.md).

## Como mudar esta constituição

Qualquer mudança precisa do acordo das duas pessoas da dupla. Ela é feita
num commit próprio (`docs(constituicao): ...`), que explica o motivo.
