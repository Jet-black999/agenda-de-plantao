// QA harness: runs the artboard's own Component class in Node.
const fs = require('fs');
const file = process.argv[2] || require('path').join(__dirname, '..', 'Main.dc.html');
const html = fs.readFileSync(file, 'utf8');
const script = html.match(/<script type="text\/x-dc" data-dc-script[^>]*>([\s\S]*?)<\/script>/)[1];
const template = html.match(/<x-dc>([\s\S]*?)<\/x-dc>/)[1];

// Timers ficam numa fila: o aviso (8 s) nunca roda; a geração da escala (1,5 s) roda com terminarGeracao().
let timers = [];
global.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length; }; global.clearTimeout = () => {};
const terminarGeracao = () => { const fila = timers.filter((t) => t.ms < 8000); timers = []; fila.forEach((t) => t.fn()); };
class DCLogic { constructor(props) { this.props = props || {}; this.state = {}; }
  setState(p) { const v = typeof p === 'function' ? p(this.state) : p; this.state = Object.assign({}, this.state, v); } }
global.DCLogic = DCLogic;
const Component = new Function('DCLogic', script + '\nreturn Component;')(DCLogic);
const L = Component.L;

let pass = 0, fail = 0; const falhas = [];
const ok = (cond, nome) => { if (cond) pass++; else { fail++; falhas.push(nome); } };
const ev = (v) => ({ preventDefault() {}, target: { value: v } });

// ---------------- Domain: dates ----------------
ok(L.diasDoMes(2026, 1).length === 31, 'jan/2026 31 dias');
ok(L.diasDoMes(2026, 2).length === 28, 'fev/2026 28 dias');
ok(L.diasDoMes(2028, 2).length === 29, 'fev/2028 29 dias (bissexto)');
ok(L.diasDoMes(2026, 3)[0] === '2026-03-01', 'primeira data de março');
ok(L.diffDias('2026-01-28', '2026-02-04') === 7, 'antecedência 7 dias na virada');
ok(L.podePedirFolga('2026-02-04', '2026-01-28') === true, '4.6 sete dias aceito');
ok(L.podePedirFolga('2026-02-03', '2026-01-28') === false, '4.6 seis dias recusado');
ok(L.podePedirFolga('2026-01-12', '2026-01-05') === true, '4.1 pedido 7 dias');

// ---------------- Domain: CPF ----------------
ok(L.cpfValido('529.982.247-25'), 'CPF válido com pontuação');
ok(L.cpfValido('52998224725'), 'CPF válido sem pontuação');
ok(!L.cpfValido('529.982.247-26'), 'CPF DV trocado');
ok(!L.cpfValido('111.111.111-11'), 'CPF repetido');
ok(!L.cpfValido('5299822472'), 'CPF curto');
ok(L.cpfValido(L.cpfCompletar('123456789')), 'cpfCompletar gera válido');
ok(L.mascaraCPF('52998224725') === '529.982.247-25', 'máscara CPF');
ok(L.mascaraTel('11987654321') === '(11) 98765-4321', 'máscara celular');
ok(L.mascaraTel('1133334444') === '(11) 3333-4444', 'máscara fixo');

// ---------------- Domain: gerarEscala ----------------
const funcs = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, ordem: i + 1 }));
function checar(plantoes, n, folgas, nomeCaso, lim) {
  lim = lim || 6;
  const porDia = {};
  plantoes.forEach((p) => { (porDia[p.data] = porDia[p.data] || []).push(p); });
  let umTurno = true, seis = true, folgaOk = true, motivoOk = true;
  Object.values(porDia).forEach((ps) => { const ids = ps.filter((p) => p.funcionarioId != null).map((p) => p.funcionarioId); if (new Set(ids).size !== ids.length) umTurno = false; });
  plantoes.forEach((p) => { if ((p.status === 'LIVRE') !== (p.motivo != null)) motivoOk = false; if (p.status === 'OCUPADO' && p.funcionarioId == null) motivoOk = false; });
  const dias = Object.keys(porDia).sort();
  for (let id = 1; id <= n; id++) { let seg = 0; dias.forEach((d) => { if (porDia[d].some((p) => p.funcionarioId === id)) { seg++; if (seg > lim) seis = false; } else seg = 0; }); }
  (folgas || []).forEach((f) => { if ((porDia[f.data] || []).some((p) => p.funcionarioId === f.funcionarioId)) folgaOk = false; });
  ok(umTurno, nomeCaso + ': 1.4 um turno por dia');
  ok(seis, nomeCaso + ': 1.3 no máximo ' + lim + ' seguidos');
  ok(folgaOk, nomeCaso + ': 1.2 folga respeitada');
  ok(motivoOk, nomeCaso + ': LIVRE sempre com motivo, OCUPADO sem');
  return porDia;
}
const r11 = L.gerarEscala({ ano: 2026, mes: 1, funcionarios: funcs(11), folgasAprovadas: [] });
ok(r11.plantoes.length === 279 && r11.plantoes.every((p) => p.status === 'OCUPADO'), '1.1 279 plantões ocupados');
checar(r11.plantoes, 11, [], '11/jan', 5);
ok(JSON.stringify(r11) === JSON.stringify(L.gerarEscala({ ano: 2026, mes: 1, funcionarios: funcs(11).reverse(), folgasAprovadas: [] })), 'determinismo (ordem da entrada)');
[[11, 2026, 2], [12, 2026, 4], [15, 2026, 1], [11, 2028, 2], [12, 2026, 12], [15, 2026, 6]].forEach(([n, a, m]) => {
  const r = L.gerarEscala({ ano: a, mes: m, funcionarios: funcs(n), folgasAprovadas: [] });
  const porDia = checar(r.plantoes, n, [], n + ' func ' + m + '/' + a, 5);
  ok(r.plantoes.every((p) => p.status === 'OCUPADO'), n + ' func ' + m + '/' + a + ': sem vagas livres');
  let rod = true;
  for (let id = 1; id <= n; id++) { const offs = Object.keys(porDia).filter((d) => !porDia[d].some((p) => p.funcionarioId === id)); if (offs.length >= 2 && new Set(offs.map(L.diaSemana)).size < 2) rod = false; }
  ok(rod, n + ' func ' + m + '/' + a + ': 1.5 rodízio da folga semanal');
});
const fAna = [{ funcionarioId: 1, data: '2026-01-10' }];
checar(L.gerarEscala({ ano: 2026, mes: 1, funcionarios: funcs(11), folgasAprovadas: fAna }).plantoes, 11, fAna, '1.2 Ana 10/01');
const r8 = L.gerarEscala({ ano: 2026, mes: 1, funcionarios: funcs(8), folgasAprovadas: [] });
ok(r8.plantoes.some((p) => p.status === 'LIVRE') && r8.plantoes.filter((p) => p.status === 'LIVRE').every((p) => p.motivo === 'FUNCIONARIOS_INSUFICIENTES'), '2.2 8 func: insuficientes');
checar(r8.plantoes, 8, [], '8 func', 6);
const r10 = L.gerarEscala({ ano: 2026, mes: 1, funcionarios: funcs(10), folgasAprovadas: [] });
ok(r10.plantoes.filter((p) => p.status === 'LIVRE').every((p) => p.motivo === 'FUNCIONARIOS_INSUFICIENTES'), '2.2 10 func: limite 11 (D2)');
const f3 = [1, 2, 3].map((id) => ({ funcionarioId: id, data: '2026-01-20' }));
const r3 = L.gerarEscala({ ano: 2026, mes: 1, funcionarios: funcs(11), folgasAprovadas: f3 });
const liv20 = r3.plantoes.filter((p) => p.data === '2026-01-20' && p.status === 'LIVRE');
ok(liv20.length > 0 && liv20.every((p) => p.motivo === 'FUNCIONARIOS_DE_FOLGA'), '2.2 folgas: motivo de folga');
checar(r3.plantoes, 11, f3, '3 folgas dia 20', 6);
const r0 = L.gerarEscala({ ano: 2026, mes: 1, funcionarios: [], folgasAprovadas: [] });
ok(r0.plantoes.length === 279 && r0.plantoes.every((p) => p.status === 'LIVRE' && p.motivo === 'FUNCIONARIOS_INSUFICIENTES'), 'borda: unidade sem funcionários');

