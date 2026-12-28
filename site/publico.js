/* Aba "Público": estrelas e comentários de cada desfile. Carregado só quando a página do desfile abre.
   Guarda no Realtime Database do Firebase (o mesmo projeto do quiz), por REST: sem conexão aberta, para não gastar o limite do quiz.
   estrelas/<desfile>/<uid> = 1 a 5 (aparece na hora) · pendentes/<desfile>__<uid> = comentário à espera de aprovação
   comentarios/<desfile>/<uid> = comentário aprovado · denuncias/<desfile>/<autor>/<uid> = true
   O visitante recebe um número anônimo do Firebase (sem nome e sem e-mail). 
   A aprovação é feita por e-mail: tools/email_comentarios (Apps Script e regras do banco). */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EU = "publico.eu", PEND = "publico.enviados", MEUS = "publico.meus";
  const le = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const grava = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let cfg = null;
  const config = async () => {
    if (cfg) return cfg;
    if (!window.FIREBASE_CONFIG) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "quiz/config.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
    return cfg = window.FIREBASE_CONFIG;
  };
  const posta = async (url, corpo, form) => {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json" }, body: form ? new URLSearchParams(corpo).toString() : JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error((j.error && j.error.message) || "falha"), { status: r.status });
    return j;
  };
  const vivo = {}; /* token em memória: vale 1 hora; o de renovação fica no aparelho */
  async function entra(chave, criar) {
    const c = await config(), v = vivo[chave];
    if (v && v.ate > Date.now()) return v;
    const g = le(chave);
    if (g && g.rt) {
      try {
        const j = await posta(`https://securetoken.googleapis.com/v1/token?key=${c.apiKey}`, { grant_type: "refresh_token", refresh_token: g.rt }, true);
        grava(chave, { uid: j.user_id, rt: j.refresh_token });
        return vivo[chave] = { uid: j.user_id, tk: j.id_token, ate: Date.now() + 50 * 60e3 };
      } catch (e) { if (!e.status) throw e; grava(chave, null); }
    }
    if (!criar) return null;
    const j = await criar(c);
    grava(chave, { uid: j.localId, rt: j.refreshToken });
    return vivo[chave] = { uid: j.localId, tk: j.idToken, ate: Date.now() + 50 * 60e3 };
  }
  const visitante = () => entra(EU, c => posta(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${c.apiKey}`, { returnSecureToken: true }));
  async function db(metodo, caminho, corpo, tk) {
    const c = await config();
    const r = await fetch(`${c.databaseURL}/${caminho}.json${tk ? `?auth=${encodeURIComponent(tk)}` : ""}`, { method: metodo, cache: "no-store", body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    if (!r.ok) throw Object.assign(new Error("banco"), { status: r.status });
    return r.json();
  }
  const HORA = { ".sv": "timestamp" };
  /* desfiles em que este aparelho deu nota ou comentou: serve para apagar tudo em Meus dados */
  const lembra = d => { const l = le(MEUS) || []; if (!l.includes(d)) grava(MEUS, [...l, d]); };
  const esquece = d => { const l = le(MEUS); if (l) grava(MEUS, l.filter(x => x !== d)); const p = le(PEND); if (p && d in p) { delete p[d]; grava(PEND, p); } };
  /* comentário ainda na fila: um novo envio troca o texto e anula o link de aprovação antigo */
  const retira = (d, eu) => db("PUT", `pendentes/${d}__${eu.uid}`, { d, n: "Pedido do autor", t: "O autor pediu para retirar este comentário. Toque em Recusar.", e: 1, q: HORA }, eu.tk);
  async function apagaTudo() {
    const tinha = le(EU), eu = await entra(EU, null);
    if (!eu) return tinha ? "Este aparelho perdeu a ligação com o que foi enviado. Faça um pedido pelo formulário da página Privacidade." : "Não há nada enviado por este aparelho.";
    const pend = Object.keys(le(PEND) || {}), ds = [...new Set([...(le(MEUS) || []), ...pend])];
    for (const d of ds) {
      if (meuPendente(d)) await retira(d, eu);
      await db("DELETE", `comentarios/${d}/${eu.uid}`, undefined, eu.tk);
      await db("DELETE", `estrelas/${d}/${eu.uid}`, undefined, eu.tk);
      esquece(d);
    }
    return ds.length ? "Pronto: suas estrelas e seus comentários foram apagados do site." : "Não achamos envios registrados. Se você avaliou um desfile, abra a aba Público dele e toque em Apagar nota.";
  }
  const uidMeu = () => (le(EU) || {}).uid;
  const estrelas = n => `<span class="co-e" role="img" aria-label="${n} de 5 estrelas">${"★".repeat(n)}<span class="co-off">${"★".repeat(5 - n)}</span></span>`;
  const dia = q => new Date(q).toLocaleDateString("pt-BR");
  const virg = n => n.toFixed(1).replace(".", ",");

  const caixa = (n, e, t, pe, cl = "") => `<article class="co-i${cl}"><div><b>${esc(n)}</b>${estrelas(e)}</div><p>${esc(t)}</p><div>${pe}</div></article>`;
  /* comentário enviado deste aparelho e ainda não publicado (antes se guardava só o texto); some depois de 15 dias */
  const meuPendente = d => {
    const x = (le(PEND) || {})[d];
    if (!x) return null;
    return typeof x === "string" ? { t: x } : x.q > Date.now() - 15 * 864e5 ? x : null;
  };
  /* votos do desfile; null = serviço fora do ar ou ainda não ligado (a aba não aparece) */
  let desligado = 0;
  async function votos(d) {
    if (desligado > Date.now()) return null;
    try { return (await db("GET", `estrelas/${d}`)) || {}; }
    catch (e) { desligado = Date.now() + 5 * 60e3; return null; }
  }
  async function painel(el, d) {
    let [vs, cs] = await Promise.all([votos(d), db("GET", `comentarios/${d}`).then(x => x || {}).catch(() => null)]);
    if (!el.isConnected) return;
    if (!vs) { el.innerHTML = `<div class="sec-head"><h2>Público</h2></div><p class="empty">As estrelas e os comentários não estão disponíveis agora.</p>`; return; }
    const semLista = !cs; /* não carregou: avisa, em vez de parecer que ninguém comentou */
    cs = cs || {};
    let texto = "", nome = "", aberto = false; /* aberto: campos do comentário à vista; recolhidos para os comentários aparecerem logo */
    if (vs[uidMeu()] || cs[uidMeu()]) lembra(d);
    const pinta = (msg = "") => {
      const eu = uidMeu(), l = Object.values(vs), n = l.length, m = n ? l.reduce((a, b) => a + b, 0) / n : 0, minha = vs[eu] || 0;
      const espera = meuPendente(d);
      const lista = Object.entries(cs).sort((a, b) => b[1].q - a[1].q);
      el.innerHTML = `<div class="sec-head"><h2>Público</h2></div>
      ${n ? `<div class="co-top"><span class="co-n">${virg(m)}</span><span>${estrelas(Math.round(m))}<br><small>${n} ${n === 1 ? "avaliação" : "avaliações"}</small></span></div>` : `<p class="co-vazio">Ninguém avaliou este desfile ainda.</p>`}
      <form class="co-f" novalidate>
        <p class="co-tit">${minha ? "Sua avaliação" : "Dê sua nota"}</p>
        <div class="co-dar" role="radiogroup" aria-label="Sua nota, de 1 a 5 estrelas">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${minha === i}" aria-label="${i} ${i === 1 ? "estrela" : "estrelas"}" data-nota="${i}" class="${i <= minha ? "on" : ""}">★</button>`).join("")}</div>
        ${minha && !aberto ? `<button type="button" class="pill" data-escreve>Escrever comentário</button>` : minha ? `<input name="n" aria-label="Seu apelido" maxlength="30" placeholder="Seu apelido" autocomplete="off" value="${esc(nome)}">
        <textarea name="t" aria-label="Comentário" maxlength="600" rows="3" placeholder="O que você achou deste desfile?">${esc(texto)}</textarea>
        <button class="pill solid" type="submit">Enviar comentário</button>
        <p class="co-aviso">O comentário é opcional e só aparece depois de aprovado. Use um apelido e não escreva dados pessoais. <a href="#/privacidade">Privacidade</a></p>` : ""}
        ${minha ? `<button type="button" class="co-lk" data-tira>Apagar nota</button>` : ""}
        <p class="co-msg" role="status">${esc(msg)}</p>
      </form>
      <h3 class="co-h">Comentários${lista.length ? ` <small>${lista.length}</small>` : ""}</h3>
      ${espera ? caixa(espera.n || "Você", vs[eu] || espera.e || 0, espera.t, `<small>Aguardando aprovação. Por enquanto, só você vê.</small><button type="button" class="co-lk" data-retira>Retirar</button>`, " co-esp") : ""}
      ${lista.map(([u, c]) => caixa(c.n, vs[u] || c.e || 0, c.t, `<small>${dia(c.q)}</small>${u === eu ? `<button type="button" class="co-lk" data-apaga>Apagar</button>` : `<button type="button" class="co-lk" data-denuncia="${esc(u)}">Denunciar</button>`}`)).join("")}
      ${semLista ? `<p class="co-vazio">Não foi possível carregar os comentários agora.</p>` : lista.length || espera ? "" : `<p class="co-vazio">Nenhum comentário publicado ainda.</p>`}`;
    };
    /* se o comentário enviado já foi aprovado, tira o aviso de espera */
    const esp = meuPendente(d), meu = cs[uidMeu()];
    if (esp && meu && meu.t === esp.t) { const p = le(PEND); delete p[d]; grava(PEND, p); }
    pinta();
    const falhou = "Não foi possível enviar agora. Tente de novo mais tarde.";
    let ocupado = false;
    const faz = async f => { if (ocupado) return; ocupado = true; try { await f(); } catch (e) { pinta(falhou); } ocupado = false; };
    const guarda = () => { const f = el.querySelector(".co-f"); if (f && f.n) { nome = f.n.value; texto = f.t.value; } };
    el.onclick = ev => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-escreve")) { aberto = true; pinta(); el.querySelector(".co-f input").focus(); return; }
      if (b.dataset.nota) return faz(async () => {
        guarda();
        const v = +b.dataset.nota;
        el.querySelectorAll("[data-nota]").forEach(x => x.classList.toggle("on", +x.dataset.nota <= v));
        const eu = await visitante();
        await db("PUT", `estrelas/${d}/${eu.uid}`, v, eu.tk);
        lembra(d); vs[eu.uid] = v; if (!meuPendente(d) && !cs[eu.uid]) aberto = true; pinta("Nota registrada.");
      });
      if (b.dataset.denuncia) return faz(async () => {
        if (!confirm("Denunciar este comentário para revisão?")) return;
        guarda(); const eu = await visitante();
        await db("PUT", `denuncias/${d}/${b.dataset.denuncia}/${eu.uid}`, true, eu.tk);
        b.textContent = "Denunciado"; b.disabled = true;
      });
      if (b.hasAttribute("data-tira")) return faz(async () => {
        if (!confirm("Apagar sua nota deste desfile?")) return;
        guarda(); const eu = await visitante();
        await db("DELETE", `estrelas/${d}/${eu.uid}`, undefined, eu.tk);
        delete vs[eu.uid]; aberto = false; if (!cs[eu.uid] && !meuPendente(d)) esquece(d); pinta("Nota apagada.");
      });
      if (b.hasAttribute("data-retira")) return faz(async () => {
        if (!confirm("Retirar o comentário que ainda não foi publicado?")) return;
        guarda(); const eu = await visitante();
        await retira(d, eu);
        const p = le(PEND) || {}; delete p[d]; grava(PEND, p); pinta("Comentário retirado.");
      });
      if (b.hasAttribute("data-apaga")) return faz(async () => {
        if (!confirm("Apagar seu comentário?")) return;
        guarda(); const eu = await visitante();
        await db("DELETE", `comentarios/${d}/${eu.uid}`, undefined, eu.tk);
        delete cs[eu.uid]; pinta("Comentário apagado.");
      });
    };
    el.onsubmit = ev => {
      ev.preventDefault(); guarda();
      const n = nome.trim().replace(/\s+/g, " "), t = texto.trim(), msg = el.querySelector(".co-msg");
      if (n.length < 2) { msg.textContent = "Escreva um apelido com pelo menos 2 letras."; return; }
      if (t.length < 3) { msg.textContent = "Escreva seu comentário."; return; }
      faz(async () => {
        const eu = await visitante();
        await db("PUT", `pendentes/${d}__${eu.uid}`, { d, n, t, e: vs[eu.uid], q: HORA }, eu.tk);
        const p = le(PEND) || {}; p[d] = { n, t, e: vs[eu.uid], q: Date.now() }; grava(PEND, p);
        nome = texto = ""; aberto = false; pinta("Comentário recebido.");
      });
    };
  }

  /* links do e-mail de aprovação: #/aprovar/<id>/<chave>/<sim|nao>. A chave só vale para aquele comentário;
     quem aplica a decisão é o script do e-mail (tools/email_comentarios), em até 10 minutos */
  async function decidir(el, id, k, a) {
    const cab = t => `<section class="tit-head"><div class="crumbs"><a href="#/">Acervo</a></div><div class="tit-id"><div><h1>${t}</h1></div></div></section>`;
    if (!id || !k || !["sim", "nao"].includes(a)) { el.innerHTML = `${cab("Link incompleto")}<p class="empty">Abra de novo pelo botão do e-mail.</p>`; return; }
    const den = id.startsWith("den__"), [d] = id.replace(/^den__/, "").split("__");
    const volta = `<p><a class="pill" href="#/${esc(d.replace("_", "/"))}/publico">Ver o desfile</a></p>`;
    try {
      await db("PUT", `decisoes/${encodeURIComponent(id)}`, { k, a });
      el.innerHTML = `${cab(den ? (a === "sim" ? "Comentário mantido" : "Comentário apagado") : a === "sim" ? "Comentário aprovado" : "Comentário recusado")}<p>${a === "sim" && !den ? "Ele aparece no site em até 10 minutos." : a === "nao" && den ? "Ele sai do site em até 10 minutos." : "Não precisa fazer mais nada."}</p>${volta}`;
    } catch (e) {
      el.innerHTML = `${cab("Não deu certo")}<p class="empty">${e.status === 401 || e.status === 403 ? "Este comentário já foi resolvido ou o link é antigo." : "Sem conexão com o servidor. Tente de novo."}</p>${volta}`;
    }
  }
  window.Publico = { votos, painel, decidir, apagaTudo };
})();
