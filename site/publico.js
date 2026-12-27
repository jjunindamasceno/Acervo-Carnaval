/* Aba "Público": estrelas e comentários de cada desfile. Carregado só quando a página do desfile abre.
   Guarda no Realtime Database do Firebase (o mesmo projeto do quiz), por REST: sem conexão aberta, para não gastar o limite do quiz.
   estrelas/<desfile>/<uid> = 1 a 5 (aparece na hora) · pendentes/<desfile>__<uid> = comentário à espera de aprovação
   comentarios/<desfile>/<uid> = comentário aprovado · denuncias/<desfile>/<autor>/<uid> = true
   O visitante recebe um número anônimo do Firebase (sem nome e sem e-mail). Quem aprova entra com e-mail e senha em #/aprovar. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const EU = "publico.eu", DONO = "publico.dono", PEND = "publico.enviados";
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
  const uidMeu = () => (le(EU) || {}).uid;
  const estrelas = n => `<span class="co-e" role="img" aria-label="${n} de 5 estrelas">${"★".repeat(n)}<span class="co-off">${"★".repeat(5 - n)}</span></span>`;
  const dia = q => new Date(q).toLocaleDateString("pt-BR");
  const virg = n => n.toFixed(1).replace(".", ",");

  /* votos do desfile; null = serviço fora do ar ou ainda não ligado (a aba não aparece) */
  let desligado = 0;
  async function votos(d) {
    if (desligado > Date.now()) return null;
    try { return (await db("GET", `estrelas/${d}`)) || {}; }
    catch (e) { desligado = Date.now() + 5 * 60e3; return null; }
  }
  async function painel(el, d) {
    let [vs, cs] = await Promise.all([votos(d), db("GET", `comentarios/${d}`).catch(() => null)]);
    if (!el.isConnected) return;
    if (!vs) { el.innerHTML = `<div class="sec-head"><h2>Público</h2></div><p class="empty">As estrelas e os comentários não estão disponíveis agora.</p>`; return; }
    cs = cs || {};
    let texto = "", nome = "";
    const pinta = (msg = "") => {
      const eu = uidMeu(), l = Object.values(vs), n = l.length, m = n ? l.reduce((a, b) => a + b, 0) / n : 0, minha = vs[eu] || 0;
      const espera = (le(PEND) || {})[d];
      const lista = Object.entries(cs).sort((a, b) => b[1].q - a[1].q);
      el.innerHTML = `<div class="sec-head"><h2>Público</h2></div>
      ${n ? `<div class="co-top"><span class="co-n">${virg(m)}</span><span>${estrelas(Math.round(m))}<br><small>${n} ${n === 1 ? "avaliação" : "avaliações"}</small></span></div>` : `<p class="co-vazio">Ninguém avaliou este desfile ainda.</p>`}
      <form class="co-f" novalidate>
        <p class="co-tit">${minha ? "Sua avaliação" : "Dê sua nota"}</p>
        <div class="co-dar" role="radiogroup" aria-label="Sua nota, de 1 a 5 estrelas">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${minha === i}" aria-label="${i} ${i === 1 ? "estrela" : "estrelas"}" data-nota="${i}" class="${i <= minha ? "on" : ""}">★</button>`).join("")}</div>
        ${minha ? `<input name="n" aria-label="Seu apelido" maxlength="30" placeholder="Seu apelido" autocomplete="off" value="${esc(nome)}">
        <textarea name="t" aria-label="Comentário" maxlength="600" rows="3" placeholder="O que você achou deste desfile?">${esc(texto)}</textarea>
        <button class="pill solid" type="submit">Enviar comentário</button>
        <p class="co-aviso">O comentário é opcional e só aparece depois de aprovado. Use um apelido e não escreva dados pessoais.</p>` : ""}
        <p class="co-msg" role="status">${esc(msg || (espera ? "Seu comentário está aguardando aprovação." : ""))}</p>
      </form>
      ${lista.map(([u, c]) => `<article class="co-i"><div><b>${esc(c.n)}</b>${estrelas(vs[u] || c.e || 0)}</div><p>${esc(c.t)}</p>
        <div><small>${dia(c.q)}</small>${u === eu ? `<button type="button" class="co-lk" data-apaga>Apagar</button>` : `<button type="button" class="co-lk" data-denuncia="${esc(u)}">Denunciar</button>`}</div></article>`).join("")}`;
    };
    /* se o comentário enviado já foi aprovado, tira o aviso de espera */
    const p = le(PEND) || {}, meu = cs[uidMeu()];
    if (p[d] && meu && meu.t === p[d]) { delete p[d]; grava(PEND, p); }
    pinta();
    const falhou = "Não foi possível enviar agora. Tente de novo mais tarde.";
    let ocupado = false;
    const faz = async f => { if (ocupado) return; ocupado = true; try { await f(); } catch (e) { pinta(falhou); } ocupado = false; };
    const guarda = () => { const f = el.querySelector(".co-f"); if (f && f.n) { nome = f.n.value; texto = f.t.value; } };
    el.onclick = ev => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.nota) return faz(async () => {
        guarda();
        const v = +b.dataset.nota;
        el.querySelectorAll("[data-nota]").forEach(x => x.classList.toggle("on", +x.dataset.nota <= v));
        const eu = await visitante();
        await db("PUT", `estrelas/${d}/${eu.uid}`, v, eu.tk);
        vs[eu.uid] = v; pinta("Nota registrada.");
      });
      if (b.dataset.denuncia) return faz(async () => {
        if (!confirm("Denunciar este comentário para revisão?")) return;
        guarda(); const eu = await visitante();
        await db("PUT", `denuncias/${d}/${b.dataset.denuncia}/${eu.uid}`, true, eu.tk);
        b.textContent = "Denunciado"; b.disabled = true;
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
        const p = le(PEND) || {}; p[d] = t; grava(PEND, p);
        nome = texto = ""; pinta("Recebido. O comentário aparece aqui depois de aprovado.");
      });
    };
  }

  /* regras do banco: as do quiz (salas) continuam iguais; o resto só abre o necessário */
  const regras = uid => JSON.stringify({ rules: {
    ".read": false, ".write": false,
    salas: { $sala: { ".read": true, ".write": true, ".validate": "$sala.matches(/^[A-Z]{4}$/)" } },
    estrelas: { $d: { ".read": true, ".validate": "$d.matches(/^[a-z0-9-]+_[a-z0-9-]+$/) && $d.length <= 80",
      $u: { ".write": "auth != null && auth.uid === $u", ".validate": "newData.isNumber() && newData.val() >= 1 && newData.val() <= 5 && newData.val() % 1 === 0" } } },
    comentarios: { $d: { ".read": true, $u: { ".write": `auth != null && (auth.uid === '${uid}' || (auth.uid === $u && !newData.exists()))`, ".validate": "newData.hasChildren(['n', 't', 'e', 'q'])" } } },
    pendentes: { ".read": `auth != null && auth.uid === '${uid}'`, $id: {
      ".write": `auth != null && (auth.uid === '${uid}' || $id === newData.child('d').val() + '__' + auth.uid)`,
      ".validate": "newData.hasChildren(['d', 'n', 't', 'e', 'q'])",
      d: { ".validate": "newData.isString() && newData.val().matches(/^[a-z0-9-]+_[a-z0-9-]+$/) && newData.val().length <= 80" },
      n: { ".validate": "newData.isString() && newData.val().length >= 2 && newData.val().length <= 30" },
      t: { ".validate": "newData.isString() && newData.val().length >= 3 && newData.val().length <= 600" },
      e: { ".validate": "newData.isNumber() && newData.val() >= 1 && newData.val() <= 5 && newData.val() % 1 === 0" },
      q: { ".validate": "newData.val() === now" }, $outro: { ".validate": false } } },
    denuncias: { ".read": `auth != null && auth.uid === '${uid}'`, $d: { $autor: {
      ".write": `auth != null && auth.uid === '${uid}' && !newData.exists()`,
      $u: { ".write": "auth != null && auth.uid === $u && newData.exists()", ".validate": "newData.val() === true && root.child('comentarios').child($d).child($autor).exists()" } } } }
  } }, null, 2);

  /* tela de quem aprova: #/aprovar (sem link no site) */
  async function aprovar(el, nomeDe) {
    const cab = `<section class="tit-head"><div class="crumbs"><a href="#/">Acervo</a></div><div class="tit-id"><div><h1>Comentários</h1></div></div></section>`;
    let quem = null;
    try { quem = await entra(DONO); } catch (e) { el.innerHTML = `${cab}<p class="empty">Sem conexão com o servidor. Tente de novo.</p>`; return; }
    if (!quem) {
      el.innerHTML = `${cab}<form class="co-f co-login"><p class="co-tit">Área de quem aprova</p>
        <input name="email" type="email" placeholder="E-mail" aria-label="E-mail" autocomplete="username" required>
        <input name="senha" type="password" placeholder="Senha" aria-label="Senha" autocomplete="current-password" required>
        <button class="pill solid" type="submit">Entrar</button><p class="co-msg" role="status"></p></form>`;
      el.querySelector("form").onsubmit = async ev => {
        ev.preventDefault(); const f = ev.target, msg = f.querySelector(".co-msg"); msg.textContent = "Entrando…";
        try { await entra(DONO, c => posta(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${c.apiKey}`, { email: f.email.value.trim(), password: f.senha.value, returnSecureToken: true })); aprovar(el, nomeDe); }
        catch (e) { msg.textContent = !e.status ? "Sem conexão com o servidor." : /OPERATION_NOT_ALLOWED|PASSWORD_LOGIN_DISABLED|CONFIGURATION_NOT_FOUND/.test(e.message) ? "O login por e-mail e senha ainda não foi ativado no Firebase." : /TOO_MANY/.test(e.message) ? "Muitas tentativas. Espere alguns minutos." : "E-mail ou senha incorretos."; }
      };
      return;
    }
    const sair = `<p><button type="button" class="pill" data-sair>Sair</button></p>`;
    const ligaSair = () => { el.querySelector("[data-sair]").onclick = () => { grava(DONO, null); delete vivo[DONO]; aprovar(el, nomeDe); }; };
    let pend, den;
    try { [pend, den] = await Promise.all([db("GET", "pendentes", undefined, quem.tk), db("GET", "denuncias", undefined, quem.tk)]); }
    catch (e) {
      if (e.status !== 401 && e.status !== 403) { el.innerHTML = `${cab}<p class="empty">Sem conexão com o servidor. Tente de novo.</p>${sair}`; ligaSair(); return; }
      el.innerHTML = `${cab}<div class="co-f"><p class="co-tit">Falta um passo</p><p class="co-aviso">Copie as regras abaixo e cole no Firebase, em Realtime Database › Regras, no lugar do que estiver lá. Depois toque em Publicar e volte aqui.</p>
        <textarea rows="10" readonly aria-label="Regras do Firebase">${esc(regras(quem.uid))}</textarea>
        <button type="button" class="pill solid" data-copia>Copiar regras</button><button type="button" class="pill" data-denovo>Já publiquei</button></div>${sair}`;
      ligaSair();
      el.querySelector("[data-denovo]").onclick = () => aprovar(el, nomeDe);
      el.querySelector("[data-copia]").onclick = ev => { const ta = el.querySelector("textarea"), ok = () => { ev.target.textContent = "Copiado"; };
        (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(ok).catch(() => { ta.select(); try { document.execCommand("copy") && ok(); } catch (e) {} }); };
      return;
    }
    const fila = Object.entries(pend || {}).sort((a, b) => a[1].q - b[1].q);
    const reps = (await Promise.all(Object.entries(den || {}).flatMap(([d, as]) => Object.entries(as).map(async ([u, qs]) => ({ d, u, n: Object.keys(qs).length, c: await db("GET", `comentarios/${d}/${u}`).catch(() => null) }))))).filter(r => r.c);
    const nomes = Object.fromEntries(await Promise.all([...new Set([...fila.map(([, c]) => c.d), ...reps.map(r => r.d)])].map(async d => [d, await nomeDe(d).catch(() => d)])));
    const alvo = d => `<a href="#/${esc(d.replace("_", "/"))}/publico">${esc(nomes[d])}</a>`;
    const cartao = (c, d, extra, botoes, dados) => `<article class="co-i" ${dados}><div><b>${esc(c.n)}</b>${estrelas(c.e || 0)}</div><small>${alvo(d)} · ${dia(c.q)}${extra}</small><p>${esc(c.t)}</p><div class="co-bt">${botoes}</div></article>`;
    el.innerHTML = `${cab}
      <div class="sec-head"><h2>Para aprovar (${fila.length})</h2></div>
      ${fila.map(([id, c]) => cartao(c, c.d, "", `<button type="button" class="pill solid" data-ap="sim">Aprovar</button><button type="button" class="pill" data-ap="nao">Recusar</button>`, `data-id="${esc(id)}"`)).join("") || `<p class="empty">Nenhum comentário esperando.</p>`}
      <div class="sec-head"><h2>Denunciados (${reps.length})</h2></div>
      ${reps.map(r => cartao(r.c, r.d, ` · ${r.n} denúncia${r.n === 1 ? "" : "s"}`, `<button type="button" class="pill solid" data-ap="fica">Manter</button><button type="button" class="pill" data-ap="tira">Apagar</button>`, `data-d="${esc(r.d)}" data-u="${esc(r.u)}"`)).join("") || `<p class="empty">Nenhuma denúncia.</p>`}${sair}`;
    ligaSair();
    el.querySelectorAll("[data-ap]").forEach(b => { b.onclick = async () => {
      const art = b.closest(".co-i"), bs = art.querySelectorAll("button"), que = b.dataset.ap; bs.forEach(x => { x.disabled = true; });
      try {
        const q = await entra(DONO); let m;
        if (art.dataset.id) {
          const id = art.dataset.id, c = pend[id], u = id.slice(c.d.length + 2);
          m = { [`pendentes/${id}`]: null };
          if (que === "sim") m[`comentarios/${c.d}/${u}`] = { n: c.n, t: c.t, e: c.e, q: c.q };
        } else {
          const { d, u } = art.dataset; m = { [`denuncias/${d}/${u}`]: null };
          if (que === "tira") m[`comentarios/${d}/${u}`] = null;
        }
        await db("PATCH", "", m, q.tk);
        art.innerHTML = `<p class="co-aviso">${{ sim: "Aprovado: já aparece no site.", nao: "Recusado.", fica: "Mantido no site.", tira: "Apagado do site." }[que]}</p>`;
      } catch (e) { bs.forEach(x => { x.disabled = false; }); alert("Não deu certo. Tente de novo."); }
    }; });
  }
  window.Publico = { votos, painel, aprovar, regras };
})();