// ---------------- Domain: ajustarDia ----------------
const e12 = { ano: 2026, mes: 1, plantoes: L.gerarEscala({ ano: 2026, mes: 1, funcionarios: funcs(12), folgasAprovadas: [] }).plantoes };
const quem20 = e12.plantoes.find((p) => p.data === '2026-01-20').funcionarioId;
const aj = L.ajustarDia(e12, '2026-01-20', quem20, { funcionarios: funcs(12), folgasAprovadas: [{ funcionarioId: quem20, data: '2026-01-20' }] });
ok(aj.mudou && !aj.plantoes.some((p) => p.data === '2026-01-20' && p.funcionarioId === quem20), '4.5 sai do dia');
ok(aj.plantoes.filter((p) => p.data !== '2026-01-20').every((p, i) => JSON.stringify(p) === JSON.stringify(e12.plantoes.filter((q) => q.data !== '2026-01-20')[i])), '4.5 outros dias idênticos');
checar(aj.plantoes, 12, [{ funcionarioId: quem20, data: '2026-01-20' }], '4.5 após ajuste');
ok(aj.substitutos.length === 1 && !aj.plantoes.some((p) => p.data === '2026-01-20' && p.status === 'LIVRE'), '4.5 spec: 12 func, 20/01, substituto entra (D6)');
const ids20 = [...new Set(e12.plantoes.filter((p) => p.data === '2026-01-20').map((p) => p.funcionarioId))];
ok(ids20.every((id) => L.ajustarDia(e12, '2026-01-20', id, { funcionarios: funcs(12), folgasAprovadas: [{ funcionarioId: id, data: '2026-01-20' }] }).substitutos.length === 1), '4.5 D6: qualquer um dos 9 do dia 20 tem substituto');
const f15 = funcs(15); const e15 = { ano: 2026, mes: 1, plantoes: L.gerarEscala({ ano: 2026, mes: 1, funcionarios: f15, folgasAprovadas: [] }).plantoes };
let algumSub = 0; L.diasDoMes(2026, 1).forEach((d) => { const q = e15.plantoes.find((p) => p.data === d).funcionarioId; const r = L.ajustarDia(e15, d, q, { funcionarios: f15, folgasAprovadas: [{ funcionarioId: q, data: d }] }); if (r.substitutos.length) { algumSub++; checar(r.plantoes, 15, [{ funcionarioId: q, data: d }], '4.5 15 func ' + d); } });
ok(algumSub > 0, '4.5 com 15 func: substituto entra (' + algumSub + ' dias)');
// 4.5b: 11 func, 2 approved folgas on 20th -> nobody can replace
const fol2 = [{ funcionarioId: 1, data: '2026-01-20' }, { funcionarioId: 2, data: '2026-01-20' }];
const e11 = { ano: 2026, mes: 1, plantoes: L.gerarEscala({ ano: 2026, mes: 1, funcionarios: funcs(11), folgasAprovadas: fol2 }).plantoes };
const carla = e11.plantoes.find((p) => p.data === '2026-01-20' && p.funcionarioId != null).funcionarioId;
const aj2 = L.ajustarDia(e11, '2026-01-20', carla, { funcionarios: funcs(11), folgasAprovadas: fol2.concat([{ funcionarioId: carla, data: '2026-01-20' }]) });
ok(e11.plantoes.filter((p) => p.status === 'LIVRE').length === 0, 'D6 1.1: 11 func + 2 folgas no dia 20 sem vagas livres (vale a tentativa B)');
checar(e11.plantoes, 11, fol2, '11 func + 2 folgas', 6);
const vL = aj2.plantoes.filter((p) => p.data === '2026-01-20' && p.status === 'LIVRE');
ok(vL.length === 1 && vL[0].motivo === 'FUNCIONARIOS_DE_FOLGA', '4.5b vaga LIVRE com motivo de folga');
// 4.4 / RN4: Bruno works 11..16 -> cannot enter on 10
const mk = { ano: 2026, mes: 1, plantoes: [] };
L.diasDoMes(2026, 1).forEach((d) => L.TURNOS.forEach((t) => [1, 2, 3].forEach((vg) => mk.plantoes.push({ data: d, turno: t, vaga: vg, funcionarioId: null, status: 'LIVRE', motivo: 'X' }))));
const set = (d, t, vg, id) => { const p = mk.plantoes.find((x) => x.data === d && x.turno === t && x.vaga === vg); p.funcionarioId = id; p.status = 'OCUPADO'; p.motivo = null; };
for (let dd = 11; dd <= 16; dd++) set('2026-01-' + dd, 'MANHA', 1, 2); // Bruno=2
set('2026-01-10', 'MANHA', 1, 1); // Ana=1 on 10, leaves
const aj3 = L.ajustarDia(mk, '2026-01-10', 1, { funcionarios: [{ id: 1, ordem: 1 }, { id: 2, ordem: 2 }], folgasAprovadas: [{ funcionarioId: 1, data: '2026-01-10' }] });
ok(!aj3.plantoes.some((p) => p.data === '2026-01-10' && p.funcionarioId === 2), '4.4 Bruno não entra no dia 10 (7 seguidos)');
const mk2 = { ano: 2026, mes: 1, plantoes: mk.plantoes.map((p) => Object.assign({}, p)) };
const p16 = mk2.plantoes.find((p) => p.data === '2026-01-16' && p.funcionarioId === 2); p16.funcionarioId = null; p16.status = 'LIVRE'; p16.motivo = 'X';
const aj5 = L.ajustarDia(mk2, '2026-01-10', 1, { funcionarios: [{ id: 1, ordem: 1 }, { id: 2, ordem: 2 }], folgasAprovadas: [{ funcionarioId: 1, data: '2026-01-10' }] });
ok(aj5.plantoes.some((p) => p.data === '2026-01-10' && p.funcionarioId === 2), '4.4 Bruno 11–15 pode entrar no dia 10 (6 seguidos)');
const aj4 = L.ajustarDia(e12, '2026-01-20', 999, { funcionarios: funcs(12), folgasAprovadas: [] });
ok(!aj4.mudou && aj4.plantoes === e12.plantoes, 'borda: sem plantão no dia, nada muda');

