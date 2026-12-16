import { describe, expect, it } from "vitest";
import { assinarSessao, DURACAO_SESSAO_MS, lerSessao } from "@/lib/sessao";

// Tarefa 12 do plano: o cookie de sessão é assinado. Quem altera o cookie,
// ou usa um cookie vencido, não entra.

const SEGREDO = "segredo-de-teste-com-pelo-menos-32-caracteres";
const OUTRO_SEGREDO = "outro-segredo-de-teste-com-32-caracteres-ou-mais";
const AGORA = Date.UTC(2026, 0, 5, 12, 0, 0);

describe("sessão assinada", () => {
  it("lê de volta o usuário de um token válido", () => {
    const token = assinarSessao(7, SEGREDO, AGORA);
    expect(lerSessao(token, SEGREDO, AGORA)).toEqual({ usuarioId: 7 });
  });

  it("o token não traz senha nem dados pessoais, só o id e o vencimento", () => {
    const token = assinarSessao(7, SEGREDO, AGORA);
    const [conteudo] = token.split(".");
    const dados = JSON.parse(Buffer.from(conteudo, "base64url").toString("utf8"));
    expect(Object.keys(dados).sort()).toEqual(["exp", "u"]);
  });

  it("um token com o usuário trocado é recusado", () => {
    const token = assinarSessao(7, SEGREDO, AGORA);
    const [, assinatura] = token.split(".");
    const falso = Buffer.from(JSON.stringify({ u: 1, exp: AGORA + DURACAO_SESSAO_MS }))
      .toString("base64url");
    expect(lerSessao(`${falso}.${assinatura}`, SEGREDO, AGORA)).toBeNull();
  });

  it("um token assinado com outro segredo é recusado", () => {
    const token = assinarSessao(7, OUTRO_SEGREDO, AGORA);
    expect(lerSessao(token, SEGREDO, AGORA)).toBeNull();
  });

  it("vale até o fim da duração e vence logo depois", () => {
    const token = assinarSessao(7, SEGREDO, AGORA);
    expect(lerSessao(token, SEGREDO, AGORA + DURACAO_SESSAO_MS - 1)).toEqual({ usuarioId: 7 });
    expect(lerSessao(token, SEGREDO, AGORA + DURACAO_SESSAO_MS)).toBeNull();
  });

  it("a sessão dura 8 horas", () => {
    expect(DURACAO_SESSAO_MS).toBe(8 * 60 * 60 * 1000);
  });

  it.each([undefined, "", "lixo", "a.b", ".", "x.y.z"])(
    "token ausente ou malformado (%j) é recusado",
    (token) => {
      expect(lerSessao(token, SEGREDO, AGORA)).toBeNull();
    },
  );
});
