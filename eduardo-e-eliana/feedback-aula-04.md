# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Eduardo e Eliana · **Projeto:** Agenda de plantão para telemarketing · **Revisão:** 12/12/2026 · **Atualização:** 15/12/2026

## O que foi feito

- O protótipo do Claude Design cobre os três perfis: login, geração da escala, consulta de um dia, pedido e aprovação de folga, cadastros e "meus dados".
- Há estados vazios ("Sem plantão neste dia"), erros de campo e confirmações de ações destrutivas ("Substituir a escala?", "Excluir…?").
- **Diferencial:** o roteiro de QA (`prototipo/qa/qa.js`) executa a lógica do protótipo em Node e confere os critérios da spec (datas, CPF, antecedência de 7 dias). Excelente prática.
- O projeto Next.js começou com TDD: `diasDoMes` usa UTC para evitar erros de fuso e tem teste de ano bissexto.
- PRD, spec, design, plano e constituição estão completos e coerentes.

## O que falta

1. **Não há alternativas lado a lado.** O PRD declara "nenhuma pergunta em aberto".
2. **Não há estado de carregamento** (por exemplo, durante a geração da escala).
3. O HTML exportado está repetido em `docs/prototipo/`.

## Recomendações didáticas

- **Alternativas mesmo sem perguntas em aberto:** quase sempre há uma decisão de interface que ninguém discutiu. Testem duas formas de mostrar a escala:
  ```
  Crie duas alternativas para a visualização da escala do mês: (A) grade
  mensal estilo calendário e (B) lista por funcionário com os dias de
  plantão. Cada uma em uma prancheta separada.
  ```
  Usem o teste de clique para decidir e registrem a escolha numa nota.
- **Carregamento:** `Inclua o estado de carregamento enquanto a escala é gerada e o estado de erro se a geração não encontrar uma escala válida.` Esse último estado conversa com a regra das duas tentativas (D6).
- **Muitos dados:** vale ver a escala com 1 e com 40 funcionários. É aí que o layout costuma quebrar.
- **Limpeza:** mantenham uma única cópia do protótipo.

## Resumo

É uma das entregas mais maduras, com protótipo amplo e verificado automaticamente contra a spec. Falta exercitar as alternativas e o estado de carregamento.

## Atualização: 15/12/2026

Revisão dos commits feitos depois do feedback, até `a8b7a52` (14/12).

**Atendido**
- **Alternativas lado a lado:** `AlternativaA-grade.dc.html` e `AlternativaB-lista.dc.html`. A B (lista por funcionário) foi escolhida no teste de clique de 14/12 e já substituiu o calendário na prancheta principal. A decisão, os ajustes que saíram do teste e os filtros descartados estão na seção "Decisão: visualização da escala do mês" do PRD.
- **Carregamento e erro:** "Gerando a escala de…", com o botão bloqueado, e o erro quando nenhuma das duas tentativas da RN4 produz uma escala válida. A spec também ganhou esse caso de borda.
- **Limpeza:** o HTML duplicado em `docs/prototipo/` foi removido.

**Parcial**
- **Muitos dados:** a propriedade `equipe` (1 ou 40 funcionários) existe, e a lógica está coberta pelo QA. A conferência visual do layout ficou como pendência no `plano.md`. Façam essa conferência antes de passar a tela para o código.

**Resumo da atualização:** todos os itens do feedback foram atendidos, com registro exemplar da decisão. Resta só a conferência visual com 1 e com 40 funcionários.