// ---------------- Permissions ----------------
const A = { id: 1, perfil: 'ADMIN', unidadeId: null, ativo: true }, G = { id: 2, perfil: 'GESTOR', unidadeId: 1, ativo: true }, F = { id: 4, perfil: 'FUNCIONARIO', unidadeId: 1, ativo: true };
ok(L.pode(F, 'CONSULTAR_ESCALA', { unidadeId: 1 }) && !L.pode(F, 'GERAR_ESCALA', { unidadeId: 1 }) && !L.pode(F, 'CADASTRAR_FUNCIONARIO', { unidadeId: 1 }), '3.1');
ok(L.pode(G, 'CADASTRAR_FUNCIONARIO', { unidadeId: 1 }) && !L.pode(G, 'CADASTRAR_FUNCIONARIO', { unidadeId: 2 }) && !L.pode(G, 'CADASTRAR_FOLGA', { unidadeId: 2 }), '3.2');
ok(L.pode(A, 'CADASTRAR_UNIDADE') && L.pode(A, 'CADASTRAR_GESTOR') && !L.pode(G, 'CADASTRAR_UNIDADE'), '3.3');
ok(L.pode(A, 'GERAR_ESCALA', { unidadeId: 2 }) && L.pode(A, 'CONSULTAR_ESCALA', { unidadeId: 2 }), '3.4');
ok(!L.pode(G, 'GERAR_ESCALA', { unidadeId: 2 }), '3.5');
ok(L.pode(G, 'VER_DADOS_PESSOAIS', { id: 9, perfil: 'FUNCIONARIO', unidadeId: 1 }) && !L.pode(G, 'VER_DADOS_PESSOAIS', { id: 9, perfil: 'FUNCIONARIO', unidadeId: 2 }), '5.3');
ok(!L.pode(F, 'VER_DADOS_PESSOAIS', { id: 9, perfil: 'FUNCIONARIO', unidadeId: 1 }) && L.pode(F, 'VER_DADOS_PESSOAIS', F), '5.4/5.5');
ok(L.pode(A, 'VER_DADOS_PESSOAIS', { id: 9, perfil: 'FUNCIONARIO', unidadeId: 2 }), '5.6');

// ---------------- Template hole check ----------------
const loops = []; const holes = [];
const tagRe = /<sc-for\s+list="\{\{\s*([\w.]+)\s*\}\}"\s+as="(\w+)"|\{\{\s*([^}]+?)\s*\}\}/g;
let mm; while ((mm = tagRe.exec(template))) { if (mm[1]) loops.push({ list: mm[1], as: mm[2] }); else holes.push(mm[3]); }
const badExpr = holes.filter((h) => !/^[\w$.]+$/.test(h));
ok(badExpr.length === 0, 'holes são só caminhos: ' + badExpr.join(','));
const asMap = {}; loops.forEach((l) => { (asMap[l.as] = asMap[l.as] || []).push(l.list); });
const resolve = (obj, path) => { const ks = path.split('.'); const go = (o, i) => { if (o === undefined || o === null) return i === ks.length ? o : undefined; if (i === ks.length) return o; if (ks[i] === '0' && Array.isArray(o)) { for (const it of o) { const r = go(it, i + 1); if (r !== undefined) return r; } return undefined; } return go(o[ks[i]], i + 1); }; return go(obj, 0); };
function expandAll(path) { const root = path.split('.')[0]; if (root === 'true' || root === 'false') return []; if (asMap[root]) { const r = []; asMap[root].forEach((lp) => expandAll(lp).forEach((x) => r.push(x + '.0' + path.slice(root.length)))); return r; } return [path]; }
const expand = (h) => expandAll(h).length ? expandAll(h) : null;
const vistos = new Set();
function registrar(vals) { holes.forEach((h) => { const ps = expand(h); if (!ps) return; if (ps.some((p) => { const lst = resolve(vals, p.split('.0')[0]); return resolve(vals, p) !== undefined; })) vistos.add(h); }); }

