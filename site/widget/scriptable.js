// Acervo Carnaval: widget para iPhone, usado no app gratuito Scriptable.
// No parâmetro do widget, escreva RJ ou SP para escolher a cidade. Sem parâmetro, vale a que desfila primeiro.
const SITE = "https://acervo-carnaval.pages.dev/";
const FM = FileManager.local(), GUARDA = FM.joinPath(FM.documentsDirectory(), "acervo-carnaval.json");
const dia = s => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
const HOJE = new Date(), ZERO = new Date(HOJE.getFullYear(), HOJE.getMonth(), HOJE.getDate());
const faltam = s => Math.round((dia(s) - ZERO) / 864e5);

async function dados() {
  try { const r = new Request(SITE + "widget/dados.json"); r.timeoutInterval = 12; const j = await r.loadJSON(); FM.writeString(GUARDA, JSON.stringify(j)); return j; }
  catch (e) { return FM.fileExists(GUARDA) ? JSON.parse(FM.readString(GUARDA)) : null; } // sem internet: usa os últimos dados
}
function cidade(D) {
  const p = String(args.widgetParameter || "").trim().toLowerCase();
  if (D[p] && D[p].dias) return p;
  return ["rj", "sp"].filter(c => D[c] && faltam(D[c].dias[D[c].dias.length - 1]) >= 0).sort((a, b) => dia(D[a].dias[0]) - dia(D[b].dias[0]))[0] || "rj";
}
function contagem(C) {
  if (!C) return { n: "", t: "Em breve, a próxima contagem" };
  const d = faltam(C.dias[0]), i = C.dias.findIndex(x => faltam(x) === 0);
  if (d > 0) return { n: String(d), t: `${d === 1 ? "dia" : "dias"} para o\ncarnaval ${C.ano}` };
  if (i >= 0) return { n: "É hoje", t: i ? `${i + 1}ª noite de desfiles` : "o dia da alegria!" };
  return { n: "", t: faltam(C.dias[C.dias.length - 1]) > 0 ? "Carnaval em andamento" : "Até o próximo carnaval!" };
}
function destaque(D) { // hoje; se não houver nada, os três dias seguintes e os três anteriores
  for (const k of [0, 1, -1, 2, -2, 3, -3]) {
    const x = new Date(ZERO); x.setDate(x.getDate() + k);
    const l = ((D.h || {})[`${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`] || []).filter(e => e[0] < x.getFullYear());
    if (l.length) { const e = l[ZERO.getDate() % l.length], a = x.getFullYear() - e[0];
      return { k: k ? "Nesta semana" : "Hoje na história", a: `Há ${a} ano${a > 1 ? "s" : ""}`, t: e[1], r: e[2] }; }
  }
  return null;
}
const D = await dados(), w = new ListWidget(), f = config.widgetFamily || "medium";
w.url = SITE;
const amanha = new Date(ZERO); amanha.setDate(amanha.getDate() + 1); w.refreshAfterDate = amanha;
if (!D) { w.addText("Abra o Scriptable com internet para carregar a contagem."); }
else {
  const cid = cidade(D), c = contagem(D[cid]), nome = cid === "sp" ? "São Paulo" : "Rio de Janeiro";
  if (f.startsWith("accessory")) { // tela bloqueada
    const a = w.addText(c.n || "Carnaval"); a.font = Font.boldSystemFont(f === "accessoryCircular" ? 20 : 26); a.minimumScaleFactor = .5; a.centerAlignText();
    if (f !== "accessoryInline") { const b = w.addText(f === "accessoryCircular" ? "dias" : c.t.replace("\n", " ")); b.font = Font.systemFont(11); b.minimumScaleFactor = .6; b.centerAlignText(); }
  } else {
    const g = new LinearGradient(); g.locations = [0, 1]; g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1);
    g.colors = (cid === "sp" ? ["#2a0a2c", "#7a1a45"] : ["#0d1440", "#3b2a86"]).map(x => new Color(x)); w.backgroundGradient = g; w.setPadding(15, 16, 15, 16);
    const linha = w.addStack(), esq = linha.addStack(); esq.layoutVertically();
    const t = (p, s, fonte, cor) => { const x = p.addText(s); x.font = fonte; x.textColor = new Color(cor); x.minimumScaleFactor = .6; return x; };
    t(esq, nome, Font.semiboldSystemFont(12), "#ffd98a"); esq.addSpacer(2);
    if (c.n) t(esq, c.n, Font.boldRoundedSystemFont(c.n.length > 3 ? 32 : 54), "#ffe3a0").lineLimit = 1;
    t(esq, c.t, Font.mediumSystemFont(14), "#ffffff");
    const h = f !== "small" && destaque(D);
    if (h) { linha.addSpacer(18); const dir = linha.addStack(); dir.layoutVertically(); dir.url = SITE + "#/" + h.r;
      t(dir, h.k, Font.semiboldSystemFont(12), "#ffd98a"); dir.addSpacer(6);
      t(dir, h.a, Font.semiboldSystemFont(15), "#ffffff"); dir.addSpacer(2);
      t(dir, h.t, Font.systemFont(13), "#f1edf8").lineLimit = 5; }
    linha.addSpacer();
  }
}
if (config.runsInWidget) Script.setWidget(w); else await w.presentMedium();
Script.complete();
