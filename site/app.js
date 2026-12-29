/* Acervo Carnaval — leitura dos Livros Abre-Alas (uso pessoal/acadêmico). */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ICON = {"play": "<svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"currentColor\" stroke=\"none\"><path d=\"M8 5.5v13a.6.6 0 0 0 .9.5l10.2-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5z\"/></svg>", "pause": "<svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"currentColor\" stroke=\"none\"><rect x=\"6.5\" y=\"5\" width=\"3.6\" height=\"14\" rx=\"1\"/><rect x=\"13.9\" y=\"5\" width=\"3.6\" height=\"14\" rx=\"1\"/></svg>", "prev": "<svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 5v14\"/><path d=\"M18 6l-8.5 6L18 18z\"/></svg>", "next": "<svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 5v14\"/><path d=\"M6 6l8.5 6L6 18z\"/></svg>", "sliders": "<svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 7h10M18 7h2M4 17h4M12 17h8\"/><circle cx=\"16\" cy=\"7\" r=\"2\"/><circle cx=\"10\" cy=\"17\" r=\"2\"/></svg>", "close": "<svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 6l12 12M18 6L6 18\"/></svg>", "search": "<svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\"/></svg>", "doc": "<svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z\"/><path d=\"M14 3v5h5\"/></svg>", "head": "<svg class=\"ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 15v-3a8 8 0 0 1 16 0v3\"/><rect x=\"3.5\" y=\"14\" width=\"4\" height=\"6\" rx=\"1.5\"/><rect x=\"16.5\" y=\"14\" width=\"4\" height=\"6\" rx=\"1.5\"/></svg>"};
const app = $("#app");
const cache = new Map();
/* arquivos opcionais de cada ano: só pede os que existem (lista em data/opcionais.json, gerada por tools/opcionais.py) */
const OPC = /^data\/([^/]+)\/(jurados|audio|classificacao|apuracao|aovivo)\.json/;
let opcionais = null;
const getJSON = async (url) => {
  const m = OPC.exec(url);
  if (m) { if (!opcionais) opcionais = fetch("data/opcionais.json").then(r => r.ok ? r.json() : null).catch(() => null);
    const o = await opcionais; if (o && !(o[m[1]] || []).includes(m[2])) throw new Error("404"); }
  if (!cache.has(url)) cache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .catch(err => { cache.delete(url); throw err; }));
  return cache.get(url);
};
/* Série Prata e Acesso 2 são publicados com um arquivo por carnaval (tools/junta.py), não um por escola */
const getDesfile = async (y, slug) => {
  if (/^(prata|sp-a2)-/.test(y)) { const j = await getJSON(`data/${y}/desfiles.json`).catch(() => null); if (j && j[slug]) return j[slug]; }
  return getJSON(`data/${y}/${slug}.json`);
};
let year = localStorage.getItem("aa.year") || null;

/* cores dos pavilhões (fonte: Wikipédia / identidade das agremiações) */
const PAVILHAO = {
  "academicos-de-niteroi": ["#1d3f9a", "#ffffff"],
  "imperatriz-leopoldinense": ["#0a7a3d", "#ffffff", "#c9a227"],
  "portela": ["#1a4fb3", "#ffffff"],
  "mangueira": ["#e4569b", "#00813f"], /* rosa como cor principal, para distinguir das escolas verdes */
  "mocidade": ["#0b7a3b", "#ffffff"],
  "beija-flor": ["#1b4aa0", "#ffffff"],
  "viradouro": ["#c8102e", "#ffffff"],
  "unidos-da-tijuca": ["#c99400", "#0a5c8a"], /* amarelo-ouro como cor principal, para distinguir das escolas azuis */
  "paraiso-do-tuiuti": ["#1f4fa8", "#f2c200"],
  "vila-isabel": ["#1e7fd6", "#ffffff"],
  "grande-rio": ["#d0102b", "#0a7a3b", "#ffffff"], /* vermelho como cor principal, para distinguir das escolas verdes */
  "salgueiro": ["#c8102e", "#ffffff"],
  /* São Paulo */
  "barroca-zona-sul": ["#e2468f", "#1e7a3c"], /* verde e rosa; rosa como cor principal */
  "dragoes-da-real": ["#e30613", "#ffffff", "#16140f"], /* vermelho, branco e preto */
  "estrela-do-terceiro-milenio": ["#1f5aa6", "#c8102e", "#ffffff"], /* azul, vermelho e branco; azul do escudo como cor principal */
  "mocidade-unida-da-mooca": ["#d7262e", "#0b8a2e", "#ffffff"], /* vermelho, verde e branco */
  "rosas-de-ouro": ["#1f4fa8", "#e85d9e", "#ffffff"],
  "independente-tricolor": ["#e30613", "#ffffff", "#16140f"], /* vermelho, branco e preto */
  /* cores oficiais conferidas na ficha de cada escola na Wikipédia (dez. 2026): as que têm três ou quatro cores */
  "perola-negra": ["#1f4fa8", "#c8102e", "#16140f", "#ffffff"],      /* azul, vermelho, preto e branco */
  "mocidade-alegre": ["#d0102b", "#0b7a3b", "#ffffff"],               /* vermelho, verde e branco */
  "tom-maior": ["#d6a419", "#c8102e", "#ffffff"],                     /* amarelo, vermelho e branco */
  "academicos-do-tucuruvi": ["#1f4fa8", "#f2c200", "#c8102e", "#ffffff"], /* azul, amarelo, vermelho e branco */
  "aguia-de-ouro": ["#1f4fa8", "#ffffff", "#d6a419"],                 /* azul, branco e dourado */
  "mancha-verde": ["#0b7a3b", "#ffffff"],                             /* verde e branco */
  "unidos-do-jacarezinho": ["#e85a9b", "#ffffff"],                    /* rosa e branco */
  "arranco": ["#1f4fa8", "#ffffff"],                                  /* azul e branco */
};
/* imagem larga no lugar do escudo: se tem fundo próprio é a bandeira da escola (classe "bandeira": moldura branca e sombra);
   se o fundo é transparente é um logo largo, como o da Portela (classe "largo": solto, sem moldura) */
const fundoTransparente = i => { try { const N = 32, c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d"); x.drawImage(i, 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data;
  let t = 0, n = 0; for (let k = 0; k < N; k++) for (const [px, py] of [[k, 0], [k, N - 1], [0, k], [N - 1, k]]) { n++; if (d[(py * N + px) * 4 + 3] < 40) t++; }
  return t / n > 0.4; } catch (e) { return false; } };
document.addEventListener("load", ev => { const i = ev.target;
  if (i.tagName === "IMG" && i.matches(".logo,.t-escudo,.tit-escudo") && i.naturalWidth > i.naturalHeight * 1.25)
    i.classList.add(fundoTransparente(i) ? "largo" : "bandeira");
  if (i.tagName === "IMG" && i.matches(".com-capa .tit-escudo") && fundoTransparente(i) && passaDoCirculo(i)) i.classList.add("solto"); }, true);
/* logo de formato livre (Mangueira, Portela, Tijuca): encolhe para caber inteira no círculo da capa */
function passaDoCirculo(i) { try { const N = 48, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), k = N / Math.max(i.naturalWidth, i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k;
  x.drawImage(i, (N - w) / 2, (N - h) / 2, w, h); const d = x.getImageData(0, 0, N, N).data; let n = 0;
  for (let p = 0; p < N * N; p++) if (d[p * 4 + 3] > 90 && Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) < 235 && Math.hypot(p % N + .5 - N / 2, Math.floor(p / N) + .5 - N / 2) > N / 2 + 1) n++;
  return n > 6; } catch (e) { return false; } }
/* barrinha ao lado do nome: com duas cores, a principal ocupa 60%; com três ou mais, partes iguais */
const lum = (h) => { const n = parseInt(h.slice(1), 16); const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(n >> 16) + .7152 * f((n >> 8) & 255) + .0722 * f(n & 255); };
/* faixas de cor: o preto vira branco no tema escuro; o branco ganha um cinza claro no tema claro (e vira preto quando a escola é só preta e branca) */
const corFaixa = (x, cores) => lum(x) < .012 ? "var(--ink)" : lum(x) > .85 ? (cores.every(y => lum(y) < .012 || lum(y) > .85) ? "var(--ink)" : "var(--bco)") : x;
const barraCores = l => { const c = l.map(x => corFaixa(x, l)); return c.length < 3 ? `linear-gradient(${c[0]} 0 60%,${c[1] || c[0]} 60%)`
  : `linear-gradient(${c.map((x, i) => `${x} ${(i * 100 / c.length).toFixed(1)}% ${((i + 1) * 100 / c.length).toFixed(1)}%`).join(",")})`; };
/* barras e linhas dos gráficos: escola preta usa a cor do texto (preta no tema claro, branca no escuro) */
const corBarra = (slug, cores) => { const c = corLinha(slug, cores); return lum(c) < .012 ? "var(--ink)" : c; };
const DESTAQUE = { "rosas-de-ouro": "#f4b8cf" }; /* cor de destaque ao passar o cursor, quando difere da principal (Rosas de Ouro: rosa-bebê do escudo) */
const LETRA_DESTAQUE = { "rosas-de-ouro": "#1f4fa8" }; /* cor da letra sobre o destaque */
const coresDe = (slug, fallback) => PAVILHAO[slug] || fallback || ["#8a8a8a", "#d9d9d9"];
const stripe = (cores) => `<div class="stripe" aria-hidden="true">${cores.map(c => `<span class="${lum(c) > .8 ? "light" : ""}" style="background:${corFaixa(c, cores)}"></span>`).join("")}</div>`;

/* ---------- utilidades de texto ---------- */
const isSub = (p) => p.length < 70 && !p.includes("\n") && !/[.!?;,…]$/.test(p) && !/^[—–-]/.test(p);
/* glossários colados num parágrafo só ("Termo – definição; Termo – definição; …") viram um verbete por linha */
const RX_VERB = /; (?=[A-ZÀ-Ý][^;–—:]{0,40} [–—-] )/;
const verbetes = (p) => {
  const it = p.split(RX_VERB);
  if (it.length < 3) return null;
  return it.map(v => { const m = v.match(/^([^–—]{1,60}?) ([–—-]) ([\s\S]*)$/); return m ? `<span class="verb"><strong>${esc(m[1])}</strong> ${m[2]} ${esc(m[3])}</span>` : `<span class="verb">${esc(v)}</span>`; }).join("");
};
const toPara = (arr, cls = "") => arr.map((p, i) => { const v = verbetes(p);
  return `<p data-i="${i}" class="${v ? "verbetes " : isSub(p) ? "sub " : ""}${cls}">${v || esc(p)}</p>`; }).join("");
/* rótulo do link de origem conforme o site */
const rotuloFonte = (u, fb) => /wikipedia\.org/.test(u || "") ? "Página na Wikipédia" : /ligasp\.com\.br/.test(u || "") ? "Página na Liga-SP" : /galeriadosamba/.test(u || "") ? "Página no Galeria do Samba" : /liesa\.org\.br/.test(u || "") ? "Página na LIESA" : fb;
/* livro antigo escaneado (1993–2006): a seção tirada dele tem página; o resto continua vindo da fonte web */
const livroUrl = (e, page) => e.livro.url && /web\.archive\.org/.test(e.livro.url) ? `${e.livro.url}#page=${page}` : (e.livro.url || e.livro.drive);
/* a fonte fica recolhida: só a palavra "Fonte"; o toque abre o detalhe */
const fonteDobra = html => `<details class="fonte-d"><summary>Fonte</summary><p class="source">${html}</p></details>`;
const source = (e, page, sec) => e.livro && page && !(e.web && sec && e.web.fontes && e.web.fontes[sec]) ?
  `<details class="fonte-d"><summary>Fonte</summary><p class="source">${esc(e.livro.editor || "LIESA")}, <em>${esc(e.livro.titulo || `Livro Abre-Alas ${anoNum(year)}`)}</em>, ${esc(e.nome)}, p. ${page} ${e.livro.digital ? "do PDF" : "do volume escaneado"}. ${esc(e.livro.nota || "")}${e.livro.url || e.livro.drive ? ` <a href="${livroUrl(e, page)}" target="_blank" rel="noopener">Abrir original</a>.` : ""}</p></details>` : e.web && sec && e.web.fontes && e.web.fontes[sec] ?
  `<details class="fonte-d"><summary>Fonte</summary><p class="source">${esc(e.web.fontes[sec])}.${e.web.links && e.web.links[sec] ? ` <a href="${esc(e.web.links[sec])}" target="_blank" rel="noopener">Abrir original</a>.` : e.web.atual || e.web.escola ? ` <a href="${esc(e.web.atual || e.web.escola)}" target="_blank" rel="noopener">${rotuloFonte(e.web.atual || e.web.escola, esc(e.web.rotulo || "Página do desfile"))}</a>.` : ""}</p></details>` : e.web ?
  `<details class="fonte-d"><summary>Fonte</summary><p class="source">${e.web.fonte ? esc(e.web.fonte) : `LIESA, <em>Memória – Outros Carnavais ${anoNum(year)}</em>, página da ${esc(e.nomeLivro)}`}. ${esc(e.web.nota || "")} <a href="${e.web.atual || e.web.escola}" target="_blank" rel="noopener">Abrir original</a>.</p></details>` :
  `<details class="fonte-d"><summary>Fonte</summary><p class="source">LIESA, <em>Livro Abre-Alas ${anoNum(year)}</em> – ${esc(e.noiteNome)}, ${esc(e.nomeLivro)}${page ? `, p. ${page} do PDF` : ""}. <a href="${e.pdf}#page=${page || e.paginaInicial}" target="_blank" rel="noopener">Abrir original</a> · <a href="${copiaIA(e.pdf)}#page=${page || e.paginaInicial}" target="_blank" rel="noopener" title="Se o site da LIESA estiver fora do ar">cópia no Internet Archive</a>.</p></details>`;
/* cópia de segurança do PDF no Internet Archive (Wayback Machine): "2id_" abre a captura mais recente, com o arquivo original */
const copiaIA = u => `https://web.archive.org/web/2id_/${u}`;

/* ---------- roteador ---------- */
async function route() {
  const voltando = !!history.state;  /* entrada criada por link chega sem estado; voltar/avançar traz o estado gravado abaixo */
  /* a rolagem da página anterior não pode vazar para a nova: cancela o salvamento pendente e não grava nada enquanto a página carrega */
  clearTimeout(rolT); roteando = true;
  document.documentElement.style.scrollBehavior = "auto";  /* troca de página salta direto ao topo; a rolagem suave do CSS animava a página inteira e podia parar no meio */
  const yVolta = voltando ? history.state.y : 0;
  tts.detachView();
  app.onclick = null; app.oninput = null; app.onchange = null;
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const anos = await getJSON("data/anos.json");
  if (!year || !anos.includes(year)) year = anos.filter(a => /^\d/.test(a)).pop();
  if (parts[0] && anos.includes(parts[0])) year = parts[0];
  localStorage.setItem("aa.year", year);
  document.body.classList.toggle("pg-inicio", !parts.length);
  try {
    const cid = CIDADES.find(c => c.slug === parts[0]);
    if (cid && parts.length === 1) await renderCidade(cid, anos);
    else if (parts[0] === "palpite") await renderPalpite(parts[1] || "rj", parts[2] === "ver" ? parts[3] : null);
    else if (parts[0] === "academia") await (parts[1] ? renderFicha(parts[1]) : renderAcademia());
    else if (parts[0] === "escola" && parts[1]) await renderTitulos(parts[1], anos, parts[2]);
    else if (parts[0] === "carnavalesco" || parts[0] === "presidente" || parts[0] === "interprete") await (parts[1] ? renderPessoa(parts[0], parts[1], parts[2], parts[3] === "sp") : renderPessoas(parts[0]));
    else if (parts[0] === "estatisticas") await renderEstatisticas();
    else if (parts[0] === "idades") await renderIdades(parts[1], parts[2]);
    else if (parts[0] === "duelo") await renderDuelo(parts[1], parts[2], parts[3]);
    else if (parts[0] === "album") await renderAlbum(parts[1]);
    else if (parts[0] === "minha-escola") await renderMinha(parts[1]);
    else if (parts[0] === "meus-dados") renderMeusDados();
    else if (parts[0] === "privacidade" || parts[0] === "lgpd") renderPrivacidade();
    else if (parts[0] === "fontes") renderFontes();
    else if (parts[0] === "julgamento") await renderJulgamento(parts[1]);
    else if (parts[0] === "aprovar") await renderAprovar(parts[1], parts[2], parts[3]);
    else if (parts[0] === "noticias") await renderNoticias(parts[1]);
    else if (parts[1] === "ao-vivo" && anos.includes(parts[0])) await renderYear(true);
    else if (parts[1] === "jurado" && anos.includes(parts[0])) await renderJurado(parts[2] === "parcial");
    else if (parts.length >= 2) await renderSchool(parts[1], parts[2] || "sinopse", parts[3]);
    else if (parts[0] && anos.includes(parts[0])) { await renderYear();
      /* vindo da colocação no topo de um desfile: desce direto até a tabela do ano */
      if (sessionStorage.getItem("aa.irRes")) { sessionStorage.removeItem("aa.irRes"); const r = app.querySelector(".resultado"); if (r) requestAnimationFrame(() => r.scrollIntoView({ block: "start" })); } }
    else await renderLanding(anos);
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="hero"><h1>Ops.</h1><p>Não foi possível carregar este conteúdo. Verifique a conexão e tente novamente.</p><p><a href="#/">Voltar ao início</a></p></div>`;
  }
  memoriaCaixas(voltando);
  contarVisita();
  try { history.replaceState({ ...(history.state || {}), v: 1 }, ""); } catch (e) {}
  /* ao voltar (botão voltar), retoma a rolagem onde a pessoa estava */
  if (yVolta) requestAnimationFrame(() => window.scrollTo(0, yVolta));
  setTimeout(() => { roteando = false; document.documentElement.style.scrollBehavior = ""; }, 400);
}
document.addEventListener("click", async ev => {  /* marcar pela janela do selo ou pelos anos da Minha escola */
  const b = ev.target.closest("[data-vi-sel], .minha-album [data-vi]"); if (!b) return;
  let sl, a; if (b.dataset.viSel) { [sl, a] = b.dataset.viSel.split("|"); viMarca(sl, a); const x = b.closest("[data-id]"); if (x) await abreSelo(x.dataset.id); }
  if (window.__pintaSelos) await window.__pintaSelos(sl, a); await avisaSelos();
});
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-vi-des]"); if (!b) return;
  const parts = location.hash.replace(/^#\/?/, "").split("/"), a = parts[0], slug = parts[1];
  const tem = viMarca(slug, a);
  b.setAttribute("aria-pressed", tem); b.querySelector("span").textContent = tem ? "Visto" : "Já vi?";
  if (tem) avisaSelos();
});
window.addEventListener("hashchange", route);
ligaMeusDados();
/* contagem de visitas (GoatCounter): sem cookies e sem dados pessoais; conta cada tela do app pelo endereço depois do # */
const GC_CODIGO = "jjunindamasceno";
/* aparelho que não quer entrar na conta (cinco toques na frase das visitas, em Meus dados); "skipgc" é a marca que o próprio GoatCounter respeita */
const semContar = () => { try { return localStorage.getItem("skipgc") === "t"; } catch (e) { return false; } };
function contarVisita() {
  if (!GC_CODIGO || location.hostname === "localhost" || semContar()) return;
  const partes = location.hash.replace(/^#\/?/, "").split("/");
  if (partes[0] === "aprovar") return;   /* o endereço de aprovação de comentário leva uma chave: nunca sai daqui */
  const caminho = "/" + partes.slice(0, 3).join("/");
  const enviar = () => window.goatcounter.count({ path: caminho, title: document.title });
  if (window.goatcounter && window.goatcounter.count) return enviar();
  window.goatcounter = { no_onload: true };
  const sc = document.createElement("script");
  sc.async = true; sc.src = "https://gc.zgo.at/count.js"; sc.dataset.goatcounter = `https://${GC_CODIGO}.goatcounter.com/count`;
  sc.onload = () => { enviar(); contarApp(); }; document.head.appendChild(sc);
}
/* instalações na tela inicial: conta uma vez por aparelho (só o tipo de aparelho, nada que identifique a pessoa).
   No Android e no computador vale o aviso do navegador; no iPhone, a primeira abertura pelo ícone.
   "app-aberto" conta as visitas feitas pelo ícone. */
const tipoAparelho = () => ehIOS() ? "iphone" : /Android/.test(navigator.userAgent) ? "android" : "computador";
let appAberto = false;
function contarApp(instalou) {
  if (!GC_CODIGO || location.hostname === "localhost" || semContar() || !(window.goatcounter && window.goatcounter.count) || !(instalou || jaInstalado())) return;
  const t = tipoAparelho(), ev = (path, title) => window.goatcounter.count({ path, title, event: true });
  let ja = "1"; try { ja = localStorage.getItem("aa.appcontado"); localStorage.setItem("aa.appcontado", "1"); } catch (e) {}
  if (!ja) ev("app-instalado-" + t, "Instalou o app: " + t);
  if (!appAberto && jaInstalado()) { appAberto = true; setTimeout(() => ev("app-aberto-" + t, "Abriu pelo app: " + t), 1500); }
}
/* memória das caixinhas: entrando por um link, tudo começa fechado; ao voltar (botão voltar), as caixas ficam como a pessoa deixou */
const MEM_CAIXAS = "aa.caixas";
function memoriaCaixas(voltando) {
  let mem = {}; try { mem = JSON.parse(sessionStorage.getItem(MEM_CAIXAS)) || {}; } catch (e) {}
  const pg = location.hash.replace(/^#\/?/, "") || "inicio";
  app.querySelectorAll("details").forEach((d, i) => {
    const k = `${pg}|${i}|${(d.querySelector("summary")?.textContent || "").trim().slice(0, 40)}`;
    if (!voltando) delete mem[k]; else if (k in mem) d.open = mem[k];
    d.addEventListener("toggle", () => { mem[k] = d.open; try { sessionStorage.setItem(MEM_CAIXAS, JSON.stringify(mem)); } catch (e) {} });
  });
  try { sessionStorage.setItem(MEM_CAIXAS, JSON.stringify(mem)); } catch (e) {}
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
let rolT = 0, roteando = false;
window.addEventListener("scroll", () => { clearTimeout(rolT); if (roteando) return; rolT = setTimeout(() => { try { history.replaceState({ ...(history.state || {}), y: scrollY }, ""); } catch (e) {} }, 150); }, { passive: true });
/* trocar de aba dentro do mesmo desfile substitui o endereço em vez de empilhar: o botão voltar sai do desfile
   e leva à página de antes, sem passar de aba em aba */
document.addEventListener("click", ev => {
  if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  const a = ev.target.closest && ev.target.closest('a[href^="#/"]'); if (!a || a.target) return;
  const desf = h => { const p = h.replace(/^#\/?/, "").split("/"); return RX_CHAVE.test(p[0] || "") && p[1] && !["jurado", "ao-vivo"].includes(p[1]) ? p[0] + "/" + p[1] : null; };
  const atual = desf(location.hash), novo = desf(a.getAttribute("href"));
  if (!atual || atual !== novo || a.getAttribute("href") === location.hash) return;
  ev.preventDefault(); location.replace(a.getAttribute("href"));
});
document.addEventListener("click", ev => { if (ev.target.closest && ev.target.closest("[data-ir-res]")) sessionStorage.setItem("aa.irRes", "1"); });
/* megafone: abre o formulário já com a página atual e o navegador preenchidos */
document.addEventListener("click", ev => {
  const a = ev.target.closest && ev.target.closest("#relatoBtn"); if (!a) return;
  a.href = "https://tally.so/r/vXBBRd?" + new URLSearchParams({ pagina: location.href, navegador: navigator.userAgent.slice(0, 180) });
});
/* começa a baixar os dados já no toque, antes do clique terminar */
document.addEventListener("pointerdown", ev => {
  const a = ev.target.closest && ev.target.closest('a[href^="#/"]'); if (!a) return;
  const [y, slug] = a.getAttribute("href").replace(/^#\/?/, "").split("/");
  if (y === "escola") { getJSON(cidadeDoAno().slug === "sp" ? "data/titulos-sp.json" : "data/titulos.json").catch(() => {}); return; }
  if (y === "academia") { getJSON("data/academia.json").catch(() => {}); return; }
  if (y === "estatisticas") { getJSON("data/estatisticas.json").catch(() => {}); return; }
  if (y === "carnavalesco" || y === "presidente" || y === "interprete") { getJSON(PESSOAS[y].arq).catch(() => {}); return; }
  if (!RX_CHAVE.test(y || "")) return;
  if (y) getJSON(`data/${y}/index.json`).catch(() => {});
  if (y && slug) getDesfile(y, slug).catch(() => {});
}, { passive: true });

/* ---------- contagem regressiva: datas das noites nos index.json, dia contado no horário de Brasília ---------- */
const hojeBR = () => { const [a, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()).split("-").map(Number); return Date.UTC(a, m - 1, d); };
const dataNoite = n => { const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec((n && n.nome) || ""); return m ? Date.UTC(+m[3], m[2] - 1, +m[1]) : null; };
const diasAte = t => Math.round((t - hojeBR()) / 864e5);
const nDias = d => `${d} ${d === 1 ? "dia" : "dias"}`;
const seloNoite = (n, temRes) => { const t = dataNoite(n); if (t == null) return ""; const d = diasAte(t);
  if (d > 1) return `<span class="selo">em ${nDias(d)}</span>`;
  if (d === 1) return `<span class="selo">amanhã</span>`;
  if (d === 0) return `<span class="selo hoje">hoje</span>`;
  return temRes ? "" : `<span class="selo apur">aguardando apuração</span>`; };
const temResultado = cl => !!cl && (Array.isArray(cl) ? cl.length > 0 : Object.keys(cl).some(k => !k.startsWith("_")));
/* no app instalado do iPhone o arquivo de calendário abre numa janela interna que fica em branco:
   lá ele vai para o Safari de verdade (x-safari-https, iOS 17+), que oferece "Adicionar tudo" ao Calendário */
document.addEventListener("click", ev => { const a = ev.target.closest("a[data-ics]"); if (!a) return;
  const iosApp = navigator.standalone === true || (/iP(hone|ad|od)/.test(navigator.userAgent) && matchMedia("(display-mode: standalone)").matches);
  a.blur();
  if (!iosApp) return;
  ev.preventDefault(); location.href = "x-safari-" + a.href;
  /* iOS antigo, sem x-safari: entrega ao app Calendário pelo endereço webcal */
  const t = setTimeout(() => { if (!document.hidden) location.href = a.href.replace(/^https?:/, "webcal:"); }, 1200);
  document.addEventListener("visibilitychange", () => clearTimeout(t), { once: true }); });
/* abertura do quiz: o cartão cresce até ocupar a tela, a palavra "Quiz" vai para o centro e a página do quiz
   (que começa nessa mesma cena) leva a palavra até o título. O quiz já vai sendo baixado enquanto isso.
   As bolinhas voam como drones: formam o Anhembi (postes de luz), desfazem-se e desenham a Sapucaí (arco da Apoteose).
   Rio: x,y,raio,cor. São Paulo: x,y,raio,cor e o número da bolinha do Rio em que ela pousa. A lista do Rio está também em
   quiz/index.html e tem de ser igual, para não haver corte na troca de página. */
const QUIZ_PTS = { rj: "150,12.3,2.3,1 155.9,12.8,2.3,1 144.1,12.8,2.3,1 161.8,13.5,2.3,1 138.2,13.5,2.3,1 167.4,14.5,2.3,1 132.6,14.5,2.3,1 173,16.1,2.3,1 127,16.1,2.3,1 178.5,18.7,2.3,1 121.5,18.7,2.3,1 183.1,22,2.3,1 116.9,22,2.3,1 187.5,26,2.3,1 112.5,26,2.3,1 191.4,30.1,2.3,1 108.6,30.1,2.3,1 195.2,34.7,2.3,1 104.8,34.7,2.3,1 198.8,39.1,2.3,1 101.2,39.1,2.3,1 202.3,43.9,2.3,1 97.7,43.9,2.3,1 205.8,48.7,2.3,1 94.2,48.7,2.3,1 209.2,53.3,2.3,1 90.8,53.3,2.3,1 212.5,58,2.3,1 87.5,58,2.3,1 216,62.7,2.3,1 84,62.7,2.3,1 219.6,67.5,2.3,1 80.4,67.5,2.3,1 223.1,72.2,2.3,1 76.9,72.2,2.3,1 227.5,76,2.3,1 72.5,76,2.3,1 177.1,18.6,2.1,1 122.9,18.6,2.1,1 171.5,17.3,2.1,1 128.5,17.3,2.1,1 165.6,17.3,2.1,1 134.4,17.3,2.1,1 159.8,19.3,2.1,1 140.2,19.3,2.1,1 155.1,23.4,2.1,1 144.9,23.4,2.1,1 152,28.8,2.1,1 148,28.8,2.1,1 150.5,35,2.1,1 149.5,35,2.1,1 150,39,2.1,1 150,44.7,2.1,1 150,50.4,2.1,1 150,56.1,2.1,1 150,61.8,2.1,1 107,87.7,1.5,3 193,87.7,1.5,3 104.4,91.9,1.6,3 195.6,91.9,1.6,3 100.3,98.5,1.6,3 199.7,98.5,1.6,3 95.4,106.4,1.7,3 204.6,106.4,1.7,3 89.9,115.3,1.8,3 210.1,115.3,1.8,3 83.9,125,2,3 216.1,125,2,3 77.4,135.4,2.1,3 222.6,135.4,2.1,3 70.5,146.4,2.2,3 229.5,146.4,2.2,3 63.3,158,2.4,3 236.7,158,2.4,3 55.8,170.1,2.5,3 244.2,170.1,2.5,3 48,182.7,2.7,3 252,182.7,2.7,3 39.9,195.8,2.8,3 260.1,195.8,2.8,3 31.5,209.3,3,3 268.5,209.3,3,3 22.9,223.1,3.1,3 277.1,223.1,3.1,3 14.1,237.4,3.3,3 285.9,237.4,3.3,3 5,252,3.5,3 295,252,3.5,3 93,87.7,1.6,0 207,87.7,1.6,0 89.5,92.3,1.7,2 210.5,92.3,1.7,3 84,99.5,1.8,3 216,99.5,1.8,1 77.4,108.2,1.9,0 222.6,108.2,1.9,2 70,117.9,2,3 230,117.9,2,0 62,128.5,2.1,2 238,128.5,2.1,2 53.3,139.9,2.3,0 246.7,139.9,2.3,3 44.1,152,2.4,3 255.9,152,2.4,1 34.4,164.7,2.6,1 265.6,164.7,2.6,0 24.4,177.9,2.7,2 275.6,177.9,2.7,2 13.9,191.7,2.9,0 286.1,191.7,2.9,3 3,206,3.1,2 297,206,3.1,0 79,87.7,1.6,3 221,87.7,1.6,3 75.1,91.9,1.7,1 224.9,91.9,1.7,2 69,98.5,1.8,0 231,98.5,1.8,0 61.8,106.4,1.9,2 238.2,106.4,1.9,3 53.6,115.2,2.1,3 246.4,115.2,2.1,1 44.6,124.9,2.3,0 255.4,124.9,2.3,2 35,135.3,2.5,3 265,135.3,2.5,0 24.9,146.3,2.7,2 275.1,146.3,2.7,2 14.2,157.9,2.9,0 285.8,157.9,2.9,3 3,170,3.1,3 297,170,3.1,1 64,83.7,1.6,1 236,83.7,1.6,0 59.6,87.5,1.7,2 240.4,87.5,1.7,2 52.8,93.3,1.9,0 247.2,93.3,1.9,3 44.6,100.3,2.1,2 255.4,100.3,2.1,0 35.3,108.3,2.3,3 264.7,108.3,2.3,3 25.3,116.9,2.6,1 274.7,116.9,2.6,2 14.5,126.2,2.8,0 285.5,126.2,2.8,0 3,136,3.1,2 297,136,3.1,3 49,77.7,1.6,3 251,77.7,1.6,1 43.8,80.7,1.8,0 256.2,80.7,1.8,2 35.6,85.3,2,3 264.4,85.3,2,0 25.9,90.9,2.4,2 274.1,90.9,2.4,2 15,97.2,2.7,0 285,97.2,2.7,3 3,104,3.1,3 297,104,3.1,1",
  sp: "294.3,55.6,2.5,0,153 5.7,55.6,2.5,0,156 288.5,50.6,2.5,0,153 11.5,50.6,2.5,0,150 284.1,44,2.5,0,153 15.9,44,2.5,0,150 279.6,37.3,2.5,0,153 20.4,37.3,2.5,0,150 274.8,30.8,2.5,0,153 25.2,30.8,2.5,0,150 269.2,25.2,2.5,0,153 30.8,25.2,2.5,0,150 262.8,20.4,2.5,0,153 37.2,20.4,2.5,0,150 255.9,16.1,2.5,0,153 44.1,16.1,2.5,0,150 248.8,12.5,2.5,0,21 51.2,12.5,2.5,0,150 241.3,9.6,2.5,0,19 58.7,9.6,2.5,0,20 233.4,7.5,2.5,0,19 66.6,7.5,2.5,0,20 225.5,5.8,2.5,0,15 74.5,5.8,2.5,0,16 217.8,4.6,2.5,0,15 82.2,4.6,2.5,0,16 210.6,2.3,2.5,0,13 89.4,2.3,2.5,0,14 197.1,0.7,2.8,1,9 102.9,0.7,2.8,1,10 206.5,-1.6,2.8,1,7 93.5,-1.6,2.8,1,8 199.4,10,2.8,1,11 100.6,10,2.8,1,12 208.8,7.7,2.8,1,37 91.2,7.7,2.8,1,38 250.2,68.6,2.1,0,133 49.8,68.6,2.1,0,150 245.3,63.7,2.1,0,133 54.7,63.7,2.1,0,150 241.2,57.7,2.1,0,133 58.8,57.7,2.1,0,150 236.9,51.8,2.1,0,133 63.1,51.8,2.1,0,150 231.8,46.7,2.1,0,27 68.2,46.7,2.1,0,28 225.8,42.6,2.1,0,25 74.2,42.6,2.1,0,26 219.6,39.2,2.1,0,23 80.4,39.2,2.1,0,24 212.8,36.5,2.1,0,21 87.2,36.5,2.1,0,22 205.7,34.7,2.1,0,21 94.3,34.7,2.1,0,22 198.6,33.4,2.1,0,5 101.4,33.4,2.1,0,42 192,31.6,2.1,0,39 108,31.6,2.1,0,6 182.7,30.4,2.4,1,13 117.3,30.4,2.4,1,14 189.2,28.9,2.4,1,15 110.8,28.9,2.4,1,16 184.3,36.9,2.4,1,19 115.7,36.9,2.4,1,20 190.8,35.4,2.4,1,17 109.2,35.4,2.4,1,18 217.9,78.1,1.7,0,89 82.1,78.1,1.7,0,88 213.9,73.8,1.7,0,31 86.1,73.8,1.7,0,32 210.4,68.7,1.7,0,29 89.6,68.7,1.7,0,30 206.4,64.1,1.7,0,27 93.6,64.1,1.7,0,28 201.4,60.4,1.7,0,25 98.6,60.4,1.7,0,26 196,57.6,1.7,0,23 104,57.6,1.7,0,24 190.2,55.7,1.7,0,21 109.8,55.7,1.7,0,22 184.2,54.4,1.7,0,1 115.8,54.4,1.7,0,0 178.5,53,1.7,0,41 121.5,53,1.7,0,4 172.1,52.2,1.9,1,53 127.9,52.2,1.9,1,52 176.5,51.2,1.9,1,49 123.5,51.2,1.9,1,50 173.2,56.6,1.9,1,51 126.8,56.6,1.9,1,48 177.6,55.6,1.9,1,47 122.4,55.6,1.9,1,40 195.2,84.7,1.4,0,89 104.8,84.7,1.4,0,88 191.8,80.7,1.4,0,89 108.2,80.7,1.4,0,88 188.6,76.3,1.4,0,89 111.4,76.3,1.4,0,88 184.2,73,1.4,0,89 115.8,73,1.4,0,88 179.4,70.6,1.4,0,89 120.6,70.6,1.4,0,88 174.1,69.2,1.4,0,89 125.9,69.2,1.4,0,88 169,68,1.4,0,55 131,68,1.4,0,55 164.8,67.5,1.5,1,55 135.2,67.5,1.5,1,54 167.7,66.8,1.5,1,45 132.3,66.8,1.5,1,46 165.5,70.4,1.5,1,3 134.5,70.4,1.5,1,2 168.4,69.7,1.5,1,43 131.6,69.7,1.5,1,44 107,92,1.4,3,58 193,92,1.4,3,59 104.4,96.1,1.5,3,56 195.6,96.1,1.5,3,57 100.3,102.5,1.5,3,60 199.7,102.5,1.5,3,61 95.4,110.2,1.6,3,62 204.6,110.2,1.6,3,63 89.9,118.9,1.8,3,64 210.1,118.9,1.8,3,65 83.9,128.3,1.9,3,66 216.1,128.3,1.9,3,67 77.4,138.4,2,3,68 222.6,138.4,2,3,69 70.5,149.2,2.2,3,70 229.5,149.2,2.2,3,71 63.3,160.5,2.3,3,72 236.7,160.5,2.3,3,73 55.8,172.3,2.5,3,74 244.2,172.3,2.5,3,75 48,184.6,2.6,3,76 252,184.6,2.6,3,77 39.9,197.3,2.8,3,78 260.1,197.3,2.8,3,79 31.5,210.4,3,3,80 268.5,210.4,3,3,81 22.9,223.9,3.1,3,82 277.1,223.9,3.1,3,83 14.1,237.8,3.3,3,84 285.9,237.8,3.3,3,85 5,252,3.5,3,86 295,252,3.5,3,87 94,92,1.5,0,88 206,92,1.5,0,89 90.4,96.7,1.6,2,90 209.6,96.7,1.6,3,91 84.9,104,1.7,3,92 215.1,104,1.7,1,93 78.3,112.8,1.8,1,94 221.7,112.8,1.8,2,95 70.8,122.6,1.9,3,96 229.2,122.6,1.9,0,97 62.6,133.4,2.1,2,98 237.4,133.4,2.1,2,99 53.9,144.9,2.2,0,100 246.1,144.9,2.2,3,101 44.6,157.2,2.4,3,102 255.4,157.2,2.4,1,103 34.8,170.1,2.5,1,104 265.2,170.1,2.5,0,105 24.6,183.5,2.7,2,106 275.4,183.5,2.7,2,107 14,197.5,2.9,0,108 286,197.5,2.9,3,109 3,212,3.1,2,110 297,212,3.1,1,111 80,92,1.5,3,112 220,92,1.5,3,113 76,96.4,1.6,1,114 224,96.4,1.6,2,115 69.9,103.3,1.7,0,116 230.1,103.3,1.7,0,117 62.5,111.5,1.9,2,118 237.5,111.5,1.9,3,119 54.2,120.8,2,3,120 245.8,120.8,2,1,121 45.2,130.9,2.2,1,122 254.8,130.9,2.2,2,123 35.5,141.7,2.4,3,124 264.5,141.7,2.4,0,125 25.2,153.3,2.6,2,126 274.8,153.3,2.6,2,127 14.3,165.4,2.9,0,128 285.7,165.4,2.9,3,129 3,178,3.1,3,130 297,178,3.1,1,131 64,91,1.5,1,132 236,91,1.5,0,133 58.6,95.9,1.6,2,134 241.4,95.9,1.6,2,135 50.2,103.5,1.9,0,136 249.8,103.5,1.9,3,137 40.1,112.6,2.1,2,138 259.9,112.6,2.1,1,121 28.7,122.8,2.4,3,124 271.3,122.8,2.4,3,141 16.3,134,2.8,1,142 283.7,134,2.8,2,145 3,146,3.1,0,146 297,146,3.1,0,145 64,86,1.5,2,134 236,86,1.5,3,137 57.1,89.5,1.7,3,152 242.9,89.5,1.7,1,149 46.3,95,1.9,1,138 253.7,95,1.9,2,155 33.4,101.6,2.3,3,140 266.6,101.6,2.3,0,139 18.9,108.9,2.6,2,156 281.1,108.9,2.6,2,143 3,117,3,0,144 297,117,3,3,147 72,79,1.5,3,112 228,79,1.5,1,35 64.1,80,1.6,1,132 235.9,80,1.6,0,133 52,81.6,1.9,2,134 248,81.6,1.9,2,151 37.4,83.5,2.2,0,150 262.6,83.5,2.2,3,153 20.9,85.7,2.5,2,154 279.1,85.7,2.5,1,159 3,88,2.8,3,158 297,88,2.8,3,157 101,83,1.5,1,56 199,83,1.5,2,57 95.2,81.6,1.6,0,88 204.8,81.6,1.6,0,89 86.2,79.5,1.7,2,90 213.8,79.5,1.7,3,113 75.5,76.9,1.8,3,34 224.5,76.9,1.8,1,33 63.3,74,1.9,1,36 236.7,74,1.9,2,135 50.1,70.8,2.1,3,148 249.9,70.8,2.1,0,133 35.9,67.4,2.2,2,154 264.1,67.4,2.2,2,151 20.8,63.8,2.4,0,150 279.2,63.8,2.4,3,157 5,60,2.6,3,152 295,60,2.6,1,159" };
const quizCena = () => { const rj = QUIZ_PTS.rj.split(" ").map(p => p.split(",")), sp = QUIZ_PTS.sp.split(" ").map(p => p.split(",")); return `<div class="qa-cena"><div class="qa-d"><svg class="qa-s" viewBox="0 0 300 258" aria-hidden="true">${[0, 1, 2, 3].map(c => `<g>${sp.filter(s => +rj[s[4]][3] === c).map(s => { const p = rj[s[4]]; return `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" data-sp="${s.slice(0, 4)}"/>`; }).join("")}</g>`).join("")}</svg><svg class="qa-p" viewBox="0 -1956 4471 2466" aria-hidden="true"><path fill="currentColor" d="M791 -1435Q955 -1435 1088 -1381Q1221 -1327 1316 -1228Q1411 -1128 1462 -992Q1512 -856 1512 -691Q1512 -534 1462 -401Q1411 -268 1317 -170Q1223 -72 1091 -18Q959 37 797 37Q635 37 502 -17Q370 -71 276 -170Q181 -270 130 -406Q79 -543 79 -708Q79 -864 130 -997Q180 -1130 274 -1228Q367 -1327 498 -1381Q630 -1435 791 -1435ZM1195 -513Q1195 -646 1170 -768Q1146 -889 1102 -992Q1058 -1094 999 -1170Q940 -1246 870 -1288Q801 -1331 726 -1331Q628 -1331 554 -1278Q481 -1225 441 -1126Q401 -1026 401 -886Q401 -753 426 -631Q450 -509 494 -406Q538 -303 596 -226Q655 -150 724 -108Q794 -66 868 -66Q968 -66 1042 -119Q1115 -172 1155 -272Q1195 -372 1195 -513ZM825 -346Q818 -375 825 -396Q832 -416 857 -422Q883 -429 898 -415Q914 -401 922 -373Q963 -242 1009 -155Q1055 -68 1109 -17Q1163 34 1228 56Q1292 77 1369 77Q1417 77 1442 68Q1466 60 1482 50Q1499 39 1520 34Q1535 30 1543 38Q1551 46 1551 62Q1551 72 1547 86Q1543 99 1535 116L1489 211Q1475 242 1450 256Q1424 269 1376 269Q1287 269 1207 235Q1127 201 1056 128Q986 54 928 -63Q870 -180 825 -346ZM2399 -144V-193L2390 -197V-733Q2390 -758 2382 -770Q2375 -781 2358 -784L2305 -788Q2287 -792 2279 -801Q2271 -810 2271 -824Q2271 -840 2280 -850Q2290 -861 2317 -870L2503 -938Q2541 -952 2564 -958Q2588 -965 2608 -965Q2639 -965 2656 -948Q2672 -930 2672 -901V-160Q2672 -129 2680 -114Q2689 -100 2707 -94L2745 -84Q2764 -78 2773 -68Q2782 -57 2782 -41Q2782 -22 2769 -11Q2756 0 2727 0H2526Q2472 0 2436 -40Q2399 -81 2399 -144ZM1760 -278V-733Q1760 -758 1752 -770Q1744 -781 1727 -784L1674 -788Q1656 -792 1648 -801Q1640 -810 1640 -824Q1640 -840 1650 -850Q1660 -861 1686 -870L1873 -938Q1912 -953 1935 -959Q1958 -965 1975 -965Q2008 -965 2024 -948Q2041 -930 2041 -901V-319Q2041 -231 2083 -188Q2125 -144 2197 -144Q2241 -144 2291 -166Q2341 -187 2394 -232L2434 -267L2480 -220L2441 -185Q2315 -69 2221 -22Q2127 25 2044 25Q1916 25 1838 -58Q1760 -140 1760 -278ZM3324 -902V-160Q3324 -129 3332 -114Q3341 -100 3359 -94L3397 -84Q3416 -78 3425 -68Q3434 -57 3434 -41Q3434 -22 3421 -11Q3408 0 3379 0H2985Q2957 0 2944 -11Q2931 -22 2931 -41Q2931 -56 2940 -66Q2949 -77 2968 -84L3007 -94Q3025 -101 3034 -115Q3042 -129 3042 -160V-733Q3042 -759 3034 -770Q3027 -781 3010 -784L2957 -788Q2939 -792 2931 -801Q2923 -810 2923 -824Q2923 -841 2932 -851Q2942 -861 2969 -871L3155 -939Q3194 -953 3218 -959Q3241 -965 3257 -965Q3291 -965 3308 -948Q3324 -930 3324 -902ZM3161 -1118Q3081 -1118 3032 -1160Q2984 -1201 2984 -1268Q2984 -1335 3032 -1376Q3081 -1416 3161 -1416Q3242 -1416 3290 -1376Q3339 -1335 3339 -1268Q3339 -1201 3290 -1160Q3242 -1118 3161 -1118ZM4381 -824 3829 -36 3787 -87H4061Q4116 -87 4152 -99Q4189 -111 4220 -144Q4250 -177 4287 -240L4329 -315Q4342 -337 4358 -344Q4374 -350 4392 -347Q4412 -344 4420 -330Q4429 -315 4424 -292L4366 -22Q4359 5 4347 16Q4335 28 4316 28Q4293 28 4270 14Q4246 0 4198 0H3617Q3576 0 3559 -12Q3542 -23 3542 -44Q3542 -60 3550 -78Q3557 -96 3576 -123L4126 -907L4171 -859H3896Q3848 -859 3816 -849Q3784 -839 3758 -812Q3731 -784 3703 -733L3664 -661Q3653 -641 3638 -634Q3623 -627 3603 -631Q3584 -636 3574 -652Q3565 -667 3571 -692L3619 -922Q3624 -950 3636 -962Q3649 -974 3670 -974Q3693 -974 3716 -960Q3739 -947 3786 -947H4340Q4381 -947 4398 -936Q4415 -925 4415 -903Q4415 -888 4408 -870Q4400 -851 4381 -824Z"/></svg></div></div>`; };
let quizAdiantado = false;
const adiantaQuiz = () => { if (quizAdiantado) return; quizAdiantado = true;
  ["quiz/", "quiz/config.js", "quiz/perguntas.js"].forEach(u => fetch(u).catch(() => {})); };
const cartaoQuiz = ev => ev.target.closest && ev.target.closest(".explore a[href='quiz/']");
document.addEventListener("pointerdown", ev => { if (cartaoQuiz(ev)) adiantaQuiz(); }, { passive: true });
document.addEventListener("click", ev => {
  const a = cartaoQuiz(ev);
  if (!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  if (!document.body.animate || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  ev.preventDefault(); if (document.querySelector(".qa")) return;
  adiantaQuiz();
  const dk = (localStorage.getItem("qc-tema") || document.documentElement.dataset.tema) === "escuro", cs = getComputedStyle(a);
  const fundo = dk ? "#121110" : "#f7f5f0", tinta = dk ? "#f1ede4" : "#16140f";
  const q = document.createElement("div"); q.className = "qa"; q.setAttribute("role", "status"); q.setAttribute("aria-label", "Abrindo o quiz");
  q.style.setProperty("--qa-f", fundo); q.style.setProperty("--qa-t", tinta);  q.innerHTML = quizCena(); document.body.append(q);
  const c = a.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(a.querySelector("b"));
  const de = r.getBoundingClientRect(), p = q.querySelector(".qa-p"), para = p.getBoundingClientRect(), W = q.clientWidth, H = q.clientHeight;
  const o = { duration: 460, easing: "cubic-bezier(.5,0,.15,1)", fill: "both" };
  q.animate([{ clipPath: `inset(${c.top}px ${W - c.right}px ${H - c.bottom}px ${c.left}px round 14px)`, backgroundColor: cs.backgroundColor }, { clipPath: "inset(0px 0px 0px 0px round 0px)", backgroundColor: fundo }], o);
  p.animate([{ transform: `translate(${de.left - para.left}px,${de.top - para.top}px) scale(${de.height / para.height})`, color: cs.color }, { transform: "none", color: tinta }], o);
  /* quatro bolinhas nascem embaixo da palavra e abrem o Anhembi; ele se desfaz numa nuvem e a nuvem desenha a Sapucaí */
  const COR = ["#c2185b", "#d98a12", "#17905f", "#2a6fd6"], T = 1700, voo = [];
  q.querySelectorAll(".qa-s circle").forEach((e, n) => {
    const x = +e.getAttribute("cx"), y = +e.getAttribute("cy"), r = +e.getAttribute("r"), [sx, sy, sr, sc] = e.dataset.sp.split(",").map(Number), fim = getComputedStyle(e).fill;
    const em = (a, b, k) => `translate(${(a - x).toFixed(1)}px,${(b - y).toFixed(1)}px) scale(${(k / r).toFixed(2)})`, gx = 126 + sc * 16;
    const mx = (sx + x) / 2, my = (sy + y) / 2, g = Math.random() * 6.283, d = 14 + Math.random() * 30;
    voo.push(e.animate([
      { offset: 0, transform: em(gx, 226, 0), fill: COR[sc] },
      { offset: .06, transform: em(gx, 226, 4.2), fill: COR[sc], easing: "cubic-bezier(.3,.05,.15,1)" },
      { offset: .38, transform: em(sx, sy, sr), fill: COR[sc], easing: "linear" },
      { offset: .56, transform: em(sx, sy, sr), fill: COR[sc], easing: "cubic-bezier(.5,0,.75,.6)" },
      { offset: .72, transform: em(mx + Math.cos(g) * d, my - 10 + Math.sin(g) * d, 2.2), fill: COR[sc], easing: "cubic-bezier(.2,.45,.2,1)" },
      { offset: 1, transform: "none", fill: fim }], { duration: T, delay: 90 + n % 9 * 9, fill: "backwards" })); });
  let foi = false;
  const vai = () => { if (foi) return; foi = true; try { sessionStorage.setItem("qz-abre", Date.now()); } catch {} location.href = a.href; };
  setTimeout(vai, T + 180);
  q.addEventListener("pointerdown", () => { voo.forEach(v => v.finish()); vai(); });   /* tocar na tela pula a abertura */
  setTimeout(() => q.querySelector(".qa-s").classList.add("qa-onda"), T + 300);   /* internet lenta: as cores piscam de leve enquanto carrega */
  setTimeout(() => q.remove(), 12000);
});
/* voltando do quiz pelo botão do navegador, a página guardada não pode reaparecer coberta */
window.addEventListener("pageshow", ev => { if (ev.persisted) document.querySelectorAll(".qa").forEach(q => q.remove()); });
/* dia da contagem regressiva: guarda a noite para a página do ano abri-la */
document.addEventListener("click", ev => { const a = ev.target.closest(".cdg a[data-noite]"); if (a) sessionStorage.setItem("aa.noite", a.dataset.noite); });
/* lembretes no calendário: a pessoa escolhe a cidade (arquivos gerados por tools/lembretes.py) */
function lembretesHTML(chaves, idxs, prox) {
  const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const estreia = k => { const i = idxs[chaves.indexOf(k)]; const ts = i ? i.noites.map(dataNoite).filter(t => t != null) : [];
    if (!ts.length) return ""; const x = new Date(Math.min(...ts)); return `${SEM[x.getUTCDay()]}, ${x.getUTCDate()}/${x.getUTCMonth() + 1}`; };
  const op = [["Rio de Janeiro", String(prox), "lembretes-rio.ics"], ["São Paulo", `sp-${prox}`, "lembretes-sp.ics"]].filter(([, k]) => estreia(k));
  if (!op.length) return "";
  return `<div class="cd-lembrete"><p><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><b>Lembretes no calendário</b></p>
    <div class="cd-cid">${op.map(([n, k, f]) => `<a href="${f}" data-ics>${n}<small>${estreia(k)}</small></a>`).join("")}</div></div>`;
}
let cdCidades = [];
/* bloco da tela inicial: conta até o primeiro desfile do Grupo Especial (Rio e São Paulo); as datas das outras divisões ficam só nas páginas delas */
async function contagemInicio(anos) {
  const prox = Math.max(...anos.map(a => +String(a).slice(-4)));
  const chaves = [String(prox), `sp-${prox}`].filter(k => anos.some(a => String(a) === k));
  const idxs = await Promise.all(chaves.map(k => getJSON(`data/${k}/index.json`).catch(() => null)));
  const dias = [...new Set(idxs.flatMap(i => i ? i.noites.map(dataNoite) : []).filter(t => t != null))].sort((a, b) => a - b);
  if (!dias.length || diasAte(dias[dias.length - 1]) < 0) return "";
  const d0 = diasAte(dias[0]), iHoje = dias.findIndex(t => diasAte(t) === 0);
  /* cada cidade tem a sua contagem, para a arte de compartilhar: dias até a primeira noite dela ou, no carnaval, qual é a noite de hoje */
  cdCidades = [["rj", "Rio de Janeiro", String(prox)], ["sp", "São Paulo", `sp-${prox}`]].flatMap(([id, nome, k]) => { const i = idxs[chaves.indexOf(k)];
    const ts = i ? [...new Set(i.noites.map(dataNoite).filter(t => t != null))].sort((a, b) => a - b) : []; if (!ts.length) return [];
    const d = diasAte(ts[0]), n = ts.findIndex(t => diasAte(t) === 0) + 1; return d > 0 || n ? [{ id, nome, ano: prox, d: Math.max(d, 0), n }] : []; });
  /* cada dia leva à noite de desfiles: Rio primeiro, depois São Paulo */
  const noiteDe = t => { for (const k of chaves) { const i = idxs[chaves.indexOf(k)]; const n = i && i.noites.find(n => dataNoite(n) === t); if (n) return [k, n]; } return []; };
  const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const topo = d0 > 0 ? `<button type="button" class="n" data-cd aria-label="${d0} ${d0 === 1 ? "dia" : "dias"}. Compartilhar a contagem">${d0}</button><span class="t">${d0 === 1 ? "dia" : "dias"} para o carnaval ${prox}</span>`
    : iHoje >= 0 ? `<button type="button" class="n" data-cd aria-label="Hoje. Compartilhar a contagem">Hoje</button><span class="t">${iHoje === 0 ? "<b>É hoje o dia da alegria!</b> 1º dia de carnaval" : `<b>${iHoje + 1}º dia de carnaval</b>`}</span>`
    : `<span class="t"><b>Carnaval em andamento</b></span>`;
  return `<section class="cdg" aria-label="Contagem regressiva para o carnaval ${prox}"><div class="linha">${topo}</div>
    <ol>${dias.map(t => { const x = new Date(t), d = diasAte(t), [k, n] = noiteDe(t);
      const dentro = `${SEM[x.getUTCDay()]}<b>${x.getUTCDate()}</b>${MES[x.getUTCMonth()]}`;
      return `<li class="${d < 0 ? "passou" : d === 0 ? "hoje" : ""}">${k ? `<a href="#/${k}" data-noite="${esc(n.id || "")}" aria-label="Desfiles de ${x.getUTCDate()}/${x.getUTCMonth() + 1} (${k.startsWith("sp-") ? "São Paulo" : "Rio de Janeiro"})">${dentro}</a>` : dentro}</li>`; }).join("")}</ol>
    ${d0 > 0 ? lembretesHTML(chaves, idxs, prox) : ""}</section>`;
}

/* tocar no número da contagem abre a arte do dia para compartilhar (sem nenhum sinal visual no número, a pedido) */
document.addEventListener("click", ev => { const b = ev.target.closest(".cdg [data-cd]"); if (!b || !cdCidades.length) return;
  if (ev.detail) b.blur(); /* toque ou mouse: ao fechar a janela, o número não ganha contorno */
  janelaContagem(cdCidades); });
/* uma arte para o Rio e outra para São Paulo: datas e símbolos diferentes; abre na cidade que desfila primeiro */
function janelaContagem(cids) {
  const pronta = {}; let qual = cids.reduce((m, c) => c.d < m.d ? c : m).id, vale = null;
  const dl = albJanela(`<div class="alb-sh"><h3>Compartilhar</h3>${cids.length > 1 ? `<div class="alb-abas id-abas">${cids.map(c => `<a href="#" role="button" data-cid="${c.id}">${c.nome}</a>`).join("")}</div>` : ""}<div class="alb-sh-im"></div>${imgBotoes()}</div>`), cx = dl.querySelector(".alb-sh"), im = cx.querySelector(".alb-sh-im");
  const frase = c => `${c.d > 1 ? `Faltam ${c.d} dias para o carnaval ${c.ano}` : c.d === 1 ? `Falta 1 dia para o carnaval ${c.ano}` : c.n > 1 ? `${c.n}º dia de desfiles do carnaval ${c.ano}` : "É hoje o dia da alegria"} ${c.id === "rj" ? "no Rio de Janeiro" : "em São Paulo"}!`;
  const monta = async () => { const q = qual, c = cids.find(c => c.id === q); vale = null; if (!pronta[q]) { liberaImagem(cx, null); if (!im.firstChild) im.innerHTML = "<span>Montando a imagem…</span>"; }
    cx.querySelectorAll("[data-cid]").forEach(b => { const on = b.dataset.cid === q; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    if (!pronta[q]) { const blob = await desenhaContagem(c).catch(() => null); if (blob && cx.isConnected) pronta[q] = pronta[q] || { url: URL.createObjectURL(blob), file: new File([blob], `carnaval-${c.ano}-${q}-${c.d ? `faltam-${c.d}` : `dia-${c.n}`}.png`, { type: "image/png" }), titulo: frase(c), texto: `${frase(c)} https://acervo-carnaval.pages.dev/` }; }
    if (q !== qual || !cx.isConnected) return;
    if (!pronta[q]) { im.innerHTML = "<span>Não foi possível montar a imagem. Tente de novo.</span>"; return; }
    vale = pronta[q]; im.innerHTML = `<img src="${vale.url}" alt="${esc(vale.titulo)}">`; liberaImagem(cx, vale.file); };
  cx.addEventListener("click", ev => { const b = ev.target.closest("[data-cid]"); if (!b) return; ev.preventDefault(); ev.stopPropagation(); /* a janela fecha com clique em link */ if (b.dataset.cid !== qual) { qual = b.dataset.cid; monta(); } });
  ligaImagem(cx, () => vale); dl.addEventListener("close", () => Object.values(pronta).forEach(o => URL.revokeObjectURL(o.url)), { once: true }); monta();
}
/* arte da contagem (1080×1920): noite de festa com papel picado; no Rio, o arco da Apoteose no fim da pista; em São Paulo, os postes do Anhembi dos dois lados */
async function desenhaContagem({ id, nome, d, ano, n }) {
  const RIO = id === "rj";
  const W = 1080, H = 1920, CX = W / 2, HZ = 1440, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
  const NUM = '"Outfit num", Inter, system-ui, sans-serif', SER = '"J reto", Fraunces, Georgia, serif', SAN = "Inter, system-ui, sans-serif";
  await Promise.all(['700 80px "Outfit num"', '500 60px "Outfit num"', "700 46px Fraunces", "500 46px Fraunces", "500 30px Inter"].map(z => document.fonts.load(z, "Aa1").catch(() => {})));
  const logo = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "icon.svg"; });
  const cor = (g, l) => { l.forEach(([p, c]) => g.addColorStop(p, c)); return g; };
  /* noite */
  x.fillStyle = cor(x.createLinearGradient(0, 0, 0, H), RIO ? [[0, "#050817"], [.45, "#0d1440"], [.75, "#2a1a5e"], [1, "#0a0a24"]] : [[0, "#0d0410"], [.45, "#2a0a2c"], [.75, "#5a1238"], [1, "#160613"]]); x.fillRect(0, 0, W, H);
  let sem = 23; const rnd = () => (sem = (sem * 9301 + 49297) % 233280) / 233280;
  /* clarão da festa, atrás do sambódromo */
  x.save(); x.beginPath(); x.rect(0, 0, W, HZ); x.clip(); x.globalCompositeOperation = "lighter"; x.translate(CX, HZ); x.scale(1, .8);
  x.fillStyle = cor(x.createRadialGradient(0, 0, 10, 0, 0, 800), RIO ? [[0, "rgba(255,196,110,.62)"], [.25, "rgba(236,96,150,.36)"], [.6, "rgba(90,70,220,.16)"], [1, "rgba(60,60,200,0)"]] : [[0, "rgba(255,196,110,.62)"], [.25, "rgba(244,84,70,.38)"], [.6, "rgba(190,30,80,.18)"], [1, "rgba(160,20,70,0)"]]); x.fillRect(-CX, -800, W, 800); x.restore();
  /* chuva de papel dourado e prateado: fixa e longe do texto */
  for (let i = 0; i < 210; i++) { const px = rnd() * W, py = rnd() * 1180, r = 4 + rnd() * 8, a = rnd() * 7, c = ["#ffd97a", "#fff3cf", "#e9b44c", "#ff9ecb", "#a9c8ff"][i % 5];
    if (px > 70 && px < W - 70 && py > 270) continue;
    x.save(); x.translate(px, py); x.rotate(a); x.globalAlpha = .55 + rnd() * .45; x.fillStyle = c; x.beginPath(); x.roundRect(-r, -r * .4, r * 2, r * .8, 2); x.fill(); x.restore(); }
  /* passarela iluminada */
  x.fillStyle = RIO ? "#0b0a26" : "#180714"; x.fillRect(0, HZ, W, H - HZ);
  const pista = new Path2D(`M${CX - 122} ${HZ}H${CX + 122}L${CX + 560} ${H}H${CX - 560}z`);
  x.fillStyle = cor(x.createLinearGradient(0, HZ, 0, H), RIO ? [[0, "#ffe2a6"], [.12, "#b9679a"], [.42, "#4a2b80"], [1, "#1a1550"]] : [[0, "#ffe2a6"], [.12, "#d9694f"], [.42, "#8a1f45"], [1, "#3a0d2b"]]); x.fill(pista);
  x.save(); x.lineWidth = 3; x.strokeStyle = cor(x.createLinearGradient(0, HZ, 0, H), [[0, "#fff0c4"], [1, "rgba(255,206,110,.35)"]]); [-1, 1].forEach(l => { x.beginPath(); x.moveTo(CX + l * 122, HZ); x.lineTo(CX + l * 560, H); x.stroke(); }); x.restore();
  if (RIO) { x.save(); x.translate(CX, HZ); x.scale(2.25, 2.25); x.translate(-150, -310.3); x.fillStyle = "#fffaf0"; x.fill(new Path2D(ARCO_APOTEOSE)); x.fillStyle = "rgba(214,150,90,.75)"; x.fill(new Path2D(ARCO_ESPESSURA)); x.restore(); }
  else { /* do fundo para a frente; primeiro as luzes, depois os postes */
    const poste = new Path2D(POSTE_ANHEMBI), pe = new Path2D("M101.700 -34L105.800 -35.800L125 0H120.300z");
    const postes = f => [1.35, 1.95, 2.85, 4.15].forEach(k => [1, -1].forEach(l => { x.save(); x.translate(CX, HZ + k * 11); x.scale(l * k, k); f(); x.restore(); }));
    postes(() => { x.translate(44, -71); x.fillStyle = cor(x.createRadialGradient(0, 0, 1, 0, 0, 26), [[0, "rgba(255,240,200,.8)"], [.35, "rgba(255,226,160,.28)"], [1, "rgba(255,220,140,0)"]]); x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill(); });
    postes(() => { x.fillStyle = "#f3e4e6"; x.fill(poste); x.fill(pe); x.translate(44, -71); x.rotate(-.24); x.fillStyle = "#fff6f2"; x.fillRect(-5, -5.5, 10, 11); x.fillStyle = "#ffb12e"; [[-2.3, -2.6], [2.3, -2.6], [-2.3, 2.6], [2.3, 2.6]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 1.8, 0, 7); x.fill(); }); }); }
  /* texto */
  const [cima, meio, baixo] = d > 0 ? [d === 1 ? "Falta" : "Faltam", String(d), `${d === 1 ? "dia" : "dias"} para o carnaval ${ano}`] : n > 1 ? ["", `${n}º dia`, `de desfiles ${ano}`] : ["", "É hoje", "o dia da alegria!"];
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  let z = d > 0 ? 620 : 300; do { x.font = `700 ${z}px ${NUM}`; if (x.measureText(meio).width <= W - 170) break; z -= 4; } while (z > 60);
  const m = x.measureText(meio), alto = m.actualBoundingBoxAscent, by = 650 + alto / 2, yb = by + (d > 0 || n > 1 ? 118 : 162);
  x.save(); x.shadowColor = "rgba(5,8,30,.55)"; x.shadowBlur = 50; x.fillStyle = cor(x.createLinearGradient(0, by - alto, 0, by), [[0, "#fffbe9"], [.45, "#ffe3a0"], [1, "#e6a93d"]]);
  x.fillText(meio, CX + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, by); x.restore();
  x.fillStyle = "#fff"; x.save(); x.shadowColor = "rgba(5,8,30,.6)"; x.shadowBlur = 24;
  if (cima) { x.font = `500 68px ${NUM}`; x.fillText(cima, CX, by - alto - 74); }
  x.font = `500 62px ${NUM}`; x.fillText(baixo, CX, yb); x.font = `700 62px ${NUM}`; x.fillStyle = "#ffd98a"; x.fillText(nome, CX, yb + 82); x.restore(); x.fillStyle = "#fff";
  /* rodapé: a marca e o endereço, no centro da passarela */
  x.font = `700 46px ${SER}`; const wA = x.measureText("Acervo ").width; x.font = `500 46px ${SER}`; const wC = x.measureText("Carnaval").width, mx = CX - (84 + wA + wC) / 2, fy = 1716;
  if (logo) { x.save(); x.beginPath(); x.roundRect(mx, fy, 66, 66, 14); x.clip(); x.drawImage(logo, mx, fy, 66, 66); x.restore(); }
  x.textAlign = "left"; x.font = `700 46px ${SER}`; x.fillText("Acervo", mx + 84, fy + 49); x.font = `500 46px ${SER}`; x.fillText("Carnaval", mx + 84 + wA, fy + 49);
  x.textAlign = "center"; x.globalAlpha = .85; x.font = `500 32px ${SAN}`; x.fillText("acervo-carnaval.pages.dev", CX, fy + 118); x.globalAlpha = 1;
  return new Promise(ok => cv.toBlob(ok, "image/png"));
}

/* ---------- tela inicial ---------- */
const clearSchoolColors = () => { document.body.style.removeProperty("--c1"); document.body.style.removeProperty("--on-c1"); };
const SERPENTINA = `<svg class="serpentina" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 70 C 80 10, 150 110, 240 60 S 400 10, 480 64 S 570 100, 600 50" stroke="#d6a419"/>
  <path d="M0 88 C 90 40, 170 120, 260 82 S 420 30, 500 84 S 580 110, 600 74" stroke="#d6457a"/>
  <path d="M0 50 C 70 90, 160 20, 250 44 S 390 96, 470 40 S 560 20, 600 30" stroke="#2457c5"/>
  <path d="M0 104 C 100 80, 190 60, 280 100 S 440 70, 520 100 S 585 90, 600 96" stroke="#0e8a4f"/>
  <g stroke="none"><circle cx="70" cy="22" r="3.2" fill="#d6457a"/><circle cx="190" cy="14" r="2.4" fill="#d6a419"/><circle cx="330" cy="20" r="3" fill="#0e8a4f"/><circle cx="430" cy="110" r="2.6" fill="#2457c5"/><circle cx="545" cy="12" r="2.8" fill="#d6a419"/><circle cx="120" cy="112" r="2.2" fill="#2457c5"/></g>
</svg>`;
/* cidades e competições do acervo; novas competições (Série Ouro, Acesso…) entram em "competicoes" */
const CIDADES = [
  /* ok: true quando a competição já tem carnavais no acervo; as demais aparecem como "em breve" */
  { slug: "rj", nome: "Rio de Janeiro", cor: "#1f56b8", competicoes: [{ nome: "Grupo Especial", ok: true, prefixo: "" }, { nome: "Série Ouro", ok: true, prefixo: "ouro-", desde: "2ª divisão" }, { nome: "Série Prata", ok: true, prefixo: "prata-", desde: "3ª divisão" }] },
  { slug: "sp", nome: "São Paulo", cor: "#b3261e", competicoes: [{ nome: "Grupo Especial", ok: true, prefixo: "sp-" }, { nome: "Acesso 1", ok: true, prefixo: "sp-a1-", desde: "2ª divisão" }, { nome: "Acesso 2", ok: true, prefixo: "sp-a2-", desde: "3ª divisão" }] },
];
/* chaves de ano (pasta data/<chave>): RJ Grupo Especial "AAAA", Série Ouro "ouro-AAAA", Série Prata "prata-AAAA";
   SP Grupo Especial "sp-AAAA", Acesso 1 e 2 "sp-a1-AAAA", "sp-a2-AAAA" */
const cidadeDe = a => String(a).startsWith("sp-") ? CIDADES[1] : CIDADES[0];
const cidadeDoAno = () => cidadeDe(year);
const compIdx = a => { const m = /^(ouro|prata|sp-a(\d))-/.exec(String(a)); return !m ? 0 : m[2] ? +m[2] : m[1] === "ouro" ? 1 : 2; };
const compDe = a => cidadeDe(a).competicoes[compIdx(a)];
const anoNum = a => String(a).replace(/^(sp-)?(a\d-|ouro-|prata-)?/, "");
const RX_CHAVE = /^(sp-(a[12]-)?|ouro-|prata-)?\d{4}$/;
/* trilha: Acervo › Cidade › [competição de acesso] › ano */
const trilhaAno = (a, link = true) => `<a href="#/">Acervo</a> › <a href="#/${cidadeDe(a).slug}">${cidadeDe(a).nome}</a> › ${compIdx(a) ? `${esc(compDe(a).nome)} › ` : ""}${link ? `<a href="#/${a}">${anoNum(a)}</a>` : anoNum(a)}`;

/* serpentinas em movimento contínuo + confetes caindo */
function festa(cs) {
  const ondas = [["#d6a419", 70, 9, 300, 26], ["#d6457a", 86, 8, 300, 34], ["#2457c5", 48, 10, 300, 30], ["#0e8a4f", 100, 7, 300, 40]];
  const onda = ([cor, base, amp, per, dur], k) => {
    let d = "";
    for (let x = 0; x <= 600 + per; x += 6) {
      const t = (x / per) * 2 * Math.PI, y = base + amp * Math.sin(t + k) + amp * .45 * Math.sin(2 * t + k * 1.7);
      d += (x ? "L" : "M") + x + " " + y.toFixed(1);
    }
    return `<g class="onda" style="--per:-${per}px;animation-duration:${dur}s;${k % 2 ? "animation-direction:reverse;" : ""}"><path d="${d}" stroke="${cor}"/></g>`;
  };
  const cores = cs || ["#d6a419", "#d6457a", "#2457c5", "#0e8a4f", "#c8102e"];
  if (cs) ondas.forEach((o, i) => { o[0] = cs[i % cs.length]; });
  let conf = "";
  for (let i = 0; i < 24; i++) {
    const r = (n) => Math.random() * n;
    const w = 4 + r(4), forma = i % 3 === 0 ? `width:${w}px;height:${w * 1.8}px;border-radius:1px` : `width:${w}px;height:${w}px;border-radius:50%`;
    const dur = 6 + r(6);
    conf += `<span class="cf" style="left:${r(100).toFixed(1)}%;animation-duration:${dur.toFixed(1)}s;animation-delay:-${r(dur).toFixed(1)}s"><i style="${forma};background:${cores[i % cores.length]};animation-duration:${(2.5 + r(2.5)).toFixed(1)}s;animation-delay:-${r(3).toFixed(1)}s"></i></span>`;
  }
  return `<div class="festa" aria-hidden="true"><div class="confetes">${conf}</div><svg class="serpentina viva" viewBox="0 0 600 140" preserveAspectRatio="xMidYMid slice">${ondas.map(onda).join("")}</svg></div>`;
}

const ICO_LUPA = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;
/* card "Último carnaval": campeã mais recente do RJ e de SP (Grupo Especial) */
async function ultimoCarnaval(anos) {
  const imgs = await getJSON("data/imagens.json");
  const achar = async (lista) => { for (const a of lista) { const cl = await getJSON(`data/${a}/classificacao.json`).catch(() => null); if (temResultado(cl)) return [a, cl]; } return null; };
  const rj = anos.filter(a => /^\d{4}$/.test(a)).sort().reverse().slice(0, 3);
  const sp = anos.filter(a => /^sp-\d{4}$/.test(a)).sort().reverse().slice(0, 3);
  const res = (await Promise.all([achar(rj), achar(sp)])).filter(Boolean);
  if (!res.length) return "";
  const cards = await Promise.all(res.map(async ([a, cl]) => {
    const ord = Object.entries(cl).filter(([k]) => !k.startsWith("_")).sort((x, y) => x[1].pos - y[1].pos);
    const idx = await getJSON(`data/${a}/index.json`);
    const info = {}; idx.noites.forEach(n => n.escolas.forEach(e => info[e.slug] = e));
    const [s1, c1] = ord[0], [s2, c2] = ord[1] || [];
    const e1 = info[s1] || { nome: s1 }, f = (imgs[a] || {})[s1] || {};
    const cap = f.capaM || f.capa || f.escudo;
    return `<a class="ult" href="#/${a}" style="--sc1:${corLinha(s1, e1.cores)}">
      ${cap ? `<img src="${esc(cap)}" alt="" loading="lazy" class="${f.capa ? "" : "esc"}">` : ""}
      <span><span class="k">${esc(cidadeDe(a).nome)} · ${anoNum(a)}</span>
      <strong>${esc(e1.nome)}, campeã</strong>
      <span class="m">${c1.pontos ? `${esc(c1.pontos)} pontos` : ""}${s2 ? ` · vice: ${esc((info[s2] || { nome: s2 }).nome)}` : ""}</span>
      <span class="v">Classificação e notas →</span></span></a>`;
  }));
  return `<h2 class="label inicio-sec">Último carnaval</h2><section class="ults">${cards.join("")}</section>`;
}
async function renderLanding(anos) {
  document.title = "Acervo Carnaval";
  clearSchoolColors();
  const [cd, ult] = await Promise.all([contagemInicio(anos).catch(() => ""), ultimoCarnaval(anos).catch(() => "")]);
  app.innerHTML = `
  <section class="welcome inicio">
    ${festa()}
  </section>
  ${cd}
  <button type="button" class="busca-ini" onclick="document.getElementById('searchBtn').click()">${ICO_LUPA}<span>Busque escola, enredo, ano ou samba…</span></button>
  <section class="hoje-hist" hidden></section>
  ${cartaoInstalar()}
  ${ult}
  <h2 class="label inicio-sec">Explore</h2>
  <nav class="explore">
    ${(() => { const m = minhaEscola();
      if (!m || !m.f) return `<a href="#/minha-escola" class="exp-minha"><b>Minha escola</b><span>${m && m.n ? esc(m.n) : "A página da sua escola do coração"}</span></a>`;
      /* depois da escolha, o cartão fica nas cores da escola, com confete */
      const cf = Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${(m.cs || [])[i % ((m.cs || []).length || 1)] || "#fff"};animation-delay:-${(i * .7) % 5}s;animation-duration:${4 + (i % 4)}s"></i>`).join("");
      return `<a href="#/minha-escola" class="exp-minha exp-minha-on" style="--mf:${m.f};--mo:${m.o}"><span class="em-conf" aria-hidden="true">${cf}</span>${m.e ? `<span class="em-esc"><img src="${esc(m.e)}" alt=""></span>` : ""}<b>Minha escola</b><span>${esc(m.n)}</span></a>`; })()}
    <a href="#/estatisticas"><b>Estatísticas</b><span>Quem mais venceu</span></a>
    <a href="#/duelo"><b>Duelo de escolas</b><span>Qual é a maior?</span></a>
    <a href="#/palpite/rj"><b>Bolão 2027</b><span>Faça seus palpites</span></a>
    <a href="#/julgamento"><b>Julgamento</b><span>Quesitos e notas</span></a>
    <a href="#/carnavalesco"><b>Carnavalescos</b><span>Enredos e títulos</span></a>
    <a href="#/interprete"><b>Intérpretes</b><span>As vozes de cada escola</span></a>
    <a href="#/noticias"><b>Notícias</b><span>A semana do carnaval</span></a>
    <a href="quiz/"><b>Quiz</b><span>Jogue com amigos</span></a>
  </nav>
  <h2 class="label inicio-sec">Carnavais</h2>
  <section class="cidades">
    ${CIDADES.map(c => `
    <div class="cidade-row cid-blk" style="--cc:${c.cor}">
      <span class="cid-txt"><a class="cid-nome cid-lk" href="#/${c.slug}">${esc(c.nome)}</a>
        <span class="cid-comps">${c.competicoes.map(k => `<span class="cid-comp${k.ok ? "" : " breve"}"><i></i>${esc(k.nome)}${k.ok ? "" : ` <small>em breve</small>`}</span>`).join("")}</span>
        ${(() => {
          /* caixinha do carnaval mais novo: atalho direto para cada divisão (ex.: Carnaval 2027 · Grupo Especial, Série Ouro) */
          const ult = k => anos.filter(a => new RegExp(`^${k.prefixo}\\d{4}$`).test(a)).sort((x, y) => anoNum(x) - anoNum(y)).pop();
          const ls = c.competicoes.filter(k => k.ok && ult(k)).map(k => [k, ult(k)]); if (!ls.length) return "";
          const ano = Math.max(...ls.map(([, a]) => +anoNum(a)));
          return `<span class="cid-ano"><span class="cid-ano-t">Carnaval ${ano}</span>${ls.filter(([, a]) => +anoNum(a) === ano).map(([k, a]) => `<a href="#/${a}">${esc(k.nome)} <span aria-hidden="true">→</span></a>`).join("")}</span>`; })()}</span>
      <span class="arrow" aria-hidden="true">→</span>
    </div>`).join("")}
  </section>
  <h2 class="label inicio-sec acad-sec">Coleção</h2>
  <section class="cidades academia-entrada album-entrada">
    <a class="cidade-row" href="#/album" style="--cc:#c8102e">
      <span class="cid-txt"><span class="cid-nome">Meu álbum</span><span class="cid-comps"><span class="cid-comp"><i></i>Cole os desfiles que você já viu e ganhe selos</span></span></span>
      <span class="alb-mini" aria-hidden="true">${[["rj", "RJ"], ["sp", "SP"]].map(([k, t]) => `<i style="--capa:${ALB_LIVRO[k].cor}">${k === "rj" ? avenidaRio() : avenidaSP()}<b>${t}</b></i>`).join("")}</span>
    </a>
  </section>
  <h2 class="label inicio-sec acad-sec">Pesquisa</h2>
  <section class="cidades academia-entrada">
    <a class="cidade-row" href="#/academia" style="--cc:#6b4fa0">
      <span class="cid-txt"><span class="cid-nome">Academia</span>
        <span class="cid-comps"><span class="cid-comp"><i></i>Teses, TCCs, artigos e livros gratuitos</span></span></span>
      <span class="arrow" aria-hidden="true">→</span>
    </a>
  </section>`;
  window.scrollTo(0, 0);
  hojeNaHistoria().catch(() => {}); albumInicio().catch(() => {});
}

/* ---------- Minha escola: a página do torcedor (a escolha fica guardada só neste aparelho) ---------- */
const MINHA = "aa.minha";
const ANO_ATUAL = new Date().getFullYear();
const ICO_OLHO = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
/* álbum: aa.vi.<escola>[/sp] guarda as chaves dos carnavais marcados como vistos (ex.: "1995", "ouro-2003", "sp-2019") */
const viChave = (slug, a) => `aa.vi.${slug}${String(a).startsWith("sp") ? "/sp" : ""}`;
const viDe = (slug, a) => { try { return new Set(JSON.parse(localStorage.getItem(viChave(slug, a)) || "[]")); } catch (e) { return new Set(); } };
function viMarca(slug, a) { const v = viDe(slug, a); v.has(a) ? v.delete(a) : v.add(a); localStorage.setItem(viChave(slug, a), JSON.stringify([...v])); guardaFirme(); return v.has(a); }
const temResultadoAno = a => /^\d|^(sp|ouro|prata)-/.test(a);
/* desfiles em que a pessoa desfilou: aa.desfilei = ["<escola>|<carnaval>", …] */
const desfilei = () => { try { return JSON.parse(localStorage.getItem("aa.desfilei") || "[]"); } catch (e) { return []; } };
/* todos os desfiles marcados, de todas as escolas: [{slug, a}] */
function todosVistos() {
  const out = [];
  Object.keys(localStorage).filter(k => k.startsWith("aa.vi.")).forEach(k => {
    const slug = k.slice(6).replace(/\/sp$/, "");
    try { JSON.parse(localStorage.getItem(k)).forEach(a => out.push({ slug, a })); } catch (e) {}
  });
  return out;
}
/* ---------- selos do álbum ---------- */
async function calculaSelos() {
  const [tit, titSp] = await Promise.all([getJSON("data/titulos.json"), getJSON("data/titulos-sp.json").catch(() => ({ escolas: {} }))]);
  const vistos = todosVistos(), tem = (slug, a) => vistos.some(v => v.slug === slug && v.a === a);
  const campeas = (T, pre) => Object.entries(T.escolas || {}).flatMap(([slug, l]) => l.map(t => ({ slug, a: `${pre}${t.ano}`, ano: +t.ano })));
  const cRJ = campeas(tit, ""), cSP = campeas(titSp, "sp-");
  const S = [];
  /* metas pensadas para o que dá para assistir: nada exige desfile sem gravação nem coleção completa; Rio e São Paulo têm os mesmos selos, com as mesmas metas */
  const poe = (id, nome, desc, itens, meta, n, cor, ico) => S.push({ id, nome, desc, itens, meta, n: Math.min(n, meta), cor, ico });
  const add = (id, nome, desc, lista, meta, cor, ico) => { const itens = lista.filter((i, k) => lista.findIndex(j => j.slug === i.slug && j.a === i.a) === k); poe(id, nome, desc, itens, Math.min(meta, itens.length), itens.filter(i => tem(i.slug, i.a)).length, cor, ico); };
  /* da sua escola */
  const m = minhaEscola();
  if (m && m.s) {
    const H = (await getJSON(`data/historico-${m.sp ? "sp" : "rj"}.json`).catch(() => ({})))[m.s];
    const feitos = H ? H.l.filter(r => !r.pv && RX_CHAVE.test(r.a)) : [];
    const itens = feitos.map(r => ({ slug: m.s, a: r.a, ano: +anoNum(r.a) })), rec = itens.filter(i => i.ano >= 1990);
    const nome = esc(m.n || "sua escola");
    if (itens.length) add("primeiro", "Passista", `O primeiro passo: 1 desfile da ${nome}`, itens, 1, "#c8102e", "passista");
    if (itens.length > 4) add("fiel", "Ritmista", `5 desfiles da ${nome}`, itens, 5, "#2457c5", "surdo");
    const ano0 = m.sp ? 1991 : 1984, samb = itens.filter(i => i.ano >= ano0 && !compIdx(i.a));
    if (samb.length > 7) add("sambodromo", m.sp ? "Arco do Anhembi" : "Arcos da Sapucaí", `8 desfiles da ${nome} no Grupo Especial ${m.sp ? "no Anhembi, de 1991 para cá" : "no Sambódromo, de 1984 para cá"}`, samb, 8, "#0e8a4f", m.sp ? "anhembi" : "sapucai");
    const tits = (m.sp ? cSP : cRJ).filter(c => c.slug === m.s && c.ano >= 1980), nt = Math.min(3, tits.length);
    if (nt) add("estrelas", "Casal de Bandeira", nt === 1 ? `O desfile campeão da ${nome} de ${tits[0].ano}` : `${nt} desfiles campeões da ${nome}, de 1980 para cá`, tits, 3, "#d6a419", "casal");
    const decs = new Set(rec.map(i => Math.floor(i.ano / 10)));
    if (decs.size > 1) poe("historia", "Griô", `Guardião da memória: 1 desfile da ${nome} em cada década, dos anos 90 até hoje`, rec, decs.size, new Set(rec.filter(i => tem(i.slug, i.a)).map(i => Math.floor(i.ano / 10))).size, "#16140f", "grio");
    if (rec.length > 19) add("carteirinha", "Velha Guarda", `15 desfiles da ${nome}`, itens, 15, "#7b3fa0", "velha");
  }
  /* um conjunto igual para cada carnaval: campeãs por década, escolas diferentes e a bolha */
  [["rj", cRJ, "do Rio", "nas divisões de acesso", ["Mestre de Bateria", "apito"], ["Destaque", "destaque"], ["Cuíca", "cuica"], ["Ala das Baianas", "baiana"], ["Pavilhão Carioca", "pavilhao"], "Bolha Carioca"],
   ["sp", cSP, "de São Paulo", "nas divisões de acesso", ["Pandeiro", "pandeiro"], ["Agogô", "agogo"], ["Caixa de Guerra", "caixa"], ["Samba de Bumbo", "bumbo"], ["Estandarte Paulista", "estandarte"], "Bolha Paulista"]].forEach(([c, T, de, acesso, d20, d10, d00, d90, div, bolha]) => {
    const sp = c === "sp", meus = vistos.filter(v => SPde(v.a) === sp), cores = sp ? ["#1f6f5c", "#b5541c", "#a3241d", "#0b5394", "#2f7d32", "#b0306a"] : ["#c8102e", "#d6a419", "#0e8a4f", "#e05a9a", "#1f4796", "#0f8fa3"];
    [[2020, 3, d20], [2010, 5, d10], [2000, 4, d00], [1990, 3, d90]].forEach(([d, meta, [nm, ic]], i) => {
      const itens = T.filter(x => x.ano >= d && x.ano < d + 10 && x.ano <= ANO_ATUAL); if (!itens.length) return;
      add(`${c}${d}`, nm, `${meta} campeã${meta > 1 ? "s" : ""} ${de} dos anos ${d < 2000 ? String(d).slice(2) : d}`, itens, meta, cores[i], ic); });
    poe(`${c}-escolas`, div[0], `Desfiles de 8 escolas ${de} diferentes`, [], 8, new Set(meus.map(v => v.slug)).size, cores[4], div[1]);
    poe(sp ? "bolha-sp" : "bolha", bolha, `Coisa de quem vive o carnaval ${de} o ano todo: 5 desfiles ${acesso} ou de antes de 1990`, [], 5, meus.filter(v => compIdx(v.a) || +anoNum(v.a) < 1990).length, cores[5], "bolha");
  });
  /* desfilante: quem desfilou, ao menos uma vez; a pessoa marca o ano e a escola na janela do selo */
  const df = desfilei();
  [["rj-desf", "Desfilante", "Desfilou pelo menos 1 vez no Sambódromo do Rio, pelo Grupo Especial", "#c8921a", "desfRio", "", 1984],
   ["rj-desf-ouro", "Desfilante Série Ouro", "Desfilou pelo menos 1 vez na Série Ouro, o antigo Grupo de Acesso do Rio", "#9a6a1f", "desfOuro", "ouro-", 1984],
   ["sp-desf", "Desfilante", "Desfilou pelo menos 1 vez no Anhembi, pelo Grupo Especial de São Paulo", "#c8921a", "desfSP", "sp-", 1991],
   ["sp-desf-acesso", "Desfilante Acesso", "Desfilou pelo menos 1 vez no Acesso de São Paulo", "#9a6a1f", "desfAcesso", "sp-a1-", 1991]].forEach(([id, nome, desc, cor, ico, pre, de]) => {
    const meus = df.filter(k => { const a = k.split("|")[1]; return a.replace(/\d{4}$/, "") === pre && +anoNum(a) >= de; });
    poe(id, nome, desc, [], 1, meus.length, cor, ico); Object.assign(S[S.length - 1], { desf: { pre, de, meus } }); });
  /* dos dois carnavais juntos */
  const nas = sp => vistos.filter(v => SPde(v.a) === sp).length;
  poe("pontes", "Ponte Aérea", "Pelo menos 1 desfile no Rio e 1 em São Paulo", [], 2, Math.min(1, nas(true)) + Math.min(1, nas(false)), "#0b5394", "ponte");
  poe("explorador", "Folião", "10 desfiles, 5 do Rio e 5 de São Paulo", [], 10, Math.min(5, nas(true)) + Math.min(5, nas(false)), "#6b4fa0", "foliao");
  poe("maratona", "Puxador", "30 desfiles, de qualquer carnaval: fôlego de quem canta a avenida inteira", [], 30, vistos.length, "#b5541c", "microfone");
  return S;
}
/* desenhos dos selos (traço branco, caixa 64×64, centro em 32,32) */
const SELO_DESENHO = {
  /* da bolha: uma bolha com brilho, um samba dentro e bolhinhas em volta */
  bolha: `<circle cx="31" cy="33" r="14"/><path d="M22.5 28a10 10 0 015.5-5.5" opacity=".85"/><path d="M33.5 40V28.5l5.5 1.6"/><ellipse cx="31.6" cy="40.4" rx="2.3" ry="1.8" fill="#fff"/><circle cx="47" cy="17" r="3.6"/><circle cx="51" cy="26" r="1.8" fill="#fff"/><circle cx="15.5" cy="47.5" r="2.4"/>`,
  /* passista: cocar de plumas, braços para cima, uma perna dobrada */
  passista: `<path d="M32 19l-5-7M32 19l-2-8M32 19l1-8.5M32 19l4-7.5M32 19l6.5-5.5"/><circle cx="32" cy="21.5" r="2.6" fill="#fff"/><path d="M32 24.5l-.6 9M31.6 26.5l-6-5M31.6 26.5l6.5-3.5M26.5 33.5h10l-1.5 2.6h-7zM30 36l-3.4 9M33.4 36l3.6 4.2-1 5"/>`,
  /* ritmista: surdo com duas baquetas */
  surdo: `<ellipse cx="32" cy="27" rx="10" ry="3.4"/><path d="M22 27v12c0 1.9 4.5 3.4 10 3.4s10-1.5 10-3.4V27M22 30l5 9 5-9 5 9 5-9"/><path d="M19 15l9 9M45 15l-9 9"/><circle cx="18.5" cy="14.5" r="2" fill="#fff"/><circle cx="45.5" cy="14.5" r="2" fill="#fff"/>`,
  /* velha guarda: chapéu e bengala */
  velha: `<path d="M18 31.5c3 2.2 25 2.2 28 0M24 31.3c0-6 1.5-9.3 8-9.3s8 3.3 8 9.3"/><path d="M24.4 27.6c4 1.1 11.2 1.1 15.2 0" stroke-width="3"/><path d="M24 36.5c0 3 1.5 5 8 5s8-2 8-5" opacity=".6"/><path d="M43 48V38.5c0-3.2 4.6-3.2 4.6 0"/>`,
  /* casal de mestre-sala e porta-bandeira: ela com a saia rodada e o pavilhão, ele cortejando */
  casal: `<path d="M25.5 27L29 12"/><path d="M29 12.5c4-1.5 7 1.5 11.5 0l-1.6 6.4c-4.4 1.5-7.4-1.5-11.4 0z" fill="#fff" fill-opacity=".35"/><circle cx="22.5" cy="24" r="2.3" fill="#fff"/><path d="M22.5 26.5v4M22.6 28l3-1M22.5 30c-3 4-6 8-7.5 13.5h15c-1.5-5.5-4.5-9.5-7.5-13.5z"/><circle cx="42" cy="27" r="2.2" fill="#fff"/><path d="M42 29.5l-.8 7.5M41.6 31.5l-6 .8M41.2 37l-3.4 7.5M41.2 37l3.8 7M39 24.5h6M40 24.5l.6-2.5h2.8l.6 2.5"/>`,
  /* Sapucaí: o arco da Praça da Apoteose, traçado sobre foto, no fim da pista */
  sapucai: `<path d="M32 20C32.5 20.1 34 20.1 35 20.3C35.9 20.6 36.8 20.8 37.7 21.4C38.6 21.9 39.5 22.6 40.4 23.4C41.3 24.2 42.2 25.3 43 26.2C43.8 27.1 44.4 28 45.2 28.9C46 29.9 46.8 31 47.6 32C48.4 33 49.4 34.3 50 35C50.5 35.8 50.9 36.3 51 36.5L49.2 36.5C49.1 36.3 48.9 36 48.4 35.2C47.9 34.5 46.7 33 46.1 32C45.4 31 44.9 30.1 44.3 29.2C43.7 28.4 43 27.4 42.4 26.6C41.8 25.8 41.2 25.2 40.6 24.6C40.1 24 39.5 23.4 38.8 23C38.1 22.7 37.3 22.5 36.7 22.4C36.1 22.4 35.7 22.6 35.2 22.8C34.8 22.9 34.4 23.1 34 23.4C33.7 23.7 33.4 24.1 33.1 24.5C32.9 24.9 32.7 25.3 32.6 26C32.4 26.7 32.4 27.5 32.3 28.7C32.2 29.9 32.2 32.2 32.2 32.9L31.8 32.9C31.8 32.2 31.8 29.9 31.7 28.7C31.6 27.5 31.6 26.7 31.4 26C31.3 25.3 31.1 24.9 30.9 24.5C30.6 24.1 30.3 23.7 30 23.4C29.6 23.1 29.2 22.9 28.8 22.8C28.3 22.6 27.9 22.4 27.3 22.4C26.7 22.5 25.9 22.7 25.2 23C24.5 23.4 23.9 24 23.4 24.6C22.8 25.2 22.2 25.8 21.6 26.6C21 27.4 20.3 28.4 19.7 29.2C19.1 30.1 18.6 31 17.9 32C17.3 33 16.1 34.5 15.6 35.2C15.1 36 14.9 36.3 14.8 36.5L13 36.5C13.1 36.3 13.5 35.8 14 35C14.6 34.3 15.6 33 16.4 32C17.2 31 18 29.9 18.8 28.9C19.6 28 20.2 27.1 21 26.2C21.8 25.3 22.7 24.2 23.6 23.4C24.5 22.6 25.4 21.9 26.3 21.4C27.2 20.8 28.1 20.6 29 20.3C30 20.1 31.5 20.1 32 20z" fill="#fff" stroke-width=".5"/><path d="M27.500 40L17.500 50M36.500 40L46.500 50" stroke-width="1.500" opacity=".7"/><path d="M32 40.500v1.500M32 44v2M32 48.200v2.600" stroke-width="1.700"/>`,
  /* Anhembi: os postes curvos de luz, aos pares, ao longo da pista */
  anhembi: `<path transform="translate(32 38) scale(.92)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".6"/><path transform="translate(32 38) scale(-.92 .92)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".6"/><path transform="translate(32 38) scale(0.62 0.62)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".6"/><path transform="translate(32 38) scale(-0.62 0.62)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".6"/><path transform="translate(32 38) scale(0.38 0.38)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".6"/><path transform="translate(32 38) scale(-0.38 0.38)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".6"/><circle cx="41.1" cy="23.6" r="1.8" fill="#fff" stroke="none"/><circle cx="22.9" cy="23.6" r="1.8" fill="#fff" stroke="none"/><circle cx="38.1" cy="28.3" r="1.2" fill="#fff" stroke="none"/><circle cx="25.9" cy="28.3" r="1.2" fill="#fff" stroke="none"/><path d="M30.300 39L15.500 47.500M33.700 39l14.800 8.500" stroke-width="1.500" opacity=".7"/><path d="M32 40v12" stroke-width="1.700"/>`,
  /* desfilante: a pessoa fantasiada na avenida (no Rio, sob o arco da Apoteose; em São Paulo, entre os postes do Anhembi) */
  desfRio: `<path d="M32 11.5C32.5 11.6 34 11.6 34.9 11.8C35.8 12 36.6 12.3 37.5 12.8C38.4 13.3 39.3 14 40.1 14.8C41 15.6 41.8 16.6 42.6 17.5C43.4 18.4 44 19.2 44.7 20.1C45.4 21 46.3 22.1 47.1 23.1C47.8 24.1 48.7 25.2 49.3 26C49.8 26.7 50.2 27.2 50.3 27.4L48.6 27.4C48.4 27.2 48.3 26.9 47.8 26.2C47.3 25.4 46.2 24 45.5 23C44.9 22.1 44.4 21.3 43.8 20.4C43.3 19.5 42.6 18.6 42 17.8C41.4 17.1 40.9 16.5 40.3 15.9C39.8 15.3 39.2 14.8 38.5 14.4C37.9 14.1 37.1 13.9 36.5 13.9C35.9 13.8 35.5 14 35.1 14.2C34.7 14.3 34.3 14.5 33.9 14.8C33.6 15.1 33.3 15.4 33.1 15.8C32.9 16.3 32.7 16.6 32.6 17.3C32.4 17.9 32.4 18.8 32.3 19.9C32.2 21 32.2 23.3 32.2 23.9L31.8 23.9C31.8 23.3 31.8 21 31.7 19.9C31.6 18.8 31.6 17.9 31.4 17.3C31.3 16.6 31.1 16.3 30.9 15.8C30.7 15.4 30.4 15.1 30.1 14.8C29.7 14.5 29.3 14.3 28.9 14.2C28.5 14 28.1 13.8 27.5 13.9C26.9 13.9 26.1 14.1 25.4 14.4C24.8 14.8 24.2 15.3 23.7 15.9C23.1 16.5 22.6 17.1 22 17.8C21.4 18.6 20.7 19.5 20.2 20.4C19.6 21.3 19.1 22.1 18.5 23C17.8 24 16.7 25.4 16.2 26.2C15.7 26.9 15.6 27.2 15.4 27.4L13.7 27.4C13.8 27.2 14.2 26.7 14.7 26C15.3 25.2 16.2 24.1 16.9 23.1C17.7 22.1 18.6 21 19.3 20.1C20 19.2 20.6 18.4 21.4 17.5C22.2 16.6 23 15.6 23.9 14.8C24.7 14 25.6 13.3 26.5 12.8C27.4 12.3 28.2 12 29.1 11.8C30 11.6 31.5 11.6 32 11.5z" fill="#fff" stroke-width=".4"/><path d="M27.8 31.7L22.9 29.5M28.8 30.3L25.1 26.4M30.3 29.3L28.3 24.3M32 29L32 23.6M33.7 29.3L35.7 24.3M35.2 30.3L38.9 26.4M36.2 31.7L41.1 29.5" stroke-width="2.4"/><circle cx="32" cy="32.8" r="2.3" fill="#fff" stroke="none"/><path d="M29.4 36.6h5.2l-1 4.2 2.6 3.6h-8.4l2.6-3.6z" fill="#fff" stroke-width="1"/><path d="M29.6 37L25.4 38.6l-2.4-3.4M34.4 37L38.6 38.6l2.4-3.4" stroke-width="1.9"/><path d="M30.2 44.8l-1 5.4h-1.8M33.8 44.8l2.4 2.4-1 3.2" stroke-width="2"/>`,
  desfSP: `<path transform="translate(32 34.5) scale(0.95 0.95)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".7"/><path transform="translate(32 34.5) scale(-0.95 0.95)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".7"/><circle cx="41.4" cy="19.7" r="1.9" fill="#fff" stroke="none"/><circle cx="22.6" cy="19.7" r="1.9" fill="#fff" stroke="none"/><path d="M27.8 31.2L22.9 29M28.8 29.8L25.1 25.9M30.3 28.8L28.3 23.8M32 28.5L32 23.1M33.7 28.8L35.7 23.8M35.2 29.8L38.9 25.9M36.2 31.2L41.1 29" stroke-width="2.4"/><circle cx="32" cy="32.3" r="2.3" fill="#fff" stroke="none"/><path d="M29.4 36.1h5.2l-1 4.2 2.6 3.6h-8.4l2.6-3.6z" fill="#fff" stroke-width="1"/><path d="M29.6 36.5L25.4 38.1l-2.4-3.4M34.4 36.5L38.6 38.1l2.4-3.4" stroke-width="1.9"/><path d="M30.2 44.3l-1 5.4h-1.8M33.8 44.3l2.4 2.4-1 3.2" stroke-width="2"/>`,
  desfOuro: `<path d="M32 11.5C32.5 11.6 34 11.6 34.9 11.8C35.8 12 36.6 12.3 37.5 12.8C38.4 13.3 39.3 14 40.1 14.8C41 15.6 41.8 16.6 42.6 17.5C43.4 18.4 44 19.2 44.7 20.1C45.4 21 46.3 22.1 47.1 23.1C47.8 24.1 48.7 25.2 49.3 26C49.8 26.7 50.2 27.2 50.3 27.4L48.6 27.4C48.4 27.2 48.3 26.9 47.8 26.2C47.3 25.4 46.2 24 45.5 23C44.9 22.1 44.4 21.3 43.8 20.4C43.3 19.5 42.6 18.6 42 17.8C41.4 17.1 40.9 16.5 40.3 15.9C39.8 15.3 39.2 14.8 38.5 14.4C37.9 14.1 37.1 13.9 36.5 13.9C35.9 13.8 35.5 14 35.1 14.2C34.7 14.3 34.3 14.5 33.9 14.8C33.6 15.1 33.3 15.4 33.1 15.8C32.9 16.3 32.7 16.6 32.6 17.3C32.4 17.9 32.4 18.8 32.3 19.9C32.2 21 32.2 23.3 32.2 23.9L31.8 23.9C31.8 23.3 31.8 21 31.7 19.9C31.6 18.8 31.6 17.9 31.4 17.3C31.3 16.6 31.1 16.3 30.9 15.8C30.7 15.4 30.4 15.1 30.1 14.8C29.7 14.5 29.3 14.3 28.9 14.2C28.5 14 28.1 13.8 27.5 13.9C26.9 13.9 26.1 14.1 25.4 14.4C24.8 14.8 24.2 15.3 23.7 15.9C23.1 16.5 22.6 17.1 22 17.8C21.4 18.6 20.7 19.5 20.2 20.4C19.6 21.3 19.1 22.1 18.5 23C17.8 24 16.7 25.4 16.2 26.2C15.7 26.9 15.6 27.2 15.4 27.4L13.7 27.4C13.8 27.2 14.2 26.7 14.7 26C15.3 25.2 16.2 24.1 16.9 23.1C17.7 22.1 18.6 21 19.3 20.1C20 19.2 20.6 18.4 21.4 17.5C22.2 16.6 23 15.6 23.9 14.8C24.7 14 25.6 13.3 26.5 12.8C27.4 12.3 28.2 12 29.1 11.8C30 11.6 31.5 11.6 32 11.5z" fill="#fff" stroke-width=".4"/><path d="M28 30.2h8M30.1 29v-1.6h3.8v1.6z" fill="#fff" stroke-width="1.6"/><circle cx="32" cy="32.8" r="2.3" fill="#fff" stroke="none"/><path d="M29.4 36.6h5.2l-1 4.2 2.6 3.6h-8.4l2.6-3.6z" fill="#fff" stroke-width="1"/><path d="M29.6 37L25.4 38.6l-2.4-3.4M34.4 37L38.6 38.6l2.4-3.4" stroke-width="1.9"/><path d="M30.2 44.8l-1 5.4h-1.8M33.8 44.8l2.4 2.4-1 3.2" stroke-width="2"/>`,
  desfAcesso: `<path transform="translate(32 34.5) scale(0.95 0.95)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".7"/><path transform="translate(32 34.5) scale(-0.95 0.95)" d="M23.7 -7C23.6 -7.3 23.3 -7.9 22.7 -8.7C22.1 -9.6 21.1 -11.1 20.1 -12C19 -13 17.6 -13.8 16.3 -14.4C15.1 -14.9 13.7 -15.2 12.6 -15.4C11.5 -15.6 10.4 -15.7 9.9 -15.7L9.9 -15.2C10.3 -15.1 11.4 -15.1 12.5 -14.8C13.5 -14.6 14.8 -14.3 16 -13.7C17.2 -13.2 18.5 -12.4 19.5 -11.5C20.5 -10.5 21.4 -9 21.9 -8.2C22.5 -7.4 22.7 -6.8 22.9 -6.5z" fill="#fff" stroke-width=".7"/><circle cx="41.4" cy="19.7" r="1.9" fill="#fff" stroke="none"/><circle cx="22.6" cy="19.7" r="1.9" fill="#fff" stroke="none"/><path d="M28 29.7h8M30.1 28.5v-1.6h3.8v1.6z" fill="#fff" stroke-width="1.6"/><circle cx="32" cy="32.3" r="2.3" fill="#fff" stroke="none"/><path d="M29.4 36.1h5.2l-1 4.2 2.6 3.6h-8.4l2.6-3.6z" fill="#fff" stroke-width="1"/><path d="M29.6 36.5L25.4 38.1l-2.4-3.4M34.4 36.5L38.6 38.1l2.4-3.4" stroke-width="1.9"/><path d="M30.2 44.3l-1 5.4h-1.8M33.8 44.3l2.4 2.4-1 3.2" stroke-width="2"/>`,
  /* griô: o livro aberto da memória, com o samba saindo das páginas */
  grio: `<path d="M16 42c5-2.5 11-2.5 16 0 5-2.5 11-2.5 16 0V28c-5-2.5-11-2.5-16 0-5-2.5-11-2.5-16 0zM32 28v14"/><path d="M20 32c3-1 6-1 8 0M20 36c3-1 6-1 8 0M36 32c2-1 5-1 8 0" opacity=".7"/><path d="M38.5 21V12.5l5 1.5"/><ellipse cx="36.7" cy="21.4" rx="2.2" ry="1.7" fill="#fff"/>`,
  /* baiana: torço, braços na cintura e a saia rodada com renda */
  baiana: `<path d="M28.3 17.5c0-3 7.4-3 7.4 0" stroke-width="3"/><circle cx="32" cy="20" r="2.6" fill="#fff"/><path d="M32 23v6M32 25l-4 2.5 3 2M32 25l4 2.5-3 2"/><path d="M29 29.5c-5 3-9 8-11 14h28c-2-6-6-11-11-14z"/><path d="M18 43.5q2.3 2.4 4.7 0 2.3 2.4 4.7 0 2.3 2.4 4.6 0 2.3 2.4 4.7 0 2.3 2.4 4.7 0 2.3 2.4 4.6 0"/>`,
  /* cuíca, com o som saindo */
  cuica: `<ellipse cx="22" cy="32" rx="3.4" ry="10"/><path d="M22 22h17M22 42h17M39 22c2 0 3.4 4.5 3.4 10S41 42 39 42"/><path d="M22 32h12" opacity=".7"/><path d="M46 27c1.6 1.4 2.4 3 2.4 5s-.8 3.6-2.4 5M50 23.5c2.7 2.3 4 5.2 4 8.5s-1.3 6.2-4 8.5" opacity=".75"/>`,
  /* destaque: o grande resplendor de plumas */
  destaque: `<path d="M32 36C25 31 18 28 13 30M32 36c-5-6-9-12-9.5-18M32 36c-1.8-7-1.8-14 0-21M32 36c1.8-7 5-13 9.5-18M32 36c5-5 12-8 19-6"/><circle cx="32" cy="37.5" r="2.6" fill="#fff"/><path d="M32 40.5v5M29 43.5l3-1.6 3 1.6M28.5 49l3.5-3.5 3.5 3.5"/>`,
  /* mestre de bateria: o apito com cordão */
  apito: `<circle cx="37" cy="35" r="7"/><path d="M31 29.6L17 26.5v6.4l13.4 2.8" /><path d="M33.5 30.5c1-1.4 2.2-2 3.5-2" opacity=".7"/><path d="M44 35c4 0 6-3 5.5-8s-5-9-11-9" stroke-dasharray="2 2.4"/><path d="M13 20.5l3 3M11 26h3.5M13 31.5l2.6-2" opacity=".75"/>`,
  /* estandarte com o emblema e as franjas */
  estandarte: `<path d="M19 13h26M32 10v3"/><path d="M21 13h22v20l-11 9-11-9z"/><circle cx="32" cy="24" r="4.5" fill="#fff" fill-opacity=".35"/><path d="M32 21.2l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" fill="#fff"/><path d="M24 35.5v4M28 38.8v4M36 38.8v4M40 35.5v4" opacity=".8"/>`,
  /* pavilhão ao vento */
  pavilhao: `<path d="M19 11v40"/><circle cx="19" cy="10.5" r="1.8" fill="#fff"/><path d="M19 15c6-3.5 11 3.5 17 1s7-2 10-1.5v19c-3-.5-4-1-10 1.5s-11-4.5-17-1z" fill="#fff" fill-opacity=".22"/><circle cx="32.5" cy="25" r="4.6"/><path d="M32.5 22.4l.8 1.7 1.8.2-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.3 1.8-.2z" fill="#fff" stroke-width="1"/>`,
  /* pandeiro com as platinelas */
  pandeiro: `<circle cx="32" cy="31" r="14.5"/><circle cx="32" cy="31" r="10" fill="#fff" fill-opacity=".2"/><g stroke-width="2.6"><path d="M29.8 18.8h4.4M29.8 43.2h4.4M19.8 28.8v4.4M44.2 28.8v4.4"/><path d="M22 23.8l2.6-3M39.4 41.4l2.6-3M42 23.8l-2.6-3M24.6 41.4l-2.6-3"/></g>`,
  /* agogô: duas campânulas presas pela haste */
  agogo: `<path d="M24.5 17.5L18 35.5c2 2.4 9.500 4 13.500 2.600L30 18.500z" fill="#fff" fill-opacity=".2"/><path d="M40 23l-3.500 13.500c1.800 1.800 7.300 2.200 10 .5L45 23.500z" fill="#fff" fill-opacity=".2"/><path d="M27.300 17.800C27.500 10 42 11 42.500 23"/><path d="M50 45L35 47.500" stroke-width="2.600"/>`,
  /* caixa de guerra: tambor raso, afinadores e as duas baquetas cruzadas */
  caixa: `<ellipse cx="32" cy="32" rx="14" ry="4.600"/><path d="M18 32v8.500c0 2.500 6.300 4.600 14 4.600s14-2.100 14-4.600V32"/><path d="M23.500 36.300v7.500M32 37v8M40.500 36.300v7.500" opacity=".75"/><path d="M19 15l17 15.500M45 15L28 30.500"/><circle cx="37" cy="31.300" r="1.600" fill="#fff"/><circle cx="27" cy="31.300" r="1.600" fill="#fff"/>`,
  /* bumbo do samba rural paulista (Pirapora), de lado, com a maçaneta */
  bumbo: `<circle cx="28" cy="34" r="13"/><circle cx="28" cy="34" r="9.500" fill="#fff" fill-opacity=".18"/><path d="M34 22.500l9.500 2.500c3 6 3 12 0 18L34 45.500" opacity=".85"/><path d="M29.500 32.500L43 15"/><circle cx="29" cy="33.200" r="3" fill="#fff"/>`,
  /* folião: máscara, confete e serpentina */
  foliao: `<path d="M16 26c5-3 11-3 16 0 5-3 11-3 16 0-.5 7-4 11-9 11-3 0-5-1.5-7-4-2 2.5-4 4-7 4-5 0-8.5-4-9-11z"/><ellipse cx="25" cy="29.5" rx="3.4" ry="2.2" fill="#fff" fill-opacity=".85"/><ellipse cx="39" cy="29.5" rx="3.4" ry="2.2" fill="#fff" fill-opacity=".85"/><path d="M48 26c3-3 1-7 4-9" /><path d="M14 43c3 0 3 4 6 4s3-4 6-4 3 4 6 4" opacity=".8"/><circle cx="44" cy="44" r="1.3" fill="#fff"/><circle cx="20" cy="16" r="1.3" fill="#fff"/><circle cx="48" cy="38" r="1.1" fill="#fff"/>`,
  /* puxador: o microfone do samba-enredo */
  microfone: `<rect x="27" y="13" width="10" height="16" rx="5"/><path d="M27 21h10M27 25h10" opacity=".6"/><path d="M23 24c0 5.5 4 9 9 9s9-3.5 9-9M32 33v7M26 44h12"/><path d="M44 16c1.5 1.4 2.3 3 2.3 5M48 13c2.6 2.4 3.6 5 3.6 8M20 16c-1.5 1.4-2.3 3-2.3 5M16 13c-2.6 2.4-3.6 5-3.6 8" opacity=".75"/>`,
  /* ponte aérea: o avião entre o arco da Apoteose e os postes do Anhembi */
  ponte: `<path d="M22.5 37.5C22.7 37.5 23.5 37.5 24 37.7C24.5 37.8 24.9 37.9 25.3 38.2C25.8 38.4 26.2 38.8 26.7 39.2C27.1 39.6 27.6 40.1 28 40.6C28.4 41 28.7 41.4 29 41.9C29.4 42.4 29.9 43 30.3 43.5C30.7 44 31.1 44.6 31.4 45C31.7 45.3 31.9 45.6 31.9 45.7L31 45.7C31 45.6 30.9 45.4 30.6 45.1C30.4 44.7 29.8 43.9 29.5 43.4C29.1 42.9 28.9 42.5 28.6 42.1C28.3 41.6 28 41.2 27.7 40.8C27.4 40.4 27.1 40.1 26.8 39.8C26.5 39.5 26.2 39.2 25.9 39C25.5 38.8 25.1 38.7 24.8 38.7C24.5 38.7 24.3 38.8 24.1 38.9C23.9 39 23.7 39.1 23.5 39.2C23.3 39.3 23.2 39.5 23.1 39.7C22.9 40 22.9 40.1 22.8 40.5C22.7 40.8 22.7 41.2 22.6 41.8C22.6 42.4 22.6 43.6 22.6 43.9L22.4 43.9C22.4 43.6 22.4 42.4 22.4 41.8C22.3 41.2 22.3 40.8 22.2 40.5C22.1 40.1 22.1 40 21.9 39.7C21.8 39.5 21.7 39.3 21.5 39.2C21.3 39.1 21.1 39 20.9 38.9C20.7 38.8 20.5 38.7 20.2 38.7C19.9 38.7 19.5 38.8 19.1 39C18.8 39.2 18.5 39.5 18.2 39.8C17.9 40.1 17.6 40.4 17.3 40.8C17 41.2 16.7 41.6 16.4 42.1C16.1 42.5 15.9 42.9 15.5 43.4C15.2 43.9 14.6 44.7 14.4 45.1C14.1 45.4 14 45.6 14 45.7L13.1 45.7C13.1 45.6 13.3 45.3 13.6 45C13.9 44.6 14.3 44 14.7 43.5C15.1 43 15.6 42.4 16 41.9C16.3 41.4 16.6 41 17 40.6C17.4 40.1 17.9 39.6 18.3 39.2C18.8 38.8 19.2 38.4 19.7 38.2C20.1 37.9 20.5 37.8 21 37.7C21.5 37.5 22.3 37.5 22.5 37.5z" fill="#fff" stroke-width=".5"/><path transform="translate(42.5 47.500) scale(0.56 0.56)" d="M18.7 -5.5C18.6 -5.7 18.4 -6.2 17.9 -6.9C17.4 -7.5 16.6 -8.7 15.8 -9.5C15 -10.2 13.8 -10.9 12.9 -11.3C11.9 -11.8 10.8 -12 9.9 -12.1C9.1 -12.3 8.2 -12.3 7.8 -12.4L7.8 -12C8.1 -11.9 9 -11.9 9.8 -11.7C10.6 -11.5 11.7 -11.3 12.6 -10.8C13.6 -10.4 14.6 -9.8 15.4 -9C16.2 -8.3 16.8 -7.1 17.3 -6.4C17.7 -5.8 17.9 -5.3 18 -5.1z" fill="#fff" stroke-width="1"/><path transform="translate(42.5 47.500) scale(-0.56 0.56)" d="M18.7 -5.5C18.6 -5.7 18.4 -6.2 17.9 -6.9C17.4 -7.5 16.6 -8.7 15.8 -9.5C15 -10.2 13.8 -10.9 12.9 -11.3C11.9 -11.8 10.8 -12 9.9 -12.1C9.1 -12.3 8.2 -12.3 7.8 -12.4L7.8 -12C8.1 -11.9 9 -11.9 9.8 -11.7C10.6 -11.5 11.7 -11.3 12.6 -10.8C13.6 -10.4 14.6 -9.8 15.4 -9C16.2 -8.3 16.8 -7.1 17.3 -6.4C17.7 -5.8 17.9 -5.3 18 -5.1z" fill="#fff" stroke-width="1"/><path transform="translate(42.5 47.500) scale(0.34 0.34)" d="M18.7 -5.5C18.6 -5.7 18.4 -6.2 17.9 -6.9C17.4 -7.5 16.6 -8.7 15.8 -9.5C15 -10.2 13.8 -10.9 12.9 -11.3C11.9 -11.8 10.8 -12 9.9 -12.1C9.1 -12.3 8.2 -12.3 7.8 -12.4L7.8 -12C8.1 -11.9 9 -11.9 9.8 -11.7C10.6 -11.5 11.7 -11.3 12.6 -10.8C13.6 -10.4 14.6 -9.8 15.4 -9C16.2 -8.3 16.8 -7.1 17.3 -6.4C17.7 -5.8 17.9 -5.3 18 -5.1z" fill="#fff" stroke-width="1"/><path transform="translate(42.5 47.500) scale(-0.34 0.34)" d="M18.7 -5.5C18.6 -5.7 18.4 -6.2 17.9 -6.9C17.4 -7.5 16.6 -8.7 15.8 -9.5C15 -10.2 13.8 -10.9 12.9 -11.3C11.9 -11.8 10.8 -12 9.9 -12.1C9.1 -12.3 8.2 -12.3 7.8 -12.4L7.8 -12C8.1 -11.9 9 -11.9 9.8 -11.7C10.6 -11.5 11.7 -11.3 12.6 -10.8C13.6 -10.4 14.6 -9.8 15.4 -9C16.2 -8.3 16.8 -7.1 17.3 -6.4C17.7 -5.8 17.9 -5.3 18 -5.1z" fill="#fff" stroke-width="1"/><path d="M14 47.500h36" opacity=".8" stroke-width="1.500"/><path d="M20 26l9-3 4-7 2.4-.5-1.6 6.3 7.7-2.6 2-2.7 1.6.2-.8 3.8-11 6.2-1.3 6.5-2.2.5.1-5.6z" fill="#fff"/><path d="M18 31c4 3 8 4 13 3" stroke-dasharray="2 2.4" opacity=".75"/>`,
};
let nOuro = 0;
/* os de desfilante são medalhas: fundo em ouro (ouro velho no acesso) e desenho escuro */
const seloOuro = (cor, ico) => { const id = `ouro${++nOuro}`, v = /Ouro|Acesso/.test(ico) ? ["#e0b568", "#a87526", "#7d5316"] : ["#fbe39a", "#e0ab2e", "#b57a12"];
  return ICO_SELO(cor, true, ico, 1).replace(/#fff\b/g, "#3a2605").replace(/fill="[^"]*"\/>/, `fill="url(#${id})"/>`).replace(/<path/, `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${v[0]}"/><stop offset=".55" stop-color="${v[1]}"/><stop offset="1" stop-color="${v[2]}"/></linearGradient></defs><path`); };
const ICO_SELO = (cor, ok, ico, cru) => ok && !cru && /^desf/.test(ico) ? seloOuro(cor, ico) : `<svg viewBox="0 0 64 64" width="68" height="68" aria-hidden="true"><path d="M32 3l6.5 6.2 8.9-1.2 2.6 8.6 8 4.1-2.2 8.7 4.2 7.9-6.9 5.6-.8 9-9 .7-5.3 7.3L32 60l-8-4.1-5.3-7.3-9-.7-.8-9L2 33.3l4.2-7.9L4 16.7l8-4.1 2.6-8.6 8.9 1.2z" fill="${ok ? cor : "#cfc9bd"}"/><circle cx="32" cy="31.5" r="23.5" fill="none" stroke="#fff" stroke-width="1.2" opacity=".55" stroke-dasharray="1.5 2.5"/><g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="${ok ? 1 : .8}">${SELO_DESENHO[ico] || SELO_DESENHO.foliao}</g>${ok ? "" : `<g transform="translate(44 44)"><circle r="8.5" fill="#8f897d" stroke="#fff" stroke-width="1.5"/><path d="M-3 -1v-2a3 3 0 016 0v2m-4.8 0h9.6v6h-9.6z" transform="translate(-1.8 0)" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></g>`}</svg>`;
/* selo do álbum: colorido quando conquistado; vaga pontilhada quando falta */
const SELO_BORDA = "M32 3l6.5 6.2 8.9-1.2 2.6 8.6 8 4.1-2.2 8.7 4.2 7.9-6.9 5.6-.8 9-9 .7-5.3 7.3L32 60l-8-4.1-5.3-7.3-9-.7-.8-9L2 33.3l4.2-7.9L4 16.7l8-4.1 2.6-8.6 8.9 1.2z";
const seloSVG = x => x.n >= x.meta ? ICO_SELO(x.cor, true, x.ico)
  : `<svg class="sl-vaga" viewBox="0 0 64 64" width="68" height="68" aria-hidden="true"><path class="sl-borda" d="${SELO_BORDA}"/><g>${SELO_DESENHO[x.ico] || SELO_DESENHO.foliao}</g></svg>`;
const seloBt = x => `<button type="button" class="sl${x.n >= x.meta ? " ok" : ""}" data-selo="${x.id}" style="--sc:${x.cor}">${seloSVG(x)}<b>${x.nome}</b>${x.n >= x.meta ? `<small>Conquistado</small>` : `<i class="sl-bar"><i style="width:${(x.n / x.meta * 100).toFixed(0)}%"></i></i><small>${x.n} de ${x.meta}</small>`}</button>`;
/* selos separados por carnaval; em cada grupo, os conquistados primeiro e depois os mais perto de sair */
const seloGrupo = id => /^rj|^bolha$/.test(id) ? "rj" : /^sp|^bolha-sp$/.test(id) ? "sp" : /^(explorador|maratona|pontes)$/.test(id) ? "geral" : "escola";
async function selosHTML() {
  const S = await calculaSelos(), m = minhaEscola();
  return [["escola", m && m.n ? esc(m.n) : "Minha escola"], ["rj", "Rio de Janeiro"], ["sp", "São Paulo"], ["geral", "Rio e São Paulo"]].map(([g, t]) => {
    const l = S.filter(x => seloGrupo(x.id) === g).sort((a, b) => (b.n >= b.meta) - (a.n >= a.meta) || b.n / b.meta - a.n / a.meta); if (!l.length) return "";
    return `<h2 class="hc-tit">${t} <small>${l.filter(x => x.n >= x.meta).length} de ${l.length}</small></h2><div class="sls">${l.map(seloBt).join("")}</div>`; }).join("");
}
/* ---------- Meu álbum de carnavais: uma página por carnaval, um espaço por escola ---------- */
const ALB_COMP = [["", "Rio", "Grupo Especial"], ["ouro-", "Rio", "Série Ouro"], ["prata-", "Rio", "Série Prata"], ["sp-", "São Paulo", "Grupo Especial"], ["sp-a1-", "São Paulo", "Acesso 1"], ["sp-a2-", "São Paulo", "Acesso 2"]];
const albPre = a => String(a).replace(/\d{4}$/, "");
let albBase = null;
async function albDados() {
  if (albBase) return albBase;
  const [rj, sp, imgs] = await Promise.all([getJSON("data/historico-rj.json"), getJSON("data/historico-sp.json"), getJSON("data/imagens.json")]);
  const anos = {}, ult = {};
  [rj, sp].forEach((H, SP) => Object.entries(H).forEach(([slug, h]) => h.l.forEach(r => { if (!r.pv && RX_CHAVE.test(r.a)) (anos[r.a] ||= []).push(slug); })));
  Object.keys(imgs).filter(a => RX_CHAVE.test(a)).sort((a, b) => anoNum(a) - anoNum(b)).forEach(a => Object.entries(imgs[a]).forEach(([s, v]) => { if (v && v.escudo) ult[(SPde(a) ? "sp|" : "") + s] = v.escudo; }));
  const H = (slug, a) => (SPde(a) ? sp : rj)[slug];
  return albBase = { anos, imgs, H, linha: (slug, a) => { const h = H(slug, a); return h && h.l.find(r => r.a === a); },
    nome: (slug, a) => (H(slug, a) || {}).n || slug, escudo: (slug, a) => ((imgs[a] || {})[slug] || {}).escudo || ult[(SPde(a) ? "sp|" : "") + slug] || "" };
}
/* desfiles marcados que o acervo conhece (ignora chaves antigas) */
/* ordem do álbum: campeãs, depois a classificação; sem colocação registrada, no fim, na ordem do desfile */
const albPos = (D, s, a) => { const h = D.linha(s, a) || {}; return h.c ? 0 : h.p || 999; };
const albOrdem = (D, l, a) => l.slice().sort((x, y) => albPos(D, x, a) - albPos(D, y, a));
const albVistos = D => todosVistos().filter(v => D.linha(v.slug, v.a));
function albFig(D, slug, a, colada, legenda, extra = "", num = "") {
  const im = (D.imgs[a] || {})[slug] || {}, h = D.H(slug, a) || {}, c = coresDe(slug, h.co), esc0 = D.escudo(slug, a), nome = D.nome(slug, a);
  const arte = im.capaM || im.capa;
  const dentro = colada && arte ? `<img src="${esc(arte)}" alt="" loading="lazy" decoding="async">`
    : `<span class="fg-sem">${esc0 ? `<img src="${esc(esc0)}" alt="" loading="lazy" decoding="async">` : `<em>${esc(nome.slice(0, 1))}</em>`}</span>`;
  return `<button type="button" class="fg${colada ? " on" : ""}${arte ? "" : " fg-esc"} ${extra}" data-fig="${esc(slug)}|${esc(a)}" data-n="${num}" style="--k0:${c[0]};--k1:${c[1] || c[0]}" aria-label="${colada ? "Ver figurinha" : "Colar figurinha"}: ${esc(nome)} ${anoNum(a)}"><span class="fg-c"${num ? ` data-n="${num}"` : ""}>${dentro}</span><b>${esc(legenda || nome)}</b></button>`;
}
async function albumInicio() {
  const box = document.querySelector(".album-entrada"); if (!box) return;
  const [D, S] = await Promise.all([albDados(), calculaSelos()]), vs = albVistos(D), ok = S.filter(x => x.n >= x.meta).length;
  box.querySelector(".cid-comps").innerHTML = vs.length ? `<span class="cid-comp"><i></i>${vs.length} desfile${vs.length === 1 ? "" : "s"} colado${vs.length === 1 ? "" : "s"}</span><span class="cid-comp"><i></i>${ok} de ${S.length} selos</span>`
    : `<span class="cid-comp"><i></i>Cole os desfiles que você já viu e ganhe selos</span>`;
}
/* dois álbuns: um para cada carnaval, com cor e emblema próprios */
const ALB_LIVRO = { rj: { nome: "Rio de Janeiro", uf: "RJ", cor: "#1f4796", ico: "sapucai", pre: ["", "ouro-", "prata-"] }, sp: { nome: "São Paulo", uf: "SP", cor: "#a3241d", ico: "anhembi", pre: ["sp-", "sp-a1-", "sp-a2-"] } };
/* as avenidas, desenhadas sobre fotos: o arco da Apoteose (Rio) e os postes curvos do Anhembi (São Paulo) */
const ARCO_APOTEOSE = "M150 196C153.4 196.4 164.1 196.7 170.7 198.3C177.3 199.8 183.2 201.8 189.5 205.4C195.7 209 202.2 214.1 208.3 219.7C214.4 225.3 220.7 232.5 226.1 238.9C231.6 245.2 235.9 251 241.2 257.7C246.5 264.4 252.6 272.1 258.1 279.1C263.6 286.1 270.2 294.6 274.1 299.8C278 305 280.3 308.5 281.6 310.3L268.8 310.3C267.9 308.8 266.8 306.5 263.2 301.3C259.6 296 251.9 285.6 247.2 278.7C242.5 271.8 239.2 266.1 235 259.9C230.7 253.7 226 246.9 221.8 241.5C217.6 236.1 213.9 231.7 209.8 227.6C205.6 223.5 201.6 219.5 197 217.1C192.4 214.6 186.5 213.2 182.3 212.9C178.2 212.6 175.3 214 172.2 215.2C169.1 216.3 166.3 217.7 163.9 219.7C161.5 221.7 159.6 224.3 157.9 227.2C156.2 230.2 154.9 232.5 153.9 237.4C153 242.2 152.5 248.2 152.1 256.2C151.6 264.1 151.3 280.4 151.1 285.3L148.9 285.3C148.7 280.4 148.4 264.1 147.9 256.2C147.5 248.2 147 242.2 146.1 237.4C145.1 232.5 143.8 230.2 142.1 227.2C140.4 224.3 138.5 221.7 136.1 219.7C133.7 217.7 130.9 216.3 127.8 215.2C124.7 214 121.8 212.6 117.7 212.9C113.5 213.2 107.6 214.6 103 217.1C98.4 219.5 94.4 223.5 90.2 227.6C86.1 231.7 82.4 236.1 78.2 241.5C74 246.9 69.3 253.7 65 259.9C60.8 266.1 57.5 271.8 52.8 278.7C48.1 285.6 40.4 296 36.8 301.3C33.2 306.5 32.1 308.8 31.2 310.3L18.4 310.3C19.7 308.5 22 305 25.9 299.8C29.8 294.6 36.4 286.1 41.9 279.1C47.4 272.1 53.5 264.4 58.8 257.7C64.1 251 68.4 245.2 73.9 238.9C79.3 232.5 85.6 225.3 91.7 219.7C97.8 214.1 104.3 209 110.5 205.4C116.8 201.8 122.7 199.8 129.3 198.3C135.9 196.7 146.6 196.4 150 196z";
const ARCO_ESPESSURA = "M150 196C153.4 196.4 164.1 196.7 170.7 198.3C177.3 199.8 183.2 201.8 189.5 205.4C195.7 209 202.2 214.1 208.3 219.7C214.4 225.3 220.7 232.5 226.1 238.9C231.6 245.2 235.9 251 241.2 257.7C246.5 264.4 252.6 272.1 258.1 279.1C263.6 286.1 270.2 294.6 274.1 299.8C278 305 280.3 308.5 281.6 310.3L279.7 310.7C278.3 308.9 275.3 305 271.3 299.8C267.2 294.5 260.8 286.1 255.3 279.1C249.8 272.1 243.6 264.4 238.4 257.7C233.1 251 229 245 223.7 238.9C218.4 232.7 212.3 225.9 206.4 220.8C200.5 215.7 194.5 211.5 188.5 208.4C182.6 205.3 177.1 203.3 170.7 202C164.3 200.7 153.4 200.8 150 200.5C146.6 200.8 135.7 200.7 129.3 202C122.9 203.3 117.4 205.3 111.5 208.4C105.5 211.5 99.5 215.7 93.6 220.8C87.7 225.9 81.6 232.7 76.3 238.9C71 245 66.9 251 61.6 257.7C56.4 264.4 50.2 272.1 44.7 279.1C39.2 286.1 32.8 294.5 28.7 299.8C24.7 305 21.7 308.9 20.3 310.7L18.4 310.3C19.7 308.5 22 305 25.9 299.8C29.8 294.6 36.4 286.1 41.9 279.1C47.4 272.1 53.5 264.4 58.8 257.7C64.1 251 68.4 245.2 73.9 238.9C79.3 232.5 85.6 225.3 91.7 219.7C97.8 214.1 104.3 209 110.5 205.4C116.8 201.8 122.7 199.8 129.3 198.3C135.9 196.7 146.6 196.4 150 196z";
const POSTE_ANHEMBI = "M107.8 -31.7C107.1 -33 105.9 -35.8 103.1 -39.6C100.4 -43.4 96 -50.4 91.2 -54.7C86.4 -59 79.8 -62.8 74.2 -65.3C68.5 -67.9 62.1 -69 57.3 -70C52.5 -71 47.2 -71.2 45.1 -71.4L44.9 -69C46.8 -68.7 52 -68.5 56.7 -67.4C61.4 -66.3 67.5 -65 72.8 -62.5C78.2 -59.9 84.3 -56.3 88.8 -52.1C93.3 -47.9 97.1 -41 99.7 -37.2C102.2 -33.4 103.2 -30.8 104 -29.5z";
const avenidaRio = () => `<svg class="av av-rj" viewBox="0 0 300 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><clipPath id="avSobe"><rect class="av-sobe" x="0" y="180" width="300" height="140"/></clipPath><clipPath id="avChao"><rect x="0" y="322" width="300" height="98"/></clipPath></defs>
  <path d="M0 310h300v12H0z" fill="#000" opacity=".16"/><path d="M95 303h110v16H95z" fill="#fff" opacity=".2"/><path class="av-palco" d="M100 305.500h100" stroke="#fff" stroke-width="2.200" stroke-dasharray=".1 6.200" stroke-linecap="round"/>
  <path d="M96 322h108l166 98H-70z" fill="#f6f1de"/><path d="M0 318l96 2v3L0 361zM300 318l-96 2v3l96 38z" fill="#5b9be8" opacity=".75"/>
  <g clip-path="url(#avChao)"><g class="av-faixas">${Array.from({ length: 9 }, (_, k) => 5 * 1.5 ** k).map(d => `<path d="M${150 - d * .1} ${308 + d}h${(d * .2).toFixed(1)}l${(d * .035).toFixed(1)} ${(d * .24).toFixed(1)}h${(-d * .27).toFixed(1)}z"/>`).join("")}</g></g>
  <g clip-path="url(#avSobe)"><path d="${ARCO_APOTEOSE}" fill="#f6f1de"/><path d="${ARCO_ESPESSURA}" fill="#8f8a5c" opacity=".55"/></g></svg>`;
const avenidaSP = () => `<svg class="av av-sp" viewBox="0 0 300 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <path d="M150 322L0 268v72zM150 322l150-54v72z" fill="#fff" opacity=".2"/><path d="M150 322L0 283v11zM150 322l150-39v11z" fill="#5b9be8" opacity=".8"/>
  <path d="M147 322h6l267 98H-120z" fill="#e9ecf3"/><path d="M150 323L0 357M150 323l150 34" stroke="#fff" stroke-width="1.500" opacity=".7"/>
  <path class="av-risca" d="M149.800 323h.4l3 97h-6.400z" fill="#eeb211"/>
  ${[.28, .37, .48, .66, 1, 1.45].map((k, i) => [1, -1].map(l => `<g transform="translate(150 322) scale(${l * k} ${k})"><g class="av-poste" style="--i:${i}"><path d="${POSTE_ANHEMBI}" fill="#f4f1ea"/><g transform="translate(44 -71) rotate(-14)"><circle class="av-luz" r="13"/><path d="M-5-5.500h10v11h-10z" fill="#f4f1ea"/><g fill="#5a5148"><circle cx="-2.500" cy="-2.800" r="1.700"/><circle cx="2.500" cy="-2.800" r="1.700"/><circle cx="-2.500" cy="2.800" r="1.700"/><circle cx="2.500" cy="2.800" r="1.700"/></g></g></g></g>`).join("")).join("")}</svg>`;
const albCid = a => SPde(a) ? "sp" : "rj";
function albCapa(D, cid, tag, attr) {
  const L = ALB_LIVRO[cid], n = albVistos(D).filter(v => albCid(v.a) === cid).length, tot = Object.keys(D.anos).filter(a => albCid(a) === cid).reduce((s, a) => s + D.anos[a].length, 0);
  return `<${tag} class="alb-capa" ${attr} style="--capa:${L.cor}">${cid === "rj" ? avenidaRio() : avenidaSP()}<span class="alb-fio"><strong>Álbum ${L.uf}</strong><em>${n.toLocaleString("pt-BR")} de ${tot.toLocaleString("pt-BR")} figurinhas</em>${n ? `<i class="alb-bar"><i style="width:${Math.max(3, n / tot * 100)}%"></i></i>` : ""}</span></${tag}>`;
}
/* pôster do ano: campeãs em quadros grandes, todas do mesmo tamanho, e as outras em fileiras sempre cheias.
   Grade de 60 colunas em que uma arte de c colunas ocupa c linhas; k: campeãs, por: quadros por fileira */
function posterVaos(n, k, por) {
  const N = 60 / por, v = [], r = n - k; let l = r, off = 0;
  if (k === 1 && n < 5) k = 0;
  const lado = k && 2 * k <= por && r >= 2 * (por - 2 * k);
  if (lado) { for (let i = 0; i < k; i++) v.push([2 * N, 2 * N]); const t = 2 * (por - 2 * k); for (let i = 0; i < t; i++) v.push([N, N]); l -= t; }
  else if (k === 1) return null;
  else if (k) { const q = k === 4 && por === 3 ? 2 : k <= 3 ? k : por < 5 ? 3 : Math.min(k, 5), C = 60 / q; if (C <= N) return null; for (let i = 0; i < k; i++) v.push([C, C]); if (k % q) off = [k - k % q, (60 - k % q * C) / 2 + 1]; }
  else l = n;
  const cheias = Math.floor(l / por), sobra = l % por, junta = sobra && sobra < por / 2 && cheias;  /* sobra pequena divide espaço com a fileira de cima */
  const filas = Array(junta ? cheias - 1 : cheias).fill(por);
  if (junta) { const t = por + sobra; filas.push(Math.ceil(t / 2), Math.floor(t / 2)); } else if (sobra) filas.push(sobra);
  filas.forEach(q => { for (let i = 0; i < q; i++) v.push([60 / q, N]); });
  return { v, k, off, estica: Math.max(1, ...filas.map(q => por / q)) };
}
/* o número de quadros por fileira que menos estica as artes */
const posterMelhor = (n, k, op) => op.map(p => posterVaos(n, k, p)).filter(Boolean).sort((x, y) => x.estica - y.estica)[0] || posterVaos(n, 0, 3);
/* segurar para colar: o anel (ou a faixa do botão) enche em 0,7 s, o celular vibra e a figurinha entra; mexer o dedo ou rolar cancela */
const SEGURA_MS = 700;
function seguraPara(raiz, sel, faz) {
  let b = null, tm = 0, x0 = 0, y0 = 0, engole = 0;
  const solta = () => { clearTimeout(tm); if (b) b.classList.remove("segura"); b = null; };
  raiz.addEventListener("pointerdown", ev => { solta(); const el = ev.target.closest(sel); if (!el || ev.button) return; b = el; x0 = ev.clientX; y0 = ev.clientY;
    b.classList.add("segura");
    tm = setTimeout(() => { const alvo = b; solta(); engole = Date.now(); if (navigator.vibrate) navigator.vibrate(45); faz(alvo); }, SEGURA_MS); });
  raiz.addEventListener("pointermove", ev => { if (b && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) solta(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(e => raiz.addEventListener(e, solta));
  raiz.addEventListener("contextmenu", ev => { if (ev.target.closest(".fg,[data-alb-todas]")) ev.preventDefault(); });
  /* o toque que colou não pode, ao soltar o dedo, abrir a figurinha */
  addEventListener("pointerup", () => { if (engole) engole = Date.now(); });
  raiz.addEventListener("click", ev => { if (engole && Date.now() - engole < 350) { ev.stopPropagation(); ev.preventDefault(); } engole = 0; }, true);
}
function dicaSegura(f) {
  document.querySelectorAll(".alb-dica-seg").forEach(x => x.remove());
  const d = document.createElement("div"); d.className = "alb-dica-seg"; d.setAttribute("role", "status"); d.textContent = f.dataset.fig ? "Segure a figurinha para colar" : "Segure o botão para colar todas"; document.body.append(d); setTimeout(() => d.remove(), 1700);
}
/* folha de livro: para a frente, a folha atual vira presa na borda esquerda e mostra a seguinte por baixo;
   para trás, a anterior volta e cobre a atual. Só transform e opacity, para não pesar no celular. */
function viraFolha(quadro, velha, nova, sentido) {
  const frente = sentido > 0, folha = frente ? velha : nova, base = frente ? nova : velha, t = quadro.getBoundingClientRect().top;
  velha.classList.add("sai"); velha.classList.remove("alb-pag"); velha.setAttribute("aria-hidden", "true"); velha.inert = true;
  quadro.prepend(nova); quadro.classList.add("virando");
  quadro.style.perspectiveOrigin = `50% ${Math.round(innerHeight / 2 - t)}px`;  /* o ponto de vista fica no meio da tela, não no meio da folha */
  [folha, base].forEach((x, i) => { const v = document.createElement("i"); v.className = i ? "pt-luz" : "pt-luz vira"; x.append(v); });
  folha.classList.add("folha");
  const o = { duration: 640, easing: "cubic-bezier(.45,.05,.3,1)", direction: frente ? "normal" : "reverse", fill: "both" };
  if (!frente) o.easing = "cubic-bezier(.7,0,.55,.95)";
  const an = [folha.animate([{ transform: "rotateY(0)" }, { transform: "rotateY(-92deg)" }], o),
    folha.querySelector(".pt-luz").animate([{ opacity: 0 }, { opacity: 1 }], o), base.querySelector(".pt-luz").animate([{ opacity: 1 }, { opacity: 0 }], o)];
  const fim = () => { velha.remove(); nova.classList.remove("folha"); nova.querySelectorAll(".pt-luz").forEach(x => x.remove()); an.forEach(x => x.cancel()); if (quadro.querySelectorAll(".pt").length < 2) quadro.classList.remove("virando"); };
  an[0].finished.then(fim, () => {}); setTimeout(() => { if (velha.isConnected) fim(); }, 1200);
}
async function renderAlbum(sub) {
  clearSchoolColors(); document.title = "Meu álbum de carnavais · Acervo Carnaval";
  const D = await albDados(), chaves = Object.keys(D.anos);
  const aba = sub === "selos" || sub === "figurinhas" ? sub : "paginas";
  const cid = sub === "rj" || sub === "sp" ? sub : D.anos[sub] ? albCid(sub) : null, L = ALB_LIVRO[cid], chavePag = `aa.albPag.${cid}`;
  const ultimo = p => chaves.filter(a => albPre(a) === p).sort().pop();
  const m = minhaEscola();
  let a = D.anos[sub] ? sub : D.anos[sessionStorage.getItem(chavePag)] ? sessionStorage.getItem(chavePag) : ultimo(cid === "sp" ? "sp-" : "");
  app.innerHTML = `<div class="alb">
  <div class="crumbs"><a href="#/">Acervo</a> › ${cid ? `<a href="#/album">Meu álbum</a> › Álbum ${L.uf}` : "Meu álbum"}</div>
  <section class="alb-topo"><h1>${cid ? `Álbum ${L.uf}` : "Meu álbum"}</h1><button type="button" class="alb-share" data-alb-share aria-label="Compartilhar os desfiles que eu vi" hidden>${ICON_SHARE}</button><p>${cid ? "Segure nas escolas que você viu desfilar." : "Cole os desfiles que você já viu, na avenida ou pela TV."}</p></section>
  ${cid ? "" : `<dl class="cv-num alb-num"></dl>`}
  <nav class="alb-abas" aria-label="Partes do álbum">${[["", "paginas", "Álbuns"], ["/figurinhas", "figurinhas", "Coladas"], ["/selos", "selos", "Selos"]].map(([h, k, t]) => `<a href="#/album${h}"${k === aba ? ` class="on" aria-current="page"` : ""}>${t}</a>`).join("")}</nav>
  <div class="alb-corpo"></div>
  <p class="alb-nota"${cid ? " hidden" : ""}>Guardado só neste aparelho · <a href="#/meus-dados">Salvar cópia</a></p></div>`;
  const corpo = app.querySelector(".alb-corpo");
  const topo = async () => {
    const vs = albVistos(D), S = await calculaSelos(); if (!app.contains(corpo)) return;
    app.querySelector("[data-alb-share]").hidden = !albVistos(D).length;
    const el = app.querySelector(".alb-num"); if (!el) return; const novo = [["Desfiles", vs.length], ["Carnavais", new Set(vs.map(v => v.a)).size], ["Escolas", new Set(vs.map(v => (SPde(v.a) ? "sp|" : "") + v.slug)).size], ["Selos", `${S.filter(x => x.n >= x.meta).length}<small>/${S.length}</small>`]];
    el.innerHTML = novo.map(([t, n]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join("");
  };
  const vistosDe = x => D.anos[x].filter(s => viDe(s, x).has(x)).length;
  /* a barra dos anos: corre para o lado (mais antigos à esquerda) e o ano que para no meio abre */
  let calada = 0;  /* enquanto a própria página move a barra, ela não troca o ano */
  const nav = () => {
    const p = albPre(a), box = corpo.querySelector(".alb-anos"), tr = box.querySelector("div");
    if (box.dataset.p !== p) { box.dataset.p = p; tr.innerHTML = chaves.filter(x => albPre(x) === p).sort().map(x => `<button type="button" data-alb-ano="${x}">${anoNum(x)}</button>`).join(""); }
    tr.querySelectorAll("button").forEach(b => { const x = b.dataset.albAno, n = vistosDe(x); b.classList.toggle("tem", !!n); b.classList.toggle("cheio", n === D.anos[x].length); if (x === a) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    const at = tr.querySelector("[aria-current]"), alvo = at.offsetLeft + at.offsetWidth / 2 - tr.clientWidth / 2;
    if (Math.abs(tr.scrollLeft - alvo) > 3) { const perto = tr.dataset.ok && Math.abs(tr.scrollLeft - alvo) < 900 && !matchMedia("(prefers-reduced-motion:reduce)").matches; calada = Date.now() + (perto ? 700 : 200); tr.scrollTo({ left: alvo, behavior: perto ? "smooth" : "instant" }); }
    tr.dataset.ok = 1;
    const l = [...tr.children], k = l.indexOf(at); box.querySelector("[data-passo='-1']").disabled = !k; box.querySelector("[data-passo='1']").disabled = k === l.length - 1;
  };
  const passo = d => { const b = corpo.querySelector(".alb-anos [aria-current]"), v = b && (d < 0 ? b.previousElementSibling : b.nextElementSibling); if (v) vai(v.dataset.albAno); };
  const ligaBarra = () => {
    const tr = corpo.querySelector(".alb-anos div"); let tm = 0, dedo = false;
    const meio = () => { const c = tr.scrollLeft + tr.clientWidth / 2; return [...tr.children].reduce((m, b) => Math.abs(b.offsetLeft + b.offsetWidth / 2 - c) < Math.abs(m.offsetLeft + m.offsetWidth / 2 - c) ? b : m); };
    const parou = () => { if (dedo || Date.now() < calada || !corpo.isConnected) return; vai(meio().dataset.albAno); };
    const espera = () => { clearTimeout(tm); tm = setTimeout(parou, 170); };
    tr.addEventListener("scroll", espera, { passive: true });
    tr.addEventListener("touchstart", () => { dedo = true; calada = 0; }, { passive: true });
    ["touchend", "touchcancel"].forEach(e => tr.addEventListener(e, () => { dedo = false; espera(); }, { passive: true }));
  };
  const conta = () => { const n = vistosDe(a), t = D.anos[a].length, el = corpo.querySelector(".pt"); if (!el) return;
    el.querySelector("[role=status]").textContent = n === t ? "Página completa!" : `${n} de ${t} coladas`; el.classList.toggle("cheio", n === t);
    el.querySelector(".alb-bar i").style.width = `${n / t * 100}%`; corpo.querySelector("[data-alb-todas]").hidden = n === t; };
  /* o pôster do carnaval */
  const pagina = async sentido => {
    const pedido = a, [idx, cl] = await Promise.all([getJSON(`data/${a}/index.json`).catch(() => null), getJSON(`data/${a}/classificacao.json`).catch(() => ({}))]); if (pedido !== a || !corpo.isConnected) return;
    const ordem = idx ? idx.noites.flatMap(n => n.escolas) : [], nomes = Object.fromEntries(ordem.map(e => [e.slug, e.nome]));
    const slugs = albOrdem(D, ordem.length ? ordem.map(e => e.slug).filter(s => D.anos[a].includes(s)) : D.anos[a], a);
    const campea = s => { const h = D.linha(s, a); return !!(h && h.c); }, ks = slugs.filter(campea).length, lugar = s => { const n = albPos(D, s, a); return n && n < 999 ? n : 0; };
    const p = albPre(a), quadro = corpo.querySelector(".pt-cx"), velha = quadro.querySelector(".pt");
    const M = posterMelhor(slugs.length, ks, ks === 3 || ks > 4 ? [4] : [3]), G = posterMelhor(slugs.length, ks, ks > 3 ? [6] : [6, 5, 4, 3]);
    const nova = document.createElement("section"); nova.className = "pt alb-pag"; nova.style.cssText = `--capa:${L.cor}`;
    nova.innerHTML = `<header><h2>${anoNum(a)}</h2><div><div class="pt-div"><button type="button" data-alb-lista aria-haspopup="true" aria-expanded="false" aria-label="Trocar de série: ${ALB_COMP.find(x => x[0] === p)[2]}">${ALB_COMP.find(x => x[0] === p)[2]}<svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1.5 1.5 6 6l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="pt-lista" hidden>${ALB_COMP.filter(x => L.pre.includes(x[0]) && chaves.some(c => albPre(c) === x[0])).map(([k, , n]) => `<button type="button" data-alb-comp="${k}"${k === p ? ` aria-current="true"` : ""}>${n}</button>`).join("")}</div></div></div></header>
      <div class="pt-g"><div class="pt-m">${slugs.map((s, i) => `<div class="pt-q${i < M.k && M.v[i][0] >= 30 ? " gm" : ""}${i < G.k && G.v[i][0] >= 20 ? " gg" : ""}${M.v[i][1] < 20 ? " mn" : ""}" style="--m:${M.v[i][0]};--mh:${M.v[i][1]};--g:${G.v[i][0]};--gh:${G.v[i][1]}${M.off && i === M.off[0] ? `;--mi:${M.off[1]}` : ""}">${albFig(D, s, a, viDe(s, a).has(a), nomes[s])}${campea(s) ? `<i class="pt-c" title="Campeã">${ICO_TROFEU}<span>Campeã</span></i>` : lugar(s) ? `<i class="pt-n" title="${lugar(s)}º lugar">${lugar(s)}º</i>` : ""}</div>`).join("")}</div></div>
      <i class="alb-bar"><i></i></i><footer><span role="status"></span><span>Acervo Carnaval</span></footer>`;
    corpo.querySelector(".pt-pe").innerHTML = `<button type="button" data-alb-todas>Segure: vi todos</button><a href="#/${a}">Ver no acervo</a><a href="#/album/${cid === "rj" ? "sp" : "rj"}">Álbum ${cid === "rj" ? "SP" : "RJ"}</a>`;
    /* as figuras da folha nova são carregadas antes da virada, para ela não abrir em branco (espera curta) */
    if (velha && sentido) { await Promise.race([Promise.all([...nova.querySelectorAll("img")].slice(0, 14).map(i => { i.loading = "eager"; return i.decode().catch(() => {}); })), new Promise(r => setTimeout(r, 350))]); if (pedido !== a || !corpo.isConnected) return; }
    quadro.querySelectorAll(".pt").forEach(x => { if (x !== velha) x.remove(); });
    if (!velha || !sentido || !nova.animate || matchMedia("(prefers-reduced-motion:reduce)").matches) { if (velha) velha.replaceWith(nova); else quadro.append(nova); conta(); return; }
    viraFolha(quadro, velha, nova, sentido); conta();
  };
  const vai = x => { if (!D.anos[x] || x === a) return; const s = albPre(x) === albPre(a) ? anoNum(x) - anoNum(a) : 1; a = x; sessionStorage.setItem(chavePag, a); nav(); pagina(s); const cx = corpo.querySelector(".pt-cx"); if (cx.getBoundingClientRect().top < 0) cx.scrollIntoView({ block: "start" }); };
  /* aba Coladas: todas as figurinhas da pessoa, por década */
  const coladas = () => {
    const vs = albVistos(D).sort((x, y) => anoNum(y.a) - anoNum(x.a) || D.nome(x.slug, x.a).localeCompare(D.nome(y.slug, y.a)));
    corpo.innerHTML = vs.length ? ["rj", "sp"].map(c => { const l = vs.filter(v => albCid(v.a) === c), g = {}; if (!l.length) return "";
      l.forEach(v => (g[Math.floor(anoNum(v.a) / 10) * 10] ||= []).push(v));
      return `<section class="alb-cid" style="--capa:${ALB_LIVRO[c].cor}"><h2>${ALB_LIVRO[c].nome} <small>${l.length} figurinha${l.length === 1 ? "" : "s"}</small></h2>${Object.keys(g).sort((x, y) => y - x).map(d => `<h3>Anos ${d < 2000 ? d.slice(2) : d}</h3><div class="fgs fgs-p">${g[d].map(v => albFig(D, v.slug, v.a, true, `${D.nome(v.slug, v.a)} ${anoNum(v.a)}`)).join("")}</div>`).join("")}</section>`; }).join("")
      : `<div class="alb-vazio"><b>Nenhuma figurinha ainda</b><p>Abra um dos álbuns e segure nas escolas que você viu desfilar.</p><a class="pill solid" href="#/album">Ver os álbuns</a></div>`;
  };
  const selos = async () => { const h = await selosHTML(); if (corpo.isConnected) corpo.innerHTML = (m && m.s ? "" : `<a class="alb-dica" href="#/minha-escola"><b>Escolha a sua escola</b><span>E libere os selos que são só dela →</span></a>`) + h; };
  const estante = () => { corpo.innerHTML = `<div class="estante">${["rj", "sp"].map(c => albCapa(D, c, "a", `href="#/album/${c}"`)).join("")}</div>`; };
  if (aba === "paginas" && !cid) estante();
  else if (aba === "paginas") {
    corpo.innerHTML = `<div class="pt-cx"></div><nav class="alb-anos" aria-label="Anos"><button type="button" data-passo="-1" aria-label="Ano anterior">‹</button><div></div><button type="button" data-passo="1" aria-label="Próximo ano">›</button></nav><p class="pt-pe"></p>`;
    ligaBarra();
    nav(); await pagina();
    /* arrastar para o lado troca o ano */
    const lv = corpo.querySelector(".pt-cx"); let x0 = null, y0 = 0;
    lv.addEventListener("touchstart", ev => { x0 = ev.touches.length === 1 ? ev.touches[0].clientX : null; y0 = ev.touches[0].clientY; }, { passive: true });
    lv.addEventListener("touchend", ev => { if (x0 == null) return; const dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2.2) passo(dx < 0 ? 1 : -1); }, { passive: true }); }
  else if (aba === "figurinhas") coladas(); else await selos();
  await topo();
  /* chamada depois de qualquer marcação: nova figurinha entra com o gesto de colar */
  window.__pintaSelos = async (slug, x) => {
    if (!corpo.isConnected) return;
    if (aba === "selos") await selos(); else if (aba === "figurinhas") coladas(); else if (!cid) estante();
    else { const b = slug && x === a && corpo.querySelector(`[data-fig="${slug}|${x}"]`);
      if (b) { const on = viDe(slug, x).has(x), foco = document.activeElement === b, t = document.createElement("template"); t.innerHTML = albFig(D, slug, x, on, b.querySelector("b").textContent, on ? "cola" : "", b.dataset.n); const novo = t.content.firstElementChild; b.replaceWith(novo); if (foco) novo.focus({ preventScroll: true }); }
      nav(); conta(); }
    await topo();
  };
  app.onclick = async ev => {
    const cp = ev.target.closest("[data-alb-comp]"), an = ev.target.closest("[data-alb-ano]"), f = ev.target.closest(".alb-pag .fg:not(.on), [data-alb-todas]");
    if (ev.target.closest("[data-alb-share]")) return albCompartilha(D, cid && aba === "paginas" ? a : null);
    const seta = ev.target.closest("[data-alb-lista]"), lista = app.querySelector(".pt-lista:not([hidden])");
    if (lista) { lista.hidden = true; lista.previousElementSibling.setAttribute("aria-expanded", "false"); }
    if (seta) { if (!lista) { seta.nextElementSibling.hidden = false; seta.setAttribute("aria-expanded", "true"); } return; }
    if (cp && cp.hasAttribute("aria-current")) return;
    if (cp) { const k = cp.dataset.albComp, igual = k + anoNum(a); vai(D.anos[igual] ? igual : ultimo(k)); }
    else if (ev.target.closest("[data-passo]")) passo(+ev.target.closest("[data-passo]").dataset.passo);
    else if (an) vai(an.dataset.albAno);
    /* toque rápido não cola: só avisa; teclado e leitor de tela (clique sem ponteiro) colam direto */
    else if (f) { if (ev.detail === 0) await cola(f); else dicaSegura(f); }
  };
  const cola = async b => {
    if (b.dataset.fig) { const [s, x] = b.dataset.fig.split("|"); if (viDe(s, x).has(x)) return; viMarca(s, x); await window.__pintaSelos(s, x); await avisaSelos(); if (vistosDe(x) === D.anos[x].length) confeteja(); return; }
    const x = a; D.anos[x].filter(s => !viDe(s, x).has(x)).forEach(s => viMarca(s, x));
    let k = 0; corpo.querySelectorAll(".fg:not(.on)").forEach(b => { const [s] = b.dataset.fig.split("|"), t = document.createElement("template"); t.innerHTML = albFig(D, s, x, true, b.querySelector("b").textContent, "cola", b.dataset.n); const n = t.content.firstElementChild; n.style.animationDelay = `${k++ * 45}ms`; b.replaceWith(n); });
    nav(); conta(); await topo(); await avisaSelos(); confeteja();
  };
  seguraPara(corpo, ".alb-pag .fg:not(.on), [data-alb-todas]", cola);
  window.scrollTo(0, 0);
}
/* imagem 1080×1920 com os desfiles que a pessoa viu: a arte do enredo ou, quando não há, as cores e o escudo da escola */
async function desenhaAlbum(D, vs, ano) {
  const W = 1080, H = 1920, MX = 48, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
  const SER = '"J reto", Fraunces, Georgia, serif', SAN = "Inter, system-ui, sans-serif";
  await Promise.all(['800 80px "J reto"', "800 80px Fraunces", "600 40px Inter", "500 30px Inter"].map(f => document.fonts.load(f, "J Aa").catch(() => {})));
  const L = vs.slice(0, 60), N = L.length, carrega = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const im = await Promise.all(L.map(async v => { const o = (D.imgs[v.a] || {})[v.slug] || {}, arte = await carrega(N > 9 ? o.capaM || o.capa : o.capa); return arte ? { arte } : { esc: await carrega(D.escudo(v.slug, v.a)) }; }));
  x.fillStyle = "#16140f"; x.fillRect(0, 0, W, H);
  /* título */
  const cid = ano && ALB_LIVRO[albCid(ano)], c = ano && ALB_COMP.find(q => q[0] === albPre(ano)), carn = new Set(vs.map(v => v.a)).size;
  x.fillStyle = "#f4f0e6"; x.textBaseline = "alphabetic";
  if (ano) { x.font = `800 210px ${SER}`; x.fillText(anoNum(ano), MX - 6, 286); x.textAlign = "right"; x.font = `500 38px ${SAN}`; x.fillStyle = "#c9c2b2"; x.fillText(`Carnaval ${cid.uf}`, W - MX, 236); x.fillText(c[2], W - MX, 286); x.textAlign = "left"; }
  else { x.font = `800 104px ${SER}`; x.fillText("Carnavais que", MX, 190); x.fillText("eu já vi", MX, 300); }
  x.font = `600 36px ${SAN}`; x.fillStyle = "#e3b341";
  const pl = (n, u, p) => `${n.toLocaleString("pt-BR")} ${n === 1 ? u : p}`;
  x.fillText(ano ? (N === D.anos[ano].length ? `Vi todos os ${N} desfiles` : `Vi ${N} de ${D.anos[ano].length} desfiles`) : `${pl(vs.length, "desfile", "desfiles")} · ${pl(carn, "carnaval", "carnavais")}`, MX, 366);
  /* mosaico: fileiras sempre cheias, com o número de fileiras que menos corta as artes */
  const y0 = 410, AH = H - 230 - y0, AW = W - 2 * MX, gap = N > 24 ? 8 : 12;
  let best = null;
  for (let f = 1; f <= N; f++) { const h = Math.min((AH - gap * (f - 1)) / f, AW * 1.34), m = N / f, w = (AW - gap * (m - 1)) / m, e = Math.abs(Math.log(w / h / .75)); if (!best || e < best.e) best = { f, h, e }; }
  const base = Math.floor(N / best.f), extra = N % best.f, tot = best.h * best.f + gap * (best.f - 1); let k = 0, y = y0 + Math.max(0, (AH - tot) / 2);
  for (let f = 0; f < best.f; f++) {
    const q = base + (f >= best.f - extra ? 1 : 0), w = (AW - gap * (q - 1)) / q, h = best.h;
    for (let i = 0; i < q; i++, k++) {
      const v = L[k], o = im[k], X = MX + i * (w + gap), cor = coresDe(v.slug, (D.H(v.slug, v.a) || {}).co), lug = albPos(D, v.slug, v.a), nome = `${ano && lug < 999 ? `${lug || 1}º ` : ""}${D.nome(v.slug, v.a)}`;
      x.save(); x.beginPath(); x.roundRect(X, y, w, h, Math.min(16, w * .07)); x.clip();
      if (o.arte) { const z = Math.max(w / o.arte.width, h / o.arte.height), iw = o.arte.width * z, ih = o.arte.height * z; x.drawImage(o.arte, X + (w - iw) / 2, y + (h - ih) * (h < ih ? .3 : .5), iw, ih); }
      else { const g = x.createLinearGradient(X, y, X + w * .6, y + h); g.addColorStop(0, cor[0]); g.addColorStop(.62, cor[0]); g.addColorStop(.625, cor[1] || cor[0]); g.addColorStop(1, cor[1] || cor[0]); x.fillStyle = g; x.fillRect(X, y, w, h);
        const R = Math.min(w, h) * .36, cy = y + h * .43; x.fillStyle = "#fff"; x.beginPath(); x.arc(X + w / 2, cy, R, 0, 7); x.fill();
        if (o.esc) { const z = Math.min(R * 1.5 / o.esc.width, R * 1.5 / o.esc.height); x.drawImage(o.esc, X + w / 2 - o.esc.width * z / 2, cy - o.esc.height * z / 2, o.esc.width * z, o.esc.height * z); } }
      /* nome (e ano) da escola */
      const fs = Math.max(15, Math.min(34, w * .092)), pad = w * .06, g2 = x.createLinearGradient(0, y + h * .55, 0, y + h); g2.addColorStop(0, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(0,0,0,.82)"); x.fillStyle = g2; x.fillRect(X, y + h * .55, w, h * .45);
      x.fillStyle = "#fff"; x.font = `600 ${fs}px ${SAN}`; const lin = [""]; `${nome}${ano ? "" : ` ${anoNum(v.a)}`}`.split(" ").forEach(p => { const t = lin[lin.length - 1]; if (t && x.measureText(`${t} ${p}`).width > w - 2 * pad) lin.push(p); else lin[lin.length - 1] = t ? `${t} ${p}` : p; });
      lin.slice(0, 3).forEach((t, j, l) => x.fillText(t, X + pad, y + h - pad - (l.length - 1 - j) * fs * 1.16, w - 2 * pad)); x.restore();
    }
    y += best.h + gap;
  }
  /* rodapé */
  x.fillStyle = "#f4f0e6"; x.font = `700 44px ${SER}`; x.fillText("Acervo Carnaval", MX, H - 104); x.font = `500 32px ${SAN}`; x.fillStyle = "#c9c2b2"; x.fillText(vs.length > N ? `e mais ${vs.length - N}` : "Monte o seu álbum", MX, H - 56);
  x.textAlign = "right"; x.fillText("acervo-carnaval.pages.dev", W - MX, H - 56); x.textAlign = "left";
  return new Promise(ok => cv.toBlob(ok, "image/jpeg", .92));
}
/* baixar imagem num toque. No Android e no computador o arquivo é salvo direto; no iPhone nenhum site pode gravar
   nas Fotos sozinho: o caminho mais curto é a janela do sistema, que traz "Salvar Imagem" */
const EH_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const podeEnviar = file => !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
async function baixaImagem(file, bt) {
  if (EH_IOS && podeEnviar(file)) { try { await navigator.share({ files: [file] }); } catch (er) { /* cancelado */ } return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  if (bt && !bt.dataset.rot) { bt.dataset.rot = bt.innerHTML; bt.textContent = "Baixada"; setTimeout(() => { bt.innerHTML = bt.dataset.rot; delete bt.dataset.rot; }, 2200); }
}
const imgBotoes = () => `<div class="alb-bts"><button type="button" class="pill solid" data-im-baixa disabled>${ICO_BAIXA} Baixar</button><button type="button" class="pill" data-im-vai disabled>${ICON_SHARE} Compartilhar</button></div>${EH_IOS ? `<p class="im-dica">Na janela que abrir, toque em “Salvar Imagem”.</p>` : ""}`;
/* pega() devolve { file, texto, titulo } da imagem que está na tela */
function ligaImagem(cx, pega) {
  cx.addEventListener("click", async ev => { const b = ev.target.closest("[data-im-baixa],[data-im-vai]"), o = b && pega(); if (!o || !o.file) return;
    if (b.dataset.imBaixa !== undefined) return baixaImagem(o.file, b);
    try { await navigator.share({ files: [o.file], ...(o.texto ? { text: o.texto } : {}), ...(o.titulo ? { title: o.titulo } : {}) }); } catch (er) { /* cancelado */ } });
}
const liberaImagem = (cx, file) => { cx.querySelector("[data-im-baixa]").disabled = !file; const v = cx.querySelector("[data-im-vai]"); v.disabled = !file; v.hidden = !!file && !podeEnviar(file); };
/* a imagem pronta, com Baixar e Compartilhar (story, minha escola, palpite, duelo, modo jurado) */
function janelaImagem(blob, nome, titulo, texto) {
  const file = new File([blob], nome, { type: blob.type || "image/png" }), url = URL.createObjectURL(blob);
  const d = albJanela(`<div class="alb-sh"><h3>Imagem pronta</h3><div class="alb-sh-im"><img src="${url}" alt="${esc(titulo || "Imagem para compartilhar")}"></div>${imgBotoes()}</div>`), cx = d.querySelector(".alb-sh");
  liberaImagem(cx, file); ligaImagem(cx, () => ({ file, texto, titulo })); d.addEventListener("close", () => URL.revokeObjectURL(url), { once: true });
}
/* janela de compartilhar: prévia da imagem; a escolha entre o ano aberto e todos os desfiles */
async function albCompartilha(D, ano) {
  const todos = albVistos(D).sort((p, q) => anoNum(q.a) - anoNum(p.a) || p.slug.localeCompare(q.slug)), doAno = ano ? albOrdem(D, D.anos[ano], ano).filter(s => viDe(s, ano).has(ano)).map(slug => ({ slug, a: ano })) : [];
  let qual = doAno.length ? "ano" : "todos", url = "";
  const d = albJanela(`<div class="alb-sh"><h3>Compartilhar</h3>${doAno.length && todos.length > doAno.length ? `<div class="alb-abas id-abas">${[["ano", `Carnaval ${anoNum(ano)}`], ["todos", "Todos que eu vi"]].map(([k, t]) => `<a href="#" role="button" data-sh="${k}">${t}</a>`).join("")}</div>` : ""}<div class="alb-sh-im"></div>${imgBotoes()}</div>`);
  let file = null; const cx = d.querySelector(".alb-sh");
  const monta = async () => { const q = qual; file = null; liberaImagem(cx, null); cx.querySelectorAll("[data-sh]").forEach(b => { b.classList.toggle("on", b.dataset.sh === q); b.setAttribute("aria-pressed", b.dataset.sh === q); });
    cx.querySelector(".alb-sh-im").innerHTML = "<span>Montando a imagem…</span>";
    const blob = await desenhaAlbum(D, q === "ano" ? doAno : todos, q === "ano" ? ano : null).catch(() => null); if (q !== qual || !cx.isConnected) return;
    if (!blob) { cx.querySelector(".alb-sh-im").innerHTML = "<span>Não foi possível montar a imagem. Tente de novo.</span>"; return; }
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); file = new File([blob], "meu-album-de-carnavais.jpg", { type: "image/jpeg" });
    cx.querySelector(".alb-sh-im").innerHTML = `<img src="${url}" alt="Imagem com os desfiles que você viu">`; liberaImagem(cx, file); };
  cx.addEventListener("click", async ev => { const b = ev.target.closest("[data-sh]");
    if (b) { ev.preventDefault(); ev.stopPropagation(); if (b.dataset.sh !== qual) { qual = b.dataset.sh; monta(); } }
  });
  ligaImagem(cx, () => ({ file, texto: "Os carnavais que eu já vi. Monte o seu álbum: https://acervo-carnaval.pages.dev/#/album" }));
  monta();
}
/* janela do álbum: figurinha ampliada ou detalhe do selo */
function albJanela(html) {
  let d = $("#albDlg");
  if (!d) { d = document.createElement("dialog"); d.id = "albDlg"; d.className = "dlg alb-dlg"; document.body.appendChild(d);
    d.addEventListener("click", ev => { if (ev.target === d || ev.target.closest("[data-fecha]") || ev.target.closest("a")) d.close(); }); }
  d.innerHTML = `<button type="button" class="alb-x" data-fecha aria-label="Fechar">×</button>${html}`; if (!d.open) d.showModal(); return d;
}
async function abreFigurinha(slug, a) {
  const D = await albDados(), r = D.linha(slug, a) || {}, c = ALB_COMP.find(x => x[0] === albPre(a));
  albJanela(`<div class="alb-fg">${albFig(D, slug, a, true, " ").replace("<button type=\"button\"", "<div").replace("</button>", "</div>").replace(/ data-fig="[^"]*"/, "").replace(/ aria-label="[^"]*"/, "")}
    <small>${c[1]} · ${c[2]} · ${anoNum(a)}</small><h3>${esc(D.nome(slug, a))}</h3>${r.e ? `<p>${esc(r.e)}</p>` : ""}${r.c ? `<p class="alb-camp">${ICO_TROFEU} Campeã</p>` : r.p ? `<p>${r.p}º lugar</p>` : ""}
    <div class="alb-bts"><a class="pill solid" href="#/${a}/${slug}">Ver desfile</a><button type="button" class="pill" data-fig-tira="${esc(slug)}|${esc(a)}">Tirar do álbum</button></div></div>`);
}
/* escolha do ano e da escola em que a pessoa desfilou, dentro do selo */
const desfForm = (D, x) => `${x.desf.meus.length ? `<div class="selo-itens">${x.desf.meus.map(k => { const [s, a] = k.split("|"); return `<button type="button" data-df-tira="${esc(k)}" aria-pressed="true" aria-label="Tirar ${esc(D.nome(s, a))} ${anoNum(a)}">${esc(D.nome(s, a))} <small>${anoNum(a)}</small> <span aria-hidden="true">×</span></button>`; }).join("")}</div>` : ""}
  <div class="df-form"><select data-df-ano aria-label="Ano em que desfilou"><option value="">Ano</option>${Object.keys(D.anos).filter(a => albPre(a) === x.desf.pre && +anoNum(a) >= x.desf.de).sort().reverse().map(a => `<option value="${a}">${anoNum(a)}</option>`).join("")}</select><select data-df-esc aria-label="Escola" disabled><option value="">Escola</option></select></div>
  <div class="alb-bts"><button type="button" class="pill solid" data-df-vai disabled>${x.desf.meus.length ? "Adicionar outro" : "Eu desfilei"}</button></div>`;
document.addEventListener("change", async ev => {
  const cx = ev.target.closest && ev.target.closest(".alb-sl"); if (!cx || !ev.target.matches("[data-df-ano],[data-df-esc]")) return;
  const an = cx.querySelector("[data-df-ano]"), es = cx.querySelector("[data-df-esc]");
  if (ev.target === an) { const D = await albDados(), a = an.value, antes = es.value, l = (D.anos[a] || []).map(s => [s, D.nome(s, a)]).sort((p, q) => p[1].localeCompare(q[1], "pt-BR"));
    es.innerHTML = `<option value="">Escola</option>${l.map(([s, n]) => `<option value="${esc(s)}">${esc(n)}</option>`).join("")}`; es.disabled = !a; if (l.some(q => q[0] === antes)) es.value = antes; }
  cx.querySelector("[data-df-vai]").disabled = !(an.value && es.value);
});
async function desfMarca(cx, k) {
  const l = desfilei(); localStorage.setItem("aa.desfilei", JSON.stringify(l.includes(k) ? l.filter(q => q !== k) : [...l, k])); guardaFirme();
  await abreSelo(cx.dataset.id); if (window.__pintaSelos) await window.__pintaSelos(...k.split("|")); await avisaSelos();
}
async function abreSelo(id) {
  const [S, D] = await Promise.all([calculaSelos(), albDados()]), x = S.find(s => s.id === id); if (!x) return;
  const ok = x.n >= x.meta, l = ok ? [] : x.itens.slice().sort((p, q) => q.ano - p.ano), umaSo = new Set(l.map(i => i.slug)).size === 1, d0 = $("#albDlg"), rol = d0 && d0.open && d0.querySelector(".selo-itens") ? d0.querySelector(".selo-itens").scrollTop : 0;
  const d = albJanela(`<div class="alb-sl" data-id="${id}" style="--sc:${x.cor}">${seloSVG(x)}<h3>${x.nome}</h3><p>${x.desc}</p>
    <i class="sl-bar"><i style="width:${(x.n / x.meta * 100).toFixed(0)}%"></i></i><small>${ok ? "Selo conquistado!" : `${x.n} de ${x.meta}`}</small>${x.desf ? desfForm(D, x) : ""}
    ${l.length ? `<p class="selo-dica">Toque nos que você já viu:</p><div class="selo-itens">${l.map(i => `<button type="button" data-vi-sel="${esc(i.slug)}|${esc(i.a)}" aria-pressed="${viDe(i.slug, i.a).has(i.a)}">${umaSo ? "" : `${esc(D.nome(i.slug, i.a))} `}<small>${anoNum(i.a)}${umaSo && compIdx(i.a) ? " · acesso" : ""}</small></button>`).join("")}</div>` : ok || x.desf ? "" : `<div class="alb-bts"><a class="pill solid" href="#/album${seloGrupo(id) === "sp" || id !== "bolha" && seloGrupo(id) === "escola" && (minhaEscola() || {}).sp ? "/sp" : seloGrupo(id) === "geral" ? "" : "/rj"}">Colar figurinhas</a></div>`}</div>`);
  if (rol) d.querySelector(".selo-itens").scrollTop = rol;
}
document.addEventListener("click", async ev => {
  const s = ev.target.closest("[data-selo]"); if (s) return abreSelo(s.dataset.selo);
  const dv = ev.target.closest("[data-df-vai]"), dt = ev.target.closest("[data-df-tira]");
  if (dt) return desfMarca(dt.closest(".alb-sl"), dt.dataset.dfTira);
  if (dv) { const cx = dv.closest(".alb-sl"), k = `${cx.querySelector("[data-df-esc]").value}|${cx.querySelector("[data-df-ano]").value}`; if (!desfilei().includes(k)) await desfMarca(cx, k); else await abreSelo(cx.dataset.id); return; }
  const f = ev.target.closest(".fg.on[data-fig]"); if (f) return abreFigurinha(...f.dataset.fig.split("|"));
  const t = ev.target.closest("[data-fig-tira]");
  if (t) { const [sl, a] = t.dataset.figTira.split("|"); if (viDe(sl, a).has(a)) viMarca(sl, a); $("#albDlg").close(); if (window.__pintaSelos) await window.__pintaSelos(sl, a); await avisaSelos(); }
});
/* confete curto: página completa ou selo novo */
function confeteja(cor) {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches || !document.body.animate) return;
  const cs = [cor || "#c8102e", "#d6a419", "#2457c5", "#0e8a4f", "#d6457a"], cx = document.createElement("div"); cx.className = "alb-conf"; cx.setAttribute("aria-hidden", "true"); (document.querySelector("dialog[open]") || document.body).append(cx);
  for (let i = 0; i < 46; i++) { const p = document.createElement("i"), x = (Math.random() - .5) * innerWidth * .95, y = -innerHeight * (.25 + Math.random() * .4); p.style.background = cs[i % cs.length]; if (i % 3) p.style.borderRadius = "50%"; cx.append(p);
    p.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${x * .8}px,${y}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: .4, easing: "ease-in" }, { transform: `translate(${x}px,${innerHeight * .25}px) rotate(${Math.random() * 1000}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 900, easing: "cubic-bezier(.15,.8,.4,1)", fill: "forwards" }); }
  setTimeout(() => cx.remove(), 2600);
}
let selosAntes = null;
async function avisaSelos() {
  const S = await calculaSelos(), ok = new Set(S.filter(x => x.n >= x.meta).map(x => x.id));
  if (selosAntes) { const novo = S.find(x => ok.has(x.id) && !selosAntes.has(x.id)); if (novo) { toastSelo(novo); confeteja(novo.cor); } }
  selosAntes = ok;
}
function toastSelo(x) {
  const t = document.createElement("div"); t.className = "selo-toast"; t.setAttribute("role", "status");
  t.innerHTML = `${ICO_SELO(x.cor, true, x.ico)}<div><small>Selo conquistado!</small><b>${x.nome}</b></div>`;
  /* a janela aberta fica por cima da página: o aviso entra dentro dela */
  (document.querySelector("dialog[open]") || document.body).append(t); requestAnimationFrame(() => t.classList.add("on"));
  setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 500); }, 3600);
}
calculaSelos().then(S => { selosAntes = new Set(S.filter(x => x.n >= x.meta).map(x => x.id)); }).catch(() => {});
/* ---------- hoje na história do carnaval ---------- */
async function hojeNaHistoria() {
  const box = document.querySelector(".hoje-hist"); if (!box) return;
  const h = await getJSON("data/hoje.json").catch(() => null); if (!h) return;
  const agora = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const md = d => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const m = minhaEscola(), minha = m && m.s ? m.s + (m.sp ? "|sp" : "") : null;
  const nome = (slug, a) => h.n[slug + (String(a).startsWith("sp") ? "|sp" : "")] || slug;
  const ev = dia => {
    const k = md(dia), out = [];
    (h.f[k] || []).forEach(([s, ano, tit]) => { const anos = agora.getFullYear() - ano; if (anos > 0) out.push({ p: (s === minha ? 100 : 30) + (anos % 25 === 0 ? 15 : anos % 10 === 0 ? 8 : 0), anos, dia,
      html: `${s === minha ? "A sua " : "A "}<a href="#/escola/${s.replace("|", "/")}">${esc(tit)}</a> era fundada`, tipo: "Fundação" }); });
    (h.d[k] || []).forEach(([a, s, pos, enr, ano]) => {
      const sua = (s + (a.startsWith("sp") ? "|sp" : "")) === minha, anos = agora.getFullYear() - ano;
      if (anos <= 0 || !(pos === 1 || sua)) return;
      const div = compIdx(a) ? ` (${compDe(a).nome}${SPde(a) ? ", SP" : ""})` : SPde(a) ? " (SP)" : "";
      out.push({ p: (sua ? 90 : 0) + (pos === 1 ? (compIdx(a) ? 10 : 25) : 0) + (anos % 25 === 0 ? 15 : anos % 10 === 0 ? 8 : 0), anos, dia,
        html: `${sua ? "A sua " : "A "}<a href="#/${a}/${s}">${esc(nome(s, a))}</a> desfilava${enr ? ` “${esc(enr)}”` : ""}${pos === 1 ? ` e seria campeã${div}` : pos ? ` e terminaria em ${pos}º lugar${div}` : div}`, tipo: pos === 1 ? "Campeã" : "Sua escola" });
    });
    return out;
  };
  let lista = ev(agora), titulo = "Hoje na história do carnaval";
  if (!lista.length) { /* dia sem nada: olha a semana (3 dias antes e depois) */
    for (let i = 1; i <= 3; i++) [i, -i].forEach(d => { const x = new Date(agora); x.setDate(x.getDate() + d); lista.push(...ev(x)); });
    titulo = "Nesta semana na história do carnaval";
  }
  if (!lista.length) return;
  lista = lista.sort((x, y) => y.p - x.p).slice(0, 3);
  const dt = d => d.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
  box.innerHTML = `<p class="hoje-k">${titulo}</p><ul>${lista.map(x => `<li><span class="hoje-a">Há ${x.anos} ano${x.anos === 1 ? "" : "s"}${titulo.startsWith("Nesta") ? `<small>${dt(x.dia)}</small>` : ""}</span><span class="hoje-t"><em>${x.tipo}</em>${x.html}</span></li>`).join("")}</ul>`;
  box.hidden = false;
}
/* ---------- notícias da semana (manchetes de feeds públicos, com link para o site original) ---------- */
const UF_NOME = { RJ: "Rio de Janeiro", SP: "São Paulo", AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SE: "Sergipe", TO: "Tocantins", EX: "Exterior" };
/* grupo de cada notícia: rj, sp, outros (demais estados e exterior) ou geral (sem lugar definido) */
const notUF = i => i.uf != null ? i.uf : i.e.some(k => k.endsWith("|sp")) ? "SP" : i.e.length ? "RJ" : "";
const notGrupo = i => { const u = notUF(i); return u === "RJ" ? "rj" : u === "SP" ? "sp" : u ? "outros" : "geral"; };
const NOT_GRUPOS = [["rj", "Rio de Janeiro"], ["sp", "São Paulo"], ["outros", "Outros estados"], ["geral", "Carnaval em geral"]];
const notData = d => new Date(d.replace("Z", ":00Z"));
const notHora = d => notData(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
function notDia(d) {
  const f = x => x.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }), hoje = new Date(), ontem = new Date(Date.now() - 864e5);
  const x = notData(d);
  return f(x) === f(hoje) ? "Hoje" : f(x) === f(ontem) ? "Ontem" : x.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });
}
function notMinha() { const m = minhaEscola(); return m && m.s ? m.s + (m.sp ? "|sp" : "") : null; }
const notLinkExt = (i, txt) => `<a href="${esc(i.u)}" target="_blank" rel="noopener noreferrer">${txt}</a>`;
async function noticiasInicio() {
  const box = document.querySelector(".noticias-ini"); if (!box) return;
  const N = await getJSON("data/noticias.json").catch(() => null); if (!N || !N.itens || !N.itens.length) return;
  const minha = notMinha();
  const top = [...N.itens.filter(i => minha && i.e.includes(minha)).slice(0, 1), ...N.itens].filter((x, k, a) => a.indexOf(x) === k).slice(0, 3);
  box.innerHTML = `<p class="hoje-k">Notícias da semana</p>
    <ul>${top.map(i => `<li><span class="not-q">${esc(notDia(i.d))}<small>${esc(i.f)}${notUF(i) ? ` · ${notUF(i) === "EX" ? "Exterior" : notUF(i)}` : ""}</small></span><span class="not-t">${minha && i.e.includes(minha) ? `<em>Sua escola</em>` : ""}${notLinkExt(i, esc(i.t) + ` <span class="not-ext" aria-label="(abre o site da notícia)">↗</span>`)}</span></li>`).join("")}</ul>
    <a class="not-mais" href="#/noticias">Ver todas as ${N.itens.length} notícias da semana <span aria-hidden="true">→</span></a>`;
  box.hidden = false;
}
async function renderNoticias(filtro) {
  document.title = "Notícias da semana · Acervo Carnaval";
  clearSchoolColors();
  const N = await getJSON("data/noticias.json").catch(() => null);
  if (!N || !N.itens || !N.itens.length) { app.innerHTML = `<section class="welcome"><h1>Notícias da semana</h1><p class="muted">Ainda não há notícias coletadas. Volte mais tarde.</p><p><a href="#/">← Início</a></p></section>`; return; }
  const minha = notMinha();
  const cont = g => N.itens.filter(i => notGrupo(i) === g).length;
  const F = [["", "Todas"], ...NOT_GRUPOS.filter(([k]) => cont(k))];
  if (minha && N.itens.some(i => i.e.includes(minha))) F.push(["minha", "Sua escola"]);
  const f = F.some(([k]) => k === (filtro || "")) ? (filtro || "") : "";
  /* "Todas": uma seção por estado; filtro de um estado (ou sua escola): separado por dia */
  const blocos = [];
  const porDia = (ls, tituloEstado) => { const out = []; ls.forEach(i => { const d = notDia(i.d); let g = out.find(x => x.d === d); if (!g) out.push(g = { d, ls: [] }); g.ls.push(i); }); return out; };
  if (!f) NOT_GRUPOS.forEach(([k, l]) => { const ls = N.itens.filter(i => notGrupo(i) === k); if (ls.length) blocos.push({ estado: l, k, ls }); });
  else { const ls = N.itens.filter(i => f === "minha" ? i.e.includes(minha) : notGrupo(i) === f); porDia(ls).forEach(g => blocos.push({ dia: g.d, ls: g.ls })); }
  const escChip = k => { const e = N.escolas[k]; if (!e) return ""; return `<a class="not-esc" href="#/escola/${k.replace("|", "/")}">${e.i ? `<img src="${esc(e.i)}" alt="" loading="lazy">` : ""}${esc(e.n)} no Acervo</a>`; };
  const at = notData(N.atualizado);
  app.innerHTML = `
  <section class="welcome not-cab">
    <p class="label"><a href="#/">Início</a></p>
    <h1>Notícias da semana</h1>
    <p class="muted">As manchetes sobre carnaval e escolas de samba publicadas nos últimos 7 dias. Toque no título para ler a notícia completa no site que a publicou.</p>
  </section>
  <nav class="not-filtros" aria-label="Notícias por estado">${F.map(([k, l]) => `<a href="#/noticias${k ? "/" + k : ""}" class="pill${k === f ? " on" : ""}">${l}${k && k !== "minha" ? ` <small>${cont(k)}</small>` : ""}</a>`).join("")}</nav>
  ${blocos.length ? blocos.map(g => `${g.estado ? `<h2 class="not-estado">${esc(g.estado)} <small>${g.ls.length} notícia${g.ls.length === 1 ? "" : "s"}</small></h2>` : `<h2 class="not-dia">${esc(g.dia)}</h2>`}
  <ul class="not-lista">${g.ls.map(i => `<li class="not-item${minha && i.e.includes(minha) ? " not-sua" : ""}">
    ${i.e[0] && N.escolas[i.e[0]] && N.escolas[i.e[0]].i ? `<img class="not-escudo" src="${esc(N.escolas[i.e[0]].i)}" alt="" loading="lazy">` : `<span class="not-escudo not-sem" aria-hidden="true"></span>`}
    <div><p class="not-meta"><b>${esc(i.f)}</b> · ${f ? "" : esc(notDia(i.d)) + ", "}${notHora(i.d)}${notGrupo(i) === "outros" ? ` <span class="not-uf">${esc(UF_NOME[notUF(i)] || notUF(i))}</span>` : ""}</p>
      <h3>${notLinkExt(i, esc(i.t))}</h3>
      ${i.r ? `<p class="not-res">${esc(i.r)}</p>` : ""}
      <p class="not-acoes">${notLinkExt(i, `Ler a notícia completa${i.f === "—" ? "" : " em " + esc(i.f)} <span aria-hidden="true">↗</span>`)}</p>
      ${i.o && i.o.length ? `<p class="not-outros">Também em: ${i.o.map(o => `<a href="${esc(o.u)}" target="_blank" rel="noopener noreferrer">${esc(o.f)}</a>`).join(", ")}</p>` : ""}</div></li>`).join("")}</ul>`).join("")
    : `<p class="muted">Nenhuma notícia aqui nesta semana.</p>`}
  <p class="not-rodape muted">Manchetes reunidas automaticamente todos os dias, de ${esc((N.origens || N.fontes).join(", "))}${N.origens ? ` (${N.fontes.length} veículos nesta semana)` : ""}. Os links do Google Notícias passam pelo Google antes de abrir o site do veículo. Os textos e os direitos pertencem a cada veículo; o Acervo mostra só o título, um resumo curto do próprio feed e o link. Atualizado em ${at.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}, às ${notHora(N.atualizado)}.</p>`;
  window.scrollTo(0, 0);
}
/* dados da pessoa (escola, álbum, notas de jurado, palpites) ficam no localStorage deste aparelho;
   ao gravar, pede ao navegador que não os apague sozinho para liberar espaço */
let firmePedido = false;
function guardaFirme() { if (firmePedido) return; firmePedido = true; try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} }
const ehDadoMeu = k => /^aa\.(minha|desfilei|vi\.|jurado\.|palpite|tema|rate|voice)/.test(k);
/* páginas do rodapé: Meus dados, Privacidade (LGPD) e Fontes, todas em caixinhas */
const DADOS_FORM = "https://tally.so/r/vXBBRd";
const DADO_ICO = {
  escola: `<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>`,
  album: `<rect x="4.5" y="4" width="15" height="16" rx="2"/><path d="M8.5 4v16M12 9h4"/>`,
  jurado: `<path d="M5 19.5h14M7 15.5l8.5-8.5 2.5 2.5-8.5 8.5H7z"/>`,
  bolao: `<path d="M7.5 4.5h9v5a4.5 4.5 0 0 1-9 0zM7.5 6H4.8c0 3 1 4.5 3 4.5M16.5 6h2.7c0 3-1 4.5-3 4.5M12 14v3.5M8.5 20h7"/>`,
  aparelho: `<rect x="7" y="3.5" width="10" height="17" rx="2.2"/><path d="M11 17.5h2"/>`,
  estrela: `<path d="M12 4.2l2.4 4.9 5.4.8-3.9 3.8.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.9-3.8 5.4-.8z"/>`,
  quiz: `<path d="M9.2 9.3a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1-1.4 2.1"/><path d="M12 17.2v.1"/><circle cx="12" cy="12" r="8.5"/>`,
  visitas: `<path d="M5 19.5V13M10 19.5V8M15 19.5v-9M20 19.5V5"/>`,
  rede: `<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.3 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.3-3.5-8.5s1-6 3.5-8.5z"/>`,
  direitos: `<path d="M12 3.5l7 2.7v5.3c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6.2z"/><path d="M9 12l2.2 2.2L15.2 10"/>` };
const dadoIco = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${DADO_ICO[k]}</svg>`;
const dadoCaixa = (ico, tit, txt, pe = "") => `<section class="dc">${ico ? dadoIco(ico) : ""}<h2>${tit}</h2><p>${txt}</p>${pe}</section>`;
const dadoCab = (tit, sub) => `<section class="tit-head"><div class="crumbs"><a href="#/">Acervo</a> › ${tit}</div><div class="tit-id"><div><h1>${tit}</h1><p class="tit-conta">${sub}</p></div></div></section>`;
function renderMeusDados(msg = "") {
  const chaves = Object.keys(localStorage).filter(ehDadoMeu);
  let m = null; try { m = JSON.parse(localStorage.getItem(MINHA)); } catch (e) {}
  const album = chaves.filter(k => k.startsWith("aa.vi.")).reduce((t, k) => { try { return t + JSON.parse(localStorage.getItem(k)).length; } catch (e) { return t; } }, 0);
  /* simulação de jurado: uma chave por carnaval (ex.: aa.jurado.2027, aa.jurado.sp-2027) */
  let notas = 0; chaves.filter(k => k.startsWith("aa.jurado.")).forEach(k => { try { Object.values(JSON.parse(localStorage.getItem(k)) || {}).forEach(qs => Object.values(qs || {}).forEach(v => { if (v && v.nota != null && v.nota !== "") notas++; })); } catch (e) {} });
  const palp = chaves.some(k => k.startsWith("aa.palpite")), enviou = !!localStorage.getItem("publico.eu");
  const q = (href, ico, n, t) => `<a class="dq" href="${href}">${dadoIco(ico)}<b>${n}</b><span>${t}</span></a>`;
  app.innerHTML = `${dadoCab("Meus dados", "Sem cadastro. O que você marca fica salvo só neste aparelho.")}
    <div class="dq-g">${q("#/minha-escola", "escola", m && m.n ? esc(m.n) : "Nenhuma", "Minha escola")}${q("#/album", "album", album, album === 1 ? "Desfile visto" : "Desfiles vistos")}${q("#/2027/jurado", "jurado", notas, notas === 1 ? "Nota de jurado" : "Notas de jurado")}${q("#/palpite/rj", "bolao", palp ? "Salvo" : "Vazio", "Bolão")}</div>
    <div class="dc-g dc-2">
      ${dadoCaixa("aparelho", "Neste aparelho", "Salve uma cópia para não perder nada ou para levar a outro aparelho.", `<div class="dc-b"><button type="button" class="pill" data-md-sai ${chaves.length ? "" : "disabled"}>Salvar cópia</button><label class="pill md-entra">Abrir cópia<input type="file" accept=".json,application/json" data-md-entra hidden></label><button type="button" class="pill dc-x" data-md-limpa ${chaves.length ? "" : "disabled"}>Apagar</button></div>`)}
      ${dadoCaixa("estrela", "O que você enviou", enviou ? "Suas estrelas e seus comentários ficam no site, com o apelido que você escolheu." : "Você ainda não enviou estrelas nem comentários por este aparelho.", enviou ? `<div class="dc-b"><button type="button" class="pill dc-x" data-md-enviados>Apagar estrelas e comentários</button></div>` : "")}
    </div>
    <p class="md-msg" role="status">${esc(msg)}</p>
    <p class="dc-pe"><span data-md-conta>As visitas são contadas sem identificar ninguém.</span> <a href="#/privacidade">Ver a privacidade</a></p>`;
}
function renderPrivacidade() {
  const l = (h, t) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`;
  app.innerHTML = `${dadoCab("Privacidade", "Sem cadastro, sem anúncios e sem venda de dados. É assim que o Acervo segue a Lei Geral de Proteção de Dados (LGPD).")}
    <div class="dc-g">
      ${dadoCaixa("aparelho", "No seu aparelho", "Sua escola, o álbum, as notas de jurado e os palpites ficam só no seu navegador. Eles não são enviados para nós.", `<a class="dc-l" href="#/meus-dados">Ver meus dados</a>`)}
      ${dadoCaixa("estrela", "Estrelas e comentários", "Guardamos a nota, o apelido, o texto, a data e um número anônimo do aparelho. O comentário é lido por e-mail antes de aparecer e fica público até ser apagado.", `<a class="dc-l" href="#/meus-dados">Apagar o que enviei</a>`)}
      ${dadoCaixa("quiz", "Quiz com amigos", "O apelido, o avatar (ou a foto que você escolher) e as respostas ficam na sala, à vista de quem tem o código. Ao sair pelo botão, seus dados saem dela.")}
      ${dadoCaixa("visitas", "Contagem de visitas", "Contamos as páginas abertas, a origem do acesso, o tipo de aparelho e o país ou estado. O endereço de internet (IP) não fica guardado nessa conta, que não usa cookies.")}
      ${dadoCaixa("rede", "Serviços usados", `Cloudflare hospeda o site. Google cuida do banco de dados, das fontes do texto e do YouTube. Também usamos Spotify, GoatCounter (visitas) e Tally (formulários). Eles recebem dados técnicos, como o IP, podem guardá-los fora do Brasil, e os players podem usar cookies.`)}
      ${dadoCaixa("direitos", "Seus direitos", "Você pode pedir para ver, corrigir ou apagar seus dados e pode retirar seu consentimento quando quiser. Se não ficar satisfeito, pode procurar a ANPD.", l(DADOS_FORM + "?pagina=privacidade", "Fazer um pedido").replace("<a ", `<a class="dc-l" `))}
    </div>
    <div class="dc-pe"><p><b>Por que podemos usar.</b> O que você envia depende do seu consentimento. A contagem de visitas e a segurança do site se apoiam no legítimo interesse.</p>
      <p><b>Crianças e adolescentes.</b> Usem o site com alguém responsável, só com apelido e sem dados pessoais.</p>
      <p><b>Responsável.</b> O Acervo Carnaval é um projeto pessoal e acadêmico, sem fins lucrativos. O contato é pelo ${l(DADOS_FORM + "?pagina=privacidade", "formulário")}.</p>
      <p>${l("https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm", "Texto da lei")} · Atualizado em 28/12/2026</p></div>`;
}
function renderFontes() {
  const l = (h, t) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`;
  app.innerHTML = `${dadoCab("Fontes", "De onde vêm os textos, as notas e as imagens do Acervo.")}
    <div class="dc-g dc-2">
      ${dadoCaixa("", "Rio de Janeiro", `${l("https://liesa.org.br/carnaval/livro-abre-alas.html", "LIESA")}, Liga Independente das Escolas de Samba do Rio de Janeiro, que publica os Livros Abre-Alas oficiais.`)}
      ${dadoCaixa("", "São Paulo", `${l("https://ligasp.com.br/", "Liga-SP")}, organizadora dos desfiles, e ${l("https://www.carnavalpaulistano.com.br/", "Acervo Virtual do Carnaval SP")}, de Marko Antonio da Silva, mantido pela SASP, Sociedade Amantes do Samba Paulista.`)}
    </div>
    <p class="dc-pe">Todo o conteúdo textual e visual pertence às agremiações e às ligas que organizam os desfiles.</p>`;
}
function ligaMeusDados() {
  const msg = t => { const el = app.querySelector(".md-msg"); if (el) el.textContent = t; };
  let toques = 0, toqueT = 0;
  app.addEventListener("click", async ev => {
    /* cinco toques na frase das visitas: tira (ou devolve) este aparelho da contagem; para quem mantém o site */
    if (ev.target.closest("[data-md-conta]")) { clearTimeout(toqueT); toqueT = setTimeout(() => { toques = 0; }, 2500); if (++toques < 5) return; toques = 0; try { semContar() ? localStorage.removeItem("skipgc") : localStorage.setItem("skipgc", "t"); } catch (e) {}
      return msg(semContar() ? "Pronto: as visitas deste aparelho não entram mais na conta." : "Pronto: as visitas deste aparelho voltaram a contar."); }
    if (ev.target.closest("[data-md-limpa]")) {
      if (!confirm("Apagar deste aparelho a sua escola, o álbum, as notas de jurado, os palpites e o histórico do quiz? Não dá para desfazer.")) return;
      Object.keys(localStorage).filter(k => (ehDadoMeu(k) || /^qc-/.test(k)) && !/^(aa|qc)[.-]tema$/.test(k)).forEach(k => localStorage.removeItem(k));
      return renderMeusDados("Pronto: seus dados foram apagados deste aparelho.");
    }
    const env = ev.target.closest("[data-md-enviados]");
    if (env) {
      if (!confirm("Apagar do site as estrelas e os comentários enviados por este aparelho? Não dá para desfazer.")) return;
      env.disabled = true; msg("Apagando…");
      try { await carregaPublico(); const t = await window.Publico.apagaTudo(); return renderMeusDados(t); }
      catch (e) { env.disabled = false; return msg("Não foi possível apagar agora. Confira a conexão e tente de novo."); }
    }
    if (!ev.target.closest("[data-md-sai]")) return;
    const dados = {}; Object.keys(localStorage).filter(ehDadoMeu).forEach(k => { dados[k] = localStorage.getItem(k); });
    const blob = new Blob([JSON.stringify({ acervoCarnaval: 1, salvo: new Date().toISOString(), dados }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `acervo-carnaval-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    msg("Cópia salva. Guarde o arquivo em um lugar seguro.");
  });
  app.addEventListener("change", async ev => {
    if (!ev.target.matches("[data-md-entra]")) return;
    const f = ev.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || j.acervoCarnaval !== 1 || typeof j.dados !== "object") throw 0;
      const ks = Object.keys(j.dados).filter(ehDadoMeu); if (!ks.length) throw 0;
      if (!confirm(`Trazer ${ks.length} item(ns) desta cópia? O que estiver neste aparelho com o mesmo nome será trocado.`)) return;
      ks.forEach(k => localStorage.setItem(k, String(j.dados[k]))); guardaFirme();
      renderMeusDados("Pronto: seus dados foram trazidos para este aparelho.");
    } catch (e) { msg("Este arquivo não é uma cópia do Acervo Carnaval."); }
  });
}
/* convite para instalar na tela inicial (vira app: tela cheia, abre mais rápido, funciona sem internet).
   Android e computador: o botão abre o aviso do próprio navegador. iPhone: a Apple não deixa o site abrir esse aviso; o botão mostra o passo a passo com desenhos. */
let pedidoInstalar = window.__pedidoInstalar || null; /* o evento pode chegar antes deste arquivo: o index.html guarda */
window.addEventListener("beforeinstallprompt", ev => { ev.preventDefault(); pedidoInstalar = ev; });
const semConvite = () => { document.querySelectorAll(".instalar, .foot-instala").forEach(x => x.remove()); const d = $("#insDlg"); if (d) d.close(); };
window.addEventListener("appinstalled", () => { semConvite(); contarApp(true); });
const jaInstalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ehIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const INS_ICO = {
  comp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M7 10.5H5.5v10h13v-10H17"/></svg>`,
  mais: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>`,
  ok: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="18.5" r="1.2"/></svg>`,
  nav: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>` };
function passosInstalar() {
  const ua = navigator.userAgent;
  if (/Instagram|FBAN|FBAV|TikTok|musical_ly/i.test(ua)) return { t: "Abra no navegador primeiro", l: [["menu", "Toque no menu <b>•••</b> no canto da tela"], ["nav", `Escolha <b>Abrir no navegador</b>`], ["mais", "Lá, toque de novo em <b>Adicionar à tela inicial</b>"]] };
  if (ehIOS()) return { t: "No iPhone são três toques", l: [["comp", `Toque em <b>Compartilhar</b> na barra do navegador<small>Não achou? Toque antes nos três pontinhos <b>•••</b></small>`], ["mais", "Role a lista e toque em <b>Adicionar à Tela de Início</b>"], ["ok", "Confirme em <b>Adicionar</b>"]] };
  if (/Android/.test(ua)) return { t: "No Android são três toques", l: [["menu", "Abra o <b>menu do navegador</b> (três pontinhos)"], ["mais", "Toque em <b>Adicionar à tela inicial</b> ou <b>Instalar app</b>"], ["ok", "Confirme em <b>Instalar</b>"]] };
  return { t: "No computador", l: [["menu", "Abra o <b>menu do navegador</b>"], ["mais", "Escolha <b>Instalar Acervo Carnaval</b> (no Safari: Arquivo › <b>Adicionar ao Dock</b>)"], ["ok", "Confirme em <b>Instalar</b>"]] };
}
function guiaInstalar() {
  let d = $("#insDlg");
  if (!d) { d = document.createElement("dialog"); d.id = "insDlg"; d.className = "dlg ins-dlg"; document.body.appendChild(d); d.addEventListener("click", ev => { if (ev.target === d || ev.target.closest("[data-ins-ok]")) d.close(); }); }
  const g = passosInstalar();
  d.innerHTML = `<div class="ins-cx"><img src="icon-192.png" alt="" width="60" height="60"><h3>${g.t}</h3><ol>${g.l.map(([i, t]) => `<li><span class="ins-pi">${INS_ICO[i]}</span><span>${t}</span></li>`).join("")}</ol><button type="button" class="pill solid" data-ins-ok>Entendi</button></div>`;
  d.showModal();
}
function cartaoInstalar() {
  if (jaInstalado() || localStorage.getItem("aa.instalaFechou")) return "";
  const como = ehIOS() ? `Ou faça você mesmo: no navegador, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.`
    : `Ou faça você mesmo: no menu do navegador (⋮), escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.`;
  return `<section class="instalar" aria-label="Instalar o Acervo">
    <img src="icon.svg" alt="" width="44" height="44">
    <div><strong>Tenha o Acervo como aplicativo</strong><span>Abre em tela cheia, mais rápido, funciona sem internet e guarda seus dados com mais segurança.</span></div>
    <button type="button" class="ins-x" data-instalar-fecha aria-label="Agora não">×</button>
    <button type="button" class="pill solid ins-bt" data-instalar>${INS_ICO.mais} Adicionar à tela inicial</button>
    <span class="ins-como">${como}</span></section>`;
}
document.addEventListener("click", async ev => {
  if (ev.target.closest("[data-instalar]")) {
    if (!pedidoInstalar) return guiaInstalar();
    const p = pedidoInstalar; pedidoInstalar = null; window.__pedidoInstalar = null;
    try { p.prompt(); const r = await p.userChoice; if (r && r.outcome === "accepted") semConvite(); } catch (e) { guiaInstalar(); }
  }
  else if (ev.target.closest("[data-instalar-fecha]")) { localStorage.setItem("aa.instalaFechou", "1"); ev.target.closest(".instalar").remove(); }
});
/* no rodapé fica um atalho para quem fechou o convite */
if (jaInstalado()) document.querySelectorAll(".foot-instala").forEach(x => x.remove());
const minhaEscola = () => { try { return JSON.parse(localStorage.getItem(MINHA)); } catch (e) { return null; } };
async function renderMinha(acao) {
  clearSchoolColors();
  const [rj, sp, imgs] = await Promise.all([getJSON("data/historico-rj.json"), getJSON("data/historico-sp.json"), getJSON("data/imagens.json")]);
  const escudoDe = (slug, SP) => Object.keys(imgs).filter(a => RX_CHAVE.test(a) && SPde(a) === SP && (imgs[a][slug] || {}).escudo)
    .sort((x, y) => anoNum(y) - anoNum(x)).map(a => imgs[a][slug].escudo)[0] || null;
  let m = acao === "trocar" ? null : minhaEscola();
  const H = m && (m.sp ? sp : rj)[m.s];
  if (!H) return minhaEscolher(rj, sp, escudoDe);
  const SP = !!m.sp, slug = m.s, sfx = SP ? "/sp" : "";
  const tit = await getJSON(SP ? "data/titulos-sp.json" : "data/titulos.json");
  const l = H.l.slice().sort((x, y) => anoNum(x.a) - anoNum(y.a) || compIdx(x.a) - compIdx(y.a));
  const feitos = l.filter(r => !r.pv), prox = l.filter(r => r.pv).pop();
  const titulos = (tit.escolas[slug] || []).slice().sort((a, b) => b.ano - a.ano);
  const ultCol = feitos.filter(r => r.p).pop();
  const c = coresDe(slug, H.co), cor = corLinha(slug, H.co);
  const fundo = lum(c[0]) > .8 ? (c.find(x => lum(x) < .6) || cor) : c[0];
  const sobre = lum(fundo) > .35 ? "#16140f" : "#ffffff";
  const conf = [...new Set([...c, "#ffffff", fundo])].filter(x => x.toLowerCase() !== fundo.toLowerCase()).slice(0, 4);
  const escudo = escudoDe(slug, SP);
  const chaveVi = `aa.vi.${slug}${sfx}`;
  const vi = new Set(JSON.parse(localStorage.getItem(chaveVi) || "[]"));
  /* gente da escola: quem mais assinou carnavais, cantou e presidiu nela */
  const gente = await Promise.all(["carnavalesco", "interprete", "presidente"].map(async tipo => {
    const d = await getJSON(PESSOAS[tipo].arq).catch(() => ({ p: {} }));
    const top = Object.entries(d.p).map(([k, v]) => [k, v.n, v.l.filter(r => r[1] === slug && SPde(r[0]) === SP)])
      .filter(x => x[2].length).sort((a, b) => b[2].length - a[2].length || a[1].localeCompare(b[1])).slice(0, 6);
    return { tipo, top };
  }));
  const artes = feitos.concat(prox ? [prox] : []).filter(r => (imgs[r.a] || {})[slug] && imgs[r.a][slug].capa).reverse();
  const dec = {}; feitos.forEach(r => (dec[Math.floor(anoNum(r.a) / 10) * 10] ||= []).push(r));
  const tj = trajetoriaSVG(feitos.map(r => ({ ...r, slug })), cor);
  document.title = `${H.n} · Minha escola · Acervo Carnaval`;
  /* guarda cores e escudo para o cartão da página inicial */
  localStorage.setItem(MINHA, JSON.stringify({ ...m, n: H.n, f: fundo, o: sobre, cs: [...new Set([...conf, "#e9c45a", "#ffffff"])], e: escudo }));
  app.innerHTML = `
  <div class="minha" style="--mc0:${cor};--mf:${fundo};--mo:${sobre}">
  <section class="minha-hero">
    ${festa(conf)}
    <div class="minha-id">
      ${escudo ? `<span class="minha-disco"><img src="${esc(escudo)}" alt=""></span>` : ""}
      <p class="minha-sob">Minha escola · ${SP ? "São Paulo" : "Rio de Janeiro"}</p>
      <h1>${esc(H.n)}</h1>
      <p class="minha-acoes"><button type="button" class="minha-share" data-minha-share>${ICO_CORACAO} Compartilhar minha escola</button></p>
      <p class="minha-acoes"><a href="#/escola/${slug}${sfx}">Página da escola</a><a href="#/minha-escola/trocar">Trocar de escola</a></p>
    </div>
    ${stripe(c)}
  </section>
  <dl class="cv-num minha-num">
    <div><dt>Carnavais</dt><dd>${feitos.length}</dd></div>
    <div><dt>Títulos</dt><dd>${titulos.length}</dd></div>
    ${titulos.length ? `<div><dt>Último título</dt><dd>${titulos[0].ano}</dd></div>` : ""}
    ${ultCol ? `<div><dt>Em ${anoNum(ultCol.a)}</dt><dd>${ultCol.p}º</dd></div>` : ""}
  </dl>
  ${prox ? `<a class="minha-prox" href="#/${prox.a}/${slug}"><span>Carnaval ${anoNum(prox.a)} · ${esc(compDe(prox.a).nome)}</span><b>${esc(prox.e || "Enredo a anunciar")}</b></a>` : ""}
  ${tj ? `<section class="caixa tj-caixa"><h3>Trajetória</h3>${tj}</section>` : ""}
  ${titulos.length ? `<h2 class="hc-tit">Títulos</h2><ul class="minha-tit">${titulos.map(t => `<li><a href="#/${SP ? "sp-" : ""}${t.ano}/${slug}">${ICO_TROFEU}${t.ano}</a></li>`).join("")}</ul>` : ""}
  ${gente.some(g => g.top.length) ? `<h2 class="hc-tit">Gente da escola</h2><div class="minha-gente">${gente.filter(g => g.top.length).map(g => `<section><h3>${PESSOAS[g.tipo].varios}</h3><ol>${g.top.map(([k, n, ls]) => `<li><a href="#/${g.tipo}/${k}/${slug}${sfx}">${esc(n)}</a><span>${ls.length}</span></li>`).join("")}</ol></section>`).join("")}</div>` : ""}
  ${artes.length ? `<h2 class="hc-tit">Artes dos enredos</h2><div class="artes minha-artes">${artes.map(r => `<a href="#/${r.a}/${slug}"><figure><img loading="lazy" src="${esc(imgs[r.a][slug].capaM || imgs[r.a][slug].capa)}" alt="Arte do enredo de ${anoNum(r.a)}"><figcaption>${anoNum(r.a)}</figcaption></figure></a>`).join("")}</div>` : ""}
  <h2 class="hc-tit">Meu álbum</h2>
  <p class="small-lead minha-vi-conta">Marque os desfiles que você viu, na avenida ou pela TV. <b>${vi.size}</b> de ${feitos.length}.</p>
  <div class="minha-album">${Object.keys(dec).sort((a, b) => b - a).map(k => `<div class="ma-dec"><span>${k}</span><div>${dec[k].slice().reverse().map(r => `<button type="button" data-vi="${r.a}" aria-pressed="${vi.has(r.a)}" title="${esc(r.e || "")}">${anoNum(r.a)}${compIdx(r.a) ? "<small>A</small>" : ""}${r.c ? `<i aria-label="campeã">★</i>` : ""}</button>`).join("")}</div></div>`).join("")}</div>
  <a class="alb-dica" href="#/album"><b>Meu álbum de carnavais</b><span>Figurinhas de todas as escolas e os selos →</span></a>
  </div>
  <div class="minha-selos"></div>`;
  const svg = app.querySelector(".tj"); if (svg) { requestAnimationFrame(() => svg.classList.add("on")); const w = app.querySelector(".tj-wrap"); if (w) w.scrollLeft = w.scrollWidth; }
  const info = { n: H.n, cores: c, fundo, sobre, escudo, SP, titulos: titulos.length, ultTit: titulos[0] && titulos[0].ano, carnavais: feitos.length, prox };
  const pintaSelos = async () => { const el = app.querySelector(".minha-selos"); if (!el) return; el.innerHTML = await selosHTML();
    const v = viDe(slug, SP ? "sp" : ""); app.querySelectorAll(".minha-album [data-vi]").forEach(b => b.setAttribute("aria-pressed", v.has(b.dataset.vi))); app.querySelector(".minha-vi-conta b").textContent = v.size; };
  pintaSelos(); window.__pintaSelos = pintaSelos;
  app.onclick = async ev => {
    const sh = ev.target.closest("[data-minha-share]");
    if (sh) { const rot = sh.innerHTML; sh.disabled = true; sh.textContent = "Gerando o post…";
      try { const blob = await desenhaMinha(info), nome = `minha-escola-${slug}.png`;
        const txt = `Minha escola do coração é a ${H.n} ♥ Monte a página da sua: ${location.origin}${location.pathname}#/minha-escola`;
        janelaImagem(blob, nome, `Minha escola: ${H.n}`, txt);
      } catch (er) { console.error(er); }
      sh.disabled = false; sh.innerHTML = rot; return; }
    const b = ev.target.closest("[data-vi]"); if (!b) return;
    b.setAttribute("aria-pressed", viMarca(slug, b.dataset.vi)); };
  window.scrollTo(0, 0);
}
const ICO_CORACAO = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 4.4 2.5h1.6c.8-1.3 2.3-2.5 4.4-2.5 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>`;
/* post da escola do coração (1080×1920): fundo na cor da escola, confete, escudo num disco branco e os números da escola */
async function desenhaMinha(f) {
  const W = 1080, H = 1920, CX = W / 2, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  const SER = '"J reto", Fraunces, Georgia, serif', SAN = "Inter, system-ui, sans-serif";
  await Promise.all(["800 80px Fraunces", '800 80px "J reto"', "italic 500 50px Fraunces", "700 30px Inter", "500 30px Inter"].map(z => document.fonts.load(z, "J Aa").catch(() => {})));
  const carrega = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const [logo, escudo] = await Promise.all([carrega("icon.svg"), carrega(f.escudo)]);
  const espaco = v => { try { x.letterSpacing = v; } catch (er) {} };
  const cabe = (t, fonte, tam, max, min = 24) => { let z = tam; do { x.font = fonte(z); if (x.measureText(t).width <= max) break; z -= 2; } while (z > min); return z; };
  const quebra = (t, max) => { const ps = t.split(/\s+/), ls = []; let l = ""; ps.forEach(w => { const n = l ? l + " " + w : w; if (x.measureText(n).width > max && l) { ls.push(l); l = w; } else l = n; }); if (l) ls.push(l); return ls; };
  /* fundo: cor da escola com brilho radial no centro */
  x.fillStyle = f.fundo; x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(CX, 700, 60, CX, 700, 1100); g.addColorStop(0, "rgba(255,255,255,.28)"); g.addColorStop(1, "rgba(0,0,0,.18)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  /* raios saindo do escudo */
  x.save(); x.translate(CX, 700); x.globalAlpha = .08; x.fillStyle = f.sobre;
  for (let k = 0; k < 24; k++) { x.rotate(Math.PI / 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(-60, -1500); x.lineTo(60, -1500); x.closePath(); x.fill(); }
  x.restore();
  /* serpentinas nas cores da escola, com dourado */
  const outras = [...new Set([...f.cores, "#ffffff", "#e9c45a"])].filter(c => c.toLowerCase() !== f.fundo.toLowerCase());
  let sem = 7; const rnd = () => (sem = (sem * 9301 + 49297) % 233280) / 233280;
  [[300, 34, 0], [1560, 40, 2]].forEach(([y0, amp, k0], j) => outras.slice(0, 3).forEach((c, i) => {
    x.strokeStyle = c; x.lineWidth = 9; x.lineCap = "round"; x.globalAlpha = .85; x.beginPath();
    for (let px = -20; px <= W + 20; px += 10) { const yy = y0 + i * 34 + amp * Math.sin(px / 120 + i * 1.3 + k0); px < -10 ? x.moveTo(px, yy) : x.lineTo(px, yy); }
    x.stroke(); }));
  x.globalAlpha = 1;
  /* brilhos dourados */
  const estrela = (px, py, r) => { x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? r * .28 : r; x.lineTo(px + rr * Math.cos(a), py + rr * Math.sin(a)); } x.closePath(); x.fill(); };
  x.fillStyle = "#ffe08a"; [[200, 520, 30], [880, 470, 38], [150, 990, 22], [930, 1040, 26]].forEach(s => estrela(...s));
  x.textAlign = "center";
  /* topo */
  x.fillStyle = f.sobre; espaco("8px"); x.font = `700 34px ${SAN}`; x.fillText("MINHA ESCOLA DO CORAÇÃO", CX, 150); espaco("0px");
  x.font = `500 32px ${SAN}`; x.globalAlpha = .85; x.fillText(f.SP ? "Carnaval de São Paulo" : "Carnaval do Rio de Janeiro", CX, 200); x.globalAlpha = 1;
  /* escudo num disco branco com anel dourado */
  const R = 270, cy = 700;
  x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = 60; x.shadowOffsetY = 20; x.beginPath(); x.arc(CX, cy, R + 22, 0, 7); x.fillStyle = "#e9c45a"; x.fill(); x.restore();
  const ouro = x.createLinearGradient(CX - R, cy - R, CX + R, cy + R); ouro.addColorStop(0, "#fff3c4"); ouro.addColorStop(.5, "#d4a536"); ouro.addColorStop(1, "#fff0b8");
  x.beginPath(); x.arc(CX, cy, R + 22, 0, 7); x.fillStyle = ouro; x.fill();
  x.beginPath(); x.arc(CX, cy, R, 0, 7); x.fillStyle = "#fff"; x.fill();
  if (escudo) { const k = Math.min(R * 1.45 / escudo.width, R * 1.45 / escudo.height); x.drawImage(escudo, CX - escudo.width * k / 2, cy - escudo.height * k / 2, escudo.width * k, escudo.height * k); }
  else { x.fillStyle = f.fundo; x.font = `800 200px ${SER}`; x.fillText(f.n[0], CX, cy + 70); }
  /* nome */
  let y = cy + R + 140; x.fillStyle = f.sobre;
  let zN = cabe(f.n, z => `800 ${z}px ${SER}`, 104, W - 140, 60), lsN = [f.n];
  if (zN < 76 && f.n.includes(" ")) { x.font = `800 86px ${SER}`; lsN = quebra(f.n, W - 140).slice(0, 2); zN = Math.min(...lsN.map(l => cabe(l, z => `800 ${z}px ${SER}`, 86, W - 140, 56))); }
  x.font = `800 ${zN}px ${SER}`; lsN.forEach((l, k) => x.fillText(l, CX, y + k * zN * 1.08)); y += (lsN.length - 1) * zN * 1.08 + 40;
  /* números em cápsulas */
  const nums = [[f.titulos, f.titulos === 1 ? "título" : "títulos"], [f.carnavais, "carnavais"]];
  const cw = 270, gap = 24, tot = nums.length * cw + (nums.length - 1) * gap; let bx = CX - tot / 2; y += 30;
  nums.forEach(([v, r]) => { x.fillStyle = "rgba(255,255,255,.94)"; x.beginPath(); x.roundRect(bx, y, cw, 170, 28); x.fill();
    x.fillStyle = f.fundo === "#ffffff" ? "#16140f" : corEscura(f); x.font = `800 76px ${SER}`; x.fillText(String(v), bx + cw / 2, y + 92);
    x.fillStyle = "#6f6a60"; x.font = `600 28px ${SAN}`; x.fillText(r, bx + cw / 2, y + 138); bx += cw + gap; });
  y += 170;
  /* rodapé: só a marca do site, solta sobre o fundo */
  const fy = H - 150; x.font = `700 46px ${SER}`; const wA = x.measureText("Acervo ").width; x.font = `500 46px ${SER}`; const wC = x.measureText("Carnaval").width;
  const wM = 66 + 18 + wA + wC, mx = CX - wM / 2;
  if (logo) { x.save(); x.beginPath(); x.roundRect(mx, fy, 66, 66, 14); x.clip(); x.drawImage(logo, mx, fy, 66, 66); x.restore(); }
  x.textAlign = "left"; x.fillStyle = f.sobre; x.font = `700 46px ${SER}`; x.fillText("Acervo", mx + 84, fy + 49);
  x.globalAlpha = .8; x.font = `500 46px ${SER}`; x.fillText("Carnaval", mx + 84 + wA, fy + 49); x.globalAlpha = 1; x.textAlign = "center";
  return new Promise(ok => cv.toBlob(ok, "image/png"));
}
const corEscura = f => [f.fundo, ...f.cores].find(c => lum(c) < .45) || "#16140f";
function minhaEscolher(rj, sp, escudoDe) {
  document.title = "Minha escola · Acervo Carnaval";
  const lista = (H, SP) => Object.entries(H).map(([s, h]) => ({ s, sp: SP, n: h.n, ativa: escolaAtiva(h.l), esp: h.l.some(r => !compIdx(r.a) && +anoNum(r.a) >= new Date().getFullYear() - 2) }));
  const todas = [...lista(rj, false), ...lista(sp, true)].sort((a, b) => a.n.localeCompare(b.n));
  const bt = e => `<button type="button" data-esc="${e.s}" data-sp="${e.sp ? 1 : ""}" data-nome="${esc(e.n)}">${(() => { const i = escudoDe(e.s, e.sp); return i ? `<img loading="lazy" src="${esc(i)}" alt="">` : `<span class="me-sem"></span>`; })()}<span>${esc(e.n)}</span></button>`;
  const bloco = (SP, tit) => { const es = todas.filter(e => e.sp === SP && e.esp); return `<h2 class="hc-tit">${tit}</h2><div class="minha-esc">${es.map(bt).join("")}</div>`; };
  app.innerHTML = `
  <section class="tit-head"><div class="crumbs"><a href="#/">Acervo</a> › Minha escola</div>
    <div class="tit-id"><div><h1>Qual é a sua escola?</h1><p class="tit-conta">Escolha a escola do coração para ter uma página só dela, com as cores, a trajetória, a gente que fez história e o seu álbum de desfiles.</p></div></div></section>
  <input class="minha-busca" type="search" placeholder="Procurar outra escola…" aria-label="Procurar escola">
  <div class="minha-res" hidden></div>
  <div class="minha-blocos">${bloco(false, "Rio de Janeiro · Grupo Especial")}${bloco(true, "São Paulo · Grupo Especial")}</div>`;
  const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  app.oninput = ev => { if (!ev.target.matches(".minha-busca")) return; const q = norm(ev.target.value.trim()), res = app.querySelector(".minha-res");
    res.hidden = !q; app.querySelector(".minha-blocos").hidden = !!q;
    res.innerHTML = q ? `<div class="minha-esc">${todas.filter(e => norm(e.n).includes(q)).slice(0, 40).map(e => bt({ ...e, n: e.n + (e.sp ? " (SP)" : "") })).join("") || `<p class="empty">Nenhuma escola com esse nome no acervo.</p>`}</div>` : ""; };
  app.onclick = ev => { const b = ev.target.closest("[data-esc]"); if (!b || b.classList.contains("brilha")) return;
    const e = todas.find(x => x.s === b.dataset.esc && x.sp === !!b.dataset.sp);
    localStorage.setItem(MINHA, JSON.stringify({ s: e.s, sp: e.sp, n: e.n })); guardaFirme();
    b.classList.add("brilha"); /* um instante de brilho dourado antes de abrir a página */
    setTimeout(() => { if (location.hash === "#/minha-escola") route(); else location.hash = "#/minha-escola"; }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650); };
  window.scrollTo(0, 0);
}

/* ---------- academia ---------- */
/* link do Google Forms para envio de trabalhos; enquanto vazio, a caixa avisa que o formulário vem em breve */
const FORM_ACADEMIA = "https://tally.so/r/rDKKPl";
const COR_ACAD = "#6b4fa0";
const ICO_EXT = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>`;
const ICO_COPIA = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>`;
const nivelCurso = (w) => /especializa/.test(w.tipo || "") ? "Especialização" : ({ D: "Doutorado", G: "Graduação", A: "" }[w.nivel] ?? "Mestrado");
const TIPO_ABNT = { D: "Tese", G: "Trabalho de Conclusão de Curso", M: "Dissertação" };

async function renderAcademia() {
  const ac = await getJSON("data/academia.json");
  document.title = "Academia · Acervo Carnaval";
  clearSchoolColors();
  const REG = { Sudeste: ["RJ", "SP", "MG", "ES"], Sul: ["RS", "SC", "PR"], Nordeste: ["BA", "SE", "AL", "PE", "PB", "RN", "CE", "PI", "MA"], Norte: ["PA", "AM", "AP", "RR", "RO", "AC", "TO"], "Centro-Oeste": ["DF", "GO", "MT", "MS"] };
  const regiao = uf => Object.keys(REG).find(r => REG[r].includes(uf)) || "Outras";
  const temas = [...new Set([...ac.trabalhos, ...(ac.livros || [])].map(w => w.tema))].sort((a, b) => a.localeCompare(b, "pt"));
  const item = w => `
        <li><a href="#/academia/${w.id}">
          <span class="acad-tema">${esc(w.tema)}</span>
          <span class="acad-tit">${esc(w.titulo)}</span>
          <span class="acad-meta">${[w.nivel === "A" ? w.revista : w.curso, w.nivel === "G" ? "TCC" : "", w.autor, w.nivel === "L" ? w.editora : "", w.ano].filter(Boolean).map(esc).join(" · ")}</span>
        </a></li>`;
  const porUni = {}, livros = ac.livros || [], tudo = [...livros, ...ac.trabalhos];
  const artigos = ac.trabalhos.filter(w => w.nivel === "A").sort((a, b) => b.ano - a.ano || a.titulo.localeCompare(b.titulo, "pt"));
  ac.trabalhos.forEach(w => { if (w.nivel !== "A") (porUni[w.uni] ||= []).push(w); });
  const porReg = {};
  Object.keys(porUni).forEach(u => (porReg[regiao(ac.universidades[u].uf)] ||= []).push(u));
  const ordReg = Object.keys(porReg).sort((a, b) => porReg[b].reduce((n, u) => n + porUni[u].length, 0) - porReg[a].reduce((n, u) => n + porUni[u].length, 0));
  app.innerHTML = `
  <section class="year-head cidade-head" style="--cc:${COR_ACAD}">
    <div class="crumbs"><a href="#/">Acervo</a> › Academia</div>
    <h1>Academia</h1>
    <p class="lead">Teses, dissertações${ac.trabalhos.some(w => w.nivel === "G") ? ", trabalhos de conclusão de curso" : ""}${artigos.length ? " e artigos" : ""} sobre escolas de samba e carnaval, com crédito aos autores, cursos e universidades, e livros de leitura gratuita. Cada ficha leva ao texto na página oficial.</p>
    <p class="acad-conta">${ac.trabalhos.length} trabalhos · ${Object.keys(porUni).length} instituições${livros.length ? ` · ${livros.length} livros gratuitos` : ""}</p>
    <div class="cid-barra"></div>
  </section>
  <nav class="acad-temas" aria-label="Filtrar por tema">
    <button type="button" class="chip on" data-t="">Todos</button>
    ${temas.map(t => `<button type="button" class="chip" data-t="${esc(t)}">${esc(t)}</button>`).join("")}
  </nav>
  <section class="bloco acad-unis">
    ${livros.length ? `<h2 class="label acad-reg">Biblioteca</h2>
    <details class="sub uni">
      <summary><span class="uni-sigla">Livros</span><span class="uni-nome">De graça, no site oficial de cada editora</span><span class="uni-n">${livros.length}</span><span class="sub-chev" aria-hidden="true"></span></summary>
      <ol class="acad-lista">${livros.map(item).join("")}
      </ol>
    </details>` : ""}
    ${ordReg.map(r => `
    <h2 class="label acad-reg">${r}</h2>
    ${porReg[r].sort((a, b) => porUni[b].length - porUni[a].length || ac.universidades[a].sigla.localeCompare(ac.universidades[b].sigla)).map(u => { const U = ac.universidades[u]; return `
    <details class="sub uni">
      <summary><span class="uni-sigla">${esc(U.sigla)}</span><span class="uni-nome">${esc(U.nome)}</span><span class="uni-n">${porUni[u].length}</span><span class="sub-chev" aria-hidden="true"></span></summary>
      <ol class="acad-lista">${porUni[u].map(item).join("")}
      </ol>
    </details>`; }).join("")}`).join("")}
    ${artigos.length ? `<h2 class="label acad-reg">Artigos em revistas</h2>
    <details class="sub uni">
      <summary><span class="uni-sigla">Artigos</span><span class="uni-nome">Revistas acadêmicas de todo o país</span><span class="uni-n">${artigos.length}</span><span class="sub-chev" aria-hidden="true"></span></summary>
      <ol class="acad-lista">${artigos.map(item).join("")}
      </ol>
    </details>` : ""}
  </section>
  <section class="bloco acad-filtro" hidden><ol class="acad-lista"></ol></section>
  <section class="acad-envio">
    <h2>Seu trabalho pode estar aqui</h2>
    <p>Defendeu um TCC, dissertação, tese ou publicou um artigo sobre carnaval ou escolas de samba? Envie os dados pelo formulário. Publicamos a ficha com o resumo e o link para o trabalho no repositório oficial, sempre com a sua autorização.</p>
    ${FORM_ACADEMIA ? `<a class="pill solid-acad" href="${FORM_ACADEMIA}" target="_blank" rel="noopener">Enviar meu trabalho ${ICO_EXT}</a>` : `<span class="pill" aria-disabled="true">Formulário em breve</span>`}
  </section>
  <details class="fonte-d"><summary>Fonte</summary><p class="fonte">${esc(ac.fonte)} Os textos dos resumos são dos próprios autores e pertencem a eles.</p></details>`;
  const nav = app.querySelector(".acad-temas"), unisEl = app.querySelector(".acad-unis"), filtro = app.querySelector(".acad-filtro");
  nav.addEventListener("click", ev => {
    const b = ev.target.closest(".chip"); if (!b) return;
    nav.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c === b));
    const t = b.dataset.t;
    unisEl.hidden = !!t; filtro.hidden = !t;
    if (t) filtro.querySelector("ol").innerHTML = tudo.filter(w => w.tema === t).map(w => item(w.nivel === "A" || w.nivel === "L" ? w : { ...w, curso: [ac.universidades[w.uni].sigla, w.curso].filter(Boolean).join(" · ") })).join("");
  });
  window.scrollTo(0, 0);
}

function abntDe(w, U) {
  const [t1, ...t2] = w.titulo.split(":");
  const tit = t2.length ? `${t1.trim()}: ${t2.join(":").trim()}` : w.titulo;
  if (w.nivel === "A") {
    const vol = w.volume ? `, ${w.volume}` : "";
    return { html: `${esc(w.autorAbnt)}. ${esc(tit)}. <strong>${esc(w.revista)}</strong>${esc(vol)}, ${w.ano}. Disponível em: ${esc(w.url)}.`,
             txt: `${w.autorAbnt}. ${tit}. ${w.revista}${vol}, ${w.ano}. Disponível em: ${w.url}.` };
  }
  if (w.nivel === "L") {
    const fim = `${w.edicao ? `${w.edicao} ` : ""}${w.cidade}: ${w.editora}, ${w.ano}.${w.paginas ? ` ${w.paginas} p.` : ""}${w.isbn ? ` ISBN ${w.isbn}.` : ""} Disponível em: ${w.url}.`;
    return { html: `${esc(w.autorAbnt)}. <strong>${esc(t2.length ? t1.trim() : w.titulo)}</strong>${t2.length ? ": " + esc(t2.join(":").trim()) : ""}. ${esc(fim)}`, txt: `${w.autorAbnt}. ${tit}. ${fim}` };
  }
  const curso = !w.curso || /^(Faculdade|Instituto|CPDOC|Escola|Centro|Departamento)/.test(w.curso) ? "" : ` em ${w.curso.replace(/\s*\(.*\)$/, "")}`;
  return { html: `${esc(w.autorAbnt)}. <strong>${esc(t2.length ? t1.trim() : w.titulo)}</strong>${t2.length ? ": " + esc(t2.join(":").trim()) : ""}. ${w.ano}. ${TIPO_ABNT[w.nivel] || "Dissertação"} (${nivelCurso(w)}${esc(curso)}) – ${esc(U.nome)}, ${esc(U.cidade)}, ${w.ano}. Disponível em: ${esc(w.url)}.`,
           txt: `${w.autorAbnt}. ${tit}. ${w.ano}. ${TIPO_ABNT[w.nivel] || "Dissertação"} (${nivelCurso(w)}${curso}) – ${U.nome}, ${U.cidade}, ${w.ano}. Disponível em: ${w.url}.` };
}

async function renderFicha(id) {
  const [ac, idx] = await Promise.all([getJSON("data/academia.json"), getJSON(`data/${year}/index.json`).catch(() => null)]);
  const w = ac.trabalhos.find(t => t.id === id) || (ac.livros || []).find(t => t.id === id);
  if (!w) throw new Error("trabalho não encontrado");
  const livro = w.nivel === "L", art = w.nivel === "A", U = livro ? { sigla: "Biblioteca" } : art ? { sigla: w.revista, nome: w.revista } : ac.universidades[w.uni];
  const escolas = idx ? idx.noites.flatMap(n => n.escolas) : [];
  const ligadas = w.escolas.map(s => escolas.find(e => e.slug === s)).filter(Boolean);
  const ref = abntDe(w, U);
  document.title = `${w.titulo} · Academia · Acervo Carnaval`;
  clearSchoolColors();
  const linha = (rot, val) => val ? `<div><b>${rot}</b>${val}</div>` : "";
  app.innerHTML = `
  <section class="year-head ficha-head" style="--cc:${COR_ACAD}">
    <div class="crumbs"><a href="#/">Acervo</a> › <a href="#/academia">Academia</a> › ${esc(art ? "Artigos" : U.sigla)}</div>
    <p class="acad-kicker">${esc(w.tema)} · ${esc(w.tipo)} · ${w.ano}</p>
    <h1 class="ficha-tit">${esc(w.titulo)}</h1>
    <p class="ficha-autor">${esc(w.autor)}</p>
    <div class="cid-barra"></div>
  </section>
  <section class="ficha-corpo">
    <div class="facts">
      ${linha("Autoria", esc(w.autor))}
      ${linha("Orientação", w.orientador ? esc(w.orientador) : "")}
      ${art ? linha("Revista", esc(w.revista + (w.volume ? `, ${w.volume}` : ""))) : ""}
      ${livro ? linha("Editora", esc(`${w.editora}, ${w.cidade}`)) + linha("Edição", w.edicao ? esc(w.edicao) : "") + linha("Páginas", w.paginas) + linha("ISBN", w.isbn ? esc(w.isbn) : "") + linha("Licença", w.licenca ? esc(w.licenca) : "") : ""}
      ${art || livro ? "" : linha("Curso / programa", [nivelCurso(w), w.curso].filter(Boolean).map(esc).join(" · "))}
      ${art || livro ? "" : linha("Universidade", `${esc(U.nome)} (${esc(U.sigla)})`)}
      ${linha("Ano", w.ano)}
      ${w.palavras ? linha("Palavras-chave", esc(w.palavras.join(" · "))) : ""}
      ${ligadas.length ? linha("Escolas citadas", ligadas.map(e => `<a href="#/escola/${e.slug}">${esc(e.nome)}</a>`).join(", ")) : ""}
    </div>
    ${w.resumo.length ? `<h2 class="label ficha-label">${livro ? "Sobre o livro" : "Resumo"}</h2>
    <div class="reading ficha-resumo">${w.resumo.map(p => `<p>${esc(p)}</p>`).join("")}</div>` : `<p class="ficha-semres">${w.soRegistro === "capes" ? "Os dados completos estão na página do trabalho na Plataforma Sucupira (CAPES)." : w.soRegistro ? "Só o registro bibliográfico foi localizado; o texto completo não está on-line nas bases consultadas." : `O resumo está disponível ${art ? "na página da revista" : "no repositório da instituição"}.`}</p>`}
    ${w.emBreve ? `<p class="ficha-semres">O texto completo entra aqui em breve.</p>` : `<p class="ficha-acoes"><a class="pill solid-acad" href="${esc(w.pdf || w.leitura || w.url)}" target="_blank" rel="noopener">${livro ? "Ler o livro de graça" : w.soRegistro === "capes" ? "Ver na Plataforma Sucupira (CAPES)" : w.soRegistro ? "Ver o registro no Oasisbr" : art ? "Ler o artigo completo" : "Ler o trabalho completo"} ${ICO_EXT}</a></p>`}
    <h2 class="label ficha-label">Como citar (ABNT)</h2>
    <div class="abnt"><p>${ref.html}</p><button class="pill abnt-copia" type="button">${ICO_COPIA} <span>Copiar</span></button></div>
    <details class="fonte-d"><summary>Fonte</summary><p class="fonte">${livro ? `Livro disponibilizado gratuitamente em <a href="${esc(w.url)}" target="_blank" rel="noopener">página oficial</a>. O acervo não hospeda o arquivo: o botão abre o site da editora ou da instituição. Todos os direitos pertencem aos autores e à editora.</p></details>` : `${w.enviado ? `${w.pdf ? "Resumo, dados e texto completo" : "Resumo e dados"} enviados ao acervo por quem escreveu o trabalho` : `${w.soRegistro ? "Dados bibliográficos" : `Resumo e dados reproduzidos ${art ? "da revista" : `do repositório da ${esc(U.sigla)}`}, conferidos`} ${/oasisbr/.test(w.bdtd) ? `no <a href="${esc(w.bdtd)}" target="_blank" rel="noopener">Oasisbr (IBICT)</a>` : `na <a href="${esc(w.bdtd)}" target="_blank" rel="noopener">Biblioteca Digital Brasileira de Teses e Dissertações (IBICT)</a>`}`}. Todos os direitos pertencem ${/ e |;/.test(w.autor) ? "aos autores" : "a quem escreveu"}.</p></details>`}
  </section>`;
  const bt = app.querySelector(".abnt-copia");
  bt.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(ref.txt); bt.querySelector("span").textContent = "Copiado"; }
    catch { const r = document.createRange(); r.selectNodeContents(app.querySelector(".abnt p")); getSelection().removeAllRanges(); getSelection().addRange(r); }
    setTimeout(() => { bt.querySelector("span").textContent = "Copiar"; }, 1800);
  });
  window.scrollTo(0, 0);
}

async function renderCidade(cid, anos) {
  document.title = `${cid.nome} · Acervo Carnaval`;
  clearSchoolColors();
  const meus = anos.filter(a => cidadeDe(a) === cid);
  const [idxs, campeas] = await Promise.all([Promise.all(meus.map(a => getJSON(`data/${a}/index.json`).then(i => [a, i]))), getJSON("data/campeas.json").catch(() => ({}))]);
  app.innerHTML = `
  <section class="year-head cidade-head" style="--cc:${cid.cor}">
    <div class="crumbs"><a href="#/">Acervo</a> › ${esc(cid.nome)}</div>
    <h1>${esc(cid.nome)}</h1>
    <div class="cid-barra"></div>
  </section>
  <section class="years comps">
    ${cid.competicoes.map((k, ki) => { if (!k.ok) return `
    <div class="sub comp breve"><div class="comp-sum"><span class="sub-tit"><strong>${esc(k.nome)}</strong><span>em breve no acervo</span></span></div></div>`;
      const row = ([a, i]) => {
      const esc_ = i.noites.flatMap(n => n.escolas);
      const cs = [].concat(campeas[a] || []), camps = cs.map(sl => esc_.find(e => e.slug === sl)).filter(Boolean);
      return `
      <a class="year-row so-campea" href="#/${a}">
        <span class="year-num">${anoNum(a)}</span>
        ${camps.length ? `<span class="year-champ" style="--sc1:${coresDe(camps[0].slug, camps[0].cores)[0]}"><small>${camps.length > 1 ? "Campeãs" : "Campeã"}</small><strong>${camps.map(c => `<span class="yc-n" style="--sc1:${coresDe(c.slug, c.cores)[0]}">${esc(c.nome)}</span>`).join(`<span class="yc-e"> e </span>`)}</strong></span>` : i.previa ? `<span class="year-champ breve"><small>Campeã</small><strong>em breve</strong></span>` : `<span></span>`}
        <span class="arrow" aria-hidden="true">→</span>
      </a>`; };
      const todos = idxs.filter(([a]) => compIdx(a) === ki).reverse(), recentes = [], antigos = todos;
      const dec = a => Math.floor(+anoNum(a) / 10) * 10, decadas = [...new Set(antigos.map(([a]) => dec(a)))];
      const corpo = recentes.map(row).join("") + decadas.map((d, n) => { const l = antigos.filter(([a]) => dec(a) === d);
        return `<details class="sub decada"><summary><span class="sub-tit"><strong>Anos ${d}</strong><span>${l.length} ${l.length > 1 ? "carnavais" : "carnaval"} · ${anoNum(l[l.length - 1][0])}–${anoNum(l[0][0])}</span></span><span class="sub-chev" aria-hidden="true"></span></summary><div class="sub-corpo">${l.map(row).join("")}</div></details>`; }).join("");
      return `
    <details class="sub comp"><summary><span class="sub-tit"><strong>${esc(k.nome)}</strong><span>${todos.length} ${todos.length > 1 ? "carnavais" : "carnaval"}${todos.length ? ` · ${anoNum(todos[todos.length - 1][0])}–${anoNum(todos[0][0])}` : ""}</span></span><span class="sub-chev" aria-hidden="true"></span></summary>
      <div class="sub-corpo">${corpo}</div></details>`; }).join("")}
  </section>`;
  window.scrollTo(0, 0);
}

/* ---------- ano ---------- */
async function renderYear(sim) {
  const [idx, imgs, ap, cl] = await Promise.all([getJSON(`data/${year}/index.json`), getJSON("data/imagens.json"), getJSON(`data/${year}/apuracao.json`).catch(() => null), getJSON(`data/${year}/classificacao.json`).catch(() => null)]);
  const fotos = imgs[year] || {};
  document.title = `Carnaval ${anoNum(year)} · Acervo Carnaval`;
  clearSchoolColors();
  const total = idx.noites.reduce((a, n) => a + n.escolas.length, 0);
  const temRes = temResultado(cl);
  const datas = idx.noites.map(dataNoite).filter(t => t != null);
  /* apuração ao vivo: depois do primeiro desfile e antes do resultado oficial entrar no acervo */
  let aoVivo = null;
  if (sim && ap) aoVivo = simulacaoAoVivo(ap, idx);
  else if (!ap && !temRes && datas.length && diasAte(Math.min(...datas)) <= 0 && diasAte(Math.min(...datas)) > -45) {  /* só na temporada; anos antigos sem resultado no acervo não consultam o serviço */
    /* o arquivo do próprio site, se houver; senão, o serviço que recebe as notas lançadas no formulário */
    for (const url of [`data/${year}/aovivo.json?t=`, `${AV_SERVICO}?ano=${encodeURIComponent(year)}&t=`]) {
      const busca = () => fetch(url + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.json() : null);
      if (await busca().catch(() => null)) { aoVivo = busca; break; }
    }
  }
  let cdAno = "";
  if (datas.length && !temRes) {
    const d0 = diasAte(Math.min(...datas)), dN = diasAte(Math.max(...datas)), iH = datas.findIndex(t => diasAte(t) === 0);
    if (d0 > 0) cdAno = `<div class="cd-ano"><b>${d0}</b><span>${d0 === 1 ? "dia" : "dias"} para o primeiro<br>desfile de ${anoNum(year)}</span></div>`;
    else if (iH >= 0) cdAno = `<div class="cd-ano"><b>Hoje</b><span>${iH + 1}ª noite<br>de desfiles</span></div>`;
    else if (dN < 0 && dN > -45) cdAno = `<p class="ano-nota">Desfiles encerrados. Aguardando a apuração.</p>`;
  }
  app.innerHTML = `
  <section class="year-head">
    <div class="crumbs">${trilhaAno(year, false)}</div>
    <h1>Carnaval ${anoNum(year)}${compIdx(year) ? ` <span class="h1-comp">${esc(compDe(year).nome)}</span>` : ""}</h1>
    ${compIdx(year) === 1 && !/^Segunda divisão/.test(idx.nota || "") ? `<p class="lead">Segunda divisão do carnaval ${String(year).startsWith("sp-") ? "paulistano" : "carioca"}.</p>` : ""}
    ${cdAno && /^Em breve\.?$/.test(idx.nota || "") ? cdAno : idx.nota ? `<p class="ano-nota">${esc(idx.nota)}</p>` : cdAno}
  </section>
  <div class="cta-par">${!temRes ? `<a class="palp-cta jr-cta" href="#/${year}/jurado"><span class="k">Seja jurado</span><strong>Dê a sua nota a cada quesito e justifique, como os julgadores oficiais</strong><span>E compartilhe seu ranking final →</span></a>` : ""}
  ${year === "2027" || year === "sp-2027" ? `<a class="palp-cta" href="#/palpite/${year === "2027" ? "rj" : "sp"}"><span class="k">Bolão 2027</span><strong>Quem vai ser campeã?</strong><span>Monte o seu ${year === "2027" ? "G6" : "G5"}, aposte ${year === "2027" ? "na rebaixada" : "nas rebaixadas"} e compartilhe entre os amigos →</span></a>` : ""}</div>
  <section class="bloco">
    <h2 class="bloco-tit">Desfiles</h2>
    ${idx.noites.map(n => `
    <details class="sub" data-noite="${esc(n.id || "")}">
      <summary><span class="sub-tit"><strong>${esc(n.nome)}</strong><span>${n.escolas.length} escolas</span>${seloNoite(n, temRes)}</span>
        <span class="sub-escudos" aria-hidden="true">${n.escolas.map(e => { const f = (fotos[e.slug] || {}).escudo; return f ? `<img src="${esc(f)}" alt="" loading="lazy">` : ""; }).join("")}</span>
        <span class="sub-chev" aria-hidden="true"></span></summary>
      <div class="sub-corpo">
      <ol class="topics">
      ${n.escolas.map(e => {
        const c = coresDe(e.slug, e.cores);
        const esc1 = (fotos[e.slug] || {}).escudo;
        return `
      <li><a class="topic" href="#/${year}/${e.slug}" style="--sc1:${c[0]};--sc2:${c[1] || c[0]};--scb:${barraCores(c)};--sh:${DESTAQUE[e.slug] || c[0]};--on-sh:${LETRA_DESTAQUE[e.slug] || (lum(DESTAQUE[e.slug] || c[0]) > 0.3 ? "#111" : "#fff")}">
        <span class="t-ord">${e.ordem ? `${e.ordem}ª` : ""}</span>
        ${esc1 ? `<img class="t-escudo" src="${esc(esc1)}" alt="" loading="lazy">` : `<span class="t-escudo"></span>`}
        <span class="t-txt"><strong>${esc(e.nome)}</strong><span>${esc(e.enredo)}</span></span>
        <span class="arrow" aria-hidden="true">→</span>
      </a></li>`; }).join("")}
      </ol>
      ${n.pdf ? `<a class="pill sub-pdf" href="${n.pdf}" target="_blank" rel="noopener">${ICON.doc} Livro da noite (${esc(n.nome.toLowerCase())})</a>` : `${n.aviso ? `<p class="source aviso">${esc(n.aviso)}</p>` : ""}${n.pagina ? `<a class="pill sub-pdf" href="${n.pagina}" target="_blank" rel="noopener">${ICON.doc} ${/liesa\.org\.br/.test(n.pagina) ? `Escolas ${anoNum(year)} na LIESA` : rotuloFonte(n.pagina, "Fonte").replace("Página", "Ver")}</a>` : ""}`}
      </div>
    </details>`).join("")}
  </section>
  ${/(^|-)2027$/.test(year) ? `<section class="bloco strm" hidden></section>` : ""}
  ${aoVivo ? `<section class="av"></section>` : ap ? resultadoHTML(ap, idx, fotos) : cl ? classifSimplesHTML(cl, idx, fotos) : idx.previa ? `<section class="bloco resultado"><h2 class="bloco-tit">Classificação final</h2><p class="empty">Em breve. A apuração acontece depois dos desfiles${SPde(year) || compIdx(year) ? "" : ", e esta página vai acompanhar a leitura das notas ao vivo, com o gráfico andando quesito a quesito"}.</p>${SPde(year) || compIdx(year) ? "" : `<p><a class="pill" href="#/${+anoNum(year) - 1}/ao-vivo">Ver como vai funcionar, com a apuração de ${+anoNum(year) - 1}</a></p>`}</section>` : ""}`;
  ligarStreaming(app.querySelector(".strm"), idx, fotos);
  if (aoVivo) ligarAoVivo(idx, fotos, aoVivo, !!sim);
  else if (ap) ligarBump();
  /* vindo da contagem regressiva: abre a noite escolhida */
  const noite = sessionStorage.getItem("aa.noite"); sessionStorage.removeItem("aa.noite");
  const alvo = noite && app.querySelector(`details[data-noite="${CSS.escape(noite)}"]`);
  if (sim) requestAnimationFrame(() => app.querySelector(".av")?.scrollIntoView({ block: "start" }));
  else if (alvo) { alvo.open = true; requestAnimationFrame(() => { const y = alvo.getBoundingClientRect().top + scrollY - 70; window.scrollTo(0, y); }); }
  else
  window.scrollTo(0, 0);
}

/* ---------- sambas mais ouvidos (Spotify e YouTube): dados de tools/streaming.py, atualizados todo dia ---------- */
async function ligarStreaming(el, idx, fotos) {
  if (!el) return;
  const d = await getJSON("data/streaming.json").catch(() => null); if (!d || !el.isConnected) return;
  const g = year === "2027" ? "rj" : year.replace(/-2027$/, "");
  const sp = (d.spotify || {})[g], yt = (d.youtube || {})[g], escolas = idx.noites.flatMap(n => n.escolas);
  el.hidden = false;
  el.innerHTML = `<details class="sub strm-dob"><summary><span class="sub-tit"><strong>Streaming</strong><span>Os sambas de ${d.ano} mais ouvidos</span></span><span class="sub-chev" aria-hidden="true"></span></summary><div class="sub-corpo strm-corpo"></div></details>`;
  const cx = el.querySelector(".strm-corpo");
  if (!sp && !yt) { cx.innerHTML = `<p class="empty">Em breve. Os números desta série ainda vão entrar no ranking.</p>`; return; }
  const abas = [sp && yt && ["total", "Total", "reproduções e visualizações somadas"], sp && ["sp", `${LOGO_SP}Spotify`, "reproduções no Spotify"], yt && ["yt", `${LOGO_YT}YouTube`, "visualizações dos vídeos oficiais"]].filter(Boolean);
  const mil = n => n >= 1e6 ? `${(n / 1e6).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mi` : n >= 1e3 ? `${Math.round(n / 1e3)} mil` : n;
  const dia = s => s.split("-").reverse().join("/");
  let atual = null, noDia = false;
  const spd = (d.spotifyDia || {})[g];
  const abasHtml = k => `<div class="strm-abas" role="group" aria-label="Plataforma">${abas.map(([v, r]) => `<button type="button" data-strm="${v}" aria-pressed="${v === k}">${r}</button>`).join("")}</div>`;
  const perHtml = () => `<div class="strm-abas strm-per" role="group" aria-label="Período"><button type="button" data-per="0" aria-pressed="${!noDia}">Acumulado</button><button type="button" data-per="1" aria-pressed="${noDia}">Só em ${dia(spd.data).slice(0, 5)}</button></div>`;
  const pintaDia = () => {
    const l = escolas.map(e => ({ e, n: spd.plays[e.slug] || 0, m: spd.mov[e.slug] || 0 })).filter(r => r.n).sort((p, q) => q.n - p.n);
    cx.innerHTML = `${abasHtml("sp")}${perHtml()}
    <p class="strm-num">${l.reduce((p, r) => p + r.n, 0).toLocaleString("pt-BR")}</p><p class="strm-rot">reproduções no Spotify só em ${dia(spd.data)}</p>
    <ol class="strm-l">${l.map((r, i) => { const im = escudoP(r.e.slug, fotos); return `<li><a href="#/${year}/${r.e.slug}/samba"><b>${i + 1}</b>${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : "<span></span>"}<span class="strm-c"><span class="strm-n"><strong title="${esc(r.e.nome)}">${esc(curto(r.e))}</strong><span>${r.n.toLocaleString("pt-BR")}</span></span>
      <span class="strm-b"><i class="s" style="width:${(r.n / l[0].n * 100).toFixed(2)}%"></i></span><span class="strm-d"><span class="strm-mv${r.m > 0 ? " sobe" : r.m < 0 ? " desce" : ""}">${r.m > 0 ? `↑ subiu ${r.m}` : r.m < 0 ? `↓ caiu ${-r.m}` : "= mesma posição"}</span></span></span></a></li>`; }).join("")}</ol>
    ${fonteDobra(`<a href="${esc(spd.url)}" target="_blank" rel="noopener">${esc(spd.fonte)}</a>, com números do álbum do Rio Carnaval no Spotify. São as reproduções de um único dia, não o acumulado.`)}`;
  };
  const pinta = k => {
    if (k === "sp" && spd && noDia) return pintaDia();
    const a = abas.find(x => x[0] === k);
    const l = escolas.map(e => { const s = k !== "yt" && sp && sp[e.slug] || 0, y = k !== "sp" && yt && yt[e.slug] || 0; return { e, s, y, t: s + y }; }).filter(r => r.t).sort((p, q) => q.t - p.t);
    const max = l[0].t, soma = l.reduce((p, r) => p + r.t, 0), pc = n => `${(n / max * 100).toFixed(2)}%`;
    const datas = [k !== "yt" && sp && ["Spotify", (d.spotify.datas || {})[g] || d.spotify.data], k !== "sp" && yt && ["YouTube", d.youtube.data]].filter(Boolean);
    atual = { l, max, datas: datas.map(([n, s]) => [n, dia(s)]), hoje: datas.map(x => x[1]).sort().pop() };
    cx.innerHTML = `${abasHtml(k)}${k === "sp" && spd ? perHtml() : ""}
    <p class="strm-num">${soma.toLocaleString("pt-BR")}</p><p class="strm-rot">${a[2]}</p>
    ${k === "total" ? `<p class="strm-leg"><span><i class="s"></i>Spotify</span><span><i class="y"></i>YouTube</span></p>` : ""}
    <ol class="strm-l">${l.map((r, i) => { const im = escudoP(r.e.slug, fotos); return `<li><a href="#/${year}/${r.e.slug}/samba"><b>${i + 1}</b>${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : "<span></span>"}<span class="strm-c"><span class="strm-n"><strong title="${esc(r.e.nome)}">${esc(curto(r.e))}</strong><span>${r.t.toLocaleString("pt-BR")}</span></span>
      <span class="strm-b">${r.s ? `<i class="s" style="width:${pc(r.s)}"></i>` : ""}${r.y ? `<i class="y" style="width:${pc(r.y)}"></i>` : ""}</span>${k === "total" ? `<span class="strm-d"><span><i class="s"></i>${mil(r.s)}</span><span><i class="y"></i>${mil(r.y)}</span></span>` : ""}</span></a></li>`; }).join("")}</ol>
    ${(z => k !== "yt" && z.length ? `<p class="strm-pe">Sem contagem no Spotify: ${z.map(e => esc(curto(e))).join(", ")}.</p>` : "")(escolas.filter(e => sp && sp[e.slug] === 0))}
    <p class="strm-pe">${atual.datas.map(([n, s]) => `${n} em ${s}`).join(" · ")}</p>
    ${k !== "yt" && (d.spotify.fontes || {})[g] ? fonteDobra(`Reproduções do Spotify conforme o <a href="https://livecounts.nl/spotify-stream-counter/" target="_blank" rel="noopener">livecounts.nl</a>, um contador independente, em ${dia(d.spotify.datas[g])}. Não são números enviados pelo Spotify ao acervo.`) : ""}
    <p class="strm-sh"><button type="button" class="pill solid" data-strm-img>${ICON_SHARE} Compartilhar a imagem do dia</button></p>`;
  };
  pinta(abas[0][0]);
  el.onclick = async ev => {
    const b = ev.target.closest("[data-strm]"), im = ev.target.closest("[data-strm-img]"), per = ev.target.closest("[data-per]");
    if (per) { noDia = per.dataset.per === "1"; pinta("sp"); el.querySelector(`[data-per="${per.dataset.per}"]`).focus({ preventScroll: true }); return; }
    if (b) { pinta(b.dataset.strm); el.querySelector(`[data-strm="${b.dataset.strm}"]`).focus({ preventScroll: true }); return; }
    if (!im) return;
    const rot = im.innerHTML; im.disabled = true; im.textContent = "Montando a imagem…";
    const cid = SPde(year) ? "São Paulo" : "Rio de Janeiro", onde = !compIdx(year) ? cid : SPde(year) ? `${compDe(year).nome} · ${cid}` : compDe(year).nome;
    try { const blob = await desenhaStreaming({ ...atual, ano: d.ano, onde, fotos });
      janelaImagem(blob, `streaming-${year}-${atual.hoje}.png`, `Sambas de ${d.ano} mais ouvidos`, `Os sambas de ${d.ano} mais ouvidos: ${location.origin}${location.pathname}#/${year}`);
    } catch (er) { console.error(er); }
    im.disabled = false; im.innerHTML = rot;
  };
}
/* imagem do dia do ranking de streaming (1080×1920): título, cidade e o dia de hoje; depois a lista com o número completo e a barra de cada plataforma */
async function desenhaStreaming({ l, max, datas, ano, onde, fotos }) {
  const W = 1080, H = 1920, M = 84, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
  const SER = '"J reto", Fraunces, Georgia, serif', SAN = "Inter, system-ui, sans-serif", TINTA = "#1b1914", CINZA = "#77716a", COR = { s: "#1db954", y: "#d32f2f" };
  await Promise.all(["700 74px Fraunces", "500 46px Fraunces", "600 30px Inter", "500 30px Inter"].map(z => document.fonts.load(z, "Aaç1").catch(() => {})));
  const carrega = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const [logo, ...escudos] = await Promise.all([carrega("icon.svg"), ...l.map(r => carrega(escudoP(r.e.slug, fotos)))]);
  const txt = (t, px, py, f, c, al = "left", mx) => { x.font = f; x.fillStyle = c; x.textAlign = al; x.fillText(t, px, py, mx); return x.measureText(t).width; };
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  /* topo */
  txt("Os sambas mais ouvidos", M, 190, `700 74px ${SER}`, TINTA, "left", W - 2 * M);
  txt(`${onde} ${ano}`, M, 258, `500 36px ${SAN}`, CINZA); txt(new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }), W - M, 258, `500 36px ${SAN}`, CINZA, "right");
  /* lista */
  const y0 = 330, y1 = H - 250, n = l.length, p = Math.min(126, (y1 - y0) / n), top = y0 + Math.min(40, ((y1 - y0) - p * n) / 2), e = Math.min(76, p * .7), z = Math.min(36, p * .36), tx = M + 156, larg = W - M - tx;
  l.forEach((r, i) => { const cy = top + p * i + p / 2, by = cy + p * .15, ty = by - p * .14, im = escudos[i];
    txt(String(i + 1), M + 36, cy + z * .36, `600 ${z}px ${SAN}`, CINZA, "right");
    if (im) { const k = Math.min(e / im.width, e / im.height); x.drawImage(im, M + 96 - im.width * k / 2, cy - im.height * k / 2, im.width * k, im.height * k); }
    const w = txt(r.t.toLocaleString("pt-BR"), W - M, ty, `600 ${z}px ${SAN}`, TINTA, "right"); txt(curto(r.e), tx, ty, `600 ${z}px ${SAN}`, TINTA, "left", larg - w - 24);
    let bx = tx; const h = Math.max(9, p * .13), ps = [["s", r.s], ["y", r.y]].filter(q => q[1]);
    ps.forEach(([c, v], j) => { const fim = j === ps.length - 1, w = Math.max(3, v / max * larg - (fim ? 0 : 3)); x.fillStyle = COR[c]; x.beginPath(); x.roundRect(bx, by, Math.min(w, W - M - bx), h, fim ? [0, 4, 4, 0] : 0); x.fill(); bx += w + 3; }); });
  /* o que é cada cor, com o dia em que a plataforma foi lida */
  let lx = M; datas.forEach(([nome, s]) => { x.fillStyle = COR[nome === "Spotify" ? "s" : "y"]; x.beginPath(); x.roundRect(lx, H - 212, 22, 22, 6); x.fill(); lx += 34 + txt(`${nome} em ${s}`, lx + 34, H - 191, `500 28px ${SAN}`, CINZA) + 44; });
  /* rodapé */
  x.fillStyle = "#e6e2da"; x.fillRect(M, H - 150, W - 2 * M, 2);
  if (logo) { x.save(); x.beginPath(); x.roundRect(M, H - 118, 56, 56, 12); x.clip(); x.drawImage(logo, M, H - 118, 56, 56); x.restore(); }
  const wA = txt("Acervo ", M + 74, H - 77, `700 38px ${SER}`, TINTA); txt("Carnaval", M + 74 + wA, H - 77, `500 38px ${SER}`, TINTA);
  txt("acervo-carnaval.pages.dev", W - M, H - 79, `500 28px ${SAN}`, CINZA, "right");
  return new Promise(ok => cv.toBlob(ok, "image/png"));
}

/* ---------- bolão 2027: palpite de classificação (só para carnavais que ainda não aconteceram) ---------- */
const PALP = {
  rj: { ano: "2027", top: 6, cai: 1, nome: "Rio de Janeiro", sigla: "RJ", topNome: "G6" },
  sp: { ano: "sp-2027", top: 5, cai: 2, nome: "São Paulo", sigla: "SP", topNome: "G5" },
};
/* nomes como a torcida chama; o nome oficial fica no title */
const CURTO = { "mocidade": "Mocidade", "mangueira": "Mangueira", "grande-rio": "Grande Rio", "imperatriz-leopoldinense": "Imperatriz", "beija-flor": "Beija-Flor",
  "salgueiro": "Salgueiro", "vila-isabel": "Vila Isabel", "viradouro": "Viradouro", "paraiso-do-tuiuti": "Paraíso do Tuiuti",
  "estrela-do-terceiro-milenio": "Estrela do 3º Milênio", "imperio-de-casa-verde": "Império de Casa Verde",
  "uniao-da-ilha": "União da Ilha", "academicos-de-vigario-geral": "Vigário Geral" };
const curto = e => CURTO[e.slug] || e.nome;
/* escudos recortados sem fundo (os originais destas vêm sobre fundo branco ou colorido) */
const SEMFUNDO = new Set(["uniao-de-marica", "beija-flor", "paraiso-do-tuiuti", "vila-isabel", "mocidade", "unidos-da-tijuca", "salgueiro",
  "imperatriz-leopoldinense", "portela", "viradouro", "grande-rio", "mangueira", "gavioes-da-fiel"]);
const escudoP = (slug, fotos) => SEMFUNDO.has(slug) ? `fotos/palpite/${slug}.webp` : (fotos[slug] || {}).escudo || "";
const PKEY = "aa.palpite2027";
const pLoad = () => { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { return {}; } };
const pSave = p => { localStorage.setItem(PKEY, JSON.stringify(p)); guardaFirme(); };
const ordinal = i => `${i + 1}º`;
/* código curto do palpite para o link: posição de cada escola na lista alfabética de slugs, em base 36 */
const pCodigo = (st, slugs) => st.top.map(s => slugs.indexOf(s).toString(36)).join("") + "-" + st.cai.map(s => slugs.indexOf(s).toString(36)).join("");
const pDecod = (cod, slugs, cfg) => { const [a = "", b = ""] = String(cod).split("-"); const m = c => slugs[parseInt(c, 36)] || null;
  const st = { top: [...a].slice(0, cfg.top).map(m), cai: [...b].slice(0, cfg.cai).map(m) };
  return st.top.length === cfg.top && st.cai.length === cfg.cai && st.top.concat(st.cai).every(Boolean) && new Set(st.top.concat(st.cai)).size === cfg.top + cfg.cai ? st : null; };
const pUrl = (cid, cod) => `${location.origin}${location.pathname}#/palpite/${cid}/ver/${cod}`;

/* placar do palpite depois da apuração: 5 por posição exata no G6/G5, 2 por escola certa fora da posição, +5 pela campeã, 5 por rebaixada certa */
function placarPalpite(st, cl, cfg, porSlug) {
  const pos = Object.fromEntries(Object.entries(cl).filter(([k, v]) => !k.startsWith("_") && v && v.pos).map(([k, v]) => [k, +v.pos]));
  const ordem = Object.keys(pos).sort((a, b) => pos[a] - pos[b]);
  const flag = ordem.filter(s => cl[s].rebaixada);
  const caiu = new Set(flag.length ? flag : ordem.slice(-cfg.cai));
  let pts = 0;
  const linhas = st.top.map((s, i) => {
    const real = pos[s], exato = real === i + 1, dentro = real && real <= cfg.top;
    const p = (exato ? 5 : dentro ? 2 : 0) + (i === 0 && exato ? 5 : 0); pts += p;
    return { s, rot: ordinal(i), real, p, tipo: exato ? "ok" : dentro ? "quase" : "erro" };
  });
  st.cai.forEach(s => { const ok = caiu.has(s), p = ok ? 5 : 0; pts += p; linhas.push({ s, rot: "↓", real: pos[s], p, tipo: ok ? "ok" : "erro", cai: true }); });
  const max = cfg.top * 5 + 5 + cfg.cai * 5;
  /* nota de 0 a 100: o aproveitamento do palpite */
  const f = 100 / max, n100 = Math.round(pts * f), num = v => (Math.round(v * f * 10) / 10).toLocaleString("pt-BR");
  const nota = n100 >= 75 ? "Craque da apuração!" : n100 >= 50 ? "Mandou bem." : n100 >= 25 ? "Acertou uma parte." : "Fica para o ano que vem.";
  return `<section class="caixa palp-placar"><div class="pp-topo"><div class="pp-n" style="--v:${n100}"><b>${n100}</b><span>de 100</span></div>
    <div><h3>${nota}</h3><p class="small-lead"><b>${n100}% de aproveitamento</b> no palpite, comparado com o resultado oficial da apuração.</p></div></div>
    <ol class="pp-l">${linhas.map((l, i) => { const e = porSlug[l.s]; return `<li class="${l.tipo}" style="--i:${i}"><span class="pp-r">${l.rot}</span><span class="pp-e">${esc(e ? curto(e) : l.s)}</span><span class="pp-real">${l.real ? `ficou em ${l.real}º` : "—"}</span><b>${l.p ? `+${num(l.p)}` : "0"}</b></li>`; }).join("")}</ol>
    <p class="tj-leg">Nota de 0 a 100: ${num(5)} por posição exata no ${cfg.topNome}, ${num(2)} por escola certa no ${cfg.topNome} fora da posição, mais ${num(5)} se acertar a campeã, e ${num(5)} por rebaixada certa.</p></section>`;
}
async function renderPalpite(cid, cod) {
  if (!PALP[cid]) cid = "rj";
  const cfg = PALP[cid];
  const [idx, imgs, cl] = await Promise.all([getJSON(`data/${cfg.ano}/index.json`), getJSON("data/imagens.json"), getJSON(`data/${cfg.ano}/classificacao.json`).catch(() => null)]);
  const fotos = imgs[cfg.ano] || {}, saiu = temResultado(cl);
  const escolas = idx.noites.flatMap(n => n.escolas);
  const porSlug = Object.fromEntries(escolas.map(e => [e.slug, e]));
  const slugs = escolas.map(e => e.slug).sort();
  document.title = `Bolão 2027 · ${cfg.nome} · Acervo Carnaval`;
  clearSchoolColors();
  const visto = cod ? pDecod(cod, slugs, cfg) : null;
  const tabs = `<nav class="palp-tabs" aria-label="Estado">${Object.entries(PALP).map(([k, c]) => `<a href="#/palpite/${k}" class="${k === cid ? "on" : ""}">${c.nome}</a>`).join("")}</nav>`;
  const slotHTML = (g, i, s, ro) => {
    const e = s && porSlug[s], c = e ? coresDe(e.slug, e.cores) : null, camp = g === "top" && i === 0;
    const rot = g === "cai" ? "↓" : ordinal(i);
    const vazio = camp ? "Quem leva o título?" : g === "cai" ? "Quem cai?" : "Toque numa escola";
    return `<li><${ro ? "div" : "button"} class="palp-slot ${g === "cai" ? "cai" : ""} ${camp ? "campea" : ""} ${e ? "cheio" : ""}" data-g="${g}" data-i="${i}"${c ? ` style="--sc1:${c[0]}"` : ""}${ro ? "" : ` type="button" aria-label="${camp ? "Campeã" : g === "cai" ? "Rebaixada" : `${i + 1}º lugar`}${e ? `: ${esc(curto(e))} (toque para tirar)` : ""}"`}>
      <span class="ps-n">${rot}</span>
      ${e ? `<img src="${esc(escudoP(e.slug, fotos))}" alt=""><span class="ps-nome" title="${esc(e.nome)}">${camp ? `<span class="ps-k">★ Campeã</span>` : ""}${esc(curto(e))}</span>${ro ? "" : `<span class="ps-x" aria-hidden="true">×</span>`}`
        : `<span class="ps-vazio">${camp ? `<span class="ps-k">★ Campeã</span>` : ""}${vazio}</span>`}
    </${ro ? "div" : "button"}></li>`;
  };
  const quadro = (st, ro) => `
    <h2 class="bloco-tit">${cfg.topNome} <small>em ordem</small></h2>
    <ol class="palp-slots">${st.top.map((s, i) => slotHTML("top", i, s, ro)).join("")}</ol>
    <h2 class="bloco-tit palp-cai-tit">${cfg.cai > 1 ? "Rebaixadas" : "Rebaixada"}</h2>
    <ol class="palp-slots">${st.cai.map((s, i) => slotHTML("cai", i, s, ro)).join("")}</ol>`;

  if (cod) {  /* palpite recebido por link */
    app.innerHTML = `
    <section class="year-head palp-head">
      <div class="crumbs"><a href="#/">Acervo</a> › <a href="#/${cfg.ano}">${cfg.nome} 2027</a> › Bolão</div>
      <h1>Palpite 2027</h1>
      <p class="lead">${visto ? `Alguém apostou assim no Grupo Especial ${cid === "rj" ? "do Rio" : "de São Paulo"}. ${saiu ? "Veja quanto esse palpite fez:" : "Concorda?"}` : "Este link de palpite não é válido."}</p>
    </section>
    ${visto && saiu ? placarPalpite(visto, cl, cfg, porSlug) : ""}
    ${visto ? `<section class="palp palp-ro"><div class="palp-board">${quadro(visto, true)}</div></section>` : ""}
    <p class="palp-acoes"><a class="pill solid palp-go" href="#/palpite/${cid}">Fazer o meu palpite</a></p>`;
    window.scrollTo(0, 0); return;
  }

  /* palpites fecham quando começa o primeiro desfile do Grupo Especial da cidade */
  const fecha = Math.min(...idx.noites.map(dataNoite).filter(t => t != null)), dF = isFinite(fecha) ? diasAte(fecha) : 1;
  const dataF = isFinite(fecha) ? `${new Date(fecha).getUTCDate()}/${new Date(fecha).getUTCMonth() + 1}` : "";
  const todos = pLoad();
  if (dF <= 0) {
    const meu = todos[cid] && todos[cid].top && pDecod(pCodigo(todos[cid], slugs), slugs, cfg);
    app.innerHTML = `
    <section class="year-head palp-head">
      <div class="crumbs"><a href="#/">Acervo</a> › <a href="#/${cfg.ano}">${cfg.nome} 2027</a> › Bolão</div>
      <h1>Bolão 2027</h1>
      <p class="lead">Os palpites fecharam no primeiro desfile (${dataF}). ${saiu ? (meu ? "Veja quanto o seu palpite fez:" : "A apuração já saiu.") : meu ? "Este foi o seu:" : "Agora é torcer e esperar a apuração."}</p>
      ${tabs}
    </section>
    ${meu && saiu ? placarPalpite(meu, cl, cfg, porSlug) : ""}
    ${meu ? `<section class="palp palp-ro"><div class="palp-board">${quadro(meu, true)}</div></section>` : ""}`;
    window.scrollTo(0, 0); return;
  }
  const st = todos[cid] && todos[cid].top ? todos[cid] : { top: Array(cfg.top).fill(null), cai: Array(cfg.cai).fill(null) };
  st.top = st.top.slice(0, cfg.top).map(s => porSlug[s] ? s : null); st.cai = st.cai.slice(0, cfg.cai).map(s => porSlug[s] ? s : null);
  while (st.top.length < cfg.top) st.top.push(null); while (st.cai.length < cfg.cai) st.cai.push(null);
  let foco = null, ultimo = null;
  const proxVazio = () => { const i = st.top.indexOf(null); if (i >= 0) return { g: "top", i }; const j = st.cai.indexOf(null); return j >= 0 ? { g: "cai", i: j } : null; };
  const onde = s => { let i = st.top.indexOf(s); if (i >= 0) return { g: "top", i }; i = st.cai.indexOf(s); return i >= 0 ? { g: "cai", i } : null; };
  const completo = () => !st.top.includes(null) && !st.cai.includes(null);

  app.innerHTML = `
  <section class="year-head palp-head">
    <div class="crumbs"><a href="#/">Acervo</a> › <a href="#/${cfg.ano}">${cfg.nome} 2027</a> › Bolão</div>
    <h1>Bolão 2027</h1>
    <p class="lead">Monte o ${cfg.topNome} ${cid === "rj" ? "do Rio" : "de São Paulo"} na ordem e aposte ${cfg.cai > 1 ? `nas ${cfg.cai} escolas que vão cair` : "na escola que vai cair"}. Depois é só compartilhar.</p>
    ${tabs}
    ${dataF ? `<p class="palp-faltam"><i></i><span>Faltam <b>${nDias(dF)}</b> · palpites fecham no 1º desfile (${dataF})</span></p>` : ""}
  </section>
  <section class="palp">
    <div class="palp-board" id="palpBoard"></div>
    <div class="palp-pool">
      <h2 class="bloco-tit">Escolas <small>${escolas.length}</small></h2>
      <p class="muted small palp-dica">Toque numa escola para pô-la na posição destacada. Toque de novo para tirar.</p>
      <p class="palp-prox" id="palpProx" aria-live="polite"></p>
      <ul id="palpPool"></ul>
    </div>
  </section>
  <dialog id="palpDlg" class="dlg palp-dlg"><form method="dialog">
    <h3>Seu palpite</h3>
    <div class="palp-prev"><img alt="Imagem do seu palpite"></div>
    <div class="palp-redes"></div>
    <menu><button value="ok" class="pill">Fechar</button></menu>
  </form></dialog>`;

  const pinta = () => {
    const f = foco || proxVazio();
    $("#palpBoard").innerHTML = quadro(st, false) + `
      <div class="palp-acoes">
        <button type="button" class="pill solid palp-share" id="palpShare" ${completo() ? "" : "disabled"}>${ICON_SHARE} Compartilhar</button>
        <button type="button" class="pill" id="palpLimpar" ${st.top.concat(st.cai).some(Boolean) ? "" : "disabled"}>Limpar</button>
        <span class="palp-prog muted small">${completo() ? "Palpite completo!" : `${st.top.concat(st.cai).filter(Boolean).length} de ${cfg.top + cfg.cai}`}</span>
      </div>`;
    if (f) { const el = $(`.palp-slot[data-g="${f.g}"][data-i="${f.i}"]`); if (el) el.classList.add("foco"); }
    $("#palpProx").innerHTML = f ? `Escolhendo: <strong>${f.g === "cai" ? (cfg.cai > 1 ? "rebaixada" : "a rebaixada") : f.i === 0 ? "a campeã" : `o ${f.i + 1}º lugar`}</strong>` : `<strong>Tudo escolhido.</strong> <a href="#palpBoard" class="palp-ir">Compartilhar ↑</a>`;
    if (ultimo) { const el = $(`.palp-slot[data-g="${ultimo.g}"][data-i="${ultimo.i}"]`); if (el) el.classList.add("pop"); ultimo = null; }
    $("#palpPool").innerHTML = escolas.map(e => { const o = onde(e.slug);
      return `<li><button type="button" class="palp-esc ${o ? "usada" : ""} ${o && o.g === "cai" ? "caiu" : ""}" data-s="${e.slug}" title="${esc(e.nome)}" aria-pressed="${o ? "true" : "false"}">
        <img src="${esc(escudoP(e.slug, fotos))}" alt="" loading="lazy"><span>${esc(curto(e))}</span>${o ? `<b>${o.g === "cai" ? "↓" : ordinal(o.i)}</b>` : ""}</button></li>`; }).join("");
    todos[cid] = st; pSave(todos);
  };
  pinta();

  app.onclick = async ev => {
    const slot = ev.target.closest(".palp-slot"), escB = ev.target.closest(".palp-esc");
    if (slot && slot.tagName === "BUTTON") {
      const g = slot.dataset.g, i = +slot.dataset.i;
      if (st[g][i]) st[g][i] = null;
      foco = { g, i }; pinta(); return;
    }
    if (escB) {
      const s = escB.dataset.s, o = onde(s);
      if (o) { st[o.g][o.i] = null; foco = o; pinta(); return; }
      const f = (foco && !st[foco.g][foco.i]) ? foco : proxVazio();
      if (!f) { const p = $(".palp-prog"); if (p) { p.textContent = "Tire uma escola para trocar."; } return; }
      st[f.g][f.i] = s; ultimo = f; foco = null; pinta();
      if (completo()) { const b = $("#palpShare"); b.classList.add("pulsa"); }
      return;
    }
    if (ev.target.closest("#palpLimpar")) { st.top.fill(null); st.cai.fill(null); foco = null; pinta(); return; }
    if (ev.target.closest("#palpShare")) abreShare();
  };

  async function abreShare() {
    const dlg = $("#palpDlg"), img = $(".palp-prev img", dlg), redes = $(".palp-redes", dlg);
    redes.innerHTML = `<p class="muted small">Gerando a imagem…</p>`; img.removeAttribute("src"); dlg.showModal();
    const codigo = pCodigo(st, slugs), url = pUrl(cid, codigo);
    const camp = porSlug[st.top[0]];
    const texto = `Meu palpite pro Carnaval 2027 (${cfg.sigla}): ${curto(camp)} campeã! ${cfg.topNome}: ${st.top.map((s, i) => `${i + 1}º ${curto(porSlug[s])}`).join(", ")}. ${cfg.cai > 1 ? "Caem" : "Cai"}: ${st.cai.map(s => curto(porSlug[s])).join(" e ")}. Faça o seu:`;
    let blob;
    try { blob = await desenhaPalpite(cfg, st, porSlug, fotos); } catch (err) { console.error(err); }
    const nomeArq = `palpite-2027-${cid}.png`;
    const file = blob ? new File([blob], nomeArq, { type: "image/png" }) : null;
    if (blob) img.src = URL.createObjectURL(blob);
    const enc = encodeURIComponent;
    const podeArq = podeEnviar(file);
    redes.innerHTML = `
      ${blob ? `<button type="button" class="pill solid" data-a="baixar">${ICO_BAIXA} Baixar</button>` : ""}
      ${podeArq ? `<button type="button" class="pill" data-a="nativo">${ICON_SHARE} Compartilhar</button>` : ""}
      <a class="pill" target="_blank" rel="noopener" href="https://wa.me/?text=${enc(texto + " " + url)}">WhatsApp</a>
      <a class="pill" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${enc(texto)}&url=${enc(url)}">X</a>
      <a class="pill" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}">Facebook</a>
      <a class="pill" target="_blank" rel="noopener" href="https://t.me/share/url?url=${enc(url)}&text=${enc(texto)}">Telegram</a>
      <button type="button" class="pill" data-a="copiar">Copiar link</button>
      <p class="muted small palp-nota">${podeArq ? "No Instagram, use “Compartilhar” e escolha Stories." : "Para o Instagram, baixe a imagem e publique nos Stories."}</p>`;
    redes.onclick = async e => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "baixar") baixaImagem(file, a);
      if (a.dataset.a === "nativo") { try { await navigator.share({ files: [file], title: "Meu palpite 2027", text: `${texto} ${url}` }); } catch (er) { /* cancelado */ } }
      if (a.dataset.a === "copiar") { try { await navigator.clipboard.writeText(url); a.textContent = "Link copiado"; } catch (er) { prompt("Copie o link:", url); } }
    };
  }
  window.scrollTo(0, 0);
}
const ICON_SHARE = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`;
const ICO_BAIXA = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/></svg>`;

/* imagem 1080×1920 (formato Stories), no visual do site: fundo creme, serpentinas, escudos sem moldura */
async function desenhaPalpite(cfg, st, porSlug, fotos) {
  const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  const SER = '"J reto", Fraunces, Georgia, serif' /* mesmo J reto do site */, SAN = "Inter, system-ui, sans-serif";
  await Promise.all(["800 80px Fraunces", '800 80px "J reto"', '700 60px "J reto"', "700 60px Fraunces", "500 40px Fraunces", "600 40px Inter", "700 30px Inter", "500 30px Inter"].map(f => document.fonts.load(f, "J Aa").catch(() => {}))  /* o texto "J" faz baixar a fonte do J reto (unicode-range só cobre o J) */);
  const carrega = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const lista = st.top.concat(st.cai);
  const [logo, ...esc_] = await Promise.all([carrega("icon.svg"), ...lista.map(s => carrega(escudoP(s, fotos)))]);
  const img = Object.fromEntries(lista.map((s, i) => [s, esc_[i]]));
  const INK = "#16140f", MUT = "#6f6a60", LINE = "#e4dfd4", BG = "#f7f5f0";
  x.fillStyle = BG; x.fillRect(0, 0, W, H);
  /* serpentinas no topo e no rodapé */
  const serp = (y0, inv) => { const c = [["#d6a419", 0], ["#d6457a", 18], ["#2457c5", -16], ["#0e8a4f", 34]];
    x.lineWidth = 7; x.lineCap = "round";
    c.forEach(([cor, d], k) => { x.strokeStyle = cor; x.beginPath(); const y = y0 + d * (inv ? -1 : 1);
      x.moveTo(-20, y); for (let px = -20; px <= W + 20; px += 10) x.lineTo(px, y + 22 * Math.sin(px / 150 + k * 1.3) + 9 * Math.sin(px / 70 + k)); x.stroke(); }); };
  serp(70, false); serp(H - 70, true);
  const contem = (im, cx, cy, box) => { if (!im) return; const r = Math.min(box / im.width, box / im.height); const w = im.width * r, h = im.height * r; x.drawImage(im, cx - w / 2, cy - h / 2, w, h); };
  const cabe = (t, peso, fam, tam, max, min = 20) => { let s = tam; do { x.font = `${peso} ${s}px ${fam}`; if (x.measureText(t).width <= max) break; s -= 2; } while (s > min); return s; };
  const espaco = (v) => { try { x.letterSpacing = v; } catch (e) {} };
  /* marca */
  if (logo) x.drawImage(logo, 90, 160, 92, 92);
  x.textBaseline = "alphabetic"; x.fillStyle = INK; x.font = `700 50px ${SER}`; x.fillText("Acervo", 204, 222);
  const wA = x.measureText("Acervo ").width; x.fillStyle = MUT; x.font = `500 50px ${SER}`; x.fillText("Carnaval", 204 + wA, 222);
  /* título */
  espaco("4px"); x.fillStyle = MUT; x.font = `700 28px ${SAN}`; x.fillText("MEU PALPITE · CARNAVAL 2027", 90, 350); espaco("0px");
  x.fillStyle = INK; cabe(cfg.nome, 800, SER, 96, W - 180); x.fillText(cfg.nome, 90, 450);
  x.fillStyle = MUT; x.font = `500 34px ${SAN}`; x.fillText("Grupo Especial", 90, 505);
  /* campeã */
  const c0 = porSlug[st.top[0]], cor0 = coresDe(c0.slug, c0.cores);
  const cy = 560, ch = 330;
  x.fillStyle = "#ffffff"; x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.roundRect(90, cy, W - 180, ch, 28); x.fill(); x.stroke();
  x.save(); x.beginPath(); x.roundRect(90, cy, W - 180, ch, 28); x.clip();
  cor0.forEach((c, k) => { x.fillStyle = c; x.fillRect(90 + k * 12, cy, 12, ch); }); x.restore();
  contem(img[c0.slug], 90 + 40 + cor0.length * 12 + 110, cy + ch / 2, 230);
  const tx = 90 + cor0.length * 12 + 300, tw = W - 90 - 40 - tx;
  espaco("3px"); x.fillStyle = "#b0841a"; x.font = `700 28px ${SAN}`; x.fillText("★ CAMPEÃ", tx, cy + 110); espaco("0px");
  x.fillStyle = INK;
  const nome0 = curto(c0), pal = nome0.split(" ");
  let s0 = cabe(nome0, 800, SER, 74, tw, 52), linhas = [nome0];
  if (x.measureText(nome0).width > tw && pal.length > 1) { const m = Math.ceil(pal.length / 2); linhas = [pal.slice(0, m).join(" "), pal.slice(m).join(" ")]; s0 = Math.min(cabe(linhas[0], 800, SER, 70, tw, 40), cabe(linhas[1], 800, SER, 70, tw, 40)); }
  x.font = `800 ${s0}px ${SER}`; linhas.forEach((l, k) => x.fillText(l, tx, cy + 190 + k * (s0 * 1.08)));
  /* demais colocações */
  let y = cy + ch + 40; const rh = 118;
  st.top.slice(1).forEach((s, k) => {
    const e = porSlug[s];
    x.fillStyle = MUT; x.font = `700 52px ${SER}`; x.fillText(`${k + 2}º`, 100, y + rh / 2 + 18);
    contem(img[s], 270, y + rh / 2, rh - 26);
    x.fillStyle = INK; cabe(curto(e), 600, SAN, 46, W - 90 - 350); x.fillText(curto(e), 350, y + rh / 2 + 16);
    x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.moveTo(100, y + rh); x.lineTo(W - 90, y + rh); x.stroke();
    y += rh;
  });
  /* rebaixadas */
  y += 44;
  espaco("3px"); x.fillStyle = "#c8102e"; x.font = `700 28px ${SAN}`; x.fillText(cfg.cai > 1 ? "↓ VÃO CAIR" : "↓ VAI CAIR", 100, y + 10); espaco("0px");
  y += 30;
  st.cai.forEach(s => { const e = porSlug[s];
    x.globalAlpha = .9; contem(img[s], 150, y + 50, 84); x.globalAlpha = 1;
    x.fillStyle = INK; cabe(curto(e), 600, SAN, 42, W - 90 - 230); x.fillText(curto(e), 220, y + 65); y += 98; });
  /* rodapé */
  x.fillStyle = MUT; x.font = `500 28px ${SAN}`; x.textAlign = "center";
  x.fillText("Faça o seu palpite no", W / 2, H - 170);
  x.fillStyle = INK; x.font = `700 34px ${SER}`; x.fillText("Acervo Carnaval", W / 2, H - 124);
  x.textAlign = "left";
  return new Promise(ok => cv.toBlob(ok, "image/png"));
}

/* ---------- classificação sem mapa de notas (anos antigos) ---------- */
function classifSimplesHTML(cl, idx, fotos) {
  const escolas = Object.fromEntries(idx.noites.flatMap(n => n.escolas).map(e => [e.slug, e]));
  const lista = Object.entries(cl).filter(([s]) => !s.startsWith("_")).sort((a, b) => a[1].pos - b[1].pos);
  if (!lista.length) return "";
  return `
  <section class="bloco resultado">
    <h2 class="bloco-tit">Classificação final</h2>
    <ol class="ranking">
    ${lista.map(([s, c]) => { const info = escolas[s] || { nome: c.nome || s }, esc1 = (fotos[s] || {}).escudo;
      return `<li><a class="r-row" href="#/escola/${s}" data-bump="${s}" style="--sc1:${corBarra(s, info.cores)}">
      <span class="r-pos">${c.pos}º</span>
      ${esc1 ? `<img class="t-escudo" src="${esc(esc1)}" alt="" loading="lazy">` : `<span class="t-escudo"></span>`}
      <span class="r-nome"><strong>${esc(info.nome)}</strong><span>${c.pontos ? `${esc(c.pontos)} pontos` : ""}${c.obs ? `${c.pontos ? " · " : ""}${esc(c.obs)}` : ""}${c.desempate ? ` · desempate em ${esc(c.desempate)}` : ""}</span></span>
      ${c.pos === 1 ? `<span class="r-marca champ" title="Campeã">${ICO_TROFEU}<span class="sr">Campeã</span></span>` : `<span class="r-marca"></span>`}
    </a></li>`; }).join("")}
    </ol>
    ${cl._fonte ? `<details class="fonte-d"><summary>Fonte</summary><p class="source">${esc(cl._fonte)}</p></details>` : ""}
  </section>`;
}

/* ---------- resultado: classificação e apuração ---------- */
const ICO_TROFEU = `<svg class="ic-res" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.6M16 6h2.5a2.5 2.5 0 0 1-2.6 3.6"/><path d="M12 13v3.5M9 20h6M10 16.5h4l.5 3.5h-5z"/></svg>`;
const ICO_DESCE = `<svg class="ic-res" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6.5 13.5 12 19l5.5-5.5"/></svg>`;
const ICO_REPLAY = `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>`;
const NOME_CURTO = { "academicos-de-niteroi": "Niterói", "imperatriz-leopoldinense": "Imperatriz", "portela": "Portela", "mangueira": "Mangueira", "mocidade": "Mocidade", "beija-flor": "Beija-Flor", "viradouro": "Viradouro", "unidos-da-tijuca": "Tijuca", "paraiso-do-tuiuti": "Tuiuti", "vila-isabel": "Vila Isabel", "grande-rio": "Grande Rio", "salgueiro": "Salgueiro" };
const fmtPts = (v) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const corLinha = (slug, cores) => { const c = coresDe(slug, cores); return lum(c[0]) > .45 ? (c.find(x => lum(x) < .45) || "#16140f") : c[0]; };

/* posição de cada escola depois de cada quesito lido (desempate pela ordem oficial, entre os quesitos já lidos) */
function etapasApuracao(ap, ordemDesfile) {
  const slugs = Object.keys(ap.escolas), dec = (x) => Math.round(x * 100);
  let prev = slugs.slice().sort((a, b) => ordemDesfile[a] - ordemDesfile[b]);
  return ap.quesitos.map((_, k) => {
    const pts = Object.fromEntries(slugs.map(s => [s, ap.escolas[s].totais.slice(0, k + 1).reduce((a, b) => a + dec(b), 0)]));
    const lidos = ap.desempate.filter(i => i <= k);
    const fim = k === ap.quesitos.length - 1;  /* no último quesito, a ordem entre empatadas é a do resultado oficial */
    const ord = slugs.slice().sort((a, b) => (pts[b] - pts[a])
      || (fim ? ap.escolas[a].posicao - ap.escolas[b].posicao : 0)
      || lidos.reduce((r, i) => r || dec(ap.escolas[b].totais[i]) - dec(ap.escolas[a].totais[i]), 0)
      || prev.indexOf(a) - prev.indexOf(b));
    prev = ord;
    return { ord, pts: Object.fromEntries(slugs.map(s => [s, pts[s] / 100])), pos: Object.fromEntries(ord.map((s, i) => [s, i + 1])) };
  });
}

const larguraUtil = () => { const cs = getComputedStyle(app); return (app.clientWidth || 360) - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0); };
function resultadoHTML(ap0, idx, fotos) {
  /* anos antigos: colunas de bônus/penalidades (ap.extras) e ajuste ao resultado oficial entram no gráfico como uma última etapa */
  const temAjuste = Object.values(ap0.escolas).some(e => e.ajuste), soPen = !ap0.extras && !temAjuste,
    temX = !soPen || Object.values(ap0.escolas).some(e => Math.abs(e.total - e.totais.reduce((a, b) => a + b, 0)) > .005);
  const ap = !temX ? ap0 : { ...ap0, quesitos: [...ap0.quesitos, soPen ? "Penalidades" : "Bônus, penalidades e ajustes"], curtos: [...ap0.curtos, soPen ? "Penalidades" : "Bônus/pen."],
    escolas: Object.fromEntries(Object.entries(ap0.escolas).map(([s, e]) => [s, { ...e, totais: [...e.totais, Math.round((e.total - e.totais.reduce((a, b) => a + b, 0)) * 100) / 100] }])) };
  const escolas = Object.fromEntries(idx.noites.flatMap(n => n.escolas).map(e => [e.slug, e]));
  Object.keys(ap.escolas).forEach(s => { if (!escolas[s]) escolas[s] = { slug: s, nome: (ap.nomes || {})[s] || s }; });
  const ordemDesfile = {}; idx.noites.forEach((n, ni) => n.escolas.forEach((e, k) => { ordemDesfile[e.slug] = ni * 100 + (e.ordem || k + 1); }));
  Object.keys(ap.escolas).forEach((s, k) => { if (ordemDesfile[s] == null) ordemDesfile[s] = 900 + k; });
  const curto = (s) => NOME_CURTO[s] || (escolas[s] || {}).nome || s;
  const final = Object.keys(ap.escolas).sort((a, b) => ap.escolas[a].posicao - ap.escolas[b].posicao);
  const rebaixadas = ap.rebaixadas || [final[final.length - 1]];
  const et = etapasApuracao(ap, ordemDesfile);
  const nomeQ = (i) => ap.quesitos[i];
  /* desempates da classificação final */
  const desempate = (s) => {
    const dt = (ap.desempateTexto || {})[s]; if (dt) return ` · desempate em ${esc(dt)}`;
    const e = ap.escolas[s], i = final.indexOf(s), viz = final[i + 1];
    if (!viz || ap.escolas[viz].total !== e.total) return "";
    const q = ap.desempate.find(k => e.totais[k] !== ap.escolas[viz].totais[k]);
    return q != null ? ` · desempate em ${nomeQ(q)}` : "";
  };
  const linhas = final.map((s, i) => {
    const e = ap.escolas[s], esc1 = (fotos[s] || {}).escudo, info = escolas[s] || { nome: s };
    const marca = (i === 0 || (ap.campeas || []).includes(s)) ? `<span class="r-marca champ" title="Campeã">${ICO_TROFEU}<span class="sr">Campeã</span></span>`
      : rebaixadas.includes(s) ? `<span class="r-marca down" title="Rebaixada">${ICO_DESCE}<span class="sr">Rebaixada</span></span>` : `<span class="r-marca"></span>`;
    return `<li><a class="r-row" href="#/escola/${s}" data-bump="${s}" style="--sc1:${corBarra(s, info.cores)}">
      <span class="r-pos">${e.posicao}º</span>
      ${esc1 ? `<img class="t-escudo" src="${esc(esc1)}" alt="" loading="lazy">` : `<span class="t-escudo"></span>`}
      <span class="r-nome"><strong>${esc(info.nome)}</strong><span>${fmtPts(e.total)} pontos${(ap.campeas || []).includes(s) ? (ap.porDia ? " · campeã do dia" : " · campeã (título dividido)") : desempate(s)}${rebaixadas.includes(s) ? " · rebaixada" : ""}</span></span>
      ${marca}
    </a></li>`;
  }).join("");

  /* gráfico */
  const n = final.length, nq = ap.quesitos.length;
  /* desenhado na largura real da tela (1 unidade = 1 px), para o texto não encolher no celular */
  const W = Math.round(Math.min(760, Math.max(320, larguraUtil() - 8))), estreito = W < 520;
  const padL = estreito ? 34 : 46, padR = estreito ? 112 : 140, padT = 18, rowH = estreito ? 30 : 34, H = padT + (n - 1) * rowH + (estreito ? 84 : 72);
  const stepX = (W - padL - padR) / (nq - 1);
  const X = (k) => padL + k * stepX, Y = (p) => padT + (p - 1) * rowH;
  const lines = final.map(s => {
    const info = escolas[s] || {}, cor = corBarra(s, info.cores), esc1 = (fotos[s] || {}).escudo;
    const pts = et.map((e, k) => [X(k), Y(e.pos[s])]);
    const d = pts.map((p, k) => (k ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const dots = et.map((e, k) => `<circle cx="${X(k).toFixed(1)}" cy="${Y(e.pos[s])}" r="3.4"><title>${esc(info.nome)} · depois de ${esc(nomeQ(k))}: ${e.pos[s]}º, ${fmtPts(e.pts[s])} pts</title></circle>`).join("");
    const p0 = et[0].pos[s], pf = et[nq - 1].pos[s];
    const bola = (x, y, r, id) => esc1 ? `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><circle class="b-ring" cx="${x}" cy="${y}" r="${r + 1.5}"/><image href="${esc(esc1)}" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" clip-path="url(#${id})" preserveAspectRatio="xMidYMid meet"/>` : "";
    const rh = estreito ? 9 : 11, ys = et.map(e => Y(e.pos[s])).join(",");
    const cabeca = `<g class="b-head" transform="translate(${X(nq - 1)} ${Y(pf)})"><circle class="b-ring" r="${rh + 1.5}"/>${esc1 ? `<clipPath id="bh-${s}"><circle r="${rh}"/></clipPath><image href="${esc(esc1)}" x="${-rh}" y="${-rh}" width="${2 * rh}" height="${2 * rh}" clip-path="url(#bh-${s})" preserveAspectRatio="xMidYMid meet"/>` : ""}</g>`;
    return `<g class="b-esc" data-bump="${s}" data-ys="${ys}" style="--sc1:${cor}" tabindex="0">
      <g class="b-trilha" clip-path="url(#b-rev)"><path class="b-hit" d="${d}"/><path class="b-line" d="${d}"/>${dots}</g>
      ${bola(estreito ? 15 : 18, Y(p0), estreito ? 12 : 13, `bl-${s}`)}
      ${cabeca}
      <text class="b-nome" x="${X(nq - 1) + rh + 6}" y="${Y(pf) + 4}">${pf}º ${esc(curto(s))}</text>
    </g>`;
  }).join("");
  const eixo = ap.curtos.map((q, k) => `<text class="b-eixo" x="${X(k) + 4}" y="${Y(n) + 18}" transform="rotate(${estreito ? -55 : -35} ${X(k) + 4} ${Y(n) + 18})"><title>${esc(nomeQ(k))}</title>${esc(q)}</text>`).join("");
  const grade = ap.quesitos.map((_, k) => `<line class="b-grade" x1="${X(k)}" x2="${X(k)}" y1="${padT - 8}" y2="${Y(n) - rowH + 8}"/>`).join("");
  const resumo = Object.fromEntries(final.map(s => {
    const ps = et.map(e => e.pos[s]), best = Math.min(...ps), worst = Math.max(...ps);
    return [s, `<strong>${esc((escolas[s] || {}).nome || s)}</strong>: ${ps[0]}º depois de ${esc(nomeQ(0))}, terminou em ${ps[nq - 1]}º. Melhor posição: ${best}º (após ${esc(nomeQ(ps.indexOf(best)))}); pior: ${worst}º (após ${esc(nomeQ(ps.indexOf(worst)))}).`];
  }));
  window.__bumpResumo = resumo; window.__bumpQuesitos = ap.quesitos;

  /* todas as notas; conforme o regulamento do ano, a menor (ou a menor e a maior) nota de cada quesito é descartada */
  const regra = ap.regra || "descarte", nj = ap.jurados || 4;
  const ex0 = Object.values(ap0.escolas)[0], njq = ap0.quesitos.map((_, q) => Math.max(...Object.values(ap0.escolas).map(e => e.notas[q].length)));
  const nNotas = njq.reduce((a, b) => a + b, 0);
  const descarte = (ns, q) => {
    if (regra === "soma" || (ap.semDescarte || []).includes(q)) return [];
    const lo = ns.indexOf(Math.min(...ns));
    if (regra === "descarte2") { const hi = ns.findIndex((v, i) => i !== lo && v === Math.max(...ns)); return [lo, hi]; }
    return [lo];
  };
  const extenso = ["", "uma", "duas", "três", "quatro", "cinco"];
  const legenda = ap0.soTotais ? `Cada coluna traz a soma das notas do quesito; ${ap0.motivoTotais || "a fonte não publica a nota de cada julgador"}.` : regra === "soma" && nj === 1 ? "Neste ano cada quesito teve um único julgador, e as notas eram somadas sem descarte." : regra === "soma" ? `Neste ano ${nj === 2 ? "as duas" : `todas as ${extenso[nj]}`} notas de cada quesito eram somadas, sem descarte.`
    : regra === "descarte2" ? `<span class="desc-ex">9,8</span> notas descartadas: em cada quesito, a maior e a menor das ${extenso[nj]} notas saem e as outras três são somadas.`
    : `<span class="desc-ex">9,8</span> nota descartada: em cada quesito, a menor das ${extenso[nj]} notas sai e as outras são somadas. Quando há notas iguais, só uma delas é descartada.${ap0.semDescarte ? " Nos quesitos com três julgadores, todas as notas somam." : ""}`;
  const fmtNota = (v) => Number.isInteger(v) ? String(v) : v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  const tabela = `<div class="notas-wrap"><table class="notas">
    <thead><tr><th rowspan="2" class="n-esc">Escola</th>${ap0.quesitos.map((q, k) => `<th ${ap0.soTotais ? 'rowspan="2"' : `colspan="${njq[k] + 1}"`} class="n-q">${esc(q)}</th>`).join("")}${(ap0.extras || []).map(x => `<th rowspan="2" class="n-x">${esc(x)}</th>`).join("")}${temAjuste ? `<th rowspan="2" class="n-x">Ajuste</th>` : ""}<th rowspan="2" class="n-tot">Total</th></tr>
    <tr>${ap0.soTotais ? "" : ap0.quesitos.map((_, k) => Array.from({ length: njq[k] }, (_, j) => `<th>J${j + 1}</th>`).join("") + `<th class="n-sub">Soma</th>`).join("")}</tr></thead>
    <tbody>${final.map(s => { const e = ap0.escolas[s]; return `<tr><th class="n-esc">${e.posicao}º ${esc(curto(s))}</th>${e.notas.map((ns, q) => { const d = descarte(ns, q); return ap0.soTotais ? `<td>${fmtPts(e.totais[q])}</td>` : Array.from({ length: njq[q] }, (_, j) => j < ns.length ? `<td${d.includes(j) ? ' class="desc" title="Nota descartada"' : ""}>${fmtNota(ns[j])}</td>` : `<td>–</td>`).join("") + `<td class="n-sub">${fmtPts(e.totais[q])}</td>`; }).join("")}${(ap0.extras || []).map((_, k) => `<td class="n-x">${e.extras && e.extras[k] ? (e.extras[k] > 0 ? "+" : "−") + fmtNota(Math.abs(e.extras[k])) : "0"}</td>`).join("")}${temAjuste ? `<td class="n-x">${e.ajuste ? (e.ajuste > 0 ? "+" : "−") + fmtNota(Math.abs(e.ajuste)) : ""}</td>` : ""}<td class="n-tot"><strong>${fmtPts(e.total)}</strong>${e.penalidade ? `<small title="Penalidade">−${fmtPts(e.penalidade)}</small>` : ""}</td></tr>`; }).join("")}</tbody>
  </table></div>
  <p class="notas-leg">${legenda}${ap0.extras ? ` Nas colunas ${ap0.extras.map(x => `“${esc(x)}”`).join(", ")}, os pontos somados (+) ou descontados (−) pelo regulamento da época.` : ""} Arraste a tabela para o lado para ver todos os quesitos.</p>`;

  return `
  <section class="bloco resultado">
    <h2 class="bloco-tit">Classificação final</h2>
    <ol class="ranking">${linhas}</ol>
    ${ap.nota ? `<p class="small-lead res-nota">${esc(ap.nota)}</p>` : ""}
  </section>
  <section class="bloco apuracao">
    <h2 class="bloco-tit">Apuração nota a nota</h2>
    <details class="sub">
      <summary><span class="sub-tit"><strong>Tabela</strong><span>${ap0.soTotais ? "Soma de cada quesito, por escola" : `As ${nNotas} notas de cada escola`}</span></span><span class="sub-chev" aria-hidden="true"></span></summary>
      <div class="sub-corpo">${tabela}</div>
    </details>
    ${ap0.julgadores ? `<details class="sub">
      <summary><span class="sub-tit"><strong>Julgadores</strong><span>Quem julgou cada quesito</span></span><span class="sub-chev" aria-hidden="true"></span></summary>
      <div class="sub-corpo"><dl class="julg">${ap0.julgadores.map(([q, ns]) => `<div><dt>${esc(q)}</dt><dd>${ns.map(esc).join(", ")}</dd></div>`).join("")}</dl>
      ${fonteDobra(`<a href="${esc(ap0.julgadoresFonte[1])}" target="_blank" rel="noopener">${esc(ap0.julgadoresFonte[0])}</a>.`)}</div>
    </details>` : ""}
    ${ap0.semOrdem ? `<p class="notas-leg">Sem gráfico: a fonte não informa a ordem em que os quesitos foram lidos.</p>` : ap.porDia ? "" : `<h3 class="sub-h">Gráfico</h3>
    <p class="small-lead">Posição de cada escola depois de cada quesito lido, na ordem da leitura. Toque numa escola para destacar a trajetória dela.</p>
    <div class="bump-wrap"><svg class="bump${estreito ? " estreito" : ""}" viewBox="0 0 ${W} ${H}" data-x0="${X(0)}" data-step="${stepX}" data-nq="${nq}" role="img" aria-label="Evolução das posições durante a apuração"><defs><clipPath id="b-rev"><rect class="b-rev" x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>${grade}${lines}${eixo}</svg></div>
    <div class="bump-status"><span class="bump-etapa" aria-live="off"></span><button type="button" class="pill bump-replay" hidden>${ICO_REPLAY} Ver de novo</button></div>
    <p class="bump-resumo" aria-live="polite"></p>`}
    <details class="fonte-d"><summary>Fonte</summary><p class="fonte">${ap.mapaNome ? `<a href="${esc(ap.mapa)}" target="_blank" rel="noopener">${esc(ap.mapaNome)}</a>${ap.fonteTexto ? `, ${esc(ap.fonteTexto)}` : ap.oficial ? `, com totais conferidos na <a href="${esc(ap.oficial)}" target="_blank" rel="noopener">classificação oficial da LIESA</a>` : ap.conferido ? `, conferida com o <a href="${esc(ap.conferido)}" target="_blank" rel="noopener">mapa do livro “Da Candelária à Apoteose”, no Sambario</a>` : ""}` : `<a href="${esc(ap.mapa)}" target="_blank" rel="noopener">LIESA, mapa de notas oficial</a>`}.${ap0.notaAjuste ? ` ${esc(ap0.notaAjuste)}` : ""}</p></details>
  </section>`;
}

/* ---------- títulos de uma escola ---------- */
/* ficha da escola: idade, fundação e madrinha (data/fundacao.json, com fonte); campo sem fonte não aparece */
function fichaEscola(f, link) {
  if (!f || !(f.f || f.m)) return "";
  const hoje = new Date(); let idade = "";
  if (f.f) { const [a, m, d] = f.f.split("-").map(Number); let n = hoje.getFullYear() - a;
    if (m && d && (hoje.getMonth() + 1 < m || (hoje.getMonth() + 1 === m && hoje.getDate() < d))) n--;
    idade = m && d ? `${n} ${n === 1 ? "ano" : "anos"}` : `${n - 1} ou ${n} anos`; }
  const data = f.f ? f.f.split("-").reverse().join("/") : "";
  return `<dl class="tit-ficha">${f.f ? `<div><dt>Idade</dt><dd><a href="${link}">${idade}</a></dd></div><div><dt>Fundação</dt><dd><a href="${link}">${data}</a></dd></div>` : ""}${f.m ? `<div><dt>Madrinha</dt><dd>${esc(f.m)}</dd></div>` : ""}</dl>`;
}
/* ranking de idade: da escola mais velha à mais nova, com as datas de data/fundacao.json */
async function renderIdades(cid, eu) {
  cid = cid === "sp" ? "sp" : "rj"; clearSchoolColors(); document.title = "Idade das escolas · Acervo Carnaval";
  const [fund, H, D] = await Promise.all([getJSON("data/fundacao.json"), getJSON(`data/historico-${cid}.json`), albDados()]);
  const F = fund[cid], hoje = new Date();
  const ultimo = Math.max(...Object.values(H).flatMap(h => h.l.map(r => +anoNum(r.a))));
  /* as duas que se fundiram na Unidos de Lucas em 1966 não têm idade de hoje */
  const fundidas = new Set(["aprendizes-de-lucas", "unidos-da-capela"]);
  const todas = Object.keys(H).filter(s => F[s] && F[s].f && !fundidas.has(s)).map(s => { const [a, m, d] = F[s].f.split("-").map(Number);
    return { s, n: H[s].n, f: F[s].f, a, data: F[s].f.split("-").reverse().join("/"), idade: hoje.getFullYear() - a - (hoje.getMonth() + 1 < m || hoje.getMonth() + 1 === m && hoje.getDate() < d ? 1 : 0), cor: corBarra(s, H[s].co) }; }).sort((x, y) => x.f < y.f ? -1 : 1);
  const sem = Object.keys(H).filter(s => H[s].l.some(r => +anoNum(r.a) >= ultimo - 3) && !(F[s] && F[s].f)).map(s => H[s].n);
  app.innerHTML = `<div class="crumbs" style="margin:22px 0 6px"><a href="#/">Acervo</a> › ${eu && H[eu] ? `<a href="#/escola/${eu}/${cid}">${esc(H[eu].n)}</a> › ` : ""}Idade das escolas</div>
    <h1 class="est-tit">Ranking de idade</h1><p class="small-lead">Da escola mais velha à mais nova.</p>
    <nav class="alb-abas id-abas" aria-label="Carnaval">${[["rj", "Rio de Janeiro"], ["sp", "São Paulo"]].map(([c, t]) => `<a href="#/idades/${c}"${c === cid ? ` class="on" aria-current="page"` : ""}>${t}</a>`).join("")}</nav>
    <ol class="ranking ids">${todas.map((x, i) => { const e = D.escudo(x.s, cid === "sp" ? "sp-0" : "0");
      return `<li><a class="r-row${x.s === eu ? " eu" : ""}" href="#/escola/${x.s}/${cid}" style="--sc1:${x.cor}"><span class="r-pos">${i + 1}º</span>${e ? `<img class="t-escudo" src="${esc(e)}" alt="" loading="lazy" decoding="async">` : `<span class="t-escudo"></span>`}<span class="r-nome"><strong>${esc(x.n)}</strong><span>${x.data}</span></span><span class="id-anos"><b>${x.idade}</b> anos</span></a></li>`; }).join("")}</ol>
    <details class="fonte-d"><summary>Fonte</summary><p class="fonte">Datas de fundação: Wikipédia. A idade conta os anos completos até hoje, a partir da data que cada escola adota; algumas começaram como bloco ou cordão, como a Portela (1923) e a Vai-Vai (1930). Entram todas as escolas do acervo com data confirmada, de qualquer grupo; algumas já não desfilam.${cid === "rj" ? " Aprendizes de Lucas e Unidos da Capela não aparecem porque se uniram em 1966 e formaram a Unidos de Lucas." : ""}${sem.length ? ` Sem data confirmada: ${esc(sem.join(", "))}.` : ""}</p></details>`;
  window.scrollTo(0, 0);
}
async function renderTitulos(slug, anos, cid) {
  /* #/escola/<slug>/sp ou /rj escolhe a cidade; sem isso, vale a do último ano visitado */
  if (cid === "sp" && !SPde(year)) year = anos.filter(a => /^sp-\d{4}$/.test(a)).filter(a => +anoNum(a) <= new Date().getFullYear()).pop();
  if (cid === "rj" && SPde(year)) year = anos.filter(a => /^\d{4}$/.test(a)).filter(a => +a <= new Date().getFullYear()).pop();
  const SP = cidadeDoAno().slug === "sp";
  const [tit, imgs, idx, hist, fundAll, pavs] = await Promise.all([getJSON(SP ? "data/titulos-sp.json" : "data/titulos.json"), getJSON("data/imagens.json"), getJSON(`data/${year}/index.json`), getJSON(`data/historico-${SP ? "sp" : "rj"}.json`).catch(() => ({})), getJSON("data/fundacao.json").catch(() => ({})), getJSON("data/pavilhoes.json").catch(() => ({}))]);
  const pav = ((pavs || {})[SP ? "sp" : "rj"] || {})[slug];
  const fund = ((fundAll || {})[SP ? "sp" : "rj"] || {})[slug];
  let info = idx.noites.flatMap(n => n.escolas).find(e => e.slug === slug);
  const desfilouNoAno = !!info;  /* o link "Enredo de <ano>" só aparece se a escola desfilou no ano escolhido */
  for (const a of anos.slice().reverse()) {
    if (info) break;
    if (cidadeDe(a) !== cidadeDoAno()) continue;
    const ix = await getJSON(`data/${a}/index.json`).catch(() => null);
    info = ix && ix.noites.flatMap(n => n.escolas).find(e => e.slug === slug);
  }
  /* campeã de antes dos anos do acervo (ex.: Brasil de Santos 1954): sem desfile reunido, mas com título; monta a página só com a lista de títulos */
  if (!info && tit.escolas[slug]) {
    const est = await getJSON("data/estatisticas.json").catch(() => ({}));
    const r = ((est[SP ? "sp" : "rj"] || {}).l || []).find(x => x[0] === slug);
    info = { nome: r ? r[1] : slug.split("-").map(w => w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w).join(" "), cores: (r && r[2]) || null, escudo: r && r[3] ? `fotos/acervo/${slug}/escudo.webp` : null };
  }
  /* escola só existe na outra cidade (ex.: vindo de São Paulo para uma escola carioca): troca de cidade */
  if (!info && !cid) return renderTitulos(slug, anos, SP ? "rj" : "sp");
  if (!info) throw new Error("escola não encontrada");
  const lista = (tit.escolas[slug] || []).slice().sort((a, b) => b.ano - a.ano);
  /* anos de título com o desfile da escola no acervo (em 1949–1951 houve desfiles paralelos que o acervo não reúne) */
  const desfiles = new Set((await Promise.all(lista.map(async t => {
    const k = (SP ? "sp-" : "") + t.ano; if (!anos.includes(k)) return null;
    const ix = await getJSON(`data/${k}/index.json`).catch(() => null);
    return ix && ix.noites.some(n => n.escolas.some(e => e.slug === slug)) ? k : null;
  }))).filter(Boolean));
  const c = coresDe(slug, info.cores), cor = corLinha(slug, info.cores);
  const escudo = ((imgs[year] || {})[slug] || {}).escudo || Object.keys(imgs).filter(a => RX_CHAVE.test(a) && cidadeDe(a) === cidadeDoAno()).sort((x, y) => anoNum(y) - anoNum(x)).map(a => (imgs[a][slug] || {}).escudo).find(Boolean) || info.escudo;
  document.title = `${info.nome} · títulos · Acervo Carnaval`;
  clearSchoolColors();
  const nAnos = new Set(lista.map(t => t.ano)).size;
  /* artes do enredo de todos os carnavais da escola no acervo, do mais recente ao mais antigo */
  const hl = (hist[slug] || {}).l || [];
  const titAnos = new Set(lista.map(t => (SP ? "sp-" : "") + t.ano));
  const artes = Object.keys(imgs).filter(a => RX_CHAVE.test(a) && cidadeDe(a) === cidadeDoAno() && imgs[a][slug] && imgs[a][slug].capa)
    .sort((x, y) => anoNum(y) - anoNum(x) || compIdx(x) - compIdx(y))
    .map(a => { const r = hl.find(h => h.a === a) || {}; return { a, img: imgs[a][slug].capaM || imgs[a][slug].capa, e: r.e, c: r.c || titAnos.has(a) }; });
  app.innerHTML = `
  <section class="tit-head com-capa${pav ? " com-pav" : ""}${escudo ? "" : " sem-logo"}${lum(cor) < .012 ? " preta" : ""}" style="--sc1:${cor}">
    <div class="crumbs">${trilhaAno(year)} › Títulos</div>
    <figure class="tit-capa"${pav && pav.t ? ` style="aspect-ratio:${pav.t}"` : ""}>${pav ? `<img src="${esc(pav.i)}" alt="Pavilhão da ${esc(info.nome)}">` : escudo ? `<img class="tit-marca" src="${esc(escudo)}" alt="">` : ""}</figure>
    <div class="tit-id">
      ${escudo ? `<img class="tit-escudo" src="${esc(escudo)}" alt="">` : ""}
      <div><h1>${esc(info.nome)}</h1>
      <p class="tit-conta">${lista.length ? `${lista.length} ${lista.length === 1 ? "título" : "títulos"} ${SP ? "no carnaval paulistano" : "no carnaval carioca"}` : `Ainda sem títulos na primeira divisão do carnaval ${SP ? "paulistano" : "carioca"}`}</p>
      ${fichaEscola(fund, `#/idades/${SP ? "sp" : "rj"}/${slug}`)}
      ${escolaAtiva(hl) ? `<a class="quadra pill" href="${linkQuadra(info.nome, SP ? "São Paulo" : "Rio de Janeiro")}" target="_blank" rel="noopener">${ICO_PINO} Quadra no mapa</a>` : ""}</div>
    </div>
    ${stripe(c)}
  </section>
  ${artes.length ? `<div class="vis-sel" role="group" aria-label="Ver"><button type="button" aria-pressed="true" data-vis="tit">Títulos</button><button type="button" aria-pressed="false" data-vis="art">Artes</button><button type="button" aria-pressed="false" data-vis="des">Desempenho</button></div>` : `<div class="vis-sel" role="group" aria-label="Ver"><button type="button" aria-pressed="true" data-vis="tit">Títulos</button><button type="button" aria-pressed="false" data-vis="des">Desempenho</button></div>`}
  <div class="vis-des" hidden></div>
  <div class="vis-art" hidden><div class="artes">${artes.map(r => `<a href="#/${r.a}/${slug}"><figure>${r.c ? `<span class="art-camp">${ICO_TROFEU} campeã</span>` : ""}<img loading="lazy" src="${esc(r.img)}" alt="Arte do enredo de ${anoNum(r.a)}"><figcaption>${anoNum(r.a)}${compIdx(r.a) ? ` <em>${esc(compDe(r.a).nome)}</em>` : ""}<small>${esc(r.e || "")}</small></figcaption></figure></a>`).join("")}</div></div>
  <div class="vis-tit">
  ${lista.length ? `<ol class="titulos">${lista.map(t => {
    const chave = (SP ? "sp-" : "") + t.ano, noAcervo = desfiles.has(chave);
    const enredo = t.enredo ? (noAcervo ? `<a href="#/${chave}/${slug}">${esc(t.enredo)}</a>` : esc(t.enredo)) : `<span class="tit-sem">Enredo não registrado</span>`;
    return `<li style="--sc1:${cor}">
      <span class="tit-trofeu">${ICO_TROFEU}</span>
      <span class="tit-ano">${t.ano}</span>
      <span class="tit-txt"><span class="tit-enredo">${enredo}</span>${t.nota ? `<span class="tit-nota">${esc(t.nota)}</span>` : ""}</span>
    </li>`; }).join("")}</ol>` : ""}
  ${historicoHTML(slug, (hist[slug] || {}).l || [], cor, anos)}
  </div>
  ${desfilouNoAno ? `<p class="tit-links"><a class="pill" href="#/${year}/${slug}">${ICON.doc} Enredo de ${anoNum(year)}</a></p>` : ""}
  <details class="fonte-d"><summary>Fonte</summary><p class="fonte">${SP ? `<a href="${esc(tit.fonteUrl)}" target="_blank" rel="noopener">Wikipédia, Lista de campeãs do carnaval de São Paulo</a>. Os desfiles foram oficializados pela prefeitura em 1968; os títulos anteriores aparecem marcados. Inclui títulos divididos.</p></details>` : `<a href="${esc(tit.fonteUrl)}" target="_blank" rel="noopener">Wikipédia, Lista de campeãs do carnaval do Rio de Janeiro</a>, que se baseia nos acervos Galeria do Samba e Sambario Carnaval. Inclui títulos divididos e anos em que houve mais de um desfile oficial${nAnos !== lista.length ? "; em 1984 a Mangueira venceu o desfile de segunda-feira e o Supercampeonato, que contam como dois títulos" : ""}.</p></details>`}`;
  app.onclick = ev => { const b = ev.target.closest("[data-vis]"); if (!b) return;
    app.querySelectorAll("[data-vis]").forEach(x => x.setAttribute("aria-pressed", x === b));
    ["art", "tit", "des"].forEach(v => { const el = app.querySelector(".vis-" + v); if (el) el.hidden = b.dataset.vis !== v; });
    if (b.dataset.vis === "des") ligarDesempenho(slug, SP, anos, hl, corBarra(slug, info.cores), escudo, tit); };
  window.scrollTo(0, 0);
}

/* ---------- desempenho da escola: trajetória e raio-x dos quesitos ---------- */
const QNORM = [[/comiss/, "Comissão de Frente"], [/bateria/, "Bateria"], [/mestre|sala/, "Mestre-sala e Porta-bandeira"], [/alegori/, "Alegorias e Adereços"],
  [/harmon/, "Harmonia"], [/fantasi/, "Fantasias"], [/samba|melodia|letra/, "Samba-enredo"], [/enredo/, "Enredo"], [/evolu/, "Evolução"], [/conjunto/, "Conjunto"]];
const normQ = q => { const n = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); const m = QNORM.find(([r]) => r.test(n)); return m ? m[1] : q; };
function trajetoriaSVG(hl, cor) {
  const l = hl.filter(r => r.p && !r.pv).map(r => ({ ano: +anoNum(r.a), p: r.p, nv: compIdx(r.a), c: r.c, r: r.r, e: r.e, a: r.a, slug: r.slug })).sort((x, y) => x.ano - y.ano || x.nv - y.nv);
  if (l.length < 3) return "";
  /* a divisão mais alta que a escola já disputou usa a escala inteira; as de baixo viram colunas baixas e listradas */
  const topoNv = Math.min(...l.map(r => r.nv)), nomeTopo = compDe(l.find(r => r.nv === topoNv).a).nome; l.forEach(r => { r.ac = r.nv > topoNv; });
  /* um ano com especial e acesso (não deveria acontecer) fica só com o especial */
  const cols = l.filter((r, i) => !(i && l[i - 1].ano === r.ano));
  const temAc = cols.some(r => r.ac);
  const maxP = Math.min(20, Math.max(...cols.filter(r => !r.ac).map(r => r.p), 6));
  /* colunas: mais alta quanto melhor a colocação; anos no acesso viram colunas baixas e listradas */
  const cw = 30, gap = 6, padL = 4, padR = 4, topo = 46, base = 232, H = 244, minH = 52, acH = 52;
  const W = padL + padR + cols.length * (cw + gap) - gap;
  const X = i => padL + i * (cw + gap);
  const Yt = r => r.ac ? base - acH : topo + (Math.min(r.p, maxP) - 1) * (base - minH - topo) / (maxP - 1);
  const n = cols.length;
  const novaDec = i => i === 0 || Math.floor(cols[i].ano / 10) !== Math.floor(cols[i - 1].ano / 10);
  const barras = cols.map((r, i) => {
    const y = Yt(r), h = base - y, cls = r.c ? "camp" : r.r ? "reb" : r.ac ? "ac" : "";
    const atraso = Math.min(n - 1 - i, 16) * 35; /* a animação começa pelos anos mais recentes, que aparecem primeiro */
    const tit = `${r.ano}${r.nv ? ` · ${compDe(r.a).nome}` : ""}: ${r.p}º${r.c ? " · campeã" : ""}${r.r ? " · rebaixada" : ""}${r.e ? ` · ${esc(r.e)}` : ""}`;
    return `<a href="#/${r.a}/${r.slug || ""}" style="--d:${atraso}ms"><title>${tit}</title>
      <rect class="tb-b ${cls}" x="${X(i)}" y="${y.toFixed(1)}" width="${cw}" height="${(h + cw).toFixed(1)}" rx="${cw / 2}"/>
      ${r.c ? `<text class="tb-est" x="${X(i) + cw / 2}" y="${(y - 6).toFixed(1)}">★</text>` : ""}
      <text class="tb-a${novaDec(i) ? " dec" : ""}" x="${X(i) + cw / 2}" y="14">${novaDec(i) ? r.ano : String(r.ano).slice(-2)}</text></a>`;
  }).join("");
  /* linha pelo topo das colunas; tracejada onde há anos sem desfile no acervo */
  const pts = cols.map((r, i) => [X(i) + cw / 2, Yt(r) + cw / 2]);
  let liso = "", trac = "";
  pts.forEach(([x, y], i) => { if (!i) { liso += `M${x} ${y}`; return; }
    const salto = cols[i].ano - cols[i - 1].ano > 2; const seg = ` M${pts[i - 1][0]} ${pts[i - 1][1]} L${x} ${y}`;
    if (salto) trac += seg; else liso += seg; });
  const nums = cols.map((r, i) => { const cls = r.c ? "camp" : r.r ? "reb" : r.ac ? "ac" : "";
    return `<text class="tb-n ${cls}" x="${X(i) + cw / 2}" y="${(Yt(r) + 36).toFixed(1)}" style="--d:${Math.min(n - 1 - i, 16) * 35}ms">${r.p}º</text>`; }).join("");
  const dots = pts.map(([x, y], i) => `<circle class="tb-p" cx="${x}" cy="${y.toFixed(1)}" r="4" style="--d:${Math.min(n - 1 - i, 16) * 35 + 300}ms"/>`).join("");
  /* início de década: ano completo e um fio separando */
  const decs = cols.map((r, i) => i && novaDec(i) ? `<line class="tb-div" x1="${X(i) - gap / 2}" x2="${X(i) - gap / 2}" y1="4" y2="${base}"/>` : "").join("");
  return `<div class="tj-box"><div class="tj-wrap"><svg class="tj tb" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="--sc1:${cor}" role="img" aria-label="Colocação da escola em cada carnaval">
    <defs><pattern id="tbListra" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--soft)"/><rect width="3" height="6" fill="${cor}" opacity=".45"/></pattern></defs>
    ${decs}${barras}<path class="tb-l" d="${liso}"/><path class="tb-l tr" d="${trac}"/>${dots}${nums}</svg></div></div>
  <ul class="tj-legl">
    <li><span class="lg-k"><span class="lg" style="background:${cor}"></span>Cor da escola</span> ${esc(nomeTopo)}</li>
    <li><span class="lg-k"><span class="lg camp"></span>Dourada</span> campeã</li>
    ${cols.some(r => r.r) ? `<li><span class="lg-k"><span class="lg reb"></span>Cinza</span> rebaixada</li>` : ""}
    ${temAc ? `<li><span class="lg-k"><span class="lg ac"></span>Listrada</span> ${esc([...new Set(cols.filter(r => r.ac).sort((x, y) => x.nv - y.nv).map(r => compDe(r.a).nome))].join(", ").replace(/, ([^,]*)$/, " ou $1"))}</li>` : ""}</ul>`;
}
async function raioXHTML(slug, SP, anos, cor) {
  const chaves = anos.filter(a => (SP ? /^sp-\d{4}$/ : /^\d{4}$/).test(a)).sort((x, y) => anoNum(y) - anoNum(x));
  const usados = [];
  for (const a of chaves) {
    if (usados.length >= 10) break;
    const ap = await getJSON(`data/${a}/apuracao.json`).catch(() => null);
    if (ap && ap.escolas[slug]) usados.push([a, ap]);
    if (anoNum(a) < 1990) break;
  }
  if (usados.length < 3) return "";
  const perde = {}, nAnos = {}, porAno = {};
  for (const [a, ap] of usados) {
    const nj = ap.jurados || 4, regra = ap.regra || "descarte", mx = ap.maximos, conta = regra === "soma" ? nj : regra === "descarte2" ? nj - 2 : nj - 1;
    ap.quesitos.forEach((q, i) => {
      const k = normQ(q), p = Math.max(0, Math.round(((mx ? mx[i] : conta * 10) - ap.escolas[slug].totais[i]) * 10));
      perde[k] = (perde[k] || 0) + p; nAnos[k] = (nAnos[k] || 0) + 1;
      if (p) (porAno[k] = porAno[k] || []).push([a, p]);
    });
  }
  const linhas = Object.keys(perde).filter(k => nAnos[k] >= Math.ceil(usados.length / 2)).sort((a, b) => perde[b] - perde[a]);
  const total = linhas.reduce((t, k) => t + perde[k], 0);
  if (!total) return `<p class="small-lead">Nos ${usados.length} últimos carnavais com mapa de notas, a escola não perdeu nenhum décimo.</p>`;
  const mx = Math.max(...linhas.map(k => perde[k]));
  const ini = anoNum(usados[usados.length - 1][0]), fim = anoNum(usados[0][0]);
  const pts = v => (v / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `<p class="small-lead">Quantos pontos a escola perdeu em cada quesito nos ${usados.length} últimos carnavais com mapa de notas (${ini}–${fim}). Toque num quesito para ver os anos em que mais perdeu.</p>
  <ol class="rx">${linhas.map(k => { const top = (porAno[k] || []).sort((x, y) => y[1] - x[1]).slice(0, 3);
    return `<li><details${perde[k] ? "" : " class=\"zero\""}><summary><span class="rx-q">${esc(k)}</span><span class="rx-tr"><span class="rx-b" style="--w:${Math.max(perde[k] / mx * 100, perde[k] ? 3 : 0).toFixed(1)}%;--sc1:${cor}"></span></span><b>${perde[k] ? `−${pts(perde[k])}` : "0"}</b></summary>
    ${top.length ? `<ul class="rx-anos">${top.map(([a, p]) => `<li><a href="#/${a}/${slug}">${anoNum(a)}</a><span>−${pts(p)} ${p === 10 ? "ponto" : "pontos"}</span></li>`).join("")}</ul>` : `<p class="rx-anos vazio">Não perdeu nenhum décimo neste quesito.</p>`}</details></li>`; }).join("")}</ol>
  <p class="tj-leg">Somas já com o descarte de notas de cada ano.</p>`;
}
/* jejum: anos de um título ao seguinte na primeira divisão; o atual vai do último título ao último carnaval já disputado */
function jejumHTML(titulos, ult, hl, cor) {
  const l = [...new Set(titulos.map(t => t.ano))].sort((a, b) => a - b), ativa = escolaAtiva(hl);
  const estreia = Math.min(...hl.filter(r => !r.pv && !compIdx(r.a)).map(r => +anoNum(r.a)));
  const anosTxt = n => `${n} ${n === 1 ? "ano" : "anos"}`, linhas = [];
  let maior = null, nota = "";
  for (let i = 1; i < l.length; i++) if (!maior || l[i] - l[i - 1] >= maior.n) maior = { n: l[i] - l[i - 1], de: l[i - 1], ate: l[i] };
  if (maior && maior.n < 2) maior = null;
  if (!l.length) {
    if (!ativa || !isFinite(estreia) || ult - estreia < 1) return "";
    linhas.push({ q: "Em busca do 1º título", n: ult - estreia, s: `desde a estreia na primeira divisão, em ${estreia}`, hj: 1 });
  } else {
    const fim = l[l.length - 1], agora = ult - fim, espera = isFinite(estreia) ? l[0] - estreia : 0;
    if (maior) linhas.push({ q: "Maior jejum", n: maior.n, s: `de ${maior.de} a ${maior.ate}` });
    if (espera >= 10) linhas.push({ q: "Espera pelo 1º título", n: espera, s: `da estreia na primeira divisão, em ${estreia}, a ${l[0]}` });
    if (ativa) {
      linhas.push({ q: "Jejum atual", n: agora, s: agora ? `desde o título de ${fim}` : `campeã de ${fim}`, hj: 1 });
      if (agora && maior && agora >= maior.n) nota = agora === maior.n ? "O jejum atual já iguala o maior da história da escola." : "O jejum atual é o maior da história da escola.";
    }
    if (!linhas.some(r => r.n)) return "";
  }
  const mx = Math.max(...linhas.map(r => r.n));
  return `<section class="caixa jj-caixa" style="--sc1:${cor}"><h3>Jejum de títulos</h3><p class="small-lead">Anos sem ser campeã da primeira divisão.</p>
    <ul class="jj">${linhas.map(r => `<li class="${r.hj ? "hj" : ""}"><span class="jj-q">${r.q}</span><b>${anosTxt(r.n)}</b>
      <span class="jj-tr"><span class="jj-b" style="--w:${r.n ? Math.max(r.n / mx * 100, 3).toFixed(1) : 0}%"></span></span><small>${r.s}</small></li>`).join("")}</ul>${nota ? `<p class="tj-leg">${nota}</p>` : ""}</section>`;
}
async function ligarDesempenho(slug, SP, anos, hl, cor, escudo, tit) {
  const caixa = app.querySelector(".vis-des"); if (!caixa || caixa.dataset.ok) return; caixa.dataset.ok = 1;
  const tj = trajetoriaSVG(hl.map(r => ({ ...r, slug })), cor);
  caixa.innerHTML = `${tj ? `<section class="caixa tj-caixa"><div class="tj-cab"><div><h3>Trajetória</h3><p class="small-lead">Colocação em cada carnaval do acervo.</p></div>${escudo ? `<img class="tj-esc" src="${esc(escudo)}" alt="">` : ""}</div>${tj}</section>` : ""}
    ${jejumHTML(tit.escolas[slug] || [], Math.max(...Object.values(tit.escolas).flat().map(t => t.ano)), hl, cor)}
    <section class="caixa"><h3>Raio-x dos quesitos</h3><div class="rx-corpo"><p class="small-lead">Carregando as apurações…</p></div></section>`;
  const svg = caixa.querySelector(".tj"); if (svg) { requestAnimationFrame(() => svg.classList.add("on")); const w = caixa.querySelector(".tj-wrap"); w.scrollLeft = w.scrollWidth; }
  requestAnimationFrame(() => requestAnimationFrame(() => caixa.querySelector(".jj")?.classList.add("on")));
  const rx = await raioXHTML(slug, SP, anos, cor);
  const corpo = caixa.querySelector(".rx-corpo");
  if (!rx) corpo.closest(".caixa").remove(); else { corpo.innerHTML = rx; requestAnimationFrame(() => corpo.querySelector(".rx")?.classList.add("on")); }
  if (!caixa.children.length) caixa.innerHTML = `<p class="empty">Ainda não há carnavais suficientes desta escola no acervo para estes gráficos.</p>`;
}

/* ---------- estatísticas: títulos por escola ---------- */
/* ---------- julgamento: como as escolas são julgadas hoje e como era antes ---------- */
/* espelho das narrações (Cloudflare Pages, workflow espelho-audio.yml); vazio = usa as releases do GitHub */
const AUDIO_CDN = "https://acervo-carnaval-audio.pages.dev/";
// dado preenchido a partir de outra fonte (ex.: verbete da Wikipédia): mostra de onde veio
const fonteCampo = (e, campo) => {
  const f = (e.fontesCampos || {})[campo];
  return f ? ` <a class="dd-fonte" href="${esc(f.url)}" target="_blank" rel="noopener" title="${esc(f.nome || "Fonte")}${f.nota ? " · " + esc(f.nota) : ""}" aria-label="Fonte: ${esc(f.nome || f.rotulo || "abrir")}">fonte</a>` : "";
};
const MANUAL_2026 = "https://liesa.org.br/downloads/carnaval/Manual-do-Julgador-Carnaval-2026.pdf";
/* critérios do Manual do Julgador LIESA 2026 (fls. 52–66), resumidos; peso = valor máximo do subquesito (o mínimo é 90% dele) */
const QUESITOS_HOJE = [
  { q: "Bateria", cor: "#c8102e", ico: "🥁", res: "O ritmo e a cadência que conduzem o samba e a evolução da escola.",
    sub: [["Manutenção da cadência", 4], ["Conjugação dos instrumentos", 3], ["Criatividade e versatilidade", 3]],
    pen: ["Alteração brusca de andamento", "Bossas e paradinhas mal executadas"], nao: ["Número de ritmistas", "Pane no som da avenida", "Parar ou não no recuo"] },
  { q: "Samba-enredo", cor: "#d6a419", ico: "🎶", res: "Letra e melodia que traduzem o enredo e sustentam o canto coletivo.",
    sub: [["Desenvolvimento do enredo", 4], ["Riqueza poética e melódica", 4], ["Funcionalidade", 2]],
    pen: ["Rimas pobres, só para encher o samba"], nao: ["Seguir a ordem do desfile", "Se os componentes cantam (isso é Harmonia)", "Pane no som"] },
  { q: "Harmonia", cor: "#2457c5", ico: "🎤", res: "O canto da escola inteira, em sintonia com intérpretes, músicos e bateria.",
    sub: [["Canto da escola", 4], ["Harmonia instrumental", 3], ["Harmonia vocal", 3]],
    pen: ["Canto irregular, priorizando só partes do samba"], nao: ["Afinação dos componentes (são amadores)", "Canto da bateria, velha-guarda e baianas", "Buracos entre alas (isso é Evolução)"] },
  { q: "Evolução", cor: "#0e8a4f", ico: "🚶", res: "Como a escola se desloca: fluidez, ritmo e organização, sem correria nem buracos.",
    sub: [["Fluência", 5], ["Espontaneidade", 3], ["Evolução do componente", 2]],
    pen: ["Retrocesso de alas ou alegorias", "Buracos e invasão de alas"], nao: ["Espaços técnicos (casal, comissão, recuo da bateria)", "Se os componentes cantam"] },
  { q: "Enredo", cor: "#7b3fa0", ico: "📖", res: "A história contada na avenida: clareza, coerência e criatividade do roteiro.",
    sub: [["Concepção", 3], ["Realização", 5], ["Criatividade", 2]],
    pen: ["Alas ou alegorias faltando ou fora do roteiro do Abre-Alas", "Troca de ordem que prejudique a narrativa"], nao: ["Se o tema é brasileiro ou não", "Merchandising"] },
  { q: "Alegorias e Adereços", cor: "#d6457a", ico: "🎭", res: "Os carros e elementos cenográficos: concepção, acabamento e impacto visual.",
    sub: [["Concepção", 5], ["Realização", 5]],
    pen: ["Objetos estranhos à vista (escadas, caixas, isopor)", "Falta de acabamento ou danos", "Gerador sem decoração", "Alegoria prevista que não desfilou"], nao: ["Cores diferentes das fotos do Abre-Alas", "Tripé da comissão de frente", "Quantidade de carros"] },
  { q: "Fantasias", cor: "#e07a1f", ico: "👑", res: "Os trajes dos componentes: adequação ao enredo, criatividade e acabamento.",
    sub: [["Concepção", 5], ["Realização", 5]],
    pen: ["Falta de chapéus, calçados e complementos", "Muitas peças quebradas numa ala"], nao: ["Fantasias de alegorias, comissão e casal", "Cores diferentes das fotos do Abre-Alas"] },
  { q: "Comissão de Frente", cor: "#1a8f8f", ico: "✨", res: "O grupo que abre o desfile, saúda o público e apresenta a escola.",
    sub: [["Indumentária e tripé", 2], ["Concepção", 2], ["Apresentação", 4], ["Criatividade", 2]],
    pen: ["Queda de partes da fantasia que prejudique a apresentação", "Danos ao tripé ou elemento cenográfico"], nao: ["Não usar tripé, se for a proposta", "Componentes que já desfilaram em outra escola"] },
  { q: "Mestre-sala e Porta-bandeira", cor: "#8a5a2b", ico: "🚩", res: "O casal que conduz e apresenta o pavilhão, símbolo maior da escola.",
    sub: [["Indumentária", 3], ["Coreografia", 3], ["Sincronismo e harmonia", 4]],
    pen: ["Tropeço ou queda", "Pavilhão enrolado ou entregue ao mestre-sala", "Perda de partes da fantasia"], nao: ["Os guardiões em volta do casal", "Substituição do casal durante o desfile"] },
];
const ROT_REGRA = { soma: "todas as notas somam", descarte: "descarta a menor", descarte2: "descarta a maior e a menor" };
const qLinha = q => { const n = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); return /melodia/.test(n) ? "Melodia" : /letra/.test(n) ? "Letra do samba" : normQ(q); };

async function renderJulgamento(aba = "hoje") {
  const [jg, trj, tsp, hrj, hsp, cl26] = await Promise.all([getJSON("data/julgamento.json"), getJSON("data/titulos.json"), getJSON("data/titulos-sp.json"),
    getJSON("data/historico-rj.json").catch(() => ({})), getJSON("data/historico-sp.json").catch(() => ({})), getJSON("data/2026/classificacao.json").catch(() => ({}))]);
  document.title = "Julgamento · Acervo Carnaval";
  clearSchoolColors();
  const ABAS = [["hoje", "Hoje"], ["quesitos", "Quesitos"], ["antes", "Antigamente"], ["empates", "Empates"]];
  if (!ABAS.some(([k]) => k === aba)) aba = "hoje";
  const fonte = t => fonteDobra(t.replace(/^Fontes?: (.)/, (_, c) => c.toUpperCase()));

  /* --- hoje --- */
  const empate26 = Object.entries(cl26).filter(([k, v]) => !k.startsWith("_") && v.desempate).sort((a, b) => a[1].pos - b[1].pos);
  const nomeRJ = s => (hrj[s] || {}).n || s, nomeSP = s => (hsp[s] || {}).n || s;
  const hoje = `
  <section class="caixa jg-funil"><h3>Da avenida à apuração</h3><p class="small-lead">Grupo Especial do Rio, regras de 2026.</p>
    <ol class="jf">
      <li style="--i:0"><b>54</b><span>julgadores: <strong>6 por quesito</strong>, em 4 módulos ao longo da avenida</span></li>
      <li style="--i:1"><b>4</b><span>notas lidas por quesito: nos módulos com duas cabines, um sorteio escolhe qual nota vale</span></li>
      <li style="--i:2"><b>3</b><span>notas contam: <strong>a menor é descartada</strong></span></li>
      <li style="--i:3"><b>270</b><span>pontos no máximo: 9 quesitos × 3 notas × 10</span></li>
    </ol>
  </section>
  <div class="jg-par">
    <section class="caixa jg-mini" style="--sc1:#2457c5"><h3>A nota</h3><p>De <b>9,0 a 10</b>, em décimos. Zero só se a escola não apresentar o quesito. Cada quesito é dividido em subquesitos, e o julgador soma as notas deles.</p></section>
    <section class="caixa jg-mini" style="--sc1:#0e8a4f"><h3>A justificativa</h3><p>Toda nota é justificada por escrito, <b>inclusive o 10</b>, explicando o desempenho em cada subquesito.</p></section>
    <section class="caixa jg-mini" style="--sc1:#d6a419"><h3>Só o seu quesito</h3><p>O julgador avalia apenas o que vê do seu módulo, e só o seu quesito, sem se deixar levar pelo desfile como um todo.</p></section>
  </div>
  <section class="caixa"><h3>E se der empate?</h3>
    <p>As escolas empatadas em pontos são comparadas quesito a quesito, numa ordem definida antes da apuração. Em 2026, foi a ordem inversa da leitura das notas, começando pelo samba-enredo.</p>
    ${empate26.length ? `<ul class="jg-ex">${[...new Set(empate26.map(([, v]) => v.pontos))].map(pt => { const g = empate26.filter(([, v]) => v.pontos === pt);
      return `<li><b>${g.map(([s, v]) => `${esc(nomeRJ(s))} (${v.pos}º)`).join(" × ")}</b>: ${esc(pt)} pontos cada, desempate em <b>${esc(g[0][1].desempate)}</b>.</li>`; }).join("")}</ul><p class="tj-leg">Empates da apuração de 2026.</p>` : ""}
  </section>
  <section class="caixa jg-cmp"><h3>E em São Paulo?</h3>
    <p class="small-lead">Grupo Especial paulistano, regras de 2026. A estrutura é parecida, mas não é igual.</p>
    <div class="jg-tab"><table><colgroup><col class="k"><col><col></colgroup>
      <thead><tr><th></th><th>Rio</th><th>São Paulo</th></tr></thead>
      <tbody>
        <tr><th>Julgadores</th><td>54, 6 por quesito; um sorteio deixa 4 notas</td><td>45, 5 por quesito: 4 oficiais e 1 suplente</td></tr>
        <tr><th>Valem</th><td>3 por quesito (descarta a menor)</td><td>3 por quesito (descarta a menor)</td></tr>
        <tr><th>Máximo</th><td>270 pontos</td><td>270 pontos</td></tr>
        <tr><th>Escala</th><td>de <b>9,0</b> a 10, em décimos</td><td>de <b>8,0</b> a 10, em décimos</td></tr>
        <tr><th>Quesitos</th><td>os mesmos 9</td><td>os mesmos 9, em três módulos: Dança, Música e Visual</td></tr>
        <tr><th>Samba-enredo</th><td>nota única, com subquesitos</td><td>letra (4 a 5) + melodia (4 a 5)</td></tr>
        <tr><th>Bateria</th><td>nota pelos subquesitos</td><td>cumprir tudo vale 9,8; as bossas (convenções) somam até 0,2</td></tr>
        <tr><th>Justificar o 10</th><td>sim</td><td>sim; sem justificativa, o jurado é excluído</td></tr>
      </tbody></table></div>
    <p class="tj-leg">São Paulo: Liga-SP, <a href="https://ligasp.com.br/wp-content/uploads/2026/02/MANUAL-DO-JULGADOR-CARNAVAL-2026-1.pdf" target="_blank" rel="noopener">Manual do Julgador 2026</a> e <a href="https://ligasp.com.br/wp-content/uploads/2025/05/EDITAL-DE-SELECAO-DA-COMISSAO-JULGADORA_CARNAVAL_2026-FINAL_REVISADO-JURIDICO-2.pdf" target="_blank" rel="noopener">edital da comissão julgadora 2026</a>. O descarte da menor nota não está no manual; ele confere com o mapa de notas de 2026 do acervo, em que a soma das 3 maiores notas de cada quesito bate com o total oficial.</p>
  </section>
  ${fonte(`Fontes: LIESA, <a href="${MANUAL_2026}" target="_blank" rel="noopener">Manual do Julgador, Carnaval 2026</a> (corpo de julgadores, escala das notas e critérios); ordem de leitura e desempate: SRzd, 18/02/2026; resultado: mapa de notas oficial no acervo.`)}`;

  /* --- quesitos --- */
  const quesitos = `
  <p class="small-lead">Toque num quesito para ver os subquesitos, o que tira ponto e o que o julgador não deve levar em conta. As barras mostram o peso de cada subquesito na nota de 10.</p>
  <div class="jq">${QUESITOS_HOJE.map((x, i) => `
    <details class="caixa jq-c" style="--sc1:${x.cor};--i:${i}">
      <summary><span class="jq-i" aria-hidden="true">${x.ico}</span><span><b>${esc(x.q)}</b><small>${esc(x.res)}</small></span></summary>
      <div class="jq-sub" role="img" aria-label="Pesos: ${x.sub.map(([n, p]) => `${n} ${p}`).join(", ")}">${x.sub.map(([n, p], k) => `<span style="--w:${p * 10}%;--k:${k}"><em>${esc(n)}</em><b>${p.toLocaleString("pt-BR")}</b></span>`).join("")}</div>
      <p class="jq-faixa">Cada subquesito vale de 90% ao máximo: por exemplo, ${esc(x.sub[0][0].toLowerCase())} vai de ${(x.sub[0][1] * .9).toLocaleString("pt-BR")} a ${x.sub[0][1].toLocaleString("pt-BR")}.</p>
      <div class="jq-cols"><div><h4>Tira ponto</h4><ul>${x.pen.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>
      <div><h4>Não conta</h4><ul>${x.nao.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div></div>
    </details>`).join("")}</div>
  ${fonte(`Fonte: LIESA, <a href="${MANUAL_2026}" target="_blank" rel="noopener">Manual do Julgador, Carnaval 2026</a>, fls. 52–66 (resumo; o texto completo tem mais critérios em cada quesito).`)}`;

  /* --- antigamente --- */
  const antes = cid => {
    const l = jg[cid] || []; if (!l.length) return "";
    /* períodos com a mesma regra de contagem */
    const per = []; l.forEach(r => { const u = per[per.length - 1]; if (u && u.j === r.j && u.r === r.r) u.f = r.a; else per.push({ i: r.a, f: r.a, j: r.j, r: r.r }); });
    const esc_ = []; l.forEach(r => { if (!r.g) return; const u = esc_[esc_.length - 1]; if (u && u.g === r.g) u.f = r.a; else esc_.push({ i: r.a, f: r.a, g: r.g }); });
    const ROT_G = { inteira: "notas inteiras", meio: "meio ponto (7,5; 8,5…)", decimo: "décimos (9,7; 9,8…)" };
    const linhas = [...new Set(l.flatMap(r => r.q.map(qLinha)))];
    const atuais = new Set(QUESITOS_HOJE.map(x => x.q));
    linhas.sort((a, b) => (atuais.has(a) - atuais.has(b)) || a.localeCompare(b));
    const W = Math.max(Math.round(larguraUtil() - 34), l.length * 5 + 112), cw = (W - 120) / l.length, rh = 18;
    const H = linhas.length * rh + 26;
    const cel = linhas.map((q, y) => `<text class="jm-q${atuais.has(q) ? "" : " fora"}" x="114" y="${y * rh + 13}">${esc(q.replace("Mestre-sala e Porta-bandeira", "Casal (MS e PB)").replace("Alegorias e Adereços", "Alegorias"))}</text>` +
      l.map((r, x) => r.q.some(z => qLinha(z) === q) ? `<rect class="jm-c${atuais.has(q) ? "" : " fora"}" x="${(120 + x * cw).toFixed(1)}" y="${y * rh + 3}" width="${Math.max(cw - 1.5, 2).toFixed(1)}" height="${rh - 5}" rx="2" style="--d:${(x * 12)}ms"><title>${r.a}: ${esc(q)}</title></rect>` : "").join("")).join("");
    const marcas = l.map((r, x) => (x === 0 || x === l.length - 1 || (Math.floor(r.a / 10) !== Math.floor(l[x - 1].a / 10) && x < l.length - 3 && x > 2)) ? `<text class="jm-a" x="${(120 + x * cw + cw / 2).toFixed(1)}" y="${H - 4}"${x === l.length - 1 ? ` text-anchor="end"` : ""}>${r.a}</text>` : "").join("");
    return `
    <section class="caixa"><h3>Quantas notas por quesito</h3><p class="small-lead">E como elas eram contadas, nos mapas de notas do acervo.</p>
      <ol class="jt">${per.map((p, k) => `<li style="--i:${k}" class="r-${p.r || "x"}"><span class="jt-a">${p.i === p.f ? p.i : `${p.i}–${p.f}`}</span><span class="jt-n">${"●".repeat(p.j || 0)}</span><span class="jt-r">${p.j || "?"} nota${p.j > 1 ? "s" : ""} · ${ROT_REGRA[p.r] || "regra não identificada"}</span></li>`).join("")}</ol>
      <p class="tj-leg">Anos sem mapa de notas no acervo ficam de fora.${cid === "rj" ? " Hoje, no Rio, são 6 julgadores por quesito, mas só 4 notas entram na apuração." : ""}</p>
    </section>
    <section class="caixa"><h3>A escala das notas</h3>
      <div class="jg-esc">${esc_.map((p, k) => `<div class="g-${p.g}" style="--i:${k};flex:${Math.max(p.f - p.i + 1, 9)}"><b>${p.i === p.f ? p.i : `${p.i}–${p.f}`}</b><span>${ROT_G[p.g]}</span></div>`).join("")}</div>
      <p class="tj-leg">Com notas inteiras e poucos julgadores, as somas coincidem com mais facilidade, o que ajuda a entender por que os empates eram mais comuns.</p>
    </section>
    <section class="caixa"><h3>Os quesitos ao longo do tempo</h3><p class="small-lead">Cada quadradinho é um ano em que o quesito foi julgado. Em cinza, os que deixaram de existir ou se fundiram.</p>
      <div class="tj-wrap"><svg class="jm" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Quesitos julgados em cada ano">${cel}${marcas}</svg></div>
    </section>`;
  };

  /* --- empates --- */
  const divididos = (tit, nome) => {
    const por = {}; Object.entries(tit.escolas).forEach(([s, l]) => l.forEach(x => (por[x.ano] = por[x.ano] || []).push(s)));
    return Object.entries(por).filter(([, v]) => new Set(v).size > 1).map(([a, v]) => ({ a: +a, e: [...new Set(v)].map(nome) })).sort((x, y) => x.a - y.a);
  };
  const dRJ = divididos(trj, nomeRJ), dSP = divididos(tsp, nomeSP);
  const decadas = d => { const c = {}; d.forEach(x => { const k = Math.floor(x.a / 10) * 10; c[k] = (c[k] || 0) + 1; }); return c; };
  const blocoEmp = (d, cid) => { const c = decadas(d), mx = Math.max(...Object.values(c), 1), dec = []; for (let k = 1930; k <= 2020; k += 10) dec.push(k);
    return `<div class="je-dec" role="img" aria-label="Títulos divididos por década">${dec.map((k, i) => `<div style="--h:${((c[k] || 0) / mx * 100).toFixed(0)}%;--i:${i}"><b>${c[k] || ""}</b><i></i><span>${String(k).slice(2)}</span></div>`).join("")}</div>
      <ul class="je-l">${d.map(x => `<li><span class="je-a">${x.a}</span><span>${x.e.map(esc).join(" · ")}${NOTA_EMP[cid + x.a] ? `<small>${NOTA_EMP[cid + x.a]}</small>` : ""}</span></li>`).join("")}</ul>`; };
  const empates = `
  <section class="caixa"><h3>Títulos divididos no Rio</h3><p class="small-lead">${dRJ.length} carnavais terminaram com mais de uma campeã. Quase todos antes dos anos 2000.</p>${blocoEmp(dRJ, "rj")}</section>
  <section class="caixa"><h3>Títulos divididos em São Paulo</h3><p class="small-lead">${dSP.length} carnavais com mais de uma campeã.</p>${blocoEmp(dSP, "sp")}</section>
  <section class="caixa jg-mini" style="--sc1:#c99a1e"><h3>Por que eram tão comuns?</h3><p>Nos mapas antigos do acervo, as notas eram inteiras até 1989 e havia poucas por quesito, todas somadas. Com menos variação possível, as somas empatavam mais. Com décimos, descarte e desempate quesito a quesito, o Rio só teve um título dividido desde 2000: o de 2017, decidido depois da apuração.</p></section>
  ${fonte(`Fontes: lista de campeãs da Wikipédia (com base em Galeria do Samba e Sambario); 2017: <a href="https://istoedinheiro.com.br/liesa-decide-que-portela-dividira-o-titulo-de-campea-de-2017-com-a-mocidade" target="_blank" rel="noopener">IstoÉ Dinheiro, 05/04/2017</a>; escala das notas: mapas de notas do acervo.`)}`;

  const corpo = { hoje, quesitos, antes: null, empates }[aba];
  app.innerHTML = `<div class="crumbs" style="margin:22px 0 6px"><a href="#/">Acervo</a> › Julgamento</div>
  <h1 class="est-tit">Como as escolas são julgadas</h1>
  <p class="lead">O que cada julgador avalia hoje, quesito por quesito, e como o julgamento mudou ao longo das décadas.</p>
  <nav class="jg-abas" aria-label="Seções">${ABAS.map(([k, t]) => `<a href="#/julgamento/${k}" class="${k === aba ? "on" : ""}">${t}</a>`).join("")}</nav>
  <div class="jg-corpo">${aba === "antes" ? `<nav class="jg-cid" aria-label="Cidade"><button type="button" class="on" data-c="rj">Rio de Janeiro</button><button type="button" data-c="sp">São Paulo</button></nav><div class="jg-antes">${antes("rj")}</div>
    ${fonte(`Fonte: mapas de notas reunidos no acervo (LIESA, Galeria do Samba, Wikipédia e SASP, conforme o ano). Anos sem mapa não aparecem.`)}` : corpo}</div>`;
  if (aba === "antes") app.querySelector(".jg-cid").addEventListener("click", ev => { const b = ev.target.closest("[data-c]"); if (!b) return;
    app.querySelectorAll(".jg-cid button").forEach(x => x.classList.toggle("on", x === b)); app.querySelector(".jg-antes").innerHTML = antes(b.dataset.c); fimGrade(); });
  const fimGrade = () => { const w = app.querySelector(".jg-antes .tj-wrap"); if (w) w.scrollLeft = w.scrollWidth; };
  if (aba === "antes") fimGrade();
  window.scrollTo(0, 0);
}
/* notas sobre títulos divididos específicos (só com fonte) */
const NOTA_EMP = {
  rj2017: "A Portela venceu na apuração por 0,1; em abril, a LIESA acatou recurso da Mocidade contra um 9,9 e dividiu o título.",
  rj1984: "Primeiro carnaval do Sambódromo, com desfiles em duas noites e um Supercampeonato.",
};

/* ---------- modo jurado: a pessoa dá as próprias notas e vê a parcial dela (não oficial) ---------- */
const NOTAS_J = [10, 9.9, 9.8, 9.7, 9.6, 9.5, 9.4, 9.3, 9.2, 9.1, 9];
const fmtN = v => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const jKey = a => `aa.jurado.${a}`;
const jLoad = a => { try { return JSON.parse(localStorage.getItem(jKey(a))) || {}; } catch (e) { return {}; } };
const jSave = (a, d) => { localStorage.setItem(jKey(a), JSON.stringify(d)); guardaFirme(); };
async function renderJurado(verParcial) {
  const [idx, imgs, apu, cl] = await Promise.all([getJSON(`data/${year}/index.json`), getJSON("data/imagens.json"),
    getJSON(`data/${year}/apuracao.json`).catch(() => null), getJSON(`data/${year}/classificacao.json`).catch(() => null)]);
  const fotos = imgs[year] || {};
  const escolas = idx.noites.flatMap(n => n.escolas.map(e => ({ ...e, noite: n.nome })));
  const quesitos = apu && apu.quesitos ? apu.quesitos.map(normQ) : QUESITOS_HOJE.map(x => x.q);
  const ajuda = q => QUESITOS_HOJE.find(x => x.q === normQ(q));
  const nomeAno = `${anoNum(year)}${compIdx(year) ? ` · ${compDe(year).nome}` : ""} · ${cidadeDoAno().nome}`;
  const oficial = temResultado(cl) ? cl : null;
  document.title = `Seja jurado · ${anoNum(year)} · Acervo Carnaval`;
  clearSchoolColors();
  let d = jLoad(year);
  const nDe = s => quesitos.filter(q => d[s] && d[s][q] && d[s][q].n != null).length;
  const total = () => escolas.reduce((t, e) => t + nDe(e.slug), 0);
  const escudo = s => (fotos[s] || {}).escudo || "";
  const head = `<div class="crumbs" style="margin:22px 0 6px"><a href="#/${year}">${anoNum(year)}</a> › Seja jurado</div>
    <h1 class="est-tit">Seja jurado</h1>
    <p class="lead">${esc(nomeAno)}. Dê a sua nota a cada quesito e justifique, como os julgadores oficiais. E compartilhe seu ranking final. Fica salvo só neste aparelho.</p>`;

  if (verParcial) {
    const linhas = escolas.map(e => { const ns = quesitos.map(q => d[e.slug] && d[e.slug][q] && d[e.slug][q].n).filter(v => v != null);
      const perd = Math.round(ns.reduce((t, v) => t + (10 - v), 0) * 10) / 10;
      return { e, n: ns.length, perd, tot: Math.round((quesitos.length * 10 - perd) * 10) / 10 }; });
    const comNota = linhas.filter(r => r.n).length;
    linhas.sort((a, b) => (!a.n - !b.n) || a.perd - b.perd || b.n - a.n);
    let pos = 0; linhas.forEach((r, i) => { r.pos = !r.n ? null : i && r.perd === linhas[i - 1].perd && r.n === linhas[i - 1].n ? linhas[i - 1].pos : (pos = i + 1); });
    const max = quesitos.length * 10;
    const txt = `Minha classificação · Carnaval ${anoNum(year)} – ${cidadeDoAno().nome} (jurado no Acervo Carnaval):\n` + linhas.filter(r => r.n).map(r => `${r.pos}º ${curto(r.e)}: ${fmtN(r.tot)}${r.n < quesitos.length ? ` (${r.n}/${quesitos.length} quesitos)` : ""}`).join("\n");
    app.innerHTML = `${head}
    <nav class="jg-abas"><a href="#/${year}/jurado">Dar notas</a><a class="on" href="#/${year}/jurado/parcial">Minha parcial</a></nav>
    ${comNota ? `<section class="caixa jr-parc"><h3>Sua classificação</h3>
      <p class="small-lead">Ranking ordenado pelas suas notas.</p>
      <ol class="jr-rank">${linhas.map((r, i) => { const c = corBarra(r.e.slug, r.e.cores), o = oficial && oficial[r.e.slug];
        return `<li style="--sc1:${c};--i:${i}"><details><summary>
          <span class="jr-pos">${r.pos ? `${r.pos}º` : "–"}</span>${escudo(r.e.slug) ? `<img src="${esc(escudo(r.e.slug))}" alt="" loading="lazy">` : `<span class="jr-sem"></span>`}
          <span class="jr-nm"><b>${esc(curto(r.e))}</b><small>${!r.n ? "sem notas ainda" : r.n < quesitos.length ? `parcial: ${r.n} de ${quesitos.length} quesitos` : "todos os quesitos"}${o && o.pos ? ` · oficial: ${o.pos}º` : ""}</small></span>
          <span class="jr-tot">${r.n ? `<b>${fmtN(r.tot)}</b><small>${r.perd ? `−${fmtN(r.perd)}` : "sem perdas"}</small>` : `<small>—</small>`}</span></summary>
          <ul class="jr-det">${quesitos.map(q => { const x = d[r.e.slug] && d[r.e.slug][q]; return x && x.n != null ? `<li><span>${esc(q)}</span><b class="${x.n < 10 ? "perdeu" : ""}">${fmtN(x.n)}</b>${x.j ? `<p>${esc(x.j)}</p>` : ""}</li>` : `<li class="falta"><span>${esc(q)}</span><b>—</b></li>`; }).join("")}</ul>
          ${r.n < quesitos.length ? `<p class="jr-ir"><a href="#/${year}/jurado" data-ir="${r.e.slug}">${r.n ? "Completar as notas" : "Dar as notas"} desta escola →</a></p>` : ""}
        </details></li>`; }).join("")}</ol>
      <p class="tj-leg">Total máximo: ${max} pontos (${quesitos.length} quesitos × 10, uma nota sua por quesito). Toque numa escola para rever suas notas e justificativas.</p>
      <p class="palp-acoes"><button type="button" class="pill solid" data-parc-arte>Compartilhar imagem</button><button type="button" class="pill" data-parc-txt>Compartilhar texto</button></p></section>`
      : `<section class="caixa"><p>Você ainda não deu nenhuma nota. <a href="#/${year}/jurado">Comece pela primeira escola →</a></p></section>`}`;
    app.onclick = ev => { const ir = ev.target.closest("[data-ir]"); if (ir) { sessionStorage.setItem("aa.jurado.ir", ir.dataset.ir); return; }
      const bt = ev.target.closest("[data-parc-txt]");
      if (bt) { const url = `${location.origin}${location.pathname}#/${year}/jurado`;
        if (navigator.share) navigator.share({ title: "Minha classificação", text: txt + "\n", url }).catch(() => {});
        else (navigator.clipboard ? navigator.clipboard.writeText(txt + "\n" + url) : Promise.reject()).then(() => { bt.textContent = "Texto copiado"; setTimeout(() => bt.textContent = "Compartilhar texto", 1800); }).catch(() => prompt("Copie:", txt));
        return; }
      const ba = ev.target.closest("[data-parc-arte]"); if (!ba) return;
      const rot = ba.textContent; ba.disabled = true; ba.textContent = "Gerando…";
      desenhaParcial(linhas.filter(r => r.n), year, escudo, quesitos.length).then(async blob => {
        janelaImagem(blob, `minha-classificacao-${year}.png`, "Minha classificação");
      }).catch(er => console.error(er)).finally(() => { ba.disabled = false; ba.textContent = rot; }); };
    window.scrollTo(0, 0); return;
  }

  const ir = sessionStorage.getItem("aa.jurado.ir"); sessionStorage.removeItem("aa.jurado.ir");
  let atual = escolas.find(e => e.slug === ir) || escolas.find(e => nDe(e.slug) < quesitos.length) || escolas[0];
  const chips = () => escolas.map(e => { const n = nDe(e.slug), c = corLinha(e.slug, e.cores);
    return `<button type="button" class="jr-chip${e.slug === atual.slug ? " on" : ""}${n === quesitos.length ? " ok" : ""}" data-esc="${e.slug}" style="--sc1:${c};--v:${(n / quesitos.length * 100).toFixed(0)}">
      <span class="jr-anel">${escudo(e.slug) ? `<img src="${esc(escudo(e.slug))}" alt="" loading="lazy">` : ""}</span><span>${esc(curto(e))}</span></button>`; }).join("");
  const ficha = () => { const e = atual, i = escolas.indexOf(e), c = coresDe(e.slug, e.cores), cl1 = corLinha(e.slug, e.cores), x = d[e.slug] || {};
    const semJust = quesitos.filter(q => x[q] && x[q].n != null && !(x[q].j || "").trim()).length;
    return `<div class="jr-esc" style="--sc1:${cl1}">
      <div class="jr-topo">${escudo(e.slug) ? `<img src="${esc(escudo(e.slug))}" alt="">` : ""}<div><small>${esc(e.noite)}${e.ordem ? ` · ${e.ordem}ª a desfilar` : ""}</small><h2>${esc(e.nome)}</h2>${e.enredo ? `<p>“${esc(e.enredo)}”</p>` : ""}</div></div>
      ${stripe(c)}
      ${quesitos.map((q, k) => { const v = x[q] || {}, h = ajuda(q);
        return `<section class="caixa jr-q${v.n != null ? " feito" : ""}" data-q="${esc(q)}" style="--i:${k}">
          <div class="jr-qh"><h3>${h ? `<span aria-hidden="true">${h.ico}</span> ` : ""}${esc(q)}</h3><b class="jr-v">${v.n != null ? fmtN(v.n) : "–"}</b></div>
          <div class="jr-notas" role="radiogroup" aria-label="Nota de ${esc(q)}">${NOTAS_J.map(n => `<button type="button" role="radio" aria-checked="${v.n === n}" data-n="${n}" class="${v.n === n ? "on" : ""}">${fmtN(n)}</button>`).join("")}</div>
          <textarea rows="2" placeholder="Justificativa: o que você viu${v.n === 10 ? "" : " e por que tirou décimos"}?" data-j>${esc(v.j || "")}</textarea>
          ${h ? `<details class="jr-ajuda"><summary>O que avaliar</summary><p>${h.sub.map(([s, p]) => `<b>${esc(s)}</b> (até ${p.toLocaleString("pt-BR")})`).join(" · ")}</p>
            <p><span class="jr-k">Tira ponto:</span> ${h.pen.map(esc).join("; ")}.</p><p><span class="jr-k">Não conta:</span> ${h.nao.map(esc).join("; ")}.</p></details>` : ""}
        </section>`; }).join("")}
      ${semJust ? `<p class="jr-aviso">${semJust} nota${semJust > 1 ? "s" : ""} sem justificativa. Os julgadores oficiais justificam todas, inclusive o 10.</p>` : ""}
      <nav class="jr-nav">${i > 0 ? `<button type="button" class="pill" data-esc="${escolas[i - 1].slug}">← ${esc(curto(escolas[i - 1]))}</button>` : "<span></span>"}
        ${i < escolas.length - 1 ? `<button type="button" class="pill solid" data-esc="${escolas[i + 1].slug}">${esc(curto(escolas[i + 1]))} →</button>` : `<a class="pill solid" href="#/${year}/jurado/parcial">Ver minha parcial →</a>`}</nav>
    </div>`; };
  const barra = () => { const t = total(), m = escolas.length * quesitos.length;
    return `<div class="jr-prog"><i style="width:${(t / m * 100).toFixed(1)}%"></i></div><span>${t} de ${m} notas</span><a class="pill solid" href="#/${year}/jurado/parcial">Ver parcial</a>`; };
  app.innerHTML = `${head}
    <nav class="jg-abas"><a class="on" href="#/${year}/jurado">Dar notas</a><a href="#/${year}/jurado/parcial">Minha parcial</a></nav>
    <div class="jr-chips" id="jrChips">${chips()}</div>
    <div id="jrFicha">${ficha()}</div>
    <div class="jr-barra" id="jrBarra">${barra()}</div>`;
  const pinta = (rolar) => { $("#jrChips").innerHTML = chips(); $("#jrFicha").innerHTML = ficha(); $("#jrBarra").innerHTML = barra();
    const on = $("#jrChips .on"); on && on.scrollIntoView({ inline: "center", block: "nearest" }); if (rolar) window.scrollTo({ top: $("#jrChips").getBoundingClientRect().top + scrollY - 90 }); };
  const grava = (q, campo, val) => { d = jLoad(year); d[atual.slug] = d[atual.slug] || {}; d[atual.slug][q] = d[atual.slug][q] || {}; d[atual.slug][q][campo] = val; jSave(year, d); };
  app.onclick = ev => {
    const be = ev.target.closest("[data-esc]"); if (be) { atual = escolas.find(e => e.slug === be.dataset.esc); pinta(true); return; }
    const bn = ev.target.closest("[data-n]"); if (bn) { const sec = bn.closest("[data-q]"), q = sec.dataset.q, n = +bn.dataset.n;
      const ja = d[atual.slug] && d[atual.slug][q] && d[atual.slug][q].n === n; grava(q, "n", ja ? null : n);
      sec.querySelectorAll("[data-n]").forEach(b => { const on = !ja && +b.dataset.n === n; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
      sec.classList.toggle("feito", !ja); sec.querySelector(".jr-v").textContent = ja ? "–" : fmtN(n);
      $("#jrChips").innerHTML = chips(); $("#jrBarra").innerHTML = barra(); }
  };
  app.oninput = ev => { const t = ev.target.closest("[data-j]"); if (!t) return; grava(t.closest("[data-q]").dataset.q, "j", t.value); };
  window.scrollTo(0, 0);
}

/* ---------- Duelo de escolas: duas escolas da mesma cidade, cinco quesitos e uma arte para os stories ---------- */
const ehElite = a => !compIdx(a); /* chave sem prefixo de acesso: grupo principal do ano */
/* D = { rj: {hist, tit}, sp: {hist, tit} }; A e B = "rj:slug" ou "sp:slug" */
function dueloDados(A, B, D0, imgs) {
  const lado = k => {
    const [cid, s] = k.split(":"), SP = cid === "sp", H = D0[cid].hist[s], l = H.l.filter(r => !r.pv), c = coresDe(s, H.co);
    const ts = (D0[cid].tit.escolas[s] || []).map(t => t.ano).sort((x, y) => y - x);
    const fundo = lum(c[0]) > .6 ? (c.find(x => lum(x) < .6) || "#16140f") : c[0];
    const escudo = Object.keys(imgs).filter(a => RX_CHAVE.test(a) && SPde(a) === SP && (imgs[a][s] || {}).escudo)
      .sort((x, y) => anoNum(y) - anoNum(x)).map(a => imgs[a][s].escudo)[0] || null;
    return { k, s, cid, SP, n: H.n, curto: NOME_CURTO[s] || CURTO[s] || H.n, cores: c, fundo, escudo, l,
      titulos: ts.length, ultTit: ts[0] || null,
      podio: l.filter(r => ehElite(r.a) && r.p && r.p <= 3).length,
      elite: l.filter(r => ehElite(r.a)).length };
  };
  const a = lado(A), b = lado(B), mesma = a.cid === b.cid;
  let juntos = [];
  if (mesma) { const mb = {}; b.l.forEach(r => { if (r.p) mb[r.a] = r; });
    juntos = a.l.filter(r => r.p && mb[r.a] && (mb[r.a].g || "") === (r.g || "")).map(r => [r, mb[r.a]]); }
  const fa = juntos.filter(([x, y]) => x.p < y.p).length, fb = juntos.filter(([x, y]) => y.p < x.p).length;
  const ult = juntos.slice().sort((x, y) => anoNum(y[0].a) - anoNum(x[0].a) || compIdx(x[0].a) - compIdx(y[0].a)).slice(0, 5).reverse()
    .map(([x, y]) => ({ a: x.a, pa: x.p, pb: y.p }));
  const linhas = [
    { r: "Títulos", s: mesma ? (a.SP ? "no Grupo Especial de São Paulo" : "no Grupo Especial do Rio") : "no Grupo Especial de cada cidade", va: a.titulos, vb: b.titulos },
    ...(mesma ? [{ r: "Frente a frente", s: "quem ficou à frente no mesmo desfile", va: fa, vb: fb, barra: true }] : []),
    { r: "Vezes no pódio", s: "entre os 3 primeiros do grupo principal", va: a.podio, vb: b.podio },
    { r: "Carnavais na elite", s: "desfiles no grupo principal", va: a.elite, vb: b.elite },
    { r: "Último título", s: "", va: a.ultTit, vb: b.ultTit, ano: true },
  ];
  let pa = 0, pb = 0;
  linhas.forEach(L => { const x = L.va || 0, y = L.vb || 0; L.win = x > y ? "a" : y > x ? "b" : ""; if (L.win === "a") pa++; else if (L.win === "b") pb++; });
  return { a, b, linhas, ult, pa, pb, mesma };
}
const clareia = (h, k) => { const n = parseInt(h.slice(1), 16), m = v => Math.round(v + (255 - v) * k); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };
/* cor que aparece bem sobre o painel escuro: a mais viva da escola, clareada */
const corViva = c => { const v = c.filter(x => lum(x) < .8 && lum(x) > .02); return v[0] || "#e9c45a"; };
async function desenhaDuelo(D) {
  const W = 1080, H = 1920, CX = W / 2, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  const SER = '"J reto", Fraunces, Georgia, serif', SAN = "Inter, system-ui, sans-serif", OURO = "#f6d66b";
  await Promise.all(["800 80px Fraunces", '800 80px "J reto"', "700 30px Inter", "800 30px Inter", "500 30px Inter"].map(z => document.fonts.load(z, "J Aa").catch(() => {}))); await document.fonts.ready;
  const carrega = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const [logo, ea, eb] = await Promise.all([carrega("icon.svg"), carrega(D.a.escudo), carrega(D.b.escudo)]);
  const espaco = v => { try { x.letterSpacing = v; } catch (er) {} };
  const cabe = (t, fonte, tam, max, min = 24) => { let z = tam; do { x.font = fonte(z); if (x.measureText(t).width <= max) break; z -= 2; } while (z > min); return z; };
  const quebra = (t, max) => { const ps = t.split(/\s+/), ls = []; let l = ""; ps.forEach(w => { const n = l ? l + " " + w : w; if (x.measureText(n).width > max && l) { ls.push(l); l = w; } else l = n; }); if (l) ls.push(l); return ls; };
  /* metades nas cores principais de cada escola */
  [[D.a, 0], [D.b, CX]].forEach(([e, x0], k) => {
    x.save(); x.beginPath(); x.rect(x0, 0, CX, H); x.clip();
    x.fillStyle = e.fundo; x.fillRect(x0, 0, CX, H);
    /* faixas diagonais com TODAS as cores do pavilhão, nos cantos de fora (em cima e embaixo) */
    const cs = e.cores.filter(c => c.toLowerCase() !== e.fundo.toLowerCase()), fx = cs.length ? cs : e.cores;
    const faixas = [...fx, e.fundo, ...fx], bw = 34, sx = k ? 1 : -1, bx = k ? W : 0;
    [[0, 1], [H, -1]].forEach(([y0, sy]) => faixas.forEach((c, i) => {
      const d = 70 + i * bw; x.fillStyle = c; x.globalAlpha = c === e.fundo ? 0 : .92;
      x.beginPath(); x.moveTo(bx - sx * d, y0); x.lineTo(bx - sx * (d + bw), y0); x.lineTo(bx, y0 + sy * (d + bw)); x.lineTo(bx, y0 + sy * d); x.closePath(); x.fill(); }));
    x.globalAlpha = 1; x.restore();
  });
  const g = x.createRadialGradient(CX, 380, 60, CX, 380, 1200); g.addColorStop(0, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(0,0,0,.2)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const gb = x.createLinearGradient(0, 700, 0, H); gb.addColorStop(0, "rgba(0,0,0,0)"); gb.addColorStop(1, "rgba(0,0,0,.42)"); x.fillStyle = gb; x.fillRect(0, 0, W, H);
  x.save(); x.translate(CX, 380); x.globalAlpha = .07; x.fillStyle = "#fff";
  for (let k = 0; k < 30; k++) { x.rotate(Math.PI / 15); x.beginPath(); x.moveTo(0, 0); x.lineTo(-45, -1700); x.lineTo(45, -1700); x.closePath(); x.fill(); }
  x.restore();
  /* fio dourado do meio só onde não há texto: entre o título e o VS e entre o VS e o painel */
  x.fillStyle = OURO; x.fillRect(CX - 3, 230, 6, 80); x.fillRect(CX - 3, 450, 6, 200);
  x.textAlign = "center";
  /* título */
  x.fillStyle = OURO; espaco("10px"); x.font = `800 30px ${SAN}`; x.fillText("DUELO DE ESCOLAS", CX, 100); espaco("0px");
  x.fillStyle = "#fff"; x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = 20; x.shadowOffsetY = 6;
  x.font = `800 88px ${SER}`; x.fillText("Qual é a maior?", CX, 196); x.restore();
  /* escudos: anel com as cores da escola, em partes iguais, e fio dourado */
  const R = 112, cy = 380, cxs = [270, W - 270];
  [[D.a, ea], [D.b, eb]].forEach(([e, im], k) => { const cx = cxs[k];
    x.save(); x.shadowColor = "rgba(0,0,0,.4)"; x.shadowBlur = 44; x.shadowOffsetY = 16; x.beginPath(); x.arc(cx, cy, R + 24, 0, 7); x.fillStyle = OURO; x.fill(); x.restore();
    const n = e.cores.length; e.cores.forEach((c, i) => { x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R + 20, -Math.PI / 2 + i * 2 * Math.PI / n, -Math.PI / 2 + (i + 1) * 2 * Math.PI / n); x.closePath(); x.fillStyle = c; x.fill(); });
    x.beginPath(); x.arc(cx, cy, R + 20, 0, 7); x.strokeStyle = OURO; x.lineWidth = 4; x.stroke();
    x.beginPath(); x.arc(cx, cy, R + 2, 0, 7); x.strokeStyle = OURO; x.lineWidth = 3; x.stroke();
    x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = "#fff"; x.fill();
    if (im) { const z = Math.min(R * 1.5 / im.width, R * 1.5 / im.height); x.drawImage(im, cx - im.width * z / 2, cy - im.height * z / 2, im.width * z, im.height * z); }
    else { x.fillStyle = e.fundo; x.font = `800 110px ${SER}`; x.fillText(e.curto[0], cx, cy + 40); }
    /* nome (até duas linhas) e a barrinha com todas as cores */
    x.fillStyle = "#fff"; let z = cabe(e.curto, t => `800 ${t}px ${SER}`, 58, 420, 34), ls = [e.curto];
    if (z < 44 && e.curto.includes(" ")) { x.font = `800 46px ${SER}`; ls = quebra(e.curto, 420).slice(0, 2); z = Math.min(...ls.map(l => cabe(l, t => `800 ${t}px ${SER}`, 46, 420, 30))); }
    x.font = `800 ${z}px ${SER}`; x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = 14;
    ls.forEach((l, i) => x.fillText(l, cx, 580 - (ls.length - 1) * z * .55 + i * z * 1.08)); x.restore();
    const sw = 180, sh = 12, s0 = cx - sw / 2; e.cores.forEach((c, i) => { x.fillStyle = c; x.fillRect(s0 + i * sw / n, 624, sw / n, sh); });
    x.strokeStyle = "rgba(255,255,255,.6)"; x.lineWidth = 2; x.strokeRect(s0, 624, sw, sh);
  });
  /* VS */
  x.save(); x.shadowColor = "rgba(246,214,107,.85)"; x.shadowBlur = 34; x.fillStyle = OURO; x.font = `800 86px ${SAN}`; espaco("-2px"); x.fillText("VS", CX, cy + 30); espaco("0px"); x.restore();
  /* painel dos quesitos */
  const py = 676, rh = 118, ph = D.linhas.length * rh + 24, px = 64, pw = W - 128;
  x.fillStyle = "rgba(8,14,40,.62)"; x.beginPath(); x.roundRect(px, py, pw, ph, 44); x.fill();
  x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = 2; x.stroke();
  const va = corViva(D.a.cores), vb = corViva(D.b.cores);
  D.linhas.forEach((L, i) => {
    const y = py + 12 + i * rh, my = y + rh / 2;
    if (i) { x.strokeStyle = "rgba(255,255,255,.12)"; x.beginPath(); x.moveTo(px + 40, y); x.lineTo(px + pw - 40, y); x.stroke(); }
    const fmt = v => v == null ? "—" : String(v), zN = L.ano ? 64 : 70;
    x.font = `800 ${zN}px ${SER}`;
    x.textAlign = "left"; x.fillStyle = L.win === "a" ? OURO : "#fff"; x.fillText(fmt(L.va), px + 40, my + zN * .36);
    x.textAlign = "right"; x.fillStyle = L.win === "b" ? OURO : "#fff"; x.fillText(fmt(L.vb), px + pw - 40, my + zN * .36);
    x.textAlign = "center"; x.fillStyle = "#fff"; espaco("3px"); x.font = `700 27px ${SAN}`;
    const ty = L.barra ? my - 26 : L.s ? my - 6 : my + 10; x.fillText(L.r.toUpperCase(), CX, ty); espaco("0px");
    if (L.s) { x.globalAlpha = .75; x.font = `500 21px ${SAN}`; x.fillText(L.s, CX, ty + 32); x.globalAlpha = 1; }
    if (L.barra) { const bw = 400, b0 = CX - bw / 2, by = ty + 50, t = (L.va || 0) + (L.vb || 0), wa = t ? bw * L.va / t : bw / 2;
      x.save(); x.beginPath(); x.roundRect(b0, by, bw, 14, 7); x.clip();
      /* cada lado da barra listrado com as cores da sua escola */
      [[D.a, b0, wa], [D.b, b0 + wa, bw - wa]].forEach(([e, x0, w]) => { const n = e.cores.length; for (let k = 0; k * 18 < w; k++) { x.fillStyle = e.cores[k % n]; x.fillRect(x0 + k * 18, by, Math.min(18, w - k * 18), 14); } });
      x.restore(); x.fillStyle = OURO; x.fillRect(b0 + wa - 2, by - 4, 4, 22); }
  });
  /* últimos encontros */
  let y = py + ph + 62;
  if (D.ult.length) {
    x.fillStyle = OURO; espaco("8px"); x.font = `700 26px ${SAN}`; x.fillText(D.ult.length > 1 ? `ÚLTIMOS ${D.ult.length} DESFILES` : "ÚLTIMO DESFILE", CX, y); espaco("0px");
    const n = D.ult.length, gap = 16, bw = (W - 128 - gap * 4) / 5, tot = n * bw + (n - 1) * gap; let bx = CX - tot / 2; y += 24;
    D.ult.forEach(u => {
      x.fillStyle = "rgba(8,14,40,.62)"; x.beginPath(); x.roundRect(bx, y, bw, 124, 26); x.fill(); x.strokeStyle = "rgba(255,255,255,.15)"; x.stroke();
      x.fillStyle = "rgba(255,255,255,.82)"; x.font = `600 23px ${SAN}`; x.fillText(anoNum(u.a) + (compIdx(u.a) ? " · acesso" : ""), bx + bw / 2, y + 40);
      x.font = `800 38px ${SER}`; const ta = `${u.pa}º`, tb = `${u.pb}º`, wa = x.measureText(ta).width, wb = x.measureText(tb).width, g2 = 14, s = bx + bw / 2 - (wa + wb + g2) / 2;
      x.textAlign = "left"; x.fillStyle = clareia(va, .55); x.fillText(ta, s, y + 92); x.fillStyle = clareia(vb, .55); x.fillText(tb, s + wa + g2, y + 92);
      x.fillStyle = OURO; if (u.pa < u.pb) x.fillRect(s, y + 102, wa, 5); else if (u.pb < u.pa) x.fillRect(s + wa + g2, y + 102, wb, 5);
      x.textAlign = "center"; bx += bw + gap; });
    y += 124 + 70;
  } else y = Math.round((py + ph + H - 230) / 2) - 70; /* sem desfiles em comum: placar no meio do espaço livre */
  /* placar */
  x.fillStyle = OURO; espaco("8px"); x.font = `700 26px ${SAN}`; x.fillText("PLACAR DO DUELO", CX, y); espaco("0px");
  y += 128; x.font = `800 130px ${SER}`;
  x.fillStyle = clareia(va, .7); x.textAlign = "right"; x.fillText(String(D.pa), CX - 90, y);
  x.fillStyle = clareia(vb, .7); x.textAlign = "left"; x.fillText(String(D.pb), CX + 90, y);
  x.textAlign = "center"; x.save(); x.shadowColor = "rgba(246,214,107,.8)"; x.shadowBlur = 24; x.fillStyle = OURO; x.font = `800 64px ${SAN}`; x.fillText("VS", CX, y - 32); x.restore();
  /* frase só no empate */
  if (D.pa === D.pb) { x.fillStyle = "#fff"; x.font = `600 34px ${SAN}`; x.fillText("Empate técnico", CX, y + 62); }
  /* rodapé */
  const fy = H - 132; x.font = `800 44px ${SER}`; const wT = x.measureText("Acervo Carnaval").width, wM = 72 + 20 + wT, mx = CX - wM / 2;
  if (logo) { x.save(); x.beginPath(); x.roundRect(mx, fy, 72, 72, 16); x.clip(); x.fillStyle = "#fff"; x.fillRect(mx, fy, 72, 72); x.drawImage(logo, mx, fy, 72, 72); x.restore(); }
  x.textAlign = "left"; x.fillStyle = "#fff"; x.fillText("Acervo Carnaval", mx + 92, fy + 38);
  x.globalAlpha = .8; x.font = `500 23px ${SAN}`; x.fillText("Monte o seu duelo no site", mx + 92, fy + 68); x.globalAlpha = 1;
  return new Promise(ok => cv.toBlob(ok, "image/png"));
}
async function renderDuelo(p1, p2, p3) {
  clearSchoolColors();
  const [hrj, hsp, trj, tsp, imgs] = await Promise.all([getJSON("data/historico-rj.json"), getJSON("data/historico-sp.json"),
    getJSON("data/titulos.json"), getJSON("data/titulos-sp.json"), getJSON("data/imagens.json")]);
  const D0 = { rj: { hist: hrj, tit: trj }, sp: { hist: hsp, tit: tsp } };
  /* só escolas que já desfilaram no grupo principal; Rio primeiro, cada estado em ordem alfabética */
  const opcoes = ["rj", "sp"].flatMap(cid => Object.entries(D0[cid].hist).filter(([, h]) => h.l.some(r => !r.pv && ehElite(r.a)))
    .map(([s, h]) => ({ k: `${cid}:${s}`, cid, n: h.n })).sort((a, b) => a.n.localeCompare(b.n, "pt")));
  const ok = k => opcoes.some(o => o.k === k);
  /* endereço antigo (#/duelo/a/b[/sp]) ainda funciona */
  let A = p1, B = p2;
  if (A && !A.includes(":") && A !== "-") { const c = p3 === "sp" ? "sp" : "rj"; A = `${c}:${A}`; B = B && `${c}:${B}`; }
  A = ok(A) ? A : null; B = ok(B) && B !== A ? B : null;
  const uf = cid => `<span class="uf uf-${cid}">${cid.toUpperCase()}</span>`;
  const rot = k => { const o = opcoes.find(x => x.k === k); return o ? `${uf(o.cid)}<span>${esc(o.n)}</span>` : `<span class="dp-vazio">Escolher escola</span>`; };
  const lista = lado => `<div class="dp-lista" data-lista="${lado}" hidden><input type="search" placeholder="Buscar escola" aria-label="Buscar escola" data-dp-busca>
    ${["rj", "sp"].map(cid => `<p class="dp-grupo">${cid === "rj" ? "Rio de Janeiro" : "São Paulo"}</p>${opcoes.filter(o => o.cid === cid).map(o =>
      `<button type="button" data-dp="${lado}|${o.k}" data-nome="${esc(o.n.toLowerCase())}"${o.k === (lado === "a" ? B : A) ? " disabled" : ""}${o.k === (lado === "a" ? A : B) ? ' aria-current="true"' : ""}>${uf(cid)}<span>${esc(o.n)}</span></button>`).join("")}`).join("")}</div>`;
  const D = A && B ? dueloDados(A, B, D0, imgs) : null;
  document.title = D ? `${D.a.curto} x ${D.b.curto} · Duelo de escolas · Acervo Carnaval` : "Duelo de escolas · Acervo Carnaval";
  const resumo = D ? `${D.a.n} ${D.pa} × ${D.pb} ${D.b.n}. ` + D.linhas.map(L => `${L.r}: ${L.va ?? "nenhum"} a ${L.vb ?? "nenhum"}`).join("; ") + "." : "";
  app.innerHTML = `
  <section class="duelo">
    <p class="label">Duelo de escolas</p>
    <h1 class="duelo-h">Qual é a maior?</h1>
    <p class="small-lead">Escolha duas escolas, do Rio ou de São Paulo, e compare os quesitos. Quem vence mais quesitos leva o duelo.</p>
    <div class="duelo-sel">
      <div class="dp"><button type="button" class="dp-bt" data-dp-abre="a" aria-expanded="false">${rot(A)}</button></div>
      <b>VS</b>
      <div class="dp"><button type="button" class="dp-bt" data-dp-abre="b" aria-expanded="false">${rot(B)}</button></div>
    </div>
    ${lista("a")}${lista("b")}
    ${D ? `<figure class="duelo-arte"><div class="duelo-carrega">Montando a arte…</div><img alt="${esc(resumo)}" hidden></figure>
    <p class="duelo-acoes"><button type="button" class="minha-share" data-duelo-share disabled>${ICO_CORACAO} Compartilhar nos stories</button></p>
    <p class="small-lead duelo-nota">Contas feitas com os resultados do acervo. ${D.mesma ? `"Frente a frente" compara as colocações quando as duas desfilaram no mesmo grupo e no mesmo ano. ` : "Escolas de cidades diferentes nunca disputaram o mesmo desfile, então o duelo fica sem o frente a frente. "}Títulos, pódio e carnavais na elite contam só o grupo principal de cada cidade.</p>`
    : `<p class="duelo-vazio">Escolha as duas escolas para montar o duelo.</p>`}
  </section>`;
  const vai = (a, b) => { location.hash = `#/duelo/${a || "-"}${b ? "/" + b : ""}`; };
  app.oninput = ev => { const q = ev.target.closest("[data-dp-busca]"); if (!q) return; const t = q.value.trim().toLowerCase();
    q.parentElement.querySelectorAll("[data-dp]").forEach(b => { b.hidden = t && !b.dataset.nome.includes(t); }); };
  let blob = null;
  app.onclick = async ev => {
    const ab = ev.target.closest("[data-dp-abre]");
    if (ab) { const l = app.querySelector(`[data-lista="${ab.dataset.dpAbre}"]`), abrir = l.hidden;
      app.querySelectorAll(".dp-lista").forEach(x => { x.hidden = true; }); app.querySelectorAll("[data-dp-abre]").forEach(x => x.setAttribute("aria-expanded", "false"));
      if (abrir) { l.hidden = false; ab.setAttribute("aria-expanded", "true"); const q = l.querySelector("input"); q.value = ""; l.querySelectorAll("[data-dp]").forEach(b => { b.hidden = false; }); }
      return; }
    const es = ev.target.closest("[data-dp]");
    if (es) { const [lado, k] = es.dataset.dp.split("|"); lado === "a" ? vai(k, B) : vai(A, k); return; }
    const sh = ev.target.closest("[data-duelo-share]"); if (!sh || !blob) return;
    const nome = `duelo-${D.a.s}-x-${D.b.s}.png`;
    const txt = `${D.a.curto} x ${D.b.curto}: qual é a maior? Monte o seu duelo: ${location.origin}${location.pathname}#/duelo/${A}/${B}`;
    janelaImagem(blob, nome, "Duelo de escolas", txt); };
  if (!D) return;
  blob = await desenhaDuelo(D).catch(er => { console.error(er); return null; });
  const img = app.querySelector(".duelo-arte img"), car = app.querySelector(".duelo-carrega");
  if (!img) return;
  if (blob) { img.src = URL.createObjectURL(blob); img.hidden = false; car.remove(); app.querySelector("[data-duelo-share]").disabled = false; }
  else car.textContent = "Não foi possível montar a arte neste aparelho.";
}
async function renderEstatisticas() {
  /* tudo num arquivo pequeno (tools/estatisticas.py): campeãs, títulos, nome, cores e miniatura do escudo */
  const est = await getJSON("data/estatisticas.json");
  document.title = "Estatísticas · Acervo Carnaval";
  clearSchoolColors();
  /* cor muito escura (preto do Vai-Vai, do Gaviões) some no tema escuro: a barra marca data-escura e o CSS a deixa branca */
  const escura = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return false; const n = parseInt(m[1], 16);
    return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) < 40; };
  const bloco = (cid, titulo) => {
    const ord = est[cid].l, mx = ord[0][4], total = ord.reduce((t, r) => t + r[4], 0);
    return `<h2 class="est-h">${titulo}</h2><p class="small-lead">${ord.length} escolas campeãs · ${total} títulos, contando os divididos</p>
    <ol class="est-bars">${ord.map(([s, nome, cores, escudo, n]) => { const cor = corLinha(s, cores);
      return `<li><a href="#/escola/${s}/${cid}" style="--sc1:${cor}">${escudo ? `<img src="${esc(escudo)}" alt="" width="32" height="32" decoding="async">` : `<span class="est-sem"></span>`}<span class="est-nome">${esc(nome)}</span><span class="est-tr"><span class="est-f"${escura(cor) ? " data-escura" : ""} style="width:${Math.max(n / mx * 100, 6)}%"></span><b>${n}</b></span></a></li>`; }).join("")}</ol>`;
  };
  app.innerHTML = `<div class="crumbs" style="margin:22px 0 6px"><a href="#/">Acervo</a> › Estatísticas</div>
  <h1 class="est-tit">Quem mais venceu</h1>
  <p class="lead">Títulos de cada escola na primeira divisão. Toque numa escola para ver os anos e os enredos.</p>
  ${bloco("rj", "Rio de Janeiro")}${bloco("sp", "São Paulo")}
  <details class="fonte-d"><summary>Fonte</summary><p class="fonte">Wikipédia, listas de campeãs do carnaval do <a href="${esc(est.rj.fonteUrl)}" target="_blank" rel="noopener">Rio de Janeiro</a> e de <a href="${esc(est.sp.fonteUrl)}" target="_blank" rel="noopener">São Paulo</a>, com base em Galeria do Samba e Sambario. Títulos divididos contam para cada campeã.</p></details>`;
  window.scrollTo(0, 0);
}

const SPde = a => String(a).startsWith("sp-");
/* todos os carnavais da escola no acervo (data/historico-<cidade>.json, gerado por tools/historico.py) */
function historicoHTML(slug, l, cor, anos) {
  if (!l.length) return "";
  const acesso = l.filter(r => r.c && compIdx(r.a) && !r.pv);
  const ord = l.slice().sort((x, y) => anoNum(y.a) - anoNum(x.a) || compIdx(x.a) - compIdx(y.a));
  const dec = {};
  ord.forEach(r => (dec[Math.floor(anoNum(r.a) / 10) * 10] ||= []).push(r));
  const porDiv = cidadeDe(l[0].a).competicoes.map((c, i) => [i ? `${/^Série/.test(c.nome) ? "na" : "no"} ${c.nome}` : "no Grupo Especial", l.filter(r => compIdx(r.a) === i && !r.pv).length]).filter(x => x[1]);
  const linha = r => {
    const comp = compDe(r.a).nome; /* sempre o nome atual da divisão (Grupo Especial, Série Ouro, Acesso 1), não o da época */
    const pos = r.pv ? `<span class="hc-pos hc-pv">em breve</span>` : r.p ? `<span class="hc-pos${r.c ? " hc-camp" : ""}${r.r ? " hc-reb" : ""}">${r.p}º</span>` : `<span class="hc-pos hc-sem">–</span>`;
    return `<li class="${compIdx(r.a) ? "hc-ac" : ""}">
      ${pos}
      <span class="hc-ano"><a href="#/${r.a}">${anoNum(r.a)}</a></span>
      <span class="hc-txt">${r.e ? `<a href="#/${r.a}/${slug}">${esc(r.e)}</a>` : `<a class="tit-sem" href="#/${r.a}/${slug}">Enredo não registrado</a>`}
        <span class="hc-meta">${esc(comp)}${r.pt ? ` · ${esc(r.pt)} pontos` : ""}${r.c ? ` · <strong>campeã</strong>` : ""}${r.r ? " · rebaixada" : ""}</span></span>
    </li>`;
  };
  return `${acesso.length ? `<h2 class="hc-tit">Títulos no acesso</h2>
  <p class="small-lead">Campeonatos nas divisões abaixo do Grupo Especial, com o nome atual de cada uma.</p>
  <ol class="titulos">${acesso.sort((x, y) => anoNum(y.a) - anoNum(x.a)).map(r => `<li style="--sc1:${cor}"><span class="tit-trofeu">${ICO_TROFEU}</span><span class="tit-ano">${anoNum(r.a)}</span>
    <span class="tit-txt"><span class="tit-enredo">${r.e ? `<a href="#/${r.a}/${slug}">${esc(r.e)}</a>` : `<span class="tit-sem">Enredo não registrado</span>`}</span><span class="tit-nota">${esc(compDe(r.a).nome)}${r.pt ? ` · ${esc(r.pt)} pontos` : ""}</span></span></li>`).join("")}</ol>` : ""}
  <h2 class="hc-tit">Todos os carnavais no acervo</h2>
  <p class="small-lead">${porDiv.length ? porDiv.map(([t, n], i) => `${n}${i ? "" : n === 1 ? " desfile" : " desfiles"} ${t}`).join(", ").replace(/, ([^,]*)$/, " e $1") : "Nenhum desfile ainda"}, com colocação e pontos quando a apuração está no acervo.</p>
  <div class="hc" style="--sc1:${cor}">${Object.keys(dec).sort((a, b) => b - a).map((d, i) => `<details class="hc-dec"${i === 0 ? " open" : ""}><summary><span>Anos ${d}</span><span class="hc-n">${dec[d].length}</span></summary><ol class="hc-lista">${dec[d].map(linha).join("")}</ol></details>`).join("")}</div>`;
}

/* animação: as linhas são desenhadas quesito a quesito, com o escudo de cada escola andando na ponta */
function animarBump(svg, desde = 0) {
  const x0 = +svg.dataset.x0, step = +svg.dataset.step, nq = +svg.dataset.nq;
  const rev = svg.querySelector(".b-rev"), etapa = app.querySelector(".bump-etapa"), replay = app.querySelector(".bump-replay");
  const esc_ = [...svg.querySelectorAll(".b-esc")].map(g => ({ head: g.querySelector(".b-head"), ys: g.dataset.ys.split(",").map(Number) }));
  const Q = window.__bumpQuesitos || [];
  const MOVE = 700, PAUSA = 380, INICIO = 500, ease = (f) => f < .5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2;
  const desenhar = (t) => { /* t de 0 a nq-1 */
    const k = Math.min(nq - 2, Math.floor(t)), f = t - k, x = x0 + t * step;
    rev.setAttribute("width", x + 1);
    esc_.forEach(e => { const y = e.ys[k] + (e.ys[k + 1] - e.ys[k]) * f; e.head.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`); });
  };
  const rotulo = (k) => { etapa.innerHTML = `<strong>${esc(Q[k] || "")}</strong> · ${k + 1} de ${nq}`; };
  if (svg.__raf) cancelAnimationFrame(svg.__raf);
  svg.classList.add("anim"); replay.hidden = true;
  if (nq < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) { if (nq < 2) { rev.setAttribute("width", x0 + 1); esc_.forEach(e => e.head.setAttribute("transform", `translate(${x0} ${e.ys[0]})`)); } else desenhar(nq - 1); svg.classList.remove("anim"); etapa.textContent = ""; return; }
  desde = Math.max(0, Math.min(desde, nq - 1));
  desenhar(desde); rotulo(desde);
  const seg = MOVE + PAUSA, ini = desde ? 0 : INICIO; let t0 = null;
  const quadro = (now) => {
    if (!svg.isConnected) return;
    t0 ??= now; const el = now - t0 - ini + desde * seg;
    if (el < 0) { svg.__raf = requestAnimationFrame(quadro); return; }
    const k = Math.floor(el / seg), r = el - k * seg;
    if (el >= (nq - 1) * seg) { desenhar(nq - 1); rotulo(nq - 1); svg.classList.remove("anim"); replay.hidden = false; return; }
    desenhar(k + ease(Math.min(1, r / MOVE)));
    rotulo(r < MOVE ? k + (r / MOVE > .5 ? 1 : 0) : k + 1);
    svg.__raf = requestAnimationFrame(quadro);
  };
  svg.__raf = requestAnimationFrame(quadro);
}

function ligarBump(desde = 0, agora = false) {
  const svg = app.querySelector(".bump"); if (!svg) return;
  /* começa sozinho quando o gráfico aparece na tela; ao vivo, anima só o trecho novo (a partir do quesito "desde") */
  const x0 = +svg.dataset.x0, step = +svg.dataset.step;
  svg.querySelector(".b-rev").setAttribute("width", x0 + desde * step + 1);
  svg.querySelectorAll(".b-esc").forEach(g => { const y = g.dataset.ys.split(",")[desde]; g.querySelector(".b-head").setAttribute("transform", `translate(${x0 + desde * step} ${y})`); });
  svg.classList.add("anim");
  if (desde || agora) animarBump(svg, desde);
  else { const io = new IntersectionObserver((ents) => { if (ents.some(e => e.isIntersecting)) { io.disconnect(); animarBump(svg); } }, { threshold: .45 }); io.observe(svg); }
  app.querySelector(".bump-replay").addEventListener("click", () => animarBump(svg));
  const out = app.querySelector(".bump-resumo");
  let fixo = null;
  const marcar = (s) => {
    svg.classList.toggle("foco", !!s);
    svg.querySelectorAll(".b-esc").forEach(g => g.classList.toggle("on", g.dataset.bump === s));
    if (s) { const g = svg.querySelector(`.b-esc[data-bump="${s}"]`); g.parentNode.appendChild(g); }
    out.innerHTML = s ? window.__bumpResumo[s] : "";
  };
  svg.addEventListener("click", ev => { const g = ev.target.closest(".b-esc"); const s = g ? g.dataset.bump : null; fixo = s === fixo ? null : s; marcar(fixo); });
  svg.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); const g = ev.target.closest(".b-esc"); if (g) { fixo = g.dataset.bump === fixo ? null : g.dataset.bump; marcar(fixo); } } });
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
    svg.addEventListener("pointerover", ev => { const g = ev.target.closest(".b-esc"); if (g && !fixo) marcar(g.dataset.bump); });
    svg.addEventListener("pointerleave", () => marcar(fixo));
    app.querySelectorAll(".ranking [data-bump]").forEach(a => { a.addEventListener("pointerenter", () => !fixo && marcar(a.dataset.bump)); a.addEventListener("pointerleave", () => marcar(fixo)); });
  }
}

/* ---------- apuração ao vivo ----------
   data/<ano>/aovivo.json, atualizado durante a leitura das notas:
   { aoVivo, atualizado (ISO), encerrado, jurados, regra ("descarte"|"descarte2"|"soma"), quesitos e curtos (na ordem de leitura),
     desempate (índices), fonte, escolas: { slug: { notas: [[notas do 1º quesito lido], [...]] } }, penalidades: { slug: pontos } }
   Durante a apuração o serviço (functions/api/aovivo.js, no Cloudflare Pages) lê as notas do arquivo público que o g1 usa na página dele,
   com o formulário do Tally como reserva. A página consulta a cada 30 s; o gráfico anda até o último quesito lido. Em #/<ano>/ao-vivo, simulação com uma apuração já encerrada. */
const AV_INTERVALO = 30000;
const AV_SERVICO = "https://acervo-carnaval.pages.dev/api/aovivo";  /* functions/api/aovivo.js, no Cloudflare Pages */
const somaQ = (ns, nj, regra) => {
  if (!ns || !ns.length) return 0;
  const tot = ns.reduce((a, b) => a + b, 0);
  if (regra === "soma" || ns.length < nj) return tot;
  const lo = ns.indexOf(Math.min(...ns)); let d = ns[lo];
  if (regra === "descarte2") { const hi = ns.findIndex((v, i) => i !== lo && v === Math.max(...ns)); d += ns[hi]; }
  return Math.round((tot - d) * 100) / 100;
};
function estadoAoVivo(av) {
  const nj = av.jurados || 4, regra = av.regra || "descarte", slugs = Object.keys(av.escolas), nq = av.quesitos.length;
  /* cada escola traz as notas de cada quesito (notas) ou só a soma já com o descarte (totais, como lança o formulário) */
  const nNotas = (s, q) => { const e = av.escolas[s]; return e.totais ? (e.totais[q] != null ? nj : 0) : ((e.notas || [])[q] || []).length; };
  const somaDe = (s, q) => { const e = av.escolas[s]; return e.totais ? (e.totais[q] ?? 0) : somaQ((e.notas || [])[q], nj, regra); };
  let lidos = 0; while (lidos < nq && slugs.every(s => nNotas(s, lidos) >= nj)) lidos++;
  const parcial = lidos < nq && slugs.some(s => nNotas(s, lidos) > 0);
  /* posições e gráfico só mudam com o quesito inteiro lido: no meio de um quesito, quem já teve as notas lidas estaria 30 pontos à frente das outras */
  const passos = lidos;
  const ap = { quesitos: av.quesitos.slice(0, passos), desempate: (av.desempate || []).filter(i => i < passos),
    escolas: Object.fromEntries(slugs.map(s => [s, { totais: Array.from({ length: passos }, (_, q) => somaDe(s, q)) }])) };
  const lidasNoAtual = parcial ? slugs.filter(s => nNotas(s, lidos) >= nj).length : 0;
  const atual = parcial ? Object.fromEntries(slugs.filter(s => nNotas(s, lidos) > 0).map(s => [s, { soma: somaDe(s, lidos), completa: nNotas(s, lidos) >= nj }])) : {};
  return { ap, passos, lidos, parcial, lidasNoAtual, atual, nEsc: slugs.length, nq };
}
function aoVivoHTML(av, idx, fotos, sim) {
  const st = estadoAoVivo(av), { ap, passos, nq } = st;
  const escolas = Object.fromEntries(idx.noites.flatMap(n => n.escolas).map(e => [e.slug, e]));
  const ordemDesfile = {}; idx.noites.forEach((n, ni) => n.escolas.forEach((e, k) => { ordemDesfile[e.slug] = ni * 100 + (e.ordem || k + 1); }));
  Object.keys(av.escolas).forEach((s, k) => { if (ordemDesfile[s] == null) ordemDesfile[s] = 900 + k; });
  const curto = (s) => NOME_CURTO[s] || CURTO[s] || (escolas[s] || {}).nome || s;
  const pen = av.penalidades || {};
  const et = passos ? etapasApuracao(ap, ordemDesfile) : [];
  const ult = et[passos - 1], ant = et[passos - 2];
  const ordem = ult ? ult.ord : Object.keys(av.escolas).sort((a, b) => ordemDesfile[a] - ordemDesfile[b]);
  const hora = av.atualizado ? new Date(av.atualizado).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
  const estado = av.encerrado ? `<span class="av-sel fim">Apuração encerrada</span>`
    : `<span class="av-sel"><i></i>${sim ? "Simulação" : "Ao vivo"}</span>${hora && !sim ? `<span class="av-hora">atualizado às ${hora}</span>` : ""}`;
  const etapa = !passos && !st.parcial ? `A leitura das notas ainda não começou. Esta página se atualiza sozinha.`
    : st.parcial ? `Lendo <strong>${esc(av.quesitos[st.lidos])}</strong>, quesito ${st.lidos + 1} de ${nq} · ${st.lidasNoAtual} de ${st.nEsc} escolas`
    : st.lidos < nq ? `<strong>${esc(av.quesitos[st.lidos - 1])}</strong> lido · ${st.lidos} de ${nq} quesitos` : `Todos os ${nq} quesitos lidos`;
  const linhas = ordem.map((s, i) => {
    const info = escolas[s] || { nome: s }, esc1 = (fotos[s] || {}).escudo;
    const pts = ult ? Math.round((ult.pts[s] - (pen[s] || 0)) * 100) / 100 : null;
    const d = ult && ant ? ant.pos[s] - ult.pos[s] : 0;
    const seta = d > 0 ? `<span class="av-d sobe" title="Subiu ${d}">▲${d}</span>` : d < 0 ? `<span class="av-d desce" title="Caiu ${-d}">▼${-d}</span>` : `<span class="av-d"></span>`;
    return `<li><a class="r-row" href="#/${year}/${s}" data-bump="${s}" style="--sc1:${corBarra(s, info.cores)}">
      <span class="r-pos">${ult ? `${i + 1}º` : "–"}</span>
      ${esc1 ? `<img class="t-escudo" src="${esc(esc1)}" alt="" loading="lazy">` : `<span class="t-escudo"></span>`}
      <span class="r-nome"><strong>${esc(info.nome)}</strong><span>${pts != null ? `${fmtPts(pts)} pontos` : `${ordemDesfile[s] % 100}ª a desfilar`}${pen[s] ? ` · −${fmtPts(pen[s])} de penalidade` : ""}${st.parcial ? (st.atual[s] ? ` · <b class="av-q">${esc((av.curtos || av.quesitos)[st.lidos])}: ${st.atual[s].completa ? fmtPts(st.atual[s].soma) : "lendo…"}</b>` : "") : ""}</span></span>
      ${seta}
    </a></li>`;
  }).join("");
  /* gráfico: o eixo já mostra todos os quesitos; a linha anda até o último lido */
  let grafico = "";
  if (passos) {
    const n = ordem.length;
    const W = Math.round(Math.min(760, Math.max(320, larguraUtil() - 8))), estreito = W < 520;
    const padL = estreito ? 34 : 46, padR = estreito ? 112 : 140, padT = 18, rowH = estreito ? 30 : 34, H = padT + (n - 1) * rowH + (estreito ? 84 : 72);
    const stepX = (W - padL - padR) / (nq - 1), X = (k) => padL + k * stepX, Y = (p) => padT + (p - 1) * rowH;
    const rh = estreito ? 9 : 11;
    const lines = ordem.map(s => {
      const info = escolas[s] || {}, cor = corBarra(s, info.cores), esc1 = (fotos[s] || {}).escudo;
      const d = et.map((e, k) => (k ? "L" : "M") + X(k).toFixed(1) + " " + Y(e.pos[s])).join(" ");
      const dots = et.map((e, k) => `<circle cx="${X(k).toFixed(1)}" cy="${Y(e.pos[s])}" r="3.4"><title>${esc(info.nome)} · depois de ${esc(av.quesitos[k])}: ${e.pos[s]}º, ${fmtPts(e.pts[s])} pts</title></circle>`).join("");
      const pf = ult.pos[s];
      return `<g class="b-esc" data-bump="${s}" data-ys="${et.map(e => Y(e.pos[s])).join(",")}" style="--sc1:${cor}" tabindex="0">
        <g class="b-trilha" clip-path="url(#b-rev)"><path class="b-hit" d="${d}"/><path class="b-line" d="${d}"/>${dots}</g>
        <g class="b-head" transform="translate(${X(passos - 1)} ${Y(pf)})"><circle class="b-ring" r="${rh + 1.5}"/>${esc1 ? `<clipPath id="bh-${s}"><circle r="${rh}"/></clipPath><image href="${esc(esc1)}" x="${-rh}" y="${-rh}" width="${2 * rh}" height="${2 * rh}" clip-path="url(#bh-${s})" preserveAspectRatio="xMidYMid meet"/>` : ""}</g>
        <text class="b-nome" x="${X(passos - 1) + rh + 6}" y="${Y(pf) + 4}">${pf}º ${esc(curto(s))}</text>
      </g>`;
    }).join("");
    const eixo = (av.curtos || av.quesitos).map((q, k) => `<text class="b-eixo${k >= passos ? " futuro" : ""}" x="${X(k) + 4}" y="${Y(n) + 18}" transform="rotate(${estreito ? -55 : -35} ${X(k) + 4} ${Y(n) + 18})"><title>${esc(av.quesitos[k])}</title>${esc(q)}</text>`).join("");
    const grade = av.quesitos.map((_, k) => `<line class="b-grade${k >= passos ? " futuro" : ""}" x1="${X(k)}" x2="${X(k)}" y1="${padT - 8}" y2="${Y(n) - rowH + 8}"/>`).join("");
    window.__bumpResumo = Object.fromEntries(ordem.map(s => { const ps = et.map(e => e.pos[s]);
      return [s, `<strong>${esc((escolas[s] || {}).nome || s)}</strong>: ${ps[0]}º depois de ${esc(av.quesitos[0])}; agora em ${ps[passos - 1]}º. Melhor posição até aqui: ${Math.min(...ps)}º.`]; }));
    window.__bumpQuesitos = av.quesitos;
    grafico = `<h3 class="sub-h">Gráfico</h3>
    <p class="small-lead">Posição de cada escola depois de cada quesito, na ordem da leitura. A linha anda quando todas as escolas tiverem as notas do quesito lidas. Toque numa escola para destacar a trajetória dela.</p>
    <div class="bump-wrap"><svg class="bump ao-vivo${estreito ? " estreito" : ""}" viewBox="0 0 ${W} ${H}" data-x0="${X(0)}" data-step="${stepX}" data-nq="${passos}" role="img" aria-label="Evolução das posições durante a apuração"><defs><clipPath id="b-rev"><rect class="b-rev" x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>${grade}${lines}${eixo}</svg></div>
    <div class="bump-status"><span class="bump-etapa" aria-live="off"></span><button type="button" class="pill bump-replay" hidden>${ICO_REPLAY} Ver de novo</button></div>
    <p class="bump-resumo" aria-live="polite"></p>`;
  }
  return `<section class="bloco resultado av" data-passos="${passos}">
    <div class="av-top">${estado}</div>
    <h2 class="bloco-tit">Apuração${av.encerrado ? "" : " ao vivo"}</h2>
    <p class="av-etapa" aria-live="polite">${etapa}</p>
    <ol class="ranking">${linhas}</ol>
    ${grafico}
    <p class="fonte">${sim ? `Simulação com as notas reais da apuração de ${anoNum(year)}, lidas uma escola por vez. ` : ""}A classificação considera os quesitos já lidos por inteiro. O resultado oficial é o mapa de notas da liga.</p>${av.fonte ? fonteDobra(esc(av.fonte) + ".") : ""}
  </section>`;
}
/* liga a seção ao vivo: desenha, anima só o trecho novo e busca atualizações */
function ligarAoVivo(idx, fotos, fonte, sim) {
  let ultimo = "", passosAntes = 0;
  const desenhar = (av) => {
    const chave = JSON.stringify(av.escolas) + av.encerrado; if (chave === ultimo) return; ultimo = chave;
    const velho = app.querySelector(".av"); if (!velho) return false;
    const y = window.scrollY, foco = velho.querySelector(".bump.foco .b-esc.on");
    velho.outerHTML = aoVivoHTML(av, idx, fotos, sim);
    window.scrollTo(0, y);
    const svg = app.querySelector(".av .bump"), passos = +app.querySelector(".av").dataset.passos;
    if (svg) { ligarBump(!passosAntes ? 0 : Math.min(passosAntes, passos) - 1, passosAntes > 0); if (foco) svg.querySelector(`.b-esc[data-bump="${foco.dataset.bump}"]`)?.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
    passosAntes = passos;
  };
  const tick = async () => {
    if (!app.querySelector(".av")) return clearInterval(timer);
    try { const av = await fonte(); if (av) desenhar(av); if (av && av.encerrado) clearInterval(timer); } catch (e) {}
  };
  const timer = setInterval(tick, sim ? 900 : AV_INTERVALO);
  tick();
}
/* simulação: revela a apuração encerrada de um ano, uma escola por vez em cada quesito */
function simulacaoAoVivo(apu, idx) {
  const slugs = Object.keys(apu.escolas), nq = apu.quesitos.length, nj = apu.jurados || 4;
  let passo = 0; const total = nq * slugs.length;
  /* as notas são lidas na ordem dos desfiles */
  const od = {}; idx.noites.forEach((n, ni) => n.escolas.forEach((e, k) => { od[e.slug] = ni * 100 + (e.ordem || k + 1); }));
  const ordem = slugs.slice().sort((a, b) => (od[a] ?? 999) - (od[b] ?? 999));
  return async () => {
    if (passo > total) return null;
    const esc_ = Object.fromEntries(slugs.map(s => [s, { notas: [] }]));
    for (let i = 0; i < passo; i++) { const q = Math.floor(i / slugs.length), s = ordem[i % slugs.length]; esc_[s].notas[q] = apu.escolas[s].notas[q]; }
    passo++;
    return { aoVivo: true, encerrado: passo > total, jurados: nj, regra: apu.regra || "descarte", quesitos: apu.quesitos, curtos: apu.curtos, desempate: apu.desempate, escolas: esc_ };
  };
}

/* ---------- escola ---------- */
const TABS = [
  ["sinopse", "Sinopse"], ["justificativa", "Justificativa"], ["por-tras", "Por trás do enredo"], ["alas", "Alas"], ["alegorias", "Alegorias"],
  ["roteiro", "Roteiro"], ["samba", "Samba"], ["casais", "Casais & Comissão"], ["ficha", "Ficha técnica"], ["pesquisa", "Pesquisa"], ["jurados", "Jurados"], ["publico", "Público"],
];
/* Escudo no topo do desfile (dados de tools/escudos_disco.py):
   livre  = desenho com contorno fechado (redondo ou de escudo): recortado, sem disco; se a borda ou o
            desenho se parecem com a cor do topo, ganha um contorno claro fino para não sumir;
   disco  = desenho com partes soltas (letreiro, estrelas, ramos): disco branco de aro fino;
   cartão = fundo próprio colorido ou foto: cartão de cantos arredondados, sem recorte. */
function escudoTopo(src, nome, info, c1) {
  const img = `<img class="logo" src="${esc(src)}" alt="${esc(nome)}" data-zoom data-cap="${esc(nome)}">`;
  if (!info) return `<span class="logo-disco">${img}</span>`;
  if (info.m === "c") return `<span class="logo-cartao">${img}</span>`;
  if (info.m === "l") {
    let some = false;
    if (/^#[0-9a-f]{6}$/i.test(c1)) {
      const n = parseInt(c1.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
      const perto = (pal) => (pal || []).reduce((s, [h, w]) => { const m = parseInt(h.slice(1), 16);
        return s + (Math.hypot((m >> 16) - r, ((m >> 8) & 255) - g, (m & 255) - b) < 110 ? w : 0); }, 0);
      some = perto(info.p) >= 0.3 || perto(info.a) >= 0.45;
    }
    return `<span class="logo-livre${some ? " contorno" : ""}">${img}</span>`;
  }
  return `<span class="logo-disco" style="--k:${(info.k * 0.94).toFixed(3)}">${img}</span>`;
}
/* letra do samba: aceita um verso por item (com "" separando estrofes) ou uma estrofe por item
   com os versos separados por quebra de linha; devolve sempre um verso por item, com "" entre estrofes */
function versosLetra(letra) {
  if (!letra.some(l => l.includes("\n"))) return letra;
  const out = [];
  letra.forEach((estrofe, i) => { if (i && out[out.length - 1] !== "") out.push("");
    estrofe.split("\n").forEach(v => out.push(v.trim())); });
  return out;
}
async function renderSchool(slug, tab, item) {
  if (!GLOBOPLAY) GLOBOPLAY = await getJSON("data/globoplay.json").catch(() => ({}));
  const [e, links, imgs, audio, jurados, ix, classif, escK, anK] = await Promise.all([
    getDesfile(year, slug), getJSON("data/links.json"), getJSON("data/imagens.json"),
    getJSON(`data/${year}/audio.json`).catch(() => ({})),
    getJSON(`data/${year}/jurados.json`).catch(() => null),
    getJSON(`data/${year}/index.json`),
    getJSON(`data/${year}/classificacao.json`).catch(() => ({})),
    getJSON("data/escudo-k.json").catch(() => ({})),
    getJSON("data/analises-k.json").catch(() => ({})),
  ]);
  /* "Por trás do enredo": só nos desfiles que têm leitura crítica escrita */
  e.temAnalise = (anK[year] || []).includes(slug);
  if (tab === "por-tras") e.analise = e.temAnalise ? await getJSON(`data/analises/${year.replace(/-?\d{4}$/, "") || "rj"}-${year.slice(-4, -1)}0.json`).catch(() => null) : null;
  const hist = await getJSON(`data/historico-${cidadeDoAno().slug}.json`).catch(() => ({}));
  e.audio = audio[slug] || {};
  /* narrações guardadas nas releases do GitHub: se houver espelho com tipo audio/mpeg (melhor no iPhone), usa ele */
  if (AUDIO_CDN) for (const k in e.audio) { const a = e.audio[k]; if (/\/releases\/download\//.test(a.src)) e.audio[k] = { ...a, src: AUDIO_CDN + a.src.split("/").pop(), orig: a.src }; }
  e.links = Object.assign({}, e.links, (links[year] || {})[slug]);
  e.fotos = (imgs[year] || {})[slug] || {};
  e.jurados = jurados;
  e.noiteIdx = ix.noites.findIndex(n => n.escolas.some(x => x.slug === slug));
  e.classif = classif[slug] || null;
  document.title = `${e.nome} · Carnaval ${anoNum(year)} · Acervo Carnaval`;
  const cores = coresDe(slug, e.cores);
  const [c1, c2] = cores;
  const onC1 = lum(c1) > 0.3 ? "#111" : "#fff";
  document.body.style.setProperty("--c1", c1); document.body.style.setProperty("--on-c1", onC1);
  const same = $("#schoolRoot") && $("#schoolRoot").dataset.slug === `${year}/${slug}`;
  if (!same) {
    app.innerHTML = `
    <div id="schoolRoot" data-slug="${year}/${slug}" style="--c1:${c1};--on-c1:${onC1};--c2:${c2}">
      <section class="school-hero"><div class="inner">
        <div>
          <div class="crumbs"><a href="#/${year}">${anoNum(year)}</a></div>
          <h1>${esc(e.nome)}</h1>
          ${e.enredo ? `<p class="enredo">“${esc(e.enredo)}”</p>` : e.web && e.web.previa ? `<p class="enredo enredo-breve">Enredo ainda não reunido no acervo</p>` : ""}
          ${e.horsConcours ? `<div class="placing"><span class="pos">Hors-concours</span><span class="pts">desfilou sem julgamento: sem disputa de título e sem rebaixamento${fonteCampo(e, "horsConcours")}</span></div>` : e.classif ? `<a class="placing${e.classif.pos === 1 || e.classif.campea ? " champ" : ""}" href="#/${year}" data-ir-res title="Ver a classificação completa de ${anoNum(year)}">
            <span class="pos">${e.classif.pos === 1 || e.classif.campea ? "Campeã" : `${e.classif.pos}º lugar`}</span>
            <span class="pts">${e.classif.pontos ? `${esc(e.classif.pontos)} pontos` : ""}${e.classif.campea ? ` · ${e.classif.pos}º na apuração, título dividido` : e.classif.dividido ? " · título dividido" : ""}${e.classif.desempate ? ` · desempate em ${esc(e.classif.desempate)}` : ""}${e.classif.pos <= 6 && !compIdx(year) && +anoNum(year) >= 1984 ? " · Desfile das Campeãs" : ""}${e.classif.rebaixada ? (+year >= 2026 ? " · rebaixada para a Série Ouro" : " · rebaixada") : ""}</span>
          </a>` : e.web && e.web.previa ? `<div class="placing breve"><span class="pos">Resultado em breve</span><span class="pts">Desfile: ${esc(e.noiteNome.toLowerCase())}</span></div>` : ""}
          <dl>
            ${e.carnavalesco ? `<div><dt>Carnavalesco(s)</dt><dd>${linkCarnav(e.carnavalesco)}${fonteCampo(e, "carnavalesco")}</dd></div>` : ""}
            ${e.presidente ? `<div><dt>Presidente</dt><dd>${presidencia(e.presidente)}${fonteCampo(e, "presidente")}</dd></div>` : ""}
            ${e.samba.interprete ? `<div><dt>Intérprete</dt><dd>${linkPessoa(e.samba.interprete.replace(/\s*\((participa[çc][ãa]o especial|int[ée]rprete|cantor|puxador)[^)]*\)/gi, ""), "interprete")}${fonteCampo(e, "interprete")}</dd></div>` : ""}
            ${escolaAtiva(((hist || {})[slug] || {}).l) ? `<div><dt>Quadra</dt><dd><a class="quadra" href="${linkQuadra(e.nome, cidadeDoAno().nome)}" target="_blank" rel="noopener">${ICO_PINO} Ver no mapa</a></dd></div>` : ""}
          </dl>
          <div class="actions acoes-topo">${+anoNum(year) <= ANO_ATUAL && temResultadoAno(year) ? (() => { const v = viDe(slug, year).has(year); return `<button type="button" class="pill vi-des" data-vi-des aria-pressed="${v}">${ICO_OLHO}<span>${v ? "Visto" : "Já vi?"}</span></button>`; })() : ""}${assistirHTML(e, year)}</div>
        </div>
        ${e.fotos.capa ? `<figure class="capa"><img src="${esc(e.fotos.capaM || e.fotos.capa)}" data-full="${esc(e.fotos.capa)}" alt="Arte do enredo “${esc(e.enredo)}”" data-zoom data-cap="${esc(e.enredo)}"></figure>` : e.fotos.pavilhao ? `<span class="logo-disco"><img class="logo bandeira" src="${esc(e.fotos.pavilhaoM || e.fotos.pavilhao)}" data-full="${esc(e.fotos.pavilhao)}" alt="Pavilhão da ${esc(e.nome)} em ${anoNum(year)}" data-zoom data-cap="Pavilhão da ${esc(e.nome)}, Carnaval ${anoNum(year)}"></span>` : e.fotos.escudo ? escudoTopo(e.fotos.escudo, e.nome, escK[e.fotos.escudo], c1) : ""}
      </div>${stripe(cores)}</section>
      <nav class="tabs" id="tabs"></nav>
      <section class="panel" id="panel"></section>
      ${fimEscola(e, slug, ix, imgs)}
    </div>`;
    window.scrollTo(0, 0);
  }
  if (e.web) e.web.atual = e.web[tab] || e.web.escola;
  const breve = (e.web && e.web.breve) || [];
  $("#tabs").innerHTML = TABS.filter(([k]) => k === "por-tras" ? e.temAnalise : k === "publico" ? tab === k || PUB_ON : k === "roteiro" ? !!(e.roteiroTexto && e.roteiroTexto.length && !e.fantasias.length) : !e.web || ["sinopse", "samba", "ficha"].includes(k) || (k === "alas" && e.fantasias.length) || (k === "alegorias" && e.alegorias.length) || (k === "justificativa" && e.justificativa.length) || (k === "pesquisa" && e.pesquisa.length) || breve.includes(k) || (k === "jurados" && e.jurados && (!e.jurados.porEscola || e.jurados.porEscola[e.slug]))).map(([k, l]) => `<a href="#/${year}/${slug}/${k}" class="${k === tab ? "on" : ""}${breve.includes(k) ? " breve" : ""}">${l}${breve.includes(k) ? ` <small>(em breve)</small>` : ""}</a>`).join("");
  const on = $("#tabs .on"), tb = $("#tabs"); if (on) tb.scrollLeft = on.offsetLeft - (tb.clientWidth - on.offsetWidth) / 2;  /* só rola a barra de lado; scrollIntoView descia a página até as abas */
  const panel = $("#panel");
  const R = { sinopse: pSinopse, justificativa: pJust, "por-tras": pPorTras, alas: pCards, alegorias: pCards, casais: pCasais, samba: pSamba, roteiro: x => x.roteiro && x.roteiro.length ? pRoteiro(x) : pRoteiroTexto(x), ficha: pFicha, pesquisa: pPesquisa, jurados: pJurados, publico: () => "" }[tab] || pSinopse;
  panel.innerHTML = breve.includes(tab) ? pBreve(e, tab) : R(e, tab);
  wirePanel(e, tab, panel);
  ligaPublico(e, slug, tab, panel);
  if (same && !item) window.scrollTo({ top: panel.getBoundingClientRect().top + scrollY - 140 });
  if (item) { const el = document.getElementById(item); el && setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 60); }
  tts.attachView(e);
}

/* quadra da escola: busca no Google Maps pelo nome (o acervo não guarda endereços); só para escolas que desfilaram nos últimos anos */
const linkQuadra = (nome, cidade) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Quadra ${nome}, ${cidade}`)}`;
const escolaAtiva = hl => (hl || []).some(r => +anoNum(r.a) >= new Date().getFullYear() - 3);
const ICO_PINO = `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`;
/* carnavalescos: cada nome vira um link para a página dele no acervo (#/carnavalesco/<slug>); "Comissão de Carnaval" fica como texto
   e os nomes entre parênteses ganham link. O slug é o mesmo de tools/carnavalescos.py: sem acentos, sem parênteses, sem letras dobradas */
const slugCarnav = n => n.replace(/\(.*?\)/g, "").replace(/\s*-?\s*["“][^"”]*["”]/g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z ]/g, "").replace(/(.)\1/g, "$1").trim().split(/\s+/).join("-");
const NAO_PESSOA = /^(comiss[ãa]o de carnaval|departamento|diretoria|de carnaval$|a turma|n[ãa]o informad|pastoras|coro\b|ala musical|equipe|diversos|v[áa]rios)/i;
function partesCarnav(txt) {
  const partes = [], seps = [];
  let prof = 0, ini = 0;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (ch === "(") prof++; else if (ch === ")") prof = Math.max(0, prof - 1);
    else if (!prof) { const m = /^(\s*[,;]\s*|\s+e\s+|\s*&\s*|\s*\/\s*)/.exec(txt.slice(i)); if (m) { partes.push(txt.slice(ini, i)); seps.push(m[1]); i += m[1].length - 1; ini = i + 1; } }
  }
  partes.push(txt.slice(ini));
  return { partes, seps };
}
/* só os nomes de pessoas, sem "Comissão de Carnaval" e sem "(in memoriam)" */
const nomesCarnav = txt => partesCarnav(txt || "").partes.flatMap(p => { const t = p.trim();
  const com = /^Comiss[ãa]o de Carnaval\s*\((.*)\)\s*$/i.exec(t); if (com) return nomesCarnav(com[1]);
  return !t || NAO_PESSOA.test(t) ? [] : [t.replace(/\s*\(in memori(?:am|an)\)/i, "").trim()]; });
const linkPessoa = (txt, tipo) => linkCarnav(txt, tipo);
/* presidência dividida entre várias pessoas: só "Presidência compartilhada ▾"; um toque abre a lista logo abaixo */
function presidencia(txt) {
  const ps = partesCarnav(txt).partes.map(p => p.trim()).filter(Boolean);
  if (ps.length < 2) return linkPessoa(txt, "presidente");
  return `<details class="dd-multi"><summary>Presidência compartilhada</summary><ul>${ps.map(p => `<li>${linkPessoa(p, "presidente")}</li>`).join("")}</ul></details>`;
}
function linkCarnav(txt, tipo = "carnavalesco") {
  const { partes, seps } = partesCarnav(txt);
  const um = p => { const t = p.trim(); if (!t) return esc(p);
    const com = /^(Comiss[ãa]o de Carnaval)\s*\((.*)\)\s*$/i.exec(t);
    if (com) return `${esc(com[1])} (${linkCarnav(com[2].trim(), tipo)})`;
    if (NAO_PESSOA.test(t)) return esc(t);
    const s = slugCarnav(t.replace(/\(in memori(?:am|an)\)/i, ""));
    return s ? `<a class="carnav" href="#/${tipo}/${s}" title="Todos os carnavais de ${esc(t)}">${esc(t)}</a>` : esc(t); };
  return partes.map((p, i) => um(p) + (i < seps.length ? esc(seps[i]) : "")).join("");
}

/* ---------- carnavalescos: todos os carnavais de cada um (data/carnavalescos.json, gerado por tools/carnavalescos.py) ---------- */
const MARCA_CARNAV = r => ({ c: r[5].includes("c"), r: r[5].includes("r"), pv: r[5].includes("v") });
const PESSOAS = {
  carnavalesco: { arq: "data/carnavalescos.json", um: "Carnavalesco", varios: "Carnavalescos", busca: "carnavalesco", parceria: "Dividiu a assinatura com",
    fonte: "os créditos de carnavalesco de cada desfile no acervo" },
  presidente: { arq: "data/presidentes.json", um: "Presidente", varios: "Presidentes", busca: "presidente escola de samba", parceria: "Dividiu a presidência com",
    fonte: "o nome do presidente de cada escola registrado no acervo" },
  interprete: { arq: "data/interpretes.json", um: "Intérprete", varios: "Intérpretes", busca: "intérprete samba-enredo", parceria: "Dividiu o microfone com",
    fonte: "o intérprete do samba-enredo de cada desfile registrado no acervo" } };
async function renderPessoa(tipo, s, fEsc, fSp) {
  const T = PESSOAS[tipo], d = await getJSON(T.arq);
  s = slugCarnav(s.replace(/-/g, " ")) || s; /* aceita endereço digitado com acentos ou letras dobradas */
  s = d.x[s] || s;
  const v = d.p[s];
  clearSchoolColors();
  if (!v) {
    const nome = s.split("-").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
    document.title = `${T.um} · Acervo Carnaval`;
    app.innerHTML = `<section class="tit-head"><div class="crumbs"><a href="#/">Acervo</a> › <a href="#/${tipo}">${T.varios}</a></div>
      <div class="tit-id"><div><h1>${esc(nome)}</h1><p class="tit-conta">Este nome ainda não aparece nos carnavais do acervo.</p></div></div></section>
      <p><a class="pill" href="https://www.google.com/search?q=${encodeURIComponent(nome + " " + T.busca)}" target="_blank" rel="noopener">Pesquisar no Google</a></p>`;
    window.scrollTo(0, 0); return;
  }
  const todos = v.l.map(r => ({ a: r[0], slug: r[1], escola: r[2], e: r[3], p: r[4], ...MARCA_CARNAV(r), com: r[6] }))
    .sort((x, y) => anoNum(y.a) - anoNum(x.a) || cidadeDe(x.a).slug.localeCompare(cidadeDe(y.a).slug) || compIdx(x.a) - compIdx(y.a));
  /* página da pessoa numa escola só: #/<tipo>/<pessoa>/<escola>[/sp] */
  const naEsc = r => r.slug === fEsc && !!SPde(r.a) === !!fSp;
  const l = fEsc && todos.some(naEsc) ? todos.filter(naEsc) : todos, filtro = l !== todos;
  const nomeEsc = filtro ? l[0].escola : "";
  const feitos = l.filter(r => !r.pv);
  const titEsp = feitos.filter(r => r.c && !compIdx(r.a)), titAc = feitos.filter(r => r.c && compIdx(r.a));
  const anosN = feitos.map(r => +anoNum(r.a)), ini = Math.min(...anosN), fim = Math.max(...anosN);
  const cidades = [...new Set(l.map(r => cidadeDe(r.a).nome))];
  /* escolas, da mais frequente para a menos */
  const esc_ = {}; todos.forEach(r => { const k = r.slug + (SPde(r.a) ? "/sp" : ""); (esc_[k] ||= { nome: r.escola, slug: r.slug, sp: SPde(r.a), n: 0, t: 0 }).n++; if (r.c && !r.pv) esc_[k].t++; });
  const escolas = Object.values(esc_).sort((a, b) => b.n - a.n || b.t - a.t || a.nome.localeCompare(b.nome));
  /* parceiros: com quem dividiu a assinatura */
  const parc = {}; l.forEach(r => r.com.forEach(c => { if (d.p[c]) parc[c] = (parc[c] || 0) + 1; }));
  const parceiros = Object.entries(parc).sort((a, b) => b[1] - a[1] || d.p[a[0]].n.localeCompare(d.p[b[0]].n));
  const nomeCom = r => r.com.filter(c => d.p[c]).map(c => `<a href="#/${tipo}/${c}">${esc(d.p[c].n)}</a>`);
  const linha = r => {
    const pos = r.pv ? `<span class="hc-pos hc-pv">em breve</span>` : r.p ? `<span class="hc-pos${r.c ? " hc-camp" : ""}${r.r ? " hc-reb" : ""}">${r.p}º</span>` : `<span class="hc-pos hc-sem">–</span>`;
    const com = nomeCom(r);
    return `<li class="${compIdx(r.a) ? "hc-ac" : ""}">${pos}
      <span class="hc-ano"><a href="#/${r.a}">${anoNum(r.a)}</a></span>
      <span class="hc-txt">${r.e ? `<a href="#/${r.a}/${r.slug}">${esc(r.e)}</a>` : `<a class="tit-sem" href="#/${r.a}/${r.slug}">Enredo não registrado</a>`}
        <span class="hc-meta"><a class="cv-esc" href="#/escola/${r.slug}${SPde(r.a) ? "/sp" : ""}">${esc(r.escola)}</a> · ${esc(compDe(r.a).nome)}${cidades.length > 1 ? (SPde(r.a) ? " de SP" : " do Rio") : ""}${r.c && !r.pv ? " · <strong>campeã</strong>" : ""}${r.r ? " · rebaixada" : ""}${com.length ? ` · com ${com.join(", ").replace(/, ([^,]*)$/, " e $1")}` : ""}</span></span>
    </li>`; };
  const dec = {}; l.forEach(r => (dec[Math.floor(anoNum(r.a) / 10) * 10] ||= []).push(r));
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const linkEsc = e => `#/${tipo}/${s}/${e.slug}${e.sp ? "/sp" : ""}`;
  document.title = filtro ? `${v.n} na ${nomeEsc} · Acervo Carnaval` : `${v.n} · ${T.um.toLowerCase()} · Acervo Carnaval`;
  app.innerHTML = `
  <section class="tit-head cv-head">
    <div class="crumbs"><a href="#/">Acervo</a> › <a href="#/${tipo}">${T.varios}</a>${filtro ? ` › <a href="#/${tipo}/${s}">${esc(v.n)}</a>` : ""}</div>
    <div class="tit-id"><div><h1>${esc(v.n)}${filtro ? ` <span class="cv-na">na ${esc(nomeEsc)}</span>` : ""}</h1>
      <p class="tit-conta">${plural(l.length, "carnaval", "carnavais")} ${filtro ? `na ${esc(nomeEsc)}` : "no acervo"}${feitos.length ? `, de ${ini}${fim !== ini ? ` a ${fim}` : ""}` : ""} · ${cidades.join(" e ")}</p></div></div>
    <dl class="cv-num">
      <div><dt>Carnavais</dt><dd>${l.length}</dd></div>
      ${filtro ? "" : `<div><dt>Escolas</dt><dd>${escolas.length}</dd></div>`}
      <div><dt>Títulos</dt><dd>${titEsp.length}</dd></div>
      ${titAc.length ? `<div><dt>Acesso</dt><dd>${titAc.length}</dd></div>` : ""}
    </dl>
  </section>
  ${titEsp.length ? `<h2 class="hc-tit">Títulos no Grupo Especial</h2><ol class="titulos cv-tit">${titEsp.map(r => `<li><span class="tit-trofeu">${ICO_TROFEU}</span><span class="tit-ano">${anoNum(r.a)}</span>
    <span class="tit-txt"><span class="tit-enredo">${r.e ? `<a href="#/${r.a}/${r.slug}">${esc(r.e)}</a>` : `<span class="tit-sem">Enredo não registrado</span>`}</span><span class="tit-nota">${esc(r.escola)}${cidades.length > 1 ? ` · ${cidadeDe(r.a).nome}` : ""}${nomeCom(r).length ? ` · com ${nomeCom(r).join(", ").replace(/, ([^,]*)$/, " e $1")}` : ""}</span></span></li>`).join("")}</ol>` : ""}
  ${titAc.length ? `<p class="small-lead cv-ac">${plural(titAc.length, "título", "títulos")} nas divisões de acesso: ${titAc.map(r => `<a href="#/${r.a}/${r.slug}">${esc(r.escola)}, ${anoNum(r.a)}</a>`).join(" · ")}.</p>` : ""}
  ${filtro ? "" : `<h2 class="hc-tit">Escolas</h2>
  <ul class="cv-chips cv-dupla">${escolas.map(e => `<li><a href="${linkEsc(e)}" aria-label="${e.n} ${e.n === 1 ? "carnaval" : "carnavais"} de ${esc(v.n)} na ${esc(e.nome)}">${esc(e.nome)}<span class="cv-n">${e.n}${e.t ? ` · ${e.t} ${e.t === 1 ? "título" : "títulos"}` : ""}</span></a></li>`).join("")}</ul>`}
  ${parceiros.length ? `<h2 class="hc-tit">${T.parceria}</h2>
  <ul class="cv-chips">${parceiros.map(([c, n]) => `<li><a href="#/${tipo}/${c}">${esc(d.p[c].n)}<span>${n}</span></a></li>`).join("")}</ul>` : ""}
  <h2 class="hc-tit">${filtro ? `Carnavais na <a href="#/escola/${l[0].slug}${SPde(l[0].a) ? "/sp" : ""}">${esc(nomeEsc)}</a>` : "Todos os carnavais no acervo"}</h2>
  ${filtro ? "" : `<p class="small-lead">Do mais recente ao mais antigo, com a colocação quando a apuração está no acervo.</p>`}
  <div class="hc cv-lista">${Object.keys(dec).sort((a, b) => b - a).map((k, i) => `<details class="hc-dec"${i < 2 ? " open" : ""}><summary><span>Anos ${k}</span><span class="hc-n">${dec[k].length}</span></summary><ol class="hc-lista">${dec[k].map(linha).join("")}</ol></details>`).join("")}</div>
  <details class="fonte-d"><summary>Fonte</summary><p class="fonte">${T.fonte} (Livros Abre-Alas da LIESA, LIESA Memória, Galeria do Samba e Wikipédia, conforme o ano). Grafias diferentes do mesmo nome foram unificadas; nomes iguais de pessoas diferentes podem aparecer juntos.</p></details>`;
  window.scrollTo(0, 0);
}
async function renderPessoas(tipo) {
  const T = PESSOAS[tipo], d = await getJSON(T.arq);
  clearSchoolColors();
  document.title = `${T.varios} · Acervo Carnaval`;
  const lista = Object.entries(d.p).map(([s, v]) => { const f = v.l.filter(r => !r[5].includes("v"));
    return { s, n: v.n, q: v.l.length, t: f.filter(r => r[5].includes("c") && !compIdx(r[0])).length,
      ini: Math.min(...v.l.map(r => +anoNum(r[0]))), fim: Math.max(...v.l.map(r => +anoNum(r[0]))) }; })
    .sort((a, b) => b.t - a.t || b.q - a.q || a.n.localeCompare(b.n));
  const li = c => `<li data-n="${esc(fold(c.n))}"><a href="#/${tipo}/${c.s}"><b>${esc(c.n)}</b><span>${c.q} ${c.q === 1 ? "carnaval" : "carnavais"} · ${c.ini}${c.fim !== c.ini ? `–${c.fim}` : ""}${c.t ? ` · <strong>${c.t} ${c.t === 1 ? "título" : "títulos"}</strong>` : ""}</span></a></li>`;
  app.innerHTML = `
  <section class="tit-head"><div class="crumbs"><a href="#/">Acervo</a> › ${T.varios}</div>
    <div class="tit-id"><div><h1>${T.varios}</h1></div></div></section>
  <div class="filterbar"><input type="search" id="cvFiltro" placeholder="Procurar ${T.um.toLowerCase()}…" autocomplete="off"><span class="muted small" id="cvConta">${lista.length}</span></div>
  <ol class="cv-todos">${lista.map(li).join("")}</ol>`;
  app.oninput = ev => { if (ev.target.id !== "cvFiltro") return; const q = fold(ev.target.value.trim()); let n = 0;
    app.querySelectorAll(".cv-todos li").forEach(x => { const ok = !q || x.dataset.n.includes(q); x.hidden = !ok; n += ok; });
    $("#cvConta").textContent = n; };
  window.scrollTo(0, 0);
}

/* caixa "colabore": pede o material que falta, com o desfile já preenchido no formulário */
const FORM_ENVIO = "https://tally.so/r/laAY8k";
const linkEnvio = e => `${FORM_ENVIO}?desfile=${encodeURIComponent(`${e.nome} ${anoNum(year)}${compIdx(year) ? ` (${compDe(year).nome})` : ""}`)}`;
const colabBox = (e, oque) => `<div class="colab"><h3>Você tem ${esc(oque)} deste desfile?</h3><p>Ajude a completar o acervo. Conferimos cada envio antes de publicar e, se você quiser, damos o crédito a você.</p><a class="bt" href="${linkEnvio(e)}" target="_blank" rel="noopener">Enviar material</a></div>`;
/* fim da página da escola: compartilhar, a escola em outros carnavais e anterior/próxima da mesma noite */
function fimEscola(e, slug, ix, imgs) {
  storyAtual = { e, slug, chave: year };
  const fila = ix.noites.flatMap(n => n.escolas.map(x => ({ ...x, noite: n.nome })));
  const i = fila.findIndex(x => x.slug === slug);
  const ant = fila[i - 1], prox = fila[i + 1];
  const escudo = s => ((imgs[year] || {})[s] || {}).escudo;
  const nav = (x, lado) => x ? `<a class="pn-${lado}" href="#/${year}/${x.slug}">${escudo(x.slug) ? `<img src="${esc(escudo(x.slug))}" alt="" loading="lazy">` : ""}<span><small>${lado === "a" ? "← Anterior" : "Próxima →"}${x.ordem ? ` · ${x.ordem}ª` : ""}</small><b>${esc(x.nome)}</b></span></a>` : `<span></span>`;
  const outros = Object.keys(imgs).filter(a => RX_CHAVE.test(a) && cidadeDe(a) === cidadeDoAno() && imgs[a][slug] && imgs[a][slug].capa)
    .sort((x, y) => anoNum(y) - anoNum(x) || compIdx(x) - compIdx(y));
  const tit = encodeURIComponent(`${e.nome} ${anoNum(year)}: “${e.enredo}”`);
  /* endereço da página estática do desfile: a prévia do WhatsApp mostra capa, título e resumo */
  const urlDesfile = new URL(`d/${year}/${slug}/`, document.baseURI).href;
  const pedeArte = !e.fotos.capa ? `<p class="esc-arte">Não temos a arte do enredo deste desfile. <a href="${linkEnvio(e)}" target="_blank" rel="noopener">Tem? Envie para o acervo →</a></p>` : "";
  return `<section class="esc-fim">${pedeArte}
    <div class="esc-share"><p class="k">Compartilhar</p><div>
      <a class="pill" data-share href="https://wa.me/?text=${tit}%20${encodeURIComponent(urlDesfile)}" target="_blank" rel="noopener">WhatsApp</a>
      <button type="button" class="pill" data-copia="${esc(urlDesfile)}">Copiar link</button>
      ${e.fotos.capa || e.fotos.escudo ? `<button type="button" class="pill" data-story>Imagem para story</button>` : ""}</div></div>
    ${outros.length > 1 ? `<p class="k">${esc(e.nome)} em outros carnavais</p><div class="esc-outros">${outros.map(a => `<a href="#/${a}/${slug}"${a === year ? ` aria-current="page"` : ""}><img loading="lazy" src="${esc(imgs[a][slug].capaM || imgs[a][slug].capa)}" alt="Arte de ${anoNum(a)}"><span>${anoNum(a)}${compIdx(a) ? "*" : ""}</span></a>`).join("")}</div>
    <p class="esc-ver"><a href="#/escola/${slug}">Títulos e todos os carnavais →</a></p>` : `<p class="esc-ver"><a href="#/escola/${slug}">Títulos e todos os carnavais da escola →</a></p>`}
    <nav class="pn">${nav(ant, "a")}${nav(prox, "p")}</nav>
  </section>`;
}
app.addEventListener("click", ev => { const b = ev.target.closest("[data-copia]"); if (!b) return;
  const u = b.dataset.copia || location.href; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { b.textContent = "Link copiado"; setTimeout(() => b.textContent = "Copiar link", 1800); }).catch(() => prompt("Copie o link:", u)); });

/* arte da classificação do jurado (1080×1920): título, lista das escolas com escudo, nome e total, e a marca embaixo */
async function desenhaParcial(linhas, chave, escudoDe, nq) {
  const W = 1080, H = 1920, CX = W / 2, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d"), SER = '"J reto", Fraunces, Georgia, serif', SAN = "Inter, system-ui, sans-serif";
  await Promise.all(["800 80px Fraunces", '800 80px "J reto"', "500 40px Fraunces", "700 30px Inter", "500 30px Inter"].map(f => document.fonts.load(f, "J Aa").catch(() => {})));
  const carrega = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const ls = linhas.slice(0, 14);
  const [logo, ...escs] = await Promise.all([carrega("icon.svg"), ...ls.map(r => carrega(escudoDe(r.e.slug)))]);
  const INK = "#16140f", MUT = "#6f6a60", LINE = "#e4dfd4";
  x.fillStyle = "#f7f5f0"; x.fillRect(0, 0, W, H);
  const cab = (t, f, z, max, min = 24) => { do { x.font = f(z); if (x.measureText(t).width <= max) break; z -= 2; } while (z > min); return z; };
  x.textAlign = "center"; x.fillStyle = MUT;
  const sub = `Carnaval ${anoNum(chave)} – ${cidadeDe(chave).nome}${compIdx(chave) ? ` · ${compDe(chave).nome}` : ""}`;
  cab(sub, z => `700 ${z}px ${SAN}`, 34, W - 160); x.fillText(sub, CX, 150);
  x.fillStyle = INK; x.font = `800 84px ${SER}`; x.fillText("Minha classificação", CX, 250);
  x.fillStyle = MUT; x.font = `500 30px ${SAN}`; x.fillText(`Pelas minhas notas de jurado · ${nq} quesitos`, CX, 305);
  const topo = 370, base = H - 230, lh = Math.min(100, (base - topo) / Math.max(ls.length, 1));
  ls.forEach((r, k) => {
    const y = topo + k * lh, cy = y + lh / 2, c = corLinha(r.e.slug, r.e.cores);
    if (k) { x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.moveTo(90, y); x.lineTo(W - 90, y); x.stroke(); }
    x.fillStyle = c; x.fillRect(90, y + lh * 0.2, 8, lh * 0.6);
    x.textAlign = "left"; x.fillStyle = r.pos === 1 ? "#c99a1e" : INK; x.font = `800 ${Math.round(lh * 0.42)}px ${SER}`; x.fillText(`${r.pos}º`, 118, cy + lh * 0.15);
    const im = escs[k], es = lh * 0.66;
    if (im) { const q = Math.min(es / im.width, es / im.height); x.drawImage(im, 230 + (es - im.width * q) / 2, cy - im.height * q / 2, im.width * q, im.height * q); }
    const nm = curto(r.e); x.fillStyle = INK; cab(nm, z => `700 ${z}px ${SAN}`, Math.round(lh * 0.34), W - 230 - es - 30 - 260, 20); x.fillText(nm, 230 + es + 28, cy + lh * 0.12);
    x.textAlign = "right"; x.fillStyle = INK; x.font = `800 ${Math.round(lh * 0.36)}px ${SER}`; x.fillText(fmtN(r.tot), W - 90, cy + lh * 0.1);
    if (r.n < nq) { x.fillStyle = MUT; x.font = `500 ${Math.round(lh * 0.2)}px ${SAN}`; x.fillText(`${r.n}/${nq} quesitos`, W - 90, cy + lh * 0.36); }
  });
  x.textAlign = "center";
  if (linhas.length > ls.length) { x.fillStyle = MUT; x.font = `500 28px ${SAN}`; x.fillText(`e mais ${linhas.length - ls.length}`, CX, base + 20); }
  x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.moveTo(140, H - 200); x.lineTo(W - 140, H - 200); x.stroke();
  x.font = `700 44px ${SER}`; const wA = x.measureText("Acervo ").width; x.font = `500 44px ${SER}`; const wC = x.measureText("Carnaval").width;
  const mx = CX - (80 + wA + wC) / 2;
  if (logo) x.drawImage(logo, mx, H - 150, 64, 64);
  x.textAlign = "left"; x.fillStyle = INK; x.font = `700 44px ${SER}`; x.fillText("Acervo", mx + 80, H - 102);
  x.fillStyle = MUT; x.font = `500 44px ${SER}`; x.fillText("Carnaval", mx + 80 + wA, H - 102);
  return new Promise(ok => cv.toBlob(ok, "image/png"));
}
/* imagem do desfile no formato Stories (1080×1920): tudo num eixo central — marca, arte, escudo, escola, enredo e colocação */
async function desenhaStory(e, slug, chave) {
  const W = 1080, H = 1920, CX = W / 2, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  const SER = '"J reto", Fraunces, Georgia, serif', SAN = "Inter, system-ui, sans-serif";
  await Promise.all(["800 80px Fraunces", '800 80px "J reto"', "italic 500 50px Fraunces", "500 40px Fraunces", "700 30px Inter", "500 30px Inter"].map(f => document.fonts.load(f, "J Aa").catch(() => {})));
  const carrega = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const [logo, capa, escudo] = await Promise.all([carrega("icon.svg"), carrega(e.fotos.capa || e.fotos.capaM), carrega(e.fotos.escudo)]);
  const cores = coresDe(slug, e.cores), INK = "#16140f", MUT = "#6f6a60", LINE = "#e4dfd4";
  x.fillStyle = "#f7f5f0"; x.fillRect(0, 0, W, H);
  /* faixa com as cores da escola, em partes iguais, no topo e no rodapé */
  const faixa = y => cores.forEach((c, k) => { x.fillStyle = c; x.fillRect(Math.round(k * W / cores.length), y, Math.ceil(W / cores.length) + 1, 18); });
  faixa(0); faixa(H - 18);
  const espaco = v => { try { x.letterSpacing = v; } catch (er) {} };
  const cabe = (t, fonte, tam, max, min = 24) => { let z = tam; do { x.font = fonte(z); if (x.measureText(t).width <= max) break; z -= 2; } while (z > min); return z; };
  const quebra = (t, max) => { const ps = t.split(/\s+/), ls = []; let l = ""; ps.forEach(w => { const n = l ? l + " " + w : w; if (x.measureText(n).width > max && l) { ls.push(l); l = w; } else l = n; }); if (l) ls.push(l); return ls; };
  const caixa = (im, bw, bh) => { const r = Math.min(bw / im.width, bh / im.height); return [im.width * r, im.height * r]; };
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  /* topo: só o carnaval e a cidade (e a divisão, fora do Grupo Especial) */
  const sub = `Carnaval ${anoNum(chave)} – ${cidadeDe(chave).nome}${compIdx(chave) ? ` · ${compDe(chave).nome}` : ""}`;
  x.fillStyle = INK; cabe(sub, z => `700 ${z}px ${SER}`, 50, W - 160, 28); x.fillText(sub, CX, 150);
  /* mede o bloco central para centralizá-lo na vertical entre o cabeçalho e o rodapé */
  const topoLivre = 220, baseLivre = H - 240, larg = W - 200;
  const temCapa = !!capa; let [cw, ch] = temCapa ? caixa(capa, W - 220, 860) : escudo ? caixa(escudo, 520, 520) : [0, 0];
  const escH = temCapa && escudo ? 120 : 0;
  let zN = cabe(e.nome, z => `800 ${z}px ${SER}`, 76, larg, 46), lsN = [e.nome];
  if (zN < 60 && e.nome.includes(" ")) { x.font = `800 62px ${SER}`; lsN = quebra(e.nome, larg).slice(0, 2); zN = Math.min(...lsN.map(l => cabe(l, z => `800 ${z}px ${SER}`, 62, larg, 40))); }
  let lsE = [], zE = 44;
  if (e.enredo) { x.font = `italic 500 44px Fraunces, Georgia, serif`; lsE = quebra(`“${e.enredo}”`, larg);
    if (lsE.length > 2) { zE = 38; x.font = `italic 500 38px Fraunces, Georgia, serif`; lsE = quebra(`“${e.enredo}”`, larg); }
    if (lsE.length > 3) { lsE = lsE.slice(0, 3); lsE[2] = lsE[2].replace(/\s*\S*$/, "…”"); } }
  const cl = e.classif, temCl = !!(cl && cl.pos);
  const resto = [escH ? 34 + escH : 0, 40 + lsN.length * zN * 1.1, lsE.length ? 14 + lsE.length * zE * 1.3 : 0, temCl ? 44 + 66 : 0].reduce((t, v) => t + v, 0);
  /* se o texto for longo, a arte encolhe para não encostar no rodapé */
  const folga = baseLivre - topoLivre - 40 - resto;
  if (ch > folga) { const k = folga / ch; cw *= k; ch *= k; }
  const alturas = [ch, resto];
  let y = topoLivre + Math.max(0, (baseLivre - topoLivre - alturas.reduce((t, v) => t + v, 0)) / 2);
  /* arte do enredo (ou o escudo, quando não há arte) */
  if (temCapa) {
    const cx0 = CX - cw / 2;
    x.save(); x.shadowColor = "rgba(0,0,0,.22)"; x.shadowBlur = 40; x.shadowOffsetY = 14;
    x.beginPath(); x.roundRect(cx0, y, cw, ch, 22); x.fillStyle = "#fff"; x.fill(); x.restore();
    x.save(); x.beginPath(); x.roundRect(cx0, y, cw, ch, 22); x.clip(); x.drawImage(capa, cx0, y, cw, ch); x.restore();
  } else if (escudo) x.drawImage(escudo, CX - cw / 2, y, cw, ch);
  y += ch;
  if (escH) { y += 34; const [w, h] = caixa(escudo, escH, escH); x.drawImage(escudo, CX - w / 2, y + (escH - h) / 2, w, h); y += escH; }
  /* escola */
  y += 40; x.fillStyle = INK; x.font = `800 ${zN}px ${SER}`;
  lsN.forEach((l, k) => x.fillText(l, CX, y + zN * 0.82 + k * zN * 1.1)); y += lsN.length * zN * 1.1;
  /* enredo */
  if (lsE.length) { y += 14; x.fillStyle = "#3a352c"; x.font = `italic 500 ${zE}px Fraunces, Georgia, serif`;
    lsE.forEach((l, k) => x.fillText(l, CX, y + zE * 0.95 + k * zE * 1.3)); y += lsE.length * zE * 1.3; }
  /* colocação: selo e pontos lado a lado, centralizados juntos */
  if (temCl) {
    y += 44;
    const camp = cl.pos === 1 || cl.campea, rot = camp ? "★ CAMPEÃ" : `${cl.pos}º LUGAR`, pts = cl.pontos ? `${cl.pontos} pontos` : "";
    espaco("3px"); x.font = `700 30px ${SAN}`; const tw = x.measureText(rot).width + 60; espaco("0px");
    x.font = `500 30px ${SAN}`; const pw = pts ? x.measureText(pts).width + 24 : 0;
    const bx = CX - (tw + pw) / 2;
    x.fillStyle = camp ? "#c99a1e" : corLinha(slug, e.cores); x.beginPath(); x.roundRect(bx, y, tw, 66, 33); x.fill();
    espaco("3px"); x.fillStyle = "#fff"; x.font = `700 30px ${SAN}`; x.fillText(rot, bx + tw / 2, y + 44); espaco("0px");
    if (pts) { x.textAlign = "left"; x.fillStyle = MUT; x.font = `500 30px ${SAN}`; x.fillText(pts, bx + tw + 24, y + 44); x.textAlign = "center"; }
  }
  /* rodapé */
  x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.moveTo(140, H - 200); x.lineTo(W - 140, H - 200); x.stroke();
  /* rodapé: só a marca do site, centralizada */
  x.font = `700 44px ${SER}`; const wA = x.measureText("Acervo ").width; x.font = `500 44px ${SER}`; const wC = x.measureText("Carnaval").width;
  const wM = 64 + 16 + wA + wC, mx = CX - wM / 2;
  if (logo) x.drawImage(logo, mx, H - 150, 64, 64);
  x.textAlign = "left"; x.fillStyle = INK; x.font = `700 44px ${SER}`; x.fillText("Acervo", mx + 80, H - 102);
  x.fillStyle = MUT; x.font = `500 44px ${SER}`; x.fillText("Carnaval", mx + 80 + wA, H - 102); x.textAlign = "center";
  return new Promise(ok => cv.toBlob(ok, "image/png"));
}
let storyAtual = null;
app.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-story]"); if (!b || !storyAtual) return;
  const { e, slug, chave } = storyAtual, rot = b.textContent; b.disabled = true; b.textContent = "Gerando…";
  try {
    const blob = await desenhaStory(e, slug, chave), nome = `${slug}-${anoNum(chave)}-story.png`;
    janelaImagem(blob, nome, `${e.nome} ${anoNum(chave)}`);
  } catch (er) { console.error(er); }
  b.disabled = false; b.textContent = rot;
});

const listenBtn = (id, label = "Ouvir") => `<button class="pill listen" data-listen="${id}">${ICON.play} <span>${label}</span></button>`;

function pBreve(e, tab) {
  const nome = (TABS.find(([k]) => k === tab) || [, ""])[1];
  const quando = cidadeDoAno().slug === "rj" && tab !== "jurados" ? `O Livro Abre-Alas ${anoNum(year)} da LIESA é publicado na semana do carnaval; ${nome.toLowerCase()} entra${tab === "casais" ? "m" : ""} no acervo assim que sair.` : `As justificativas dos jurados entram no acervo depois da apuração.`;
  return `<div class="sec-head"><h2>${esc(nome)}</h2></div><p class="empty">Em breve. ${quando}</p>`;
}
/* quem assina o texto do enredo, segundo o próprio livro (1988–1992) */
const autoriaHTML = e => e.autoriaTexto ? `<p class="autoria-texto">${esc(e.autoriaTexto.texto)} <span class="muted">(Livro Abre-Alas, p. ${e.autoriaTexto.pagina})</span></p>` : "";
/* "Como citar (ABNT)" no fim de cada texto: referência à fonte primária (livro, PDF ou página original), com a data de acesso */
const MES_ABNT = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
function citarHTML(e, page, sec, tipo) {
  const d = new Date(), acesso = `${d.getDate()} ${MES_ABNT[d.getMonth()]} ${d.getFullYear()}`, ano = anoNum(year);
  const cidade = /^sp-/.test(year) ? "São Paulo" : "Rio de Janeiro";
  const autor = e.nome.toLocaleUpperCase("pt-BR"), obra = `${tipo} do enredo “${e.enredo || ""}”`;
  let txt, html;
  if (e.livro && page && !(e.web && sec && e.web.fontes && e.web.fontes[sec])) {
    const org = (e.livro.editor || "LIESA").toLocaleUpperCase("pt-BR"), tit = e.livro.titulo || `Livro Abre-Alas ${ano}`, url = e.livro.url || e.livro.drive ? livroUrl(e, page) : "";
    txt = `${autor}. ${obra}. In: ${org}. ${tit}. ${cidade}: ${e.livro.editor || "LIESA"}, ${ano}. p. ${page}.${url ? ` Disponível em: ${url}.` : ""} Acesso em: ${acesso}.`;
    html = `${esc(autor)}. ${esc(obra)}. In: ${esc(org)}. <strong>${esc(tit)}</strong>. ${esc(cidade)}: ${esc(e.livro.editor || "LIESA")}, ${ano}. p. ${page}.${url ? ` Disponível em: ${esc(url)}.` : ""} Acesso em: ${acesso}.`;
  } else if (e.web) {
    const fonte = (sec && e.web.fontes && e.web.fontes[sec]) || e.web.fonte || `LIESA. Memória – Outros Carnavais ${ano}`, url = (sec && e.web.links && e.web.links[sec]) || e.web.atual || e.web.escola || "";
    txt = `${autor}. ${obra}. ${ano}. Fonte: ${fonte}.${url ? ` Disponível em: ${url}.` : ""} Acesso em: ${acesso}.`;
    html = esc(txt);
  } else if (e.pdf) {
    const tit = `Livro Abre-Alas ${ano}${e.noiteNome ? ` – ${e.noiteNome}` : ""}`, url = `${e.pdf}#page=${page || e.paginaInicial}`;
    txt = `${autor}. ${obra}. In: LIGA INDEPENDENTE DAS ESCOLAS DE SAMBA DO RIO DE JANEIRO (LIESA). ${tit}. Rio de Janeiro: LIESA, ${ano}.${page ? ` p. ${page}.` : ""} Disponível em: ${url}. Acesso em: ${acesso}.`;
    html = esc(txt).replace(esc(tit), `<strong>${esc(tit)}</strong>`);
  } else return "";
  return `<div class="citar"><button type="button" class="citar-abre" aria-expanded="false">Como citar (ABNT)</button><div class="abnt" hidden><p>${html}</p><button class="pill abnt-copia" type="button" data-cita="${esc(txt)}">${ICO_COPIA} <span>Copiar</span></button></div></div>`;
}
/* reedição sem sinopse própria: aponta a sinopse do desfile original, no próprio acervo */
const reedicaoHTML = e => { const o = e.web && e.web.original;
  return o ? `<div class="colab"><h3>Este enredo é uma reedição</h3><p>A sinopse do desfile original está no acervo: <a href="#/${esc(o.rota)}/sinopse">${esc(e.nome)} ${esc(o.ano)}</a>. A escola pode adaptar o texto na reedição.</p></div>` : ""; };
/* convite para a leitura crítica, logo abaixo do título da sinopse e da justificativa */
const chamaPorTras = e => e.temAnalise ? `<a class="an-chama" href="#/${year}/${esc(e.slug)}/por-tras"><span><b>Por trás do enredo</b><small>O que reparar neste texto</small></span></a>` : "";
function pSinopse(e) {
  /* livro antigo como fonte principal: se a sinopse veio da web e o livro tem o texto do enredo, o livro vem primeiro */
  if (e.livro && e.historico.length && e.sinopse.length && e.web && e.web.fontes && e.web.fontes.sinopse) return `
  <div class="sec-head"><h2>Texto do enredo</h2><div class="actions">${listenBtn("historico", "Ouvir texto")}</div></div>${chamaPorTras(e)}
  <div class="reading" data-read="historico" data-title="Texto do enredo · ${esc(e.nome)}">${toPara(e.historico, "clickable")}</div>
  ${autoriaHTML(e)}${source(e, e.paginas.historico)}${citarHTML(e, e.paginas.historico, null, "Texto")}
  <div class="sec-head"><h2>Sinopse (outra fonte)</h2><div class="actions">${listenBtn("sinopse", "Ouvir sinopse")}</div></div>
  <div class="reading" data-read="sinopse" data-title="Sinopse · ${esc(e.nome)}">${toPara(e.sinopse, "clickable")}</div>${source(e, null, "sinopse")}${citarHTML(e, null, "sinopse", "Sinopse")}`;
  const sin = e.sinopse.length ? e.sinopse : e.historico;
  const hist = e.sinopse.length ? e.historico : [];
  return `
  <div class="sec-head"><h2>${e.web && e.web.tituloSinopse && e.sinopse.length ? esc(e.web.tituloSinopse) : e.sinopse.length || !e.historico.length ? "Sinopse" : anoNum(year) <= 1989 ? "Texto do enredo" : "Histórico do enredo"}</h2><div class="actions">${e.sinopse.length || e.historico.length ? listenBtn("sinopse", "Ouvir sinopse") : ""}</div></div>${chamaPorTras(e)}
  <div class="reading" data-read="sinopse" data-title="Sinopse · ${esc(e.nome)}">${sin.length ? toPara(sin, "clickable") : (e.web ? reedicaoHTML(e) + colabBox(e, "a sinopse") : `<p class="empty">Sinopse não identificada automaticamente. Consulte o PDF.</p>`)}</div>
  ${sin === e.historico ? autoriaHTML(e) : ""}${source(e, e.paginas.sinopse || e.paginas.historico, "sinopse")}${sin.length ? citarHTML(e, e.paginas.sinopse || e.paginas.historico, "sinopse", e.sinopse.length || !e.historico.length ? "Sinopse" : anoNum(year) <= 1989 ? "Texto" : "Histórico") : ""}
  ${hist.length ? `<div class="sec-head"><h2>Histórico do enredo</h2><div class="actions">${listenBtn("historico", "Ouvir histórico")}</div></div>
    <div class="reading" data-read="historico" data-title="Histórico · ${esc(e.nome)}">${toPara(hist, "clickable")}</div>${autoriaHTML(e)}${source(e, e.paginas.historico)}${citarHTML(e, e.paginas.historico, null, "Histórico")}` : ""}`;
}
function pJust(e) {
  return `
  <div class="sec-head"><h2>Justificativa do enredo</h2>${listenBtn("justificativa", "Ouvir justificativa")}</div>${chamaPorTras(e)}
  <div class="reading" data-read="justificativa" data-title="Justificativa · ${esc(e.nome)}">${e.justificativa.length ? toPara(e.justificativa, "clickable") : `<p class="empty">Não identificada automaticamente. Consulte o PDF.</p>`}</div>
  ${source(e, e.paginas.justificativa, "justificativa")}${e.justificativa.length ? citarHTML(e, e.paginas.justificativa, "justificativa", "Justificativa") : ""}`;
}
/* estrelas e comentários (site/publico.js): a aba só aparece se o banco responder e se o desfile já aconteceu */
let PUB_ON = false, pubScript = null;
const carregaPublico = () => pubScript ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "publico.js"; s.onload = () => ok(window.Publico); s.onerror = () => { pubScript = null; no(new Error("publico.js")); }; document.head.append(s); });
async function ligaPublico(e, slug, tab, panel) {
  const d = `${year}_${slug}`, rota = `#/${year}/${slug}/publico`, jaFoi = +anoNum(year) <= ANO_ATUAL && !(e.web && e.web.previa);
  const some = () => { const a = $("#tabs [data-publico]") || [...document.querySelectorAll("#tabs a")].find(x => x.getAttribute("href") === rota); if (a && tab !== "publico") a.remove(); };
  try {
    if (!jaFoi) { some(); if (tab === "publico") panel.innerHTML = `<div class="sec-head"><h2>Público</h2></div><p class="empty">As avaliações abrem depois do desfile.</p>`; return; }
    const P = await carregaPublico();
    if (tab === "publico") { const el = document.createElement("div"); el.innerHTML = `<p class="empty">Carregando…</p>`; panel.replaceChildren(el); await P.painel(el, d); return; }
    const vs = await P.votos(d), raiz = $("#schoolRoot");
    PUB_ON = !!vs;
    if (!raiz || raiz.dataset.slug !== `${d.replace("_", "/")}`) return;
    if (!vs) { some(); return; }
    if (![...document.querySelectorAll("#tabs a")].some(x => x.getAttribute("href") === rota)) $("#tabs").insertAdjacentHTML("beforeend", `<a href="${rota}">Público</a>`);
  } catch (err) { if (tab === "publico") panel.innerHTML = `<div class="sec-head"><h2>Público</h2></div><p class="empty">As estrelas e os comentários não estão disponíveis agora.</p>`; else some(); }
}
async function renderAprovar(id, k, a) {
  clearSchoolColors(); document.title = "Comentários · Acervo Carnaval"; app.innerHTML = `<div id="aprova"></div>`; window.scrollTo(0, 0);
  await (await carregaPublico()).decidir($("#aprova"), id, k, a);
}
/* leitura crítica do Acervo: data/analises/ (conferido por tools/analises.py) */
function pPorTras(e) {
  const d = e.analise, a = d && d.enredos[`${year}/${e.slug}`];
  if (!a) return `<div class="sec-head"><h2>Por trás do enredo</h2></div><p class="empty">${e.temAnalise ? "Não foi possível carregar agora. Tente de novo com internet." : "Ainda não há leitura crítica deste enredo."}</p>`;
  const lista = (tit, l, acervo) => l && l.length ? `<h3>${tit}</h3><ul class="an-l">${l.map(([t, x, c]) => `<li><b>${esc(t)}</b>${esc(x)}${c || acervo ? `<small>${esc(c || acervo)}</small>` : ""}</li>`).join("")}</ul>` : "";
  const soResumo = a.resumo || [];
  const obra = i => { const o = d.obras[i];
    return `${esc(o.autorAbnt)}. <a href="#/academia/${esc(i)}"><em>${esc(o.titulo.replace(/[.\s]+$/, ""))}</em></a>. ${esc(o.tipo)}${o.ano ? `, ${o.ano}` : ""}.${soResumo.includes(i) ? " Consultado pelo resumo." : ""}${o.url ? ` <a href="${esc(o.url)}" target="_blank" rel="noopener">Abrir original</a>.` : ""}`; };
  const c = a.critica;
  if (c) return `<div class="an an-c"><div class="sec-head"><h2>Por trás do enredo</h2></div>
  <p class="an-abre">${esc(c.abre)}</p>
  ${c.partes.map(([t, ...ps]) => `<h3>${esc(t)}</h3>${ps.map(p => `<p>${esc(p)}</p>`).join("")}`).join("")}
  <h3>Olhar de jurado</h3><div class="an-j"><p><b>Pontos positivos</b>${esc(c.forte)}</p><p><b>Pontos de atenção</b>${esc(c.atencao)}</p></div>
  ${c.frase ? `<p class="an-frase">${esc(c.frase)}</p>` : ""}
  ${lista("Curiosidades das pesquisas", [...a.naoConta, ...a.repare])}
  <p class="an-av">Leitura crítica do Acervo Carnaval. Não é texto da escola nem avaliação oficial.</p>
  ${a.fontes.length ? fonteDobra(a.fontes.map(obra).join("<br><br>")) : ""}</div>`;
  return `<div class="an"><div class="sec-head"><h2>Por trás do enredo</h2></div>
  <p class="an-av">${a.fontes.length ? "Leitura crítica do Acervo Carnaval, feita com base em pesquisas acadêmicas. Não é um texto da escola." : "Leitura do Acervo Carnaval, feita a partir do texto da escola. Ainda não encontramos pesquisa acadêmica sobre este desfile."}</p>
  <h3>O recorte</h3><div class="reading"><p>${esc(a.recorte)}</p></div>
  ${lista("Curiosidades", a.naoConta)}
  ${lista("Detalhes do enredo", a.repare)}
  ${a.frase ? `<p class="an-frase">${esc(a.frase)}</p>` : ""}
  ${fonteDobra(a.fontes.length ? a.fontes.map(obra).join("<br><br>") : `Texto oficial da escola, reunido neste acervo. <a href="#/${year}/${esc(e.slug)}/${e.sinopse.length || !e.justificativa.length ? "sinopse" : "justificativa"}">Ler o texto</a>.`)}</div>`;
}
function card(e, c, kind, i) {
  const id = `${kind}-${i}`;
  const fotos = ((e.fotos[kind] || {})[i] || []).map(f => typeof f === "string" ? { src: f } : f);
  const imgs = fotos.map(im => `<figure><img loading="lazy" src="${esc(im.src)}" alt="${esc(c.titulo)}" data-zoom data-cap="${esc(im.legenda || c.titulo)}">${im.credito ? `<figcaption>${esc(im.credito)}</figcaption>` : ""}</figure>`).join("");
  return `
  <article class="ala${imgs ? "" : " no-img"}" id="${id}" data-search="${esc((c.titulo + " " + c.tipo + " " + c.texto.join(" ")).toLowerCase())}">
    ${imgs ? `<div class="thumbs">${imgs}</div>` : ""}
    <div>
      <span class="tipo">${esc(c.tipo)}</span>
      <h3>${esc(c.titulo)}</h3>
      ${c.meta.filter(m => !/:\s*$/.test(m)).length ? `<p class="meta">${c.meta.filter(m => !/:\s*$/.test(m)).map(esc).join(" · ")}</p>` : ""}
      <div class="txt clamp" data-read="${id}" data-title="${esc(c.tipo)}: ${esc(c.titulo)}">${c.texto.map(p => `<p>${esc(p)}</p>`).join("")}</div>
      <div class="row-actions">
        <button class="linkbtn" data-more>Ler tudo</button>
        ${c.pagina && (e.pdf || (e.livro && (e.livro.url || e.livro.drive))) ? `<a class="linkbtn" href="${e.pdf ? `${e.pdf}#page=${c.pagina}` : livroUrl(e, c.pagina)}" target="_blank" rel="noopener">${e.pdf ? "PDF" : "Livro"} p. ${c.pagina}</a>` : ""}
      </div>
    </div>
  </article>`;
}
function pCards(e, tab) {
  const list = tab === "alas" ? e.fantasias : e.alegorias;
  const label = tab === "alas" ? "Fantasias (ala por ala)" : "Alegorias e tripés";
  return `
  <div class="sec-head"><h2>${label}</h2></div>
  <div class="filterbar"><input type="search" id="cardFilter" placeholder="Filtrar por nome, tipo ou palavra…"><span class="muted small" id="cardCount">${list.length} itens</span></div>
  <div class="cards">${list.map((c, i) => card(e, c, tab, i)).join("") || `<p class="empty">Nada identificado automaticamente.</p>`}</div>
  ${source(e, e.paginas[tab === "alas" ? "fantasias" : "alegorias"])}`;
}
function pCasais(e) {
  return `
  <div class="sec-head"><h2>Mestre-sala e porta-bandeira</h2></div>
  ${e.casais.length ? `<div class="cards">${e.casais.map((c, i) => card(e, c, "casais", i)).join("")}</div>`
    : e.ficha.casais && e.ficha.casais.length ? `<div class="reading">${toPara(reflow(e.ficha.casais))}</div>${source(e, e.paginas.casais)}`
    : `<p class="empty">Não identificado.</p>`}
  <div class="sec-head"><h2>Comissão de frente</h2></div>
  ${e.ficha.comissao && e.ficha.comissao.length ? `<div class="reading" data-read="comissao" data-title="Comissão de frente · ${esc(e.nome)}">${toPara(reflow(e.ficha.comissao))}</div>
  ${source(e, e.paginas.comissao)}` : `<p class="empty">Não identificado.</p>`}`;
}
function reflow(lines) {
  // junta linhas quebradas (fichas técnicas) mantendo rótulos curtos
  const out = []; let cur = "";
  for (const l of lines || []) {
    if (!cur) cur = l; else cur += " " + l;
    if (l.length < 75 || /[.!?:]$/.test(l)) { out.push(cur); cur = ""; }
  }
  if (cur) out.push(cur);
  return out;
}
/* assistir ao desfile: Globoplay quando o acervo registrou o vídeo (data/globoplay.json); senão, busca do desfile completo no YouTube */
function assistirHTML(e, ano) {
  if (+anoNum(ano) > ANO_ATUAL || +anoNum(ano) < 1970 || !temResultadoAno(ano)) return "";
  const gp = ((GLOBOPLAY || {})[ano] || {})[e.slug];
  const liga = /^sp/.test(ano) ? "São Paulo" : /^ouro/.test(ano) ? "Série Ouro" : /^prata/.test(ano) ? "Série Prata" : "Rio";
  const q = encodeURIComponent(`desfile completo ${e.nome} ${anoNum(ano)} carnaval ${liga === "Rio" ? "" : liga}`.trim());
  return `${gp ? `<a class="pill" href="${esc(gp)}" target="_blank" rel="noopener" title="Desfile completo no Globoplay (grátis com cadastro)">${LOGO_GP} Globoplay</a>` : `<a class="pill" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener" title="Procura o desfile completo no YouTube">${LOGO_YT} YouTube</a>`}`;
}
let GLOBOPLAY = null;
/* logos dos serviços (só para identificar o link; marcas dos respectivos donos) */
const LOGO_YT = `<svg class="ic logo-srv" viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#FF0000"/><path d="M11.2 5.8v8.4L18.4 10z" fill="#fff"/></svg>`;
const LOGO_SP = `<svg class="ic logo-srv" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1DB954"/><path d="M6.2 9.2c3.9-1.1 8.3-.8 11.7 1.1M6.8 12.4c3.2-.9 6.8-.6 9.6.9M7.4 15.4c2.5-.7 5.2-.5 7.3.7" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const LOGO_GP = `<svg class="ic logo-srv" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="gpg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2d55"/><stop offset="1" stop-color="#ff8a00"/></linearGradient></defs><circle cx="12" cy="12" r="12" fill="url(#gpg)"/><path d="M9.6 7.4v9.2l7.2-4.6z" fill="#fff"/></svg>`;
function pSamba(e) {
  const s = { ficha: [], letra: [], notas: [], justificativa: [], ...e.samba };
  const q = encodeURIComponent(`${e.nome} samba enredo ${anoNum(year)}`);
  const yt = e.links.youtube, sp = e.links.spotify;
  // Série Prata 2027: a busca do Spotify não acha os sambas, então o botão leva ao álbum da série
  const spSerie = year === "prata-2027" ? "https://open.spotify.com/album/1Q03hUrZ3EtxAMFEtJ6QUa" : "";
  const mp3 = String(e.links.audio || e.links.audioSasp || "").replace(/^http:/, "https:");
  const fonteMp3 = mp3 && !yt ? ` Áudio da <a href="${esc(mp3)}" target="_blank" rel="noopener">gravação publicada ${/sambanaintendente/.test(mp3) ? "pelo blog Samba na Intendente" : /carnavalpaulistano|sasp/.test(mp3) ? "pela SASP" : "pela fonte"}</a>.` : "";
  return `
  <div class="sec-head"><h2>Samba-enredo</h2></div>
  <div class="samba-wrap">
    <div>
      <div class="lyrics">${s.letra.length ? versosLetra(s.letra).map(l => l.trim() ? `<span class="v">${esc(l)}</span>` : `<span class="gap"></span>`).join("") : `<span class="empty">${e.web ? "Letra não disponível nas fontes consultadas." : "Letra não identificada. Consulte o PDF."}</span>`}</div>${!s.letra.length && e.web ? colabBox(e, "a letra do samba") : ""}${s.letra.length >= 4 && !s.letra.some(l => !l.trim() || l.includes("\n")) ? `<p class="estrofe-pede">As fontes deste samba não marcam a divisão em estrofes. Conhece a divisão certa? <a href="${linkEnvio(e)}" target="_blank" rel="noopener">Sugira aqui</a>.</p>` : ""}
      ${!s.letra.length ? "" : s.fonteLetra ? `<details class="fonte-d"><summary>Fonte</summary><p class="source">Letra transcrita ${s.linkLetra ? `<a href="${esc(s.linkLetra)}" target="_blank" rel="noopener">${esc(s.fonteLetra)}</a>` : esc(s.fonteLetra)}. Direitos autorais dos compositores; reprodução para fins de estudo, com citação da fonte.${s.estrofesFonte ? ` Divisão em estrofes conforme a <a href="${esc(s.estrofesFonte)}" target="_blank" rel="noopener">letra no Vagalume</a>.` : ""}${s.estrofesNota ? ` ${esc(s.estrofesNota)}` : ""}${fonteMp3}</p></details>` : `<details class="fonte-d"><summary>Fonte</summary><p class="source">Letra transcrita ${e.web ? (e.web.fonteLetra || `da página da escola na memória da LIESA (${anoNum(year)})`) : `do Livro Abre-Alas ${anoNum(year)} (LIESA)`}. Direitos autorais dos compositores; reprodução para fins de estudo, com citação da fonte.${s.estrofesFonte ? ` Divisão em estrofes conforme a <a href="${esc(s.estrofesFonte)}" target="_blank" rel="noopener">letra no Vagalume</a>.` : ""}${s.estrofesNota ? ` ${esc(s.estrofesNota)}` : ""}${fonteMp3}</p></details>`}
    </div>
    <div>
      <div class="listen-box">
        <h3>Ouvir o samba</h3>
        ${yt ? `<div class="embed"><iframe src="https://www.youtube-nocookie.com/embed/${esc(yt)}" height="215" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy" title="Samba no YouTube"></iframe></div>` : ""}
        ${mp3 && !yt ? `<audio class="samba-mp3" controls preload="none" src="${esc(mp3)}" aria-label="Gravação do samba da ${esc(e.nome)}"></audio>` : ""}
        ${sp ? `<div class="embed"><iframe src="https://open.spotify.com/embed/${esc(sp)}" height="152" allow="encrypted-media" loading="lazy" title="Samba no Spotify"></iframe></div>` : ""}
        <div class="actions">
          <a class="pill" href="${yt ? `https://www.youtube.com/watch?v=${esc(yt)}` : `https://www.youtube.com/results?search_query=${q}`}" target="_blank" rel="noopener">${LOGO_YT} YouTube</a>
          <a class="pill" href="${sp ? `https://open.spotify.com/${esc(sp).replace(":", "/")}` : spSerie || `https://open.spotify.com/search/${q}`}" target="_blank" rel="noopener">${LOGO_SP} Spotify</a>
        </div>
      </div>
      <div class="facts" style="margin-top:14px">
        ${s.ficha.filter(l => l.includes(":")).map(l => { const [k, ...v] = l.split(":"); return `<div><b>${esc(k)}</b>${esc(v.join(":").trim())}</div>`; }).join("")}
      </div>
    </div>
  </div>
  ${s.justificativa.length ? `
  <div class="sec-head"><h2>Justificativa do samba</h2>${listenBtn("justSamba", "Ouvir justificativa")}</div>
  <div class="reading" data-read="justSamba" data-title="Justificativa do samba · ${esc(e.nome)}">${toPara(s.justificativa, "clickable")}</div>` : ""}
  ${s.notas.length ? `<div class="sec-head"><h2>Notas e glossário</h2></div><div class="reading">${toPara(s.notas)}</div>` : ""}
  ${source(e, e.paginas.justSamba || e.paginas.samba)}${s.justificativa.length ? citarHTML(e, e.paginas.justSamba || e.paginas.samba, "justSamba", "Justificativa do samba").replaceAll("do enredo “", "do samba-enredo “") : ""}`;
}
/* roteiro em texto (livros antigos, por OCR): itens do desfile (comissão, carros, alas, casais) em destaque */
const RX_ITEM_ROT = /^(\d{1,2}\s*[ºª°o]?\s*[-–.]?\s*(carro|alegoria|ala|casal|trip[ée])|ala\s*(n[ºo°.]*\s*)?\d|carro|alegoria|trip[ée]|comiss[ãa]o de frente|abre.?alas|bateria|baianas|velha.?guarda|(primeiro|segundo|terceiro|1º|2º|3º)\s+casal|mestre.?sala)/i;
function pRoteiroTexto(e) {
  const ls = e.roteiroTexto, out = []; let par = "";
  const fecha = () => { if (par) out.push(`<p>${esc(par)}</p>`); par = ""; };
  ls.forEach(l => { const t = l.trim(); if (!t) return fecha();
    if (RX_ITEM_ROT.test(t) && t.length < 140) { fecha(); out.push(`<p class="rt-item">${esc(t)}</p>`); }
    else { par = par ? (par.endsWith("-") ? par.slice(0, -1) : par + " ") + t : t; if (/[.!?:]$/.test(t)) fecha(); } });
  fecha();
  return `
  <div class="sec-head"><h2>Roteiro do desfile</h2></div>
  <div class="prose rt-txt">${out.join("")}</div>
  ${source(e, e.paginas.roteiro, "roteiro")}`;
}
function pRoteiro(e) {
  return `
  <div class="sec-head"><h2>Roteiro do desfile</h2></div>
  <p class="muted">Pranchas do roteiro como aparecem no livro. Toque para ampliar. A resolução é a do PDF distribuído pela LIESA.</p>
  <div class="gallery">${e.roteiro.map((im, i) => `<figure data-zoom-fig><img loading="lazy" src="${im.src}" alt="Roteiro, prancha ${i + 1}" data-zoom data-cap="Roteiro – prancha ${i + 1}"><figcaption>Prancha ${i + 1}</figcaption></figure>`).join("") || `<p class="empty">Sem pranchas identificadas.</p>`}</div>
  ${source(e, e.paginas.roteiro)}`;
}
function pFicha(e) {
  const f = e.ficha;
  const box = (t, lines) => lines && lines.length ? `<div class="ficha"><h3>${t}</h3><pre>${esc(lines.join("\n"))}</pre></div>` : "";
  return `
  <div class="sec-head"><h2>Ficha técnica</h2></div>
  <div class="ficha-grid">${box("Bateria", f.bateria)}${box("Harmonia", f.harmonia)}${box("Evolução", f.evolucao)}${box("Conjunto", f.conjunto)}${box("Comissão de frente", f.comissao)}${box("Mestre-sala e porta-bandeira", f.casais)}${box("Informações complementares", f.complementares)}${box("Profissionais da escola", f.profissionais)}</div>
  ${source(e, e.paginas.bateria, "ficha")}`;
}
function pJurados(e) {
  const J = e.jurados;
  if (J && J.porEscola) { const u = J.porEscola[e.slug]; return `
  <div class="sec-head"><h2>Justificativas dos jurados</h2></div>
  <p class="lead small-lead">Em São Paulo, a Liga-SP publica um arquivo por escola, com as justificativas de todos os julgadores em todos os quesitos.</p>
  ${u ? `<div class="jurados"><a class="jurado" href="${esc(u)}" target="_blank" rel="noopener"><span class="j-k">Todos os quesitos</span><strong>${esc(e.nome)}</strong><span class="j-go">Ver justificativas ${ICON.doc}</span></a></div>` : `<p class="empty">A Liga-SP não publicou as justificativas desta escola.</p>`}
  <details class="fonte-d"><summary>Fonte</summary><p class="source">${esc(J._fonte)}. <a href="${esc(J.pagina)}" target="_blank" rel="noopener">Página da Liga-SP</a>.${J._nota ? ` ${esc(J._nota)}` : ""}</p></details>`; }
  if (!J || (e.noiteIdx < 0 && J.quesitos.some(q => q.jurados.some(j => j.paginas)))) return `<p class="empty">Justificativas dos jurados ainda não disponíveis para este ano.</p>`;
  if (!J.quesitos.length) return `
  <div class="sec-head"><h2>Justificativas dos jurados</h2></div>
  <p class="lead small-lead">${esc(J._nota)}</p>
  ${J.pagina ? `<div class="actions-row"><a class="pill" href="${esc(J.pagina)}" target="_blank" rel="noopener">${ICON.doc} ${esc(J.paginaNome)}</a></div>` : ""}
  <details class="fonte-d"><summary>Fonte</summary><p class="source">${esc(J._fonte)}.</p></details>`;
  const par = J.umaPagina ? e.ordem - 1 : Math.floor((e.ordem - 1) / 2), semArq = J.quesitos.every(q => q.jurados.every(j => j.indisponivel));
  return `
  <div class="sec-head"><h2>Justificativas dos jurados</h2></div>
  ${semArq ? "" : `<p class="lead small-lead">As justificativas são manuscritas pelos julgadores e publicadas pela ${esc(J.entidade || "LIESA")}.</p>`}
  <div class="quesitos">
    ${J.quesitos.map(q => `
    <section class="quesito">
      <h3>${esc(q.nome)}</h3>
      <div class="jurados">
        ${q.jurados.map((j, k) => j.indisponivel ? `<div class="jurado indisp" title="${j.indisponivel === "np" ? "A liga não publicou o arquivo" : j.indisponivel === "404" ? "O arquivo saiu do ar" : "O arquivo publicado pela LIESA está vazio"}">
          <span class="j-k">Jurado ${k + 1}</span>
          <strong>${esc(j.nome)}</strong>
          <span class="j-go">${j.indisponivel === "np" ? "Sem arquivo no site da liga" : j.indisponivel === "404" ? "Fora do ar no site oficial" : "Arquivo vazio no site da LIESA"}</span>
        </div>` : `<a class="jurado" href="${j.pdf}${j.paginas ? `#page=${j.paginas[e.noiteIdx][par]}` : ""}" target="_blank" rel="noopener">
          <span class="j-k">Jurado ${k + 1}</span>
          <strong>${esc(j.nome)}</strong>
          <span class="j-go">Ver justificativa ${ICON.doc}</span>
        </a>`).join("")}
      </div>
    </section>`).join("")}
  </div>
  <div class="actions-row">
    ${J.mapa ? `<a class="pill" href="${J.mapa}" target="_blank" rel="noopener">${ICON.doc} Mapa geral de notas</a>` : ""}
    <a class="pill" href="${J.pagina}" target="_blank" rel="noopener">${esc(J.paginaNome || "Página oficial da LIESA")}</a>
  </div>
  <details class="fonte-d"><summary>Fonte</summary><p class="source">${esc(J.entidade || "LIESA")} – Justificativas dos julgadores, Carnaval ${anoNum(year)}. ${J._nota ? esc(J._nota) : semArq ? "" : `Os PDFs abrem no site oficial da ${esc(J.entidade || "LIESA")}.`}${/CARNAVALESCO/.test(J._fonte || "") ? " Endereços reunidos pelo CARNAVALESCO." : ""}</p></details>`;
}
function pPesquisa(e) {
  return `
  <div class="sec-head"><h2>Pesquisa e referências</h2></div>
  <div class="ficha"><pre>${esc(e.pesquisa.join("\n")) || "—"}</pre></div>
  ${source(e, e.paginas.pesquisa, "pesquisa")}`;
}

function wirePanel(e, tab, panel) {
  panel.addEventListener("click", ev => {
    const t = ev.target;
    const ca = t.closest(".citar-abre");
    if (ca) { const box = ca.nextElementSibling, abre = box.hidden; box.hidden = !abre; ca.setAttribute("aria-expanded", abre); return; }
    const cb = t.closest("[data-cita]");
    if (cb) {
      const sp = cb.querySelector("span");
      (navigator.clipboard ? navigator.clipboard.writeText(cb.dataset.cita) : Promise.reject()).then(() => { sp.textContent = "Copiado"; })
        .catch(() => { const r = document.createRange(); r.selectNodeContents(cb.previousElementSibling); getSelection().removeAllRanges(); getSelection().addRange(r); });
      setTimeout(() => { sp.textContent = "Copiar"; }, 1800); return;
    }
    if (t.matches("[data-more]")) {
      const txt = t.closest(".ala").querySelector(".txt");
      txt.classList.toggle("clamp"); t.textContent = txt.classList.contains("clamp") ? "Ler tudo" : "Recolher";
    } else if (t.matches("[data-zoom]")) {
      const lb = $("#lightbox"); $("img", lb).src = t.dataset.full || t.src; $(".lb-cap", lb).textContent = t.dataset.cap || ""; lb.showModal();
    } else if (t.closest("[data-listen]")) {
      const id = t.closest("[data-listen]").dataset.listen;
      const block = panel.querySelector(`[data-read="${id}"]`);
      if (block && e.audio[id]) tts.playAudio(e.audio[id], block, block.dataset.title, id);
      else if (block) tts.playBlocks([block], block.dataset.title, id);  /* ainda sem narração gravada: voz do aparelho */
    } else if (t.matches(".reading p.clickable") && tts.active) {
      const block = t.closest("[data-read]"), id = block.dataset.read;
      if (e.audio[id]) tts.playAudio(e.audio[id], block, block.dataset.title, id, +t.dataset.i);
      else tts.playBlocks([block], block.dataset.title, id, +t.dataset.i);
    }
  });
  const fmt = (sec) => sec >= 3600 ? `${Math.floor(sec / 3600)} h ${Math.round((sec % 3600) / 60)} min` : `${Math.max(1, Math.round(sec / 60))} min`;
  $$("[data-listen]", panel).forEach(b => { const a = e.audio[b.dataset.listen]; if (a) { b.innerHTML = `${ICON.head} <span>${b.textContent.trim()}</span>`; b.title = "Narração com voz de IA"; } else if (!("speechSynthesis" in window)) b.remove(); else b.title = "Leitura com a voz do aparelho"; });
  const prim = $("[data-listen]", panel); if (prim) tts.prepara(e.audio[prim.dataset.listen]);
  /* texto que já cabe inteiro não precisa do "Ler tudo" */
  const curtos = $$(".ala .txt.clamp", panel).filter(x => x.scrollHeight <= x.clientHeight + 2);
  curtos.forEach(x => { x.classList.remove("clamp"); const b = x.parentElement.querySelector("[data-more]"); if (b) b.remove(); });
  const f = $("#cardFilter", panel);
  if (f) f.addEventListener("input", () => {
    const q = f.value.trim().toLowerCase(); let n = 0;
    $$(".ala", panel).forEach(a => { const ok = !q || a.dataset.search.includes(q); a.style.display = ok ? "" : "none"; n += ok; });
    $("#cardCount").textContent = `${n} itens`;
  });
}

/* ---------- leitura em voz alta (Web Speech API) ---------- */
const tts = (() => {
  const synth = window.speechSynthesis;
  const player = $("#player");
  let voices = [], voice = null, rate = +(localStorage.getItem("aa.rate") || 1);
  let queue = [], pos = 0, playing = false, token = 0, title = "", key = "";
  const supported = !!synth && "SpeechSynthesisUtterance" in window;
  let mode = "speech";
  /* um tocador só. O arquivo é baixado e toca da memória do aparelho (blob): o servidor não aceita pedido de trecho,
     e sem isso o Safari do iPhone toca o som mas trava o relógio em 0:00. Os primeiros segundos (intro) já ficam
     prontos ao abrir a aba; o arquivo completo assume na virada de parágrafo ou no fim da intro. */
  const au = new Audio(); au.preload = "auto"; au.setAttribute("playsinline", "");
  const SILENCIO = "data:audio/wav;base64,UklGRnQGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAGAACA" + "gICA".repeat(538) + "gA==";
  const arq = { src: "", intro: null, cheio: null, pi: null, pc: null };
  let fase = "espera", alvo = 0, inicio = 0, trocando = false;  /* fase: espera (toca silêncio), intro, completo */
  let aEls = [], aMarks = [], aIdx = -1, aEntry = null, aRetry = 0;
  const durTotal = () => (aEntry && aEntry.dur) || (isFinite(au.duration) && au.duration) || 0;
  const agora = () => fase === "espera" ? alvo : inicio || au.currentTime;
  const solta = (u) => { if (u && u.startsWith("blob:")) URL.revokeObjectURL(u); };
  const pega = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(/^audio/.test(b.type) ? b : new Blob([b], { type: "audio/mpeg" })));
  function carrega(entry, tudo) {
    if (arq.src !== entry.src) { solta(arq.intro); solta(arq.cheio); Object.assign(arq, { src: entry.src, intro: null, cheio: null, pi: null, pc: null }); }
    const guarda = (campo) => (u) => { if (arq.src !== entry.src) { solta(u); return; } arq[campo] = u; if (mode === "audio" && aEntry && aEntry.src === arq.src && fase === "espera") irPara(alvo); };
    if (entry.intro && !arq.pi) arq.pi = pega(entry.intro).then(guarda("intro")).catch(() => {});
    if (tudo && !arq.pc) arq.pc = pega(entry.src).catch(() => pega(entry.src)).catch(() => entry.orig || entry.src).then(guarda("cheio"));  /* espelho fora: toca o arquivo original direto */
  }
  function toca() {
    au.play().catch((er) => { if (er && er.name === "NotAllowedError") { trocando = false; playing = false; paint(); } });
  }
  function usa(url, nova, t) {
    fase = nova; inicio = nova === "espera" ? 0 : t; trocando = true;
    au.loop = nova === "espera"; au.src = url; au.defaultPlaybackRate = rate; au.playbackRate = rate;
    if (playing) toca();
  }
  const carregando = () => { player.classList.add("carregando"); $(".player-kicker").textContent = "Carregando o áudio…"; };
  function irPara(t) {
    alvo = t;
    if (fase === "completo") { if (au.readyState >= 1) au.currentTime = t; else inicio = t; }
    else if (arq.cheio) usa(arq.cheio, "completo", t);
    else if (arq.intro && t < aEntry.introDur - 1) { if (fase === "intro" && au.readyState >= 1) au.currentTime = t; else usa(arq.intro, "intro", t); }
    else { if (fase !== "espera" || !au.getAttribute("src")) usa(SILENCIO, "espera", t); carregando(); }  /* o silêncio mantém a permissão do toque enquanto baixa */
    andamento();
  }
  au.addEventListener("loadedmetadata", () => { if (inicio) { au.currentTime = inicio; inicio = 0; } au.playbackRate = rate; });
  au.addEventListener("error", () => {
    if (mode !== "audio" || !aEntry || fase === "espera") return;
    const t = agora();
    if (++aRetry <= 2) { const u = aEntry.orig || aEntry.src; usa(u + (u.includes("?") ? "&" : "?") + "r=" + aRetry, "completo", t); return; }
    const bl = aEls.length && aEls[0].closest("[data-read]"), k0 = key; au.pause(); player.classList.remove("carregando");
    if (bl && supported) playBlocks([bl], title, k0, Math.max(0, aIdx));  /* sem áudio nenhum: lê com a voz do aparelho */
  });
  au.addEventListener("playing", () => { trocando = false; if (fase !== "espera") { player.classList.remove("carregando"); andamento(); } });
  au.addEventListener("waiting", () => { if (mode === "audio" && playing && fase !== "espera") carregando(); });
  const mmss = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;
  const mesma = (entry) => !!aEntry && aEntry.src === entry.src;
  function playAudio(entry, block, t, k, startPara = 0) {
    if (mode === "audio" && key === k && startPara === 0 && mesma(entry) && queue.length === 0) { playing ? pause() : resume(); return; }
    if (mode === "speech") stopSpeech();
    const outra = mode !== "audio" || !mesma(entry);
    mode = "audio"; queue = []; key = k; title = t;
    aEls = $$("p", block); aMarks = entry.marks; aIdx = -1; aRetry = 0;
    aEntry = entry; playing = true;
    player.hidden = false; $("#playerTitle").textContent = title; $("#pVoice").hidden = true;
    carrega(entry, true);
    if (outra) { au.pause(); au.removeAttribute("src"); fase = "espera"; inicio = 0; }
    // o play() sai já no toque: o Safari do iPhone recusa play() feito depois, num evento.
    irPara(aMarks[startPara] || 0);
    if (au.paused) toca();
    paint();
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "Acervo Carnaval · narração" });
  }
  function andamento() {
    if (mode !== "audio" || !aEntry) return;
    const t = agora(), d = durTotal(); let i = 0; while (i + 1 < aMarks.length && aMarks[i + 1] <= t + 0.05) i++;
    const virou = i !== aIdx && aIdx >= 0;
    if (i !== aIdx) { aIdx = i; if (aEls[i]) highlight({ el: aEls[i] }); }
    $("#playerBar").style.width = `${Math.min(100, (t / (d || 1)) * 100)}%`;
    if (fase === "espera") return;
    if (aEntry.fim && t >= aEntry.fim) { au.pause(); finish(); return; }  /* o resto da gravação lia a lista de alas, que agora tem aba própria */
    if (!au.paused && au.readyState >= 3) { player.classList.remove("carregando"); $(".player-kicker").textContent = `Ouvindo · ${mmss(t)} / ${mmss(d)}`; }
    if (fase === "intro" && !inicio && ((virou && arq.cheio) || t >= aEntry.introDur - 0.3)) { irPara(t); return; }
    if (d && navigator.mediaSession && navigator.mediaSession.setPositionState) { try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(t, d), playbackRate: rate }); } catch (_) {} }
  }
  au.addEventListener("timeupdate", andamento);
  setInterval(() => { if (mode === "audio" && playing) andamento(); }, 250);
  au.addEventListener("ended", () => { if (mode !== "audio" || fase === "espera") return; if (fase === "intro") irPara(aEntry.introDur - 0.3); else finish(); });
  au.addEventListener("pause", () => { if (mode === "audio" && playing && !trocando && !au.ended && fase !== "espera") { playing = false; paint(); } });
  au.addEventListener("play", () => { if (mode === "audio" && !playing) { playing = true; paint(); } });
  $(".player-progress").addEventListener("click", (ev) => {
    if (mode !== "audio" || !durTotal()) return;
    const r = ev.currentTarget.getBoundingClientRect(); irPara(((ev.clientX - r.left) / r.width) * durTotal());
  });

  function score(v) {
    let s = 0; const n = v.name.toLowerCase();
    if (/^pt[-_]br/i.test(v.lang)) s += 100; else if (/^pt/i.test(v.lang)) s += 50;
    if (/natural|neural|online/.test(n)) s += 30;
    if (/premium|enhanced|aprimorad/.test(n)) s += 25;
    if (/google/.test(n)) s += 20;
    if (/francisca|thalita|antonio|luciana|felipe/.test(n)) s += 8;
    return s;
  }
  function loadVoices() {
    voices = synth.getVoices().filter(v => /^pt/i.test(v.lang)).sort((a, b) => score(b) - score(a));
    const saved = localStorage.getItem("aa.voice");
    voice = voices.find(v => v.voiceURI === saved) || voices[0] || null;
    $("#voiceSel").innerHTML = voices.length ? voices.map(v => `<option value="${esc(v.voiceURI)}" ${v === voice ? "selected" : ""}>${esc(v.name)} (${v.lang})</option>`).join("")
      : `<option>Nenhuma voz em português encontrada neste aparelho</option>`;
  }
  if (supported) { loadVoices(); synth.addEventListener?.("voiceschanged", loadVoices); synth.onvoiceschanged = loadVoices; }

  function chunks(text) {
    // frases de até ~220 caracteres (evita cortes do Chrome em falas longas)
    const parts = text.match(/[^.!?…;:]+[.!?…;:]*["”’)]*\s*/g) || [text];
    const out = []; let cur = "";
    for (const p of parts) {
      if ((cur + p).length > 220 && cur) { out.push(cur.trim()); cur = ""; }
      if (p.length > 220) { p.split(/(?<=,)\s/).forEach(x => { if ((cur + x).length > 220 && cur) { out.push(cur.trim()); cur = ""; } cur += x + " "; }); }
      else cur += p;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function build(blocks, startPara = 0) {
    const q = [];
    blocks.forEach(b => {
      const ps = $$("p", b).filter(p => p.textContent.trim());
      const els = ps.length ? ps : [b];
      els.forEach((el, i) => {
        if (blocks.length === 1 && i < startPara) return;
        chunks(el.textContent).forEach(t => q.push({ t, el, card: b.closest(".ala") }));
      });
    });
    return q;
  }
  function playBlocks(blocks, t, k, startPara = 0) {
    if (!supported) { alert("Seu navegador não oferece leitura em voz alta. Tente Chrome, Edge ou Safari atualizados."); return; }
    if (mode === "speech" && playing && key === k && startPara === 0) { pause(); return; }
    if (mode === "audio") { au.pause(); mode = "speech"; } $("#pVoice").hidden = false; $(".player-kicker").textContent = "Ouvindo · voz do aparelho";
    stopSpeech();
    queue = build(blocks, startPara); pos = 0; title = t; key = k;
    if (!queue.length) return;
    player.hidden = false; $("#playerTitle").textContent = title;
    playing = true; speakCurrent(); paint();
  }
  function speakCurrent() {
    const my = ++token;
    if (pos >= queue.length) { finish(); return; }
    const item = queue[pos];
    const u = new SpeechSynthesisUtterance(item.t);
    u.lang = voice ? voice.lang : "pt-BR"; if (voice) u.voice = voice; u.rate = rate;
    u.onend = () => { if (my !== token || !playing) return; pos++; speakCurrent(); };
    u.onerror = (ev) => { if (my !== token) return; if (ev.error === "interrupted" || ev.error === "canceled") return; pos++; speakCurrent(); };
    highlight(item);
    synth.speak(u);
    $("#playerBar").style.width = `${Math.round((pos / queue.length) * 100)}%`;
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "Acervo Carnaval" });
  }
  let lastEl = null, lastCard = null;
  function highlight(item) {
    if (lastEl && lastEl !== item.el) lastEl.classList.remove("speaking");
    if (lastCard && lastCard !== item.card) lastCard.classList.remove("speaking");
    if (!document.contains(item.el)) return;
    item.el.classList.add("speaking"); lastEl = item.el;
    if (item.card) { item.card.classList.add("speaking"); lastCard = item.card; item.card.querySelector(".txt")?.classList.remove("clamp"); }
    const r = item.el.getBoundingClientRect();
    if (r.top < 120 || r.bottom > innerHeight - 110) item.el.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function stopSpeech() { token++; synth && synth.cancel(); }
  function pause() { playing = false; if (mode === "audio") au.pause(); else stopSpeech(); paint(); }
  function resume() { if (mode === "audio") { playing = true; toca(); paint(); return; } if (!queue.length) return; playing = true; speakCurrent(); paint(); }
  function step(d) {
    if (mode === "audio") {
      const t = agora(); let i = Math.max(0, aIdx);
      if (d < 0 && t - (aMarks[i] || 0) > 2) irPara(aMarks[i]); else { i = Math.max(0, Math.min(aMarks.length - 1, i + d)); irPara(aMarks[i]); }
      if (!playing) resume(); return;
    }
    if (!queue.length) return;
    const curEl = queue[pos]?.el; let i = pos;
    if (d > 0) { while (i < queue.length && queue[i].el === curEl) i++; }
    else { while (i > 0 && queue[i - 1].el === curEl) i--; if (i > 0) { const prevEl = queue[i - 1].el; i--; while (i > 0 && queue[i - 1].el === prevEl) i--; } }
    pos = Math.max(0, Math.min(i, queue.length - 1)); stopSpeech(); playing = true; speakCurrent(); paint();
  }
  // deixa o começo do primeiro áudio da aba pronto na memória, para o play responder na hora
  function prepara(entry) { if (entry && !playing && mode !== "audio") carrega(entry, false); }
  function finish() { playing = false; paint(); $("#playerBar").style.width = "100%"; lastEl?.classList.remove("speaking"); lastCard?.classList.remove("speaking"); }
  function close() { au.pause(); mode = "speech"; stopSpeech(); playing = false; queue = []; player.hidden = true; lastEl?.classList.remove("speaking"); lastCard?.classList.remove("speaking"); paint(); }
  function paint() {
    $("#pPlay").innerHTML = playing ? ICON.pause : ICON.play; $("#pPlay").setAttribute("aria-label", playing ? "Pausar" : "Continuar");
    $("#pRate").textContent = `${(+rate).toFixed(rate % 1 ? 2 : 0).replace(/0$/, "")}×`;
    $$("[data-listen]").forEach(b => b.classList.toggle("playing", playing && b.dataset.listen === key));
  }
  $("#pPlay").onclick = () => playing ? pause() : resume();
  $("#pPrev").onclick = () => step(-1);
  $("#pNext").onclick = () => step(1);
  $("#pClose").onclick = close;
  const RATES = [0.8, 1, 1.25, 1.5, 1.75, 2];
  const setRate = (r) => { rate = r; localStorage.setItem("aa.rate", r); $("#rateRange").value = r; $("#rateVal").textContent = `${(+r).toFixed(2)}×`; au.defaultPlaybackRate = r; au.playbackRate = r; if (playing && mode === "speech") { stopSpeech(); speakCurrent(); } paint(); };
  $("#pRate").onclick = () => setRate(RATES[(RATES.findIndex(r => r >= rate - 0.01) + 1) % RATES.length]);
  $("#pVoice").onclick = () => { loadVoices(); $("#rateRange").value = rate; $("#rateVal").textContent = `${(+rate).toFixed(2)}×`; $("#voiceDlg").showModal(); };
  $("#rateRange").oninput = (ev) => setRate(+ev.target.value);
  $("#voiceSel").onchange = (ev) => { voice = voices.find(v => v.voiceURI === ev.target.value) || voice; localStorage.setItem("aa.voice", voice?.voiceURI || ""); if (playing) { stopSpeech(); speakCurrent(); } };
  if ("mediaSession" in navigator) {
    const h = { pause, play: resume, previoustrack: () => step(-1), nexttrack: () => step(1),
      seekbackward: () => { if (mode === "audio") irPara(Math.max(0, agora() - 15)); },
      seekforward: () => { if (mode === "audio") irPara(Math.min(durTotal() - 1, agora() + 15)); } };
    for (const [k2, fn] of Object.entries(h)) { try { navigator.mediaSession.setActionHandler(k2, fn); } catch (_) {} }
  }
  return {
    playBlocks, playAudio, prepara, get active() { return playing || queue.length > 0 || mode === "audio"; },
    detachView() {
      if (mode === "audio") { aEls = []; return; } // áudio continua tocando ao trocar de aba
      if (queue.length && !document.contains(queue[pos]?.el)) close();
    },
    attachView(e) {
      if (mode === "audio" && e && e.audio[key] && mesma(e.audio[key])) {
        const b = document.querySelector(`[data-read="${key}"]`); if (b) { aEls = $$("p", b); aIdx = -1; }
      }
      paint();
    },
  };
})();

/* ---------- busca global ---------- */
const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/* ---------- tema: dia → leitura → noite ---------- */
const TEMAS = {
  claro: { nome: "Dia", cor: "#f7f5f0", ico: `<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>` },
  leitura: { nome: "Leitura", cor: "#f3ead6", ico: `<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>` },
  escuro: { nome: "Noite", cor: "#121110", ico: `<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>` },
};
const ORDEM_TEMAS = ["claro", "leitura", "escuro"];
/* tema escuro: versões claras dos escudos que somem no fundo preto */
const ESCUDO_CLARO = { "fotos/mini/rj-viradouro.webp": "fotos/mini/rj-viradouro-claro.webp", "fotos/mini/sp-vai-vai.webp": "fotos/mini/sp-vai-vai-claro.webp", "fotos/mini/rj-beija-flor.webp": "fotos/mini/rj-beija-flor-claro.webp",
  "fotos/palpite/viradouro.webp": "fotos/palpite/viradouro-claro.webp", "fotos/acervo/vai-vai/escudo.webp": "fotos/acervo/vai-vai/escudo-claro.webp",
  /* Inocentes: a pomba branca do recorte some no fundo preto; no escuro vai o escudo original numa bola branca */
  "fotos/acervo/inocentes-de-belford-roxo/escudo.webp": "fotos/acervo/inocentes-de-belford-roxo/escudo-claro.webp",
  /* Beija-Flor: o escudo inteiro dentro de uma bola branca */
  "fotos/palpite/beija-flor.webp": "fotos/palpite/beija-flor-bola.webp" };
function escudosTema(raiz) {
  const dk = document.documentElement.dataset.tema === "escuro";
  const imgs = raiz.tagName === "IMG" ? [raiz] : raiz.querySelectorAll ? raiz.querySelectorAll("img") : [];
  imgs.forEach(i => { const o = i.dataset.orig || i.getAttribute("src");
    const c = ESCUDO_CLARO[o]; if (!c || i.closest(".sub-escudos,.fg.on,.leque")) return; /* nas bolinhas brancas fica o escudo preto */
    i.dataset.orig = o; const n = dk ? c : o; if (i.getAttribute("src") !== n) i.setAttribute("src", n); });
}
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && escudosTema(n)))).observe(document.body, { childList: true, subtree: true });
function aplicaTema(t) {
  document.documentElement.dataset.tema = t;
  escudosTema(document.body);
  const prox = TEMAS[ORDEM_TEMAS[(ORDEM_TEMAS.indexOf(t) + 1) % 3]];
  const b = $("#temaBtn");
  b.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${TEMAS[t].ico}</svg>`;
  b.title = `Tema: ${TEMAS[t].nome} (tocar muda para ${prox.nome})`;
  b.setAttribute("aria-label", b.title);
  document.querySelector('meta[name="theme-color"]').content = TEMAS[t].cor;
}
aplicaTema(document.documentElement.dataset.tema || "claro");
$("#temaBtn").onclick = () => {
  const t = ORDEM_TEMAS[(ORDEM_TEMAS.indexOf(document.documentElement.dataset.tema) + 1) % 3];
  localStorage.setItem("aa.tema", t); aplicaTema(t);
};
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", e => { if (!localStorage.getItem("aa.tema")) aplicaTema(e.matches ? "escuro" : "claro"); });

/* busca: quem carrega os índices e procura é site/busca-w.js, fora da página, para a digitação nunca travar.
   Aqui só se pergunta (depois de uma pausa curta) e se desenha a resposta da última pergunta. */
const rotuloChave = a => `${cidadeDe(a).competicoes[compIdx(a)].nome}${cidadeDe(a).slug === "sp" ? " de SP" : " do Rio"} · ${anoNum(a)}`;
const PESSOA = { carnavalesco: "Carnavalesco", interprete: "Intérprete", presidente: "Presidente" };
const vezes = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
/* cada grupo: nome na etiqueta, quantos aparecem em "Tudo" e como vira linha [endereço, título, detalhe, trecho] */
const BUSCA_G = {
  anos: ["Carnavais", 12, x => [`#/${x.a}`, `Carnaval ${anoNum(x.a)}`, rotuloChave(x.a)]],
  escolas: ["Escolas", 4, x => [`#/escola/${x.s}${x.sp ? "/sp" : ""}`, x.nome, `${x.sp ? "São Paulo" : "Rio de Janeiro"} · ${vezes(x.n, "desfile", "desfiles")}`]],
  pessoas: ["Pessoas", 4, x => [`#/${x.t}/${x.k}`, x.n, `${PESSOA[x.t]} · ${vezes(x.q, "carnaval", "carnavais")}`]],
  enredos: ["Enredos", 5, x => [`#/${x.a}/${x.s}`, x.en || x.nome, `${x.nome} · ${rotuloChave(x.a)}${x.cv ? ` · ${x.cv}` : ""}`]],
  sambas: ["Sambas", 3, x => [`#/${x.a}/${x.s}/samba`, `Samba de ${x.nome}`, rotuloChave(x.a), x.tr || x.au]],
  alas: ["Alas e alegorias", 3, x => [`#/${x.a}/${x.s}/${x.t}/${x.t}-${x.i}`, x.tit, `${[x.tipo, x.nome].filter(Boolean).join(" · ")} · ${anoNum(x.a)}`]],
  academia: ["Academia", 3, x => [`#/academia/${x.id}`, x.t, `${x.au} · ${x.ano}`]],
};
let buscaW = null, buscaN = 0, buscaF = "", buscaR = null, buscaT = 0;
/* destaca as palavras procuradas sem estragar os acentos do texto original */
function marca(txt, q) {
  const som = x => fold(x).replace(/z/g, "s").replace(/y/g, "i"), f = som(txt), ps = som(q).split(/[^a-z0-9]+/).filter(p => p.length > 1); if (f.length !== txt.length || !ps.length) return esc(txt);
  const rx = new RegExp(`(^|[^a-z0-9])(${ps.sort((a, b) => b.length - a.length).join("|")})`, "g"); let o = "", u = 0, m;
  while ((m = rx.exec(f))) { const i = m.index + m[1].length; o += esc(txt.slice(u, i)) + `<mark>${esc(txt.slice(i, i + m[2].length))}</mark>`; u = i + m[2].length; }
  return o + esc(txt.slice(u));
}
function desenhaBusca() {
  const r = buscaR, cx = $("#searchResults"), ch = $("#searchChips"); if (!r) return;
  cx.dataset.q = r.q; cx.setAttribute("aria-busy", !!r.falta);
  const gs = r.grupos || []; if (buscaF && !gs.some(g => g.k === buscaF) && !r.falta) buscaF = "";
  ch.hidden = gs.length < 2;
  ch.innerHTML = [["", "Tudo"], ...gs.map(g => [g.k, BUSCA_G[g.k][0], g.n])].map(([k, t, n]) => `<button type="button" data-bf="${k}" aria-pressed="${k === buscaF}"${k === buscaF ? ` class="on"` : ""}>${t}${n ? ` <small>${n.toLocaleString("pt-BR")}</small>` : ""}</button>`).join("");
  const linha = (g, x) => { const [h, t, sub, tr] = BUSCA_G[g.k][2](x); return `<a href="${esc(h)}"><strong>${marca(t, r.q)}</strong><small>${marca(sub, r.q)}</small>${tr ? `<small class="bs-tr">${marca(tr, r.q)}</small>` : ""}</a>`; };
  const alvo = gs.filter(g => !buscaF || g.k === buscaF);
  cx.innerHTML = alvo.map(g => { const [nome, max] = BUSCA_G[g.k], l = buscaF ? g.itens : g.itens.slice(0, max);
    return `<section>${buscaF ? "" : `<p class="busca-grupo">${nome}</p>`}${l.map(x => linha(g, x)).join("")}${!buscaF && g.n > l.length ? `<button type="button" class="bs-mais" data-bf="${g.k}">Ver ${g.n > 80 ? "mais" : `todos os ${g.n}`}</button>` : ""}${buscaF && g.n > l.length && l.length >= 80 ? `<p class="muted small">Mostrando os ${l.length} mais próximos. Escreva mais uma palavra ou o ano para afinar.</p>` : ""}</section>`; }).join("")
    || (r.erro ? `<p class="muted">A busca não carregou. Verifique a internet e tente de novo.</p>` : r.falta ? `<p class="muted">Procurando…</p>`
      : `<p class="muted">Nada encontrado para “${esc(r.q)}”.</p>${r.quis ? `<button type="button" class="pill" data-bq="${esc(r.quis)}">Você quis dizer ${esc(r.quis)}?</button>` : ""}`);
}
function doSearch() {
  const q = $("#searchInput").value.trim(), n = ++buscaN;
  if (q.replace(/[^\p{L}\p{N}]/gu, "").length < 2) { buscaR = null; buscaF = ""; $("#searchChips").hidden = true;
    $("#searchResults").innerHTML = `<p class="muted small">Escreva uma escola, um enredo, um nome, um verso ou um ano. Dá para juntar: “Portela 1984”.</p>`; return; }
  buscaW.postMessage({ id: n, q, f: buscaF });
}
function ligaBusca() {
  if (buscaW) return;
  buscaW = new Worker("busca-w.js");
  buscaW.onmessage = ({ data }) => { if (data.id !== buscaN) return; /* resposta de uma pergunta antiga */
    const muda = !buscaR || buscaR.q !== data.q; buscaR = data; desenhaBusca(); if (muda) $("#searchResults").scrollTop = 0; };
  buscaW.onerror = () => { buscaR = { erro: true, q: "" }; desenhaBusca(); };
  buscaW.postMessage({ id: 0 });
}
$("#searchBtn").onclick = () => { ligaBusca(); $("#searchDlg").showModal(); const i = $("#searchInput"); i.focus(); i.select(); doSearch(); };
$("#searchInput").addEventListener("input", () => { clearTimeout(buscaT); buscaT = setTimeout(doSearch, 140); });
$("#searchInput").addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); clearTimeout(buscaT); doSearch(); ev.target.blur(); } });
$("#searchDlg").addEventListener("click", ev => {
  const f = ev.target.closest("[data-bf]"), s = ev.target.closest("[data-bq]");
  if (f) { buscaF = f.dataset.bf; desenhaBusca(); $("#searchResults").scrollTop = 0; doSearch(); }
  else if (s) { $("#searchInput").value = s.dataset.bq; buscaF = ""; doSearch(); }
  else if (ev.target.closest("#searchResults a, [data-busca-fecha]") || ev.target === ev.currentTarget) ev.currentTarget.close();
});
/* escudo ou bandeira da escola, em qualquer lugar do site: clicar em cima da imagem amplia (mesmo dentro de um link).
   As imagens são reconhecidas pelo endereço, a partir de imagens.json; botões de escolha (jurado, duelo) ficam de fora. */
let escudosZoom = null;
Promise.all([getJSON("data/imagens.json"), getJSON("data/historico-rj.json").catch(() => ({})), getJSON("data/historico-sp.json").catch(() => ({}))])
  .then(([d, rj, sp]) => { const m = new Map();
    for (const [a, ano] of Object.entries(d)) { if (!ano || typeof ano !== "object" || !RX_CHAVE.test(a)) continue;
      for (const [slug, f] of Object.entries(ano)) { if (!f || typeof f !== "object") continue;
        const nome = ((SPde(a) ? sp : rj)[slug] || {}).n || "";
        if (f.escudo && !m.has(f.escudo)) m.set(f.escudo, { cap: nome });
        const mini = `fotos/mini/${SPde(a) ? "sp" : "rj"}-${slug}.webp`, ult = m.get(mini);
        if (f.escudo && (!ult || ult.ano < anoNum(a))) m.set(mini, { full: f.escudo, cap: nome, ano: anoNum(a), esc: true });
        for (const k of ["pavilhao", "pavilhaoM"]) if (f[k]) m.set(f[k], { full: f.pavilhao, cap: "" }); } }
    escudosZoom = m; }).catch(() => {});
function abreZoom(t, full, cap) {
  const lb = $("#lightbox"), li = $("img", lb);
  /* escudo: amplia até o dobro do tamanho real, para não ficar borrado */
  const esc = t.matches(".logo:not(.bandeira)") || (escudosZoom && escudosZoom.has(t.getAttribute("src")) && (!escudosZoom.get(t.getAttribute("src")).full || escudosZoom.get(t.getAttribute("src")).esc));
  li.style.minWidth = esc ? "0" : ""; li.style.width = "";
  li.onload = esc ? () => { li.style.width = Math.min(li.naturalWidth * 2, innerWidth * .8) + "px"; } : null;
  li.src = full || t.src; if (esc && li.complete && li.naturalWidth) li.onload();
  $(".lb-cap", lb).textContent = cap || ""; lb.showModal();
}
document.addEventListener("click", ev => { const t = ev.target;
  /* só na página da escola: topo do desfile e escudo da página de títulos/desempenho */
  if (t.tagName !== "IMG" || !t.matches(".school-hero [data-zoom], .tit-escudo, .com-pav .tit-capa img, .tj-esc")) return;
  const info = escudosZoom && escudosZoom.get(t.getAttribute("src"));
  ev.preventDefault(); ev.stopPropagation();
  abreZoom(t, t.dataset.full || (info && info.full), t.dataset.cap || (info && info.cap)); }, true);
$("#lightbox").addEventListener("click", ev => { if (ev.target.id === "lightbox" || ev.target.tagName === "IMG") $("#lightbox").close(); });

/* ---------- PWA ---------- */
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!hadController || reloaded) return; reloaded = true;
    /* com a abertura na tela, espera ela terminar e recarrega por baixo dela, sem repetir a animação */
    if (document.querySelector(".abertura:not(.fim)")) window.__abRecarga = () => { sessionStorage.setItem("aa.abPronta", "1"); location.reload(); };
    else location.reload(); });
  navigator.serviceWorker.register("sw.js").then(r => {
    r.update();
    /* no iPhone o app volta do segundo plano sem recarregar: procura versão nova sempre que ele reaparece */
    document.addEventListener("visibilitychange", () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
}

$("#lightbox").addEventListener("close", () => { const li = $("#lightbox img"); li.onload = null; li.style.minWidth = li.style.width = ""; });
document.addEventListener("pointerover", ev => { const t = ev.target;
  if (t.tagName === "IMG" && t.matches(".tit-escudo, .com-pav .tit-capa img, .tj-esc")) t.style.cursor = "zoom-in"; });

route();
})();