// ---------------- UI flows ----------------
const novo = () => { const c = new Component({ accent: '#C2185B' }); return c; };
const rv = (c) => { const v = c.renderVals(); registrar(v); return v; };
const app = novo(); let v = rv(app);
ok(v.isLogin && !v.isApp, 'começa no login');
v.onLgUsuario(ev('ana')); v = rv(app); v.onLgSenha(ev('errada')); v = rv(app); v.entrar(ev()); v = rv(app);
ok(v.temLgErro && v.lgErro === 'Usuário ou senha incorretos.', 'login senha errada');
v.onLgSenha(ev('1234')); v = rv(app); v.entrar(ev()); v = rv(app);
ok(v.isApp && v.meNome === 'Ana Souza', 'login funcionária');
ok(!v.esc.mostraGerar, '3.1 funcionário não vê gerar');
ok(v.nav.map((n) => n.label).join() === 'Escala,Folgas,Meus dados', '3.1 funcionário não vê cadastros');
ok(v.esc.temEscala && v.dia.turnos.length === 3, '2.1 consulta dia com 3 turnos');
ok(v.dia.turnos.every((t) => t.pessoas.length === 3), '2.1 3 nomes por turno (Central, 12 ativos)');
ok(!JSON.stringify(v.dia).match(/@|\d{3}\.\d{3}/), '5.4 escala sem e-mail/CPF');
ok(v.esc.resumo.length === 3, 'resumo do funcionário');
// Lista por funcionário (alternativa B) vista pela funcionária
const anaL = v.esc.linhas.find((l) => l.voce);
ok(v.esc.linhas.length === 12 && anaL && anaL.nome === 'Ana Souza', 'lista mostra os 12 ativos com nome completo e marca "Você"');
ok(anaL.cels.length === L.diasDoMes(app.state.ano, app.state.mes).length && Number(anaL.total) === anaL.cels.filter((c) => /^[MTN]$/.test(c.t)).length, 'linha tem todos os dias e o total confere');
ok(anaL.cels.some((c) => c.t === 'F'), 'folga aprovada aparece como F');
ok(!JSON.stringify(v.esc.linhas).match(/@|\d{3}\.\d{3}/), '5.4 lista sem e-mail/CPF');
ok(v.esc.buscaLabel === 'Buscar pelo nome', 'funcionário busca só pelo nome');
v.esc.onBusca(ev('souza')); v = rv(app); ok(v.esc.linhas.length === 1 && v.esc.linhas[0].nome === 'Ana Souza' && v.esc.todosSel === 'false', 'busca pelo sobrenome');
v.esc.onBusca(ev('@exemplo')); v = rv(app); ok(v.esc.linhas.length === 0 && v.esc.semResultado, '5.4 funcionário não acha colega pelo e-mail');
v.esc.limparBusca(); v = rv(app); ok(v.esc.linhas.length === 12 && v.esc.todosSel === 'true' && !v.esc.semResultado, 'Todos limpa a busca');
const antes = JSON.stringify(app.state.db.escalas);
app.pedirGerar(); v = rv(app);
ok(JSON.stringify(app.state.db.escalas) === antes && /recusada/.test(v.toastTxt), '3.1 gerar chamado direto é recusado');
app.ir('equipe'); v = rv(app); ok(app.state.tela === 'escala', 'funcionário não abre equipe');
app.abrirPessoa(5); v = rv(app); ok(!v.modalAberto, '5.4 funcionário não abre dados de colega');
// Folgas
v.nav.find((n) => n.label === 'Folgas').go(); v = rv(app);
ok(v.telaFolgas && v.fol.isFunc, 'tela de folgas funcionário');
const hoje = app.state.hoje;
v.fol.onData(ev(L.addDias(hoje, 6))); v = rv(app); v.fol.enviar(ev()); v = rv(app);
ok(v.fol.temErro && v.fol.erro === 'A folga precisa ser pedida com 7 dias de antecedência.', '4.6 recusa < 7 dias');
v.fol.onData(ev(L.addDias(hoje, 7))); v = rv(app); v.fol.enviar(ev()); v = rv(app);
ok(!v.fol.temErro && v.fol.meus.some((f) => f.status === 'Pendente'), '4.1/4.6 aceito com 7 dias como pendente');
v.fol.onData(ev(L.addDias(hoje, 7))); v = rv(app); v.fol.enviar(ev()); v = rv(app);
ok(v.fol.temErro && /pendente/.test(v.fol.erro), 'RN9 pedido repetido recusado');
v.fol.onData(ev('')); v = rv(app); v.fol.enviar(ev()); v = rv(app); ok(v.fol.erro === 'Escolha o dia da folga.', 'pedido sem data');
v.nav.find((n) => n.label === 'Meus dados').go(); v = rv(app);
ok(v.md.find((x) => x.k === 'CPF').v.match(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/) && v.md.some((x) => x.k === 'E-mail') && v.md.some((x) => x.k === 'Telefone'), '5.5 meus dados');
const pedidoAna = app.state.db.folgas.find((f) => f.usuarioId === 4 && f.data === L.addDias(hoje, 7));
const dbCompart = app.state.db; // carry state to gestor session
app.sair(); v = rv(app); ok(v.isLogin, 'logout');

