/* Busca do Acervo, fora da página (Web Worker): carrega os índices, procura e ordena sem travar a digitação.
   Recebe {id, q, f} (f = grupo escolhido ou "") e responde {id, q, grupos: [{k, n, itens}], falta, quis}. */
const lim = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, " ").replace(/z/g, "s").replace(/y/g, "i"); /* Joãozinho = Joãosinho, Yemanjá = Iemanjá */
const junta = s => " " + lim(s).replace(/ +/g, " ").trim() + " ";
const anoDe = a => a.replace(/^.*-/, ""), ehSP = a => a.startsWith("sp-");
const pega = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); });
let base = null, sambas = null, alas = null, pBase = null, pResto = null, ultima = 0, frouxa = false;

function preparaBase(j) {
  const esc = new Map();
  const desfiles = j.d.map(([a, s, nome, en, cv]) => {
    const k = s + (ehSP(a) ? "|sp" : ""), ano = anoDe(a); let e = esc.get(k);
    if (!e) esc.set(k, e = { s, sp: ehSP(a), nome, ano: 0, n: 0, nomes: new Set() });
    e.n++; e.nomes.add(junta(nome)); if (+ano >= e.ano) { e.ano = +ano; e.nome = nome; }
    return { a, s, nome, en, cv, ano, fe: junta(en), fn: junta(nome), fc: junta(cv) }; });
  return { desfiles, anos: [...new Set(j.d.map(x => x[0]))], escolas: [...esc.values()].map(e => ({ ...e, f: [...e.nomes] })),
    pessoas: j.p.map(([t, k, n, q]) => ({ t, k, n, q, f: junta(n) })), trabalhos: j.t.map(([id, t, au, ano]) => ({ id, t, au, ano, f: junta(t), fa: junta(au) })) };
}
const carregaBase = () => pBase ||= pega("data/busca.json").then(j => { base = preparaBase(j); }).catch(() => { pBase = null; });
const carregaResto = () => pResto ||= Promise.all([
  pega("data/busca-alas.json").then(j => { alas = j.flatMap(([a, s, nome, l]) => l.map(([t, i, tit, tipo]) => ({ a, s, nome, t, i, tit, tipo, ano: anoDe(a), f: junta(tit), fn: junta(nome) }))); }),
  pega("data/busca-sambas.json").then(j => { sambas = j.map(([a, s, nome, au, l]) => ({ a, s, nome, au, l, ano: anoDe(a), f: " " + lim(l) + " ", fn: junta(nome), fa: junta(au) })); }),
]).catch(() => { pResto = null; });

/* palavra: começo de palavra; só quando nada é achado (frouxa) vale também o meio */
const tem = (f, p) => f.includes(frouxa ? p : " " + p);
/* quanto o texto combina com a busca: igual > começa igual > frase inteira > todas as palavras */
function nota(f, frase, ps) {
  if (f === " " + frase + " ") return 100;
  if (f.startsWith(" " + frase + " ")) return 85;
  if (f.startsWith(" " + frase)) return 75;
  if (f.includes(" " + frase + " ")) return 65;
  if (f.includes(" " + frase)) return 55;
  return ps.every(p => tem(f, p)) ? 35 : 0;
}
const recente = (x, y) => y.ano - x.ano;
const ordena = l => l.sort((x, y) => y.v - x.v || recente(x, y));

function trecho(x, frase, ps) {
  let i = -1, n = frase.length;
  const m = new RegExp("(?:^| )" + frase.replace(/ /g, " +")).exec(x.f); if (m) { i = m.index; n = m[0].length; }
  else { i = x.f.indexOf(" " + ps[0]); n = ps[0].length; }
  if (i < 0) return "";
  const ini = Math.max(0, i - 40), fim = Math.min(x.l.length, i + n + 60);
  let t = x.l.slice(ini, fim); if (ini) t = t.replace(/^\S*\s/, ""); if (fim < x.l.length) t = t.replace(/\s\S*$/, "");
  return (ini ? "…" : "") + t.replace(/^[\s/]+|[\s/]+$/g, "") + (fim < x.l.length ? "…" : "");
}