// Gestor
v.demos[1].go(); v = rv(app);
ok(v.meNome === 'Marcos Pereira' && v.esc.mostraGerar, 'gestor entra e vê gerar');
ok(v.nav.find((n) => n.label === 'Folgas').temBadge, 'badge de pendentes');
v.esc.gerar(); v = rv(app);
ok(v.mGerar && v.modalAberto, '1.6 pede confirmação');
const escAntes = JSON.stringify(app.state.db.escalas.find((e) => e.unidadeId === 1));
v.fecharModal(); v = rv(app);
ok(!v.modalAberto && JSON.stringify(app.state.db.escalas.find((e) => e.unidadeId === 1)) === escAntes, '1.6 cancelar não muda');
v.esc.next(); v = rv(app);
ok(v.esc.semEscala && v.esc.mostraGerar, 'mês seguinte sem escala');
v.esc.gerar(); v = rv(app);
ok(v.esc.gerando && !v.esc.semEscala && !v.esc.temEscala && v.esc.gerarDis && v.esc.gerarLabel === 'Gerando…', 'carregamento enquanto a escala é gerada');
ok(v.esc.skel.length > 0, 'esqueleto do carregamento');
const nAntesDuplo = app.state.db.escalas.length; ok(app.gerar() === false, 'não gera duas vezes ao mesmo tempo');
terminarGeracao(); v = rv(app);
ok(v.esc.temEscala && !v.esc.gerando && !v.esc.gerarDis && !v.modalAberto && /gerada/.test(v.toastTxt) && app.state.db.escalas.length === nAntesDuplo + 1, 'gera mês seguinte direto');
const nEsc = app.state.db.escalas.length;
const outroMes = JSON.stringify(app.state.db.escalas.find((e) => e.unidadeId === 1 && e.mes === app.state.mes));
v.esc.prev(); v = rv(app); v.esc.gerar(); v = rv(app); v.confirmarGerar(); v = rv(app); terminarGeracao(); v = rv(app);
ok(app.state.db.escalas.length === nEsc && JSON.stringify(app.state.db.escalas.find((e) => e.unidadeId === 1 && e.mes === (app.state.mes % 12) + 1)) === outroMes, '1.6 confirmar substitui só o mês');
app.gerar(2); v = rv(app); ok(/recusada/.test(v.toastTxt), '3.5 gestor gera outra unidade: recusado');
// Mudar de mês durante a geração: a escala vai para o mês em que foi pedida
v.esc.next(); v = rv(app); v.esc.next(); v = rv(app); const mesPedido = app.state.mes; v.esc.gerar(); v = rv(app);
v.esc.prev(); v = rv(app); ok(!v.esc.gerando && v.esc.gerarDis, 'outro mês não mostra o carregamento, mas bloqueia gerar');
terminarGeracao(); v = rv(app); ok(app.state.db.escalas.some((e) => e.unidadeId === 1 && e.mes === mesPedido) && !v.esc.gerarDis, 'escala salva no mês pedido');
v.esc.prev(); v = rv(app);
// Lista: colunas dos dias e escolha do dia
ok(v.esc.cab.length === L.diasDoMes(app.state.ano, app.state.mes).length && v.esc.livres.length === v.esc.cab.length, 'lista com todos os dias');
v.esc.cab[0].pick(); v = rv(app); ok(app.state.diaSel.endsWith('-01') && v.esc.cab[0].sel === 'true' && /1 de/.test(v.dia.titulo), 'seleciona dia 1 pelo topo da coluna');
// Gestor busca também pelo e-mail (5.3)
ok(v.esc.buscaLabel === 'Buscar por nome ou e-mail', 'gestor busca por nome ou e-mail');
const bruno = app.state.db.usuarios.find((x) => x.login === 'bruno');
v.esc.onBusca(ev(bruno.email.slice(0, 4))); v = rv(app); ok(v.esc.linhas.some((l) => l.nome === bruno.nome), 'gestor acha pelo começo do e-mail');
v.esc.onBusca(ev('xyz')); v = rv(app); ok(v.esc.semResultado && /xyz/.test(v.esc.semResultadoTxt) && /^0 de/.test(v.esc.contagem), 'busca sem resultado avisa');
v.esc.limparBusca(); v = rv(app);
// Homônimos aparecem com o nome completo, cada um na sua linha
app.setState({ db: Object.assign({}, app.state.db, { usuarios: app.state.db.usuarios.concat([Object.assign({}, bruno, { id: 900, nome: 'Ana Lima', login: 'ana.lima', email: 'ana.lima@exemplo.com.br', cpf: L.cpfCompletar('111222333') })]) }) });
v = rv(app); v.esc.onBusca(ev('ana')); v = rv(app);
ok(['Ana Lima', 'Ana Souza'].every((n) => v.esc.linhas.some((l) => l.nome === n)), 'homônimos com nome completo');
v.esc.limparBusca(); v = rv(app);
app.setState({ db: Object.assign({}, app.state.db, { usuarios: app.state.db.usuarios.filter((x) => x.id !== 900) }) }); v = rv(app);
// Folgas gestor: approve with existing escala adjusts only that day
v.nav.find((n) => n.label === 'Folgas').go(); v = rv(app);
ok(v.fol.isGestor && v.fol.pend.length >= 2, 'gestor vê pendentes (4.1)');
// create a pending in current month to test adjust
const anoM = app.state.ano, mesM = app.state.mes;
const diasMes = L.diasDoMes(anoM, mesM);
const escU1 = () => app.state.db.escalas.find((e) => e.unidadeId === 1 && e.ano === anoM && e.mes === mesM);
const alvoDia = diasMes[diasMes.length - 2];
const quem = escU1().plantoes.find((p) => p.data === alvoDia && p.funcionarioId != null).funcionarioId;
app.setState({ db: Object.assign({}, app.state.db, { folgas: app.state.db.folgas.concat([{ id: 5000, usuarioId: quem, data: alvoDia, origem: 'PEDIDA', status: 'PENDENTE', criadaEm: hoje }]) }) });
const snapshot = JSON.stringify(escU1().plantoes.filter((p) => p.data !== alvoDia));
v = rv(app); v.fol.pend.find((p) => p.dataCurta === L.fmtBR(alvoDia) && p.nome === app.usuario(quem).nome).aprovar(); v = rv(app);
ok(app.state.db.folgas.find((f) => f.id === 5000).status === 'APROVADA', '4.2 aprovado');
ok(!escU1().plantoes.some((p) => p.data === alvoDia && p.funcionarioId === quem), '4.5 aprovado sai do dia');
ok(JSON.stringify(escU1().plantoes.filter((p) => p.data !== alvoDia)) === snapshot, '4.5 outros dias iguais (tela)');
ok(/ajustado/.test(v.toastTxt), 'toast de ajuste');
// recusar
const pend2 = v.fol.pend[0]; const id2 = app.state.db.folgas.find((f) => f.status === 'PENDENTE' && app.usuario(f.usuarioId).nome === pend2.nome && L.fmtBR(f.data) === pend2.dataCurta).id;
pend2.recusar(); v = rv(app);
ok(app.state.db.folgas.find((f) => f.id === id2).status === 'RECUSADA', '4.3 recusado');
app.decidir(id2, true); v = rv(app); ok(/já foi decidido/.test(v.toastTxt), 'não decide duas vezes');
// cadastrar folga
v.fol.tabs[1].go(); v = rv(app); ok(v.fol.tabCad, 'aba cadastrar');
v.fol.cadastrar(ev()); v = rv(app); ok(v.fol.cfErro === 'Escolha o funcionário.', 'cadastro folga sem pessoa');
v.fol.pessoas[2].pick(); v = rv(app); v.fol.cadastrar(ev()); v = rv(app); ok(v.fol.cfErro === 'Escolha o dia da folga.', 'cadastro folga sem data');
v.fol.onCfData(ev(L.addDias(hoje, 1))); v = rv(app); v.fol.cadastrar(ev()); v = rv(app);
ok(!v.fol.temCfErro && /cadastrada/.test(v.toastTxt), 'RN10 folga do gestor sem antecedência');
v.fol.onCfData(ev(L.addDias(hoje, 1))); v = rv(app); v.fol.cadastrar(ev()); v = rv(app); ok(/já tem folga aprovada/.test(v.fol.cfErro), 'folga duplicada');
v.fol.tabs[2].go(); v = rv(app); ok(v.fol.tabHist && v.fol.hist.length > 0, 'histórico');
// Equipe
v.nav.find((n) => n.label === 'Equipe').go(); v = rv(app);
ok(v.telaEquipe && v.eq.lista.length === 12 && v.eq.lista.every((p) => /@/.test(p.sub)), '3.2/5.3 equipe só da unidade, com contato');
v.eq.status[1].pick(); v = rv(app); ok(v.eq.lista.length === 1 && v.eq.lista[0].nome === 'Otávio Prado', 'filtro desativados');
v.eq.status[2].pick(); v = rv(app); v.eq.onBusca(ev('ANA')); v = rv(app); ok(v.eq.lista.length === 1, 'busca sem acento/caixa');
v.eq.onBusca(ev('zzz')); v = rv(app); ok(v.eq.vazio, 'busca vazia');
v.eq.onBusca(ev('')); v = rv(app);
v.eq.lista[0].abrir(); v = rv(app); ok(v.mPessoa && v.mp.campos.some((f) => f.k === 'E-mail') && v.mp.podeEditar, '5.3 gestor abre funcionário');
v.fecharModal(); v = rv(app);
app.abrirPessoa(app.state.db.usuarios.find((x) => x.unidadeId === 2 && x.perfil === 'FUNCIONARIO').id); v = rv(app);
ok(!v.modalAberto && /recusada/.test(v.toastTxt), '5.3 funcionário de outra unidade recusado');
v.eq.novo(); v = rv(app); ok(v.mForm && v.fm.titulo === 'Novo funcionário', 'abre formulário');
v.fm.salvar(ev()); v = rv(app); ok(v.fm.temErros && v.fm.e.cpf.msg === 'CPF inválido' && v.fm.e.nome.tem && v.fm.e.senha.tem, '5.1 validações');
const otavio = app.state.db.usuarios.find((x) => x.login === 'otavio');
v.fm.on.nome(ev('Pedro Alves')); v = rv(app); v.fm.on.cpf(ev(otavio.cpf)); v = rv(app);
v.fm.on.email(ev('ana.souza@exemplo.com.br')); v = rv(app); v.fm.on.telefone(ev('11987654321')); v = rv(app);
v.fm.on.login(ev('pedro')); v = rv(app); v.fm.on.senha(ev('1234')); v = rv(app);
ok(v.fm.v.cpf === L.mascaraCPF(otavio.cpf) && v.fm.v.telefone === '(11) 98765-4321', 'máscaras no formulário');
v.fm.salvar(ev()); v = rv(app);
ok(/já está cadastrado/.test(v.fm.e.cpf.msg) && /desativado/.test(v.fm.e.cpf.msg), '5.2 CPF de desativado');
ok(v.fm.e.email.msg === 'Este e-mail já está cadastrado.', '5.2 e-mail de ativo');
v.fm.on.cpf(ev('529.982.247-25')); v = rv(app); v.fm.on.cpf(ev('529.982.247-26')); v = rv(app); v.fm.salvar(ev()); v = rv(app);
ok(v.fm.e.cpf.msg === 'CPF inválido', '5.1 DV errado');
v.fm.on.cpf(ev('111.111.111-11')); v = rv(app); v.fm.salvar(ev()); v = rv(app); ok(v.fm.e.cpf.msg === 'CPF inválido', '5.1 repetido');
v.fm.on.cpf(ev('529.982.247-25')); v = rv(app); v.fm.on.email(ev('pedro.alves@exemplo.com.br')); v = rv(app); v.fm.salvar(ev()); v = rv(app);
ok(!v.modalAberto && app.state.db.usuarios.some((x) => x.login === 'pedro' && x.unidadeId === 1 && x.perfil === 'FUNCIONARIO'), 'cadastra funcionário');
const pedro = app.state.db.usuarios.find((x) => x.login === 'pedro');
const escAntesDes = JSON.stringify(app.state.db.escalas);
app.abrirPessoa(pedro.id); v = rv(app); v.mp.alternar(); v = rv(app);
ok(!app.usuario(pedro.id).ativo && JSON.stringify(app.state.db.escalas) === escAntesDes, 'RN12 desativar não muda escalas');
ok(v.mp.inativo && v.mp.alternarLabel === 'Reativar cadastro', 'modal mostra desativado');
v.mp.editar(); v = rv(app); ok(v.mForm && !v.fm.novo && v.fm.v.nome === 'Pedro Alves', 'editar abre preenchido');
v.fm.on.nome(ev('Pedro Alves Lima')); v = rv(app); v.fm.salvar(ev()); v = rv(app);
ok(app.usuario(pedro.id).nome === 'Pedro Alves Lima' && !v.modalAberto, 'edição salva (sem duplicar CPF próprio)');
app.ir('unidades'); v = rv(app); ok(app.state.tela !== 'unidades', 'gestor não abre unidades');
app.novaUnidade(); v = rv(app); ok(!v.modalAberto, 'gestor não cria unidade');
// keyboard/esc
app.abrirPessoa(pedro.id); v = rv(app); v.modalKey({ key: 'Escape', stopPropagation() {} }); v = rv(app); ok(!v.modalAberto, 'Esc fecha modal');
app.sair();