function procura(q) {
  const todas = junta(q).trim().split(" ").filter(Boolean), anos = todas.filter(p => /^(19|20)\d\d$/.test(p));
  const ano = anos.length === 1 && base.anos.some(a => anoDe(a) === anos[0]) ? anos[0] : "";
  const ps = ano ? todas.filter(p => p !== ano) : todas, frase = ps.join(" "), g = {};
  const noAno = x => !ano || x.ano === ano;
  if (ano && !ps.length) g.anos = base.anos.filter(a => anoDe(a) === ano).map(a => ({ a }));
  if (!ps.length) return g;
  if (!ano) {
    g.escolas = base.escolas.map(e => ({ e, v: Math.max(...e.f.map(f => nota(f, frase, ps))) })).filter(x => x.v).sort((x, y) => (y.v + Math.min(y.e.n, 60) / 2) - (x.v + Math.min(x.e.n, 60) / 2))
      .map(({ e }) => ({ s: e.s, sp: e.sp, nome: e.nome, n: e.n }));
    g.pessoas = base.pessoas.map(p => ({ ...p, v: nota(p.f, frase, ps) + Math.min(p.q, 40) / 4 * (nota(p.f, frase, ps) ? 1 : 0) })).filter(x => x.v).sort((x, y) => y.v - x.v).map(({ t, k, n, q }) => ({ t, k, n, q }));
  }
  /* desfiles: pelo enredo, ou combinando escola + ano, escola + carnavalesco… Só o nome da escola ou da pessoa não lista tudo: isso está na página dela */
  g.enredos = ordena(base.desfiles.filter(noAno).map(x => { let v = nota(x.fe, frase, ps);
    if (!v) { const so = ps.every(p => tem(x.fn, p)) || ps.every(p => tem(x.fc, p));
      if (so ? ano : ps.length > 1 && ps.some(p => tem(x.fn, p)) && [x.fe, x.fc].some(f => ps.every(p => tem(x.fn, p) || tem(f, p)))) v = so ? 90 : 45; }
    return { a: x.a, s: x.s, nome: x.nome, en: x.en, cv: ps.some(p => tem(x.fc, p)) ? x.cv : "", ano: x.ano, v }; }).filter(x => x.v));
  if (sambas && frase.length > 2) {
    const rx = new RegExp(" " + frase.replace(/ /g, " +"));
    g.sambas = ordena(sambas.filter(noAno).map(x => { const ve = rx.test(x.f), au = !ve && ps.every(p => tem(x.fa, p));
      let v = ve ? (ps.length > 1 ? 70 : 50) + verso(x, rx) + (/^(sp-)?\d{4}$/.test(x.a) ? 3 : 0) : au ? (ps.length > 1 ? 60 : 40) : 0;
      if (!v && ps.length > 1 && ps.every(p => tem(x.f, p) || tem(x.fn, p))) v = ps.every(p => tem(x.fn, p)) ? 0 : 30;
      if (!v && ano && ps.every(p => tem(x.fn, p))) v = 40;
      return { x, v, au, ano: x.ano }; }).filter(x => x.v)).map(({ x, au }) => ({ a: x.a, s: x.s, nome: x.nome, au: au ? x.au : "", get tr() { return au ? "" : trecho(x, frase, ps); } }));
  }
  if (alas && frase.length > 2) g.alas = ordena(alas.filter(noAno).map(x => { let v = nota(x.f, frase, ps);
    if (!v && ps.length > 1 && !ps.every(p => tem(x.fn, p)) && ps.every(p => tem(x.f, p) || tem(x.fn, p))) v = 45;
    return { a: x.a, s: x.s, nome: x.nome, t: x.t, i: x.i, tit: x.tit, tipo: x.tipo, ano: x.ano, v }; }).filter(x => x.v));
  g.academia = ordena(base.trabalhos.filter(x => !ano || String(x.ano) === ano).map(x => ({ ...x, v: Math.max(nota(x.f, frase, ps), nota(x.fa, frase, ps)) })).filter(x => x.v)).map(({ id, t, au, ano }) => ({ id, t, au, ano }));
  return g;
}

/* nada encontrado: o nome de escola ou de pessoa mais parecido (até 2 letras trocadas) */
function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; }
  return p[b.length];
}
function parecido(q) {
  const f = junta(q).trim(); if (f.length < 4) return "";
  let m = f.length > 6 ? 3 : 2, r = "", peso = 0;
  const testa = (txt, nome, n) => { const d = dist(f, txt, 2); if (d < m || (d === m && r && n > peso)) { m = d; r = nome; peso = n; } };
  for (const e of base.escolas) { const t = junta(e.nome).trim(); testa(t, e.nome, e.n + 100); t.split(" ").forEach(w => w.length > 4 && testa(w, e.nome, e.n + 50)); }
  for (const p of base.pessoas) testa(p.f.trim(), p.n, p.q);
  return r;
}

/* o que foi escrito é um verso inteiro do samba (+20) ou o começo de um (+5)? Então ele vem antes de quem só cita as palavras no meio */
function verso(x, rx) {
  const m = rx.exec(x.f), fim = m.index + m[0].length;
  if (!/(^|\/)[^\p{L}\p{N}]*$/u.test(x.l.slice(Math.max(0, m.index - 6), m.index))) return 0;
  return /^[^\p{L}\p{N}/]*(\/|$)/u.test(x.l.slice(fim, fim + 8)) ? 20 : 5;
}

const ORDEM = ["anos", "escolas", "pessoas", "enredos", "sambas", "alas", "academia"];
onmessage = async ({ data: { id, q, f } }) => {
  if (!id) { await carregaBase(); carregaResto(); return; }
  ultima = id; await carregaBase(); carregaResto();
  if (id !== ultima) return;
  if (!base) return postMessage({ id, q, erro: true });
  const manda = falta => { frouxa = false; let g = procura(q), quis = "";
    const vazio = () => !ORDEM.some(k => g[k] && g[k].length);
    if (vazio() && !falta) { quis = parecido(q); if (!quis) { frouxa = true; g = procura(q); frouxa = false; } }
    postMessage({ id, q, falta, quis, grupos: ORDEM.filter(k => g[k] && g[k].length).map(k => ({ k, n: g[k].length, itens: g[k].slice(0, f === k ? 80 : 12).map(x => ({ ...x })) })) }); };
  const falta = !(sambas && alas); manda(falta);
  if (falta) { await carregaResto(); if (id === ultima) manda(false); }
};