// Gestora unidade Norte (8 funcionários)
v = rv(app); v.demos[2].go(); v = rv(app);
ok(v.esc.bannerInsuf && v.esc.temEscala, 'aviso de insuficientes na Norte');
const tInc = v.dia.turnos.find((t) => t.incompleto);
ok(tInc && /insuficientes na unidade/.test(tInc.faltaTxt) && tInc.livres.length > 0, '2.2 turno incompleto com motivo e vagas (tela)');
ok(v.esc.livres.some((x) => x.t) && Number(v.esc.livresTot) > 0, 'lista mostra as vagas livres por dia');
app.sair();

// Admin
v = rv(app); v.demos[0].go(); v = rv(app);
ok(v.esc.isAdmin && v.esc.unidades.length === 3, 'admin escolhe unidade');
v.esc.unidades[1].pick(); v = rv(app); ok(v.esc.unidadeNome === 'Unidade Norte' && v.esc.mostraGerar, '3.4 admin consulta outra unidade');
v.esc.gerar(); v = rv(app); v.confirmarGerar(); v = rv(app); terminarGeracao(); v = rv(app); ok(/gerada/.test(v.toastTxt), '3.4 admin gera outra unidade');
v.esc.unidades[2].pick(); v = rv(app); ok(v.esc.semEscala && v.esc.bannerInsuf, 'Unidade Sul vazia');
v.nav.find((n) => n.label === 'Unidades').go(); v = rv(app);
ok(v.telaUnidades && v.un.lista.length === 3, 'lista unidades');
v.un.lista[0].excluir(); v = rv(app); ok(!v.modalAberto && /Não é possível excluir/.test(v.toastTxt), 'RN15 recusa excluir com usuários');
v.un.lista[2].excluir(); v = rv(app); ok(v.mExcluir && v.mxNome === 'Unidade Sul', 'confirmação de exclusão');
v.confirmarExcluir(); v = rv(app); ok(app.state.db.unidades.length === 2 && v.un.lista.length === 2, 'exclui unidade vazia');
v.un.nova(); v = rv(app); v.um.salvar(ev()); v = rv(app); ok(v.um.temErro, 'unidade sem nome');
v.um.onNome(ev('central paulista')); v = rv(app); v.um.salvar(ev()); v = rv(app); ok(/Já existe/.test(v.um.erro), 'unidade nome duplicado');
v.um.onNome(ev('Unidade Leste')); v = rv(app); v.um.salvar(ev()); v = rv(app); ok(!v.modalAberto && v.un.lista.length === 3, 'cria unidade');
v.un.lista[2].renomear(); v = rv(app); v.um.onNome(ev('Unidade Leste 2')); v = rv(app); v.um.salvar(ev()); v = rv(app);
ok(app.state.db.unidades.some((x) => x.nome === 'Unidade Leste 2'), 'renomeia unidade');
v.un.lista[1].ver(); v = rv(app); ok(v.telaEscala && v.esc.unidadeNome === 'Unidade Norte', 'ver escala a partir da unidade');
v.nav.find((n) => n.label === 'Pessoas').go(); v = rv(app);
ok(v.eq.isAdmin && v.eq.lista.length > 20, 'admin vê pessoas de todas as unidades');
v.eq.perfis[1].pick(); v = rv(app); ok(v.eq.lista.every((p) => /Gestor/.test(p.sub)), 'filtro gestores');
v.eq.perfis[0].pick(); v = rv(app); v.eq.unidades[2].pick(); v = rv(app); ok(v.eq.lista.every((p) => /Norte/.test(p.sub)), 'filtro unidade');
v.eq.lista.find((p) => !/Gestor/.test(p.sub)).abrir(); v = rv(app);
ok(v.mPessoa && v.mp.campos.find((f) => f.k === 'CPF').v.length === 14 && !v.mp.podeEditar, '5.6 admin vê CPF/contato; não edita funcionário');
v.fecharModal(); v = rv(app);
v.eq.novo(); v = rv(app); ok(v.fm.titulo === 'Novo gestor' && v.fm.escolheUnidade, 'admin cria gestor');
v.fm.on.nome(ev('Sofia Rezende')); v = rv(app); v.fm.on.cpf(ev(L.cpfCompletar('987654321'))); v = rv(app);
v.fm.on.email(ev('sofia@exemplo.com.br')); v = rv(app); v.fm.on.telefone(ev('2133334444')); v = rv(app); v.fm.on.login(ev('sofia')); v = rv(app); v.fm.on.senha(ev('abcd')); v = rv(app);
v.fm.salvar(ev()); v = rv(app); ok(v.fm.e.unidade.tem, 'gestor exige unidade');
v.fm.unidades[2].pick(); v = rv(app); v.fm.salvar(ev()); v = rv(app);
const sofia = app.state.db.usuarios.find((x) => x.login === 'sofia');
ok(sofia && sofia.perfil === 'GESTOR' && !v.modalAberto, '3.3 gestor criado');
app.abrirPessoa(sofia.id); v = rv(app); ok(v.mp.podeEditar, 'admin edita gestor'); v.mp.alternar(); v = rv(app); ok(!app.usuario(sofia.id).ativo, '3.3 desativa gestor');
v.fecharModal(); app.sair(); v = rv(app);
v.onLgUsuario(ev('sofia')); v = rv(app); v.onLgSenha(ev('abcd')); v = rv(app); v.entrar(ev()); v = rv(app); ok(/desativado/.test(v.lgErro), 'desativado não entra');
// new gestor login works after reactivation
app.setState({ db: Object.assign({}, app.state.db, { usuarios: app.state.db.usuarios.map((x) => (x.id === sofia.id ? Object.assign({}, x, { ativo: true }) : x)) }) });
v = rv(app); v.entrar(ev()); v = rv(app); ok(v.isApp && v.meNome === 'Sofia Rezende' && v.esc.semEscala, 'novo gestor entra na unidade nova');
v.nav.find((n) => n.label === 'Equipe').go(); v = rv(app); ok(v.eq.lista.length === 0 && v.eq.bannerInsuf, 'equipe vazia com aviso');
// Erro na geração (prop geracao = falha): nada é salvo, a escala anterior continua
const appF = new Component({ accent: '#C2185B', geracao: 'falha' }); v = rv(appF); v.demos[1].go(); v = rv(appF);
const escF = JSON.stringify(appF.state.db.escalas);
v.esc.gerar(); v = rv(appF); v.confirmarGerar(); v = rv(appF); terminarGeracao(); v = rv(appF);
ok(v.esc.temErro && !v.esc.gerando && v.esc.temEscala && /continua valendo/.test(v.esc.erroMantida) && JSON.stringify(appF.state.db.escalas) === escF, 'erro na geração mantém a escala anterior');
v.esc.tentarDeNovo(); v = rv(appF); ok(v.esc.gerando && !v.esc.temErro, 'tentar de novo volta ao carregamento');
terminarGeracao(); v = rv(appF); v.esc.fecharErro(); v = rv(appF); ok(!v.esc.temErro, 'fechar o erro');
v.esc.next(); v = rv(appF); v.esc.gerar(); v = rv(appF); terminarGeracao(); v = rv(appF);
ok(v.esc.temErro && v.esc.semEscala && /Nenhuma escala foi salva/.test(v.esc.erroMantida), 'erro em mês sem escala');
v.esc.prev(); v = rv(appF); ok(!v.esc.temErro, 'o erro fica no mês em que aconteceu');
// validarEscala confere as regras
const vEnt = { ano: 2026, mes: 1, funcionarios: funcs(12), folgasAprovadas: [] }; const vOk = L.gerarEscala(vEnt).plantoes;
ok(L.validarEscala(vEnt, vOk), 'validarEscala aceita escala gerada');
ok(L.validarEscala({ ano: 2026, mes: 1, folgasAprovadas: [] }, L.gerarEscala({ ano: 2026, mes: 1, funcionarios: [], folgasAprovadas: [] }).plantoes), 'validarEscala aceita unidade vazia (tudo LIVRE)');
ok(!L.validarEscala(vEnt, vOk.slice(1)), 'validarEscala recusa vaga faltando');
const vDup = vOk.map((p) => Object.assign({}, p)); const d0 = vDup.filter((p) => p.data === '2026-01-01'); d0[1].funcionarioId = d0[0].funcionarioId;
ok(!L.validarEscala(vEnt, vDup), 'validarEscala recusa pessoa duas vezes no dia');
ok(!L.validarEscala({ ano: 2026, mes: 1, folgasAprovadas: [{ funcionarioId: vOk[0].funcionarioId, data: vOk[0].data }] }, vOk), 'validarEscala recusa plantão em folga aprovada');
const sete = vOk.map((p) => Object.assign({}, p)); const quem7 = 99;
L.diasDoMes(2026, 1).slice(0, 7).forEach((d) => { sete.find((p) => p.data === d && p.vaga === 1 && p.turno === 'MANHA').funcionarioId = quem7; });
ok(!L.validarEscala(vEnt, sete), 'validarEscala recusa 7 dias seguidos');
// Muitos e poucos dados: equipe de 40 e de 1 na Central Paulista (prop equipe)
const app40 = new Component({ accent: '#C2185B', equipe: '40' }); v = rv(app40); v.demos[1].go(); v = rv(app40);
ok(v.esc.linhas.length === 40 && v.esc.cab.length === L.diasDoMes(app40.state.ano, app40.state.mes).length, 'equipe de 40: uma linha por pessoa');
ok(Number(v.esc.livresTot) === 0 && !v.esc.bannerInsuf, 'equipe de 40: escala completa, sem aviso');
ok(new Set(app40.state.db.usuarios.map((x) => x.login)).size === app40.state.db.usuarios.length && new Set(app40.state.db.usuarios.map((x) => x.cpf)).size === app40.state.db.usuarios.length, 'equipe de 40: logins e CPFs únicos');
ok(v.esc.linhas.every((l) => Number(l.total) > 0), 'equipe de 40: todos têm plantão');
v.esc.onBusca(ev('azevedo')); v = rv(app40); ok(v.esc.linhas.length === 14, 'equipe de 40: busca filtra a lista longa');
const app1 = new Component({ accent: '#C2185B', equipe: '1' }); v = rv(app1); v.demos[1].go(); v = rv(app1);
ok(v.esc.linhas.length === 1 && v.esc.bannerInsuf && /1 funcionário ativo/.test(v.esc.bannerTxt), 'equipe de 1: uma linha e aviso de insuficientes');
ok(v.esc.livres.every((x) => Number(x.t) >= 8) && v.esc.livres.some((x) => x.t === '9') && v.dia.turnos.filter((t) => t.incompleto).length >= 2, 'equipe de 1: 8 ou 9 vagas livres por dia (folga após 6 seguidos), turnos incompletos');
ok(v.esc.contagem === '1 funcionário', 'equipe de 1: contagem no singular');
// a11y
v.fonteMais(); v = rv(app); v.fonteMais(); v = rv(app); v.fonteMais(); v = rv(app); v.fonteMais(); v = rv(app); ok(v.fontePx === '22px' && v.fonteMaxDis, 'fonte máxima');
v.toggleContraste(); v = rv(app); ok(v.contrasteStr === 'true' && v.c.muted === '#2B2328', 'alto contraste');
// Every screen x role visited -> remaining unresolved holes
const naoVistos = holes.filter((h) => expand(h) && !vistos.has(h));
ok(naoVistos.length === 0, 'holes não resolvidos: ' + [...new Set(naoVistos)].join(', '));

console.log('Passaram: ' + pass + ' | Falharam: ' + fail);
falhas.forEach((f) => console.log('  FALHOU: ' + f));
process.exit(fail ? 1 : 0);
