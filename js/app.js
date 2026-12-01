/**
 * app.js — pinta todo el contenido a partir de getDB().
 * Cada render busca su contenedor; si la página no lo tiene, lo salta.
 * Los controles de admin se pintan siempre con la clase .admin-only
 * y el CSS los oculta hasta que body tiene .admin-mode.
 * admin.js llama window.ACW.renderAll() después de cada cambio.
 */
(function () {
  const $ = (id) => document.getElementById(id);

  /* Modales y barra de admin, compartidos por todas las páginas */
  document.body.insertAdjacentHTML("beforeend", `
    <div class="modal" id="profileModal" hidden role="dialog" aria-modal="true" aria-labelledby="profileName">
      <div class="box wide"><button type="button" class="x" data-close="profileModal" aria-label="Cerrar">×</button><div id="profileBody"></div></div>
    </div>
    <div class="modal" id="loginModal" hidden role="dialog" aria-modal="true" aria-labelledby="loginTitle">
      <form class="box" id="loginForm">
        <button type="button" class="x" data-close="loginModal" aria-label="Cerrar">×</button>
        <img src="assets/logo.png" alt="" class="login-logo">
        <h2 id="loginTitle">Acceso de administrador</h2>
        <label class="ff" for="loginPass">Contraseña<input id="loginPass" type="password" autocomplete="current-password" required></label>
        <p class="err" id="loginError" hidden>Contraseña incorrecta.</p>
        <button class="btn b1" type="submit">Entrar</button>
      </form>
    </div>
    <div class="modal" id="formModal" hidden role="dialog" aria-modal="true" aria-labelledby="formTitle">
      <form class="box" id="adminForm" novalidate>
        <button type="button" class="x" data-close="formModal" aria-label="Cerrar">×</button>
        <h2 id="formTitle">Editar</h2>
        <div id="formBody"></div>
        <div class="form-actions"><button type="button" class="btn b2" data-close="formModal">Cancelar</button><button class="btn b1" id="formSave" type="submit">Guardar</button></div>
      </form>
    </div>
    <div class="modal" id="askModal" hidden role="alertdialog" aria-modal="true" aria-labelledby="askText">
      <div class="box"><p id="askText" class="ask"></p>
        <div class="form-actions"><button type="button" class="btn b2" data-close="askModal">Cancelar</button><button type="button" class="btn danger-btn" id="askYes">Sí</button></div></div>
    </div>
    <div class="adminbar admin-only" role="region" aria-label="Barra de administrador">
      <b>Modo admin</b><span id="adminMode"></span>
      <button type="button" class="btn b2 sm" id="adminSite">Datos generales</button>
      <button type="button" class="btn b2 sm" id="adminReset">Restaurar</button>
      <button type="button" class="btn b1 sm" id="adminExit">Salir</button>
    </div>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>`);

  const set = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };
  const txt = (id, v) => { const el = $(id); if (el) el.textContent = v ?? ""; };

  const waLink = (num, msg) =>
    `https://wa.me/${String(num || "").replace(/\D/g, "")}${msg ? "?text=" + encodeURIComponent(msg) : ""}`;

  /* ---------- piezas ---------- */

  const fig = (arms, tone) => `<svg viewBox="0 0 200 240" aria-hidden="true">
    <ellipse cx="100" cy="236" rx="70" ry="6" fill="#000" opacity=".5"/>
    <g fill="${tone}"><circle cx="100" cy="46" r="24"/>
      <path d="M58 82 Q100 66 142 82 L152 150 Q100 162 48 150Z"/>
      ${arms ? '<path d="M58 84 L22 40 L36 32 L72 90Z"/><path d="M142 84 L178 40 L164 32 L128 90Z"/>'
             : '<path d="M58 86 L30 150 L44 156 L70 100Z"/><path d="M142 86 L170 150 L156 156 L130 100Z"/>'}
      <path d="M52 150 L148 150 L140 240 L108 240 L100 186 L92 240 L60 240Z"/></g>
    <path d="M52 150 L148 150 L146 172 L54 172Z" fill="#58c4ff" opacity=".85"/></svg>`;

  const photo = (src, fallback) => {
    const u = safeUrl(src);
    return u ? `<img src="${u}" alt="" loading="lazy">` : fallback;
  };

  /** Barra de control de admin para una tarjeta de una colección. */
  const ctl = (col, id, label = "Editar") => `
    <div class="ctl admin-only" data-col="${col}" data-id="${esc(id)}">
      <button type="button" data-act="edit">${label}</button>
      <button type="button" data-act="up" aria-label="Mover antes">←</button>
      <button type="button" data-act="down" aria-label="Mover después">→</button>
      <button type="button" data-act="del" class="danger">Borrar</button>
    </div>`;

  const addTile = (col, label, extra = "") =>
    `<button type="button" class="add-tile admin-only" data-act="add" data-col="${col}" ${extra}>+ ${label}</button>`;

  const wrestlerCard = (w, i) => `
    <article class="card wcard" data-open="${esc(w.id)}" tabindex="0" role="button" aria-label="Ver perfil de ${esc(w.name)}">
      <div class="ph">${photo(w.photo, fig(i % 2 === 0, w.type === "Rudo" ? "#2a2c31" : "#3a3e47"))}
        <span class="badge ${w.type === "Rudo" ? "r" : ""}">${esc(w.type)}</span></div>
      <div class="info"><h3>${esc(w.name)}</h3><p>${esc(w.role)}</p></div>
      ${ctl("roster", w.id)}
    </article>`;

  /* ---------- secciones ---------- */

  function renderSite(db) {
    const s = db.site;
    txt("heroTag", s.tagline);
    txt("heroSub", s.heroSub);
    txt("heroH1", s.headline + " ");
    const h1 = $("heroH1");
    if (h1 && s.headlineAccent) { const sp = document.createElement("span"); sp.textContent = s.headlineAccent; h1.appendChild(sp); }
    document.querySelectorAll("[data-wa]").forEach((a) => (a.href = waLink(s.whatsapp, a.dataset.wa)));
    ["instagram", "facebook", "youtube", "tiktok"].forEach((k) =>
      document.querySelectorAll(`[data-social="${k}"]`).forEach((a) => {
        a.href = s[k] || "#"; a.hidden = !s[k];
      }));
    txt("footLoc", s.location);
    txt("devCredit", s.devCredit);
  }

  function renderShow(db) {
    const sh = db.show;
    set("posterBox", safeUrl(sh.poster)
      ? `<img class="poster-img" src="${safeUrl(sh.poster)}" alt="Póster de ${esc(sh.name)}">`
      : `<div><img src="assets/logo.png" alt=""><b>${esc(sh.name)}</b><small>${esc(sh.date)}</small></div>`);
    txt("showTitle", sh.title);
    txt("showText", sh.text);
    set("showFacts", [["Show", sh.name], ["Fecha", sh.date], ["Horario", sh.doors], ["Lugar", sh.venue]]
      .filter(([, v]) => v).map(([k, v]) => `<li><span>${k}</span>${esc(v)}</li>`).join(""));
    const t = $("showTickets");
    if (t) t.href = sh.ticketUrl ? sh.ticketUrl : waLink(db.site.whatsapp, `Hola ACW, quiero entradas para ${sh.name}`);
  }

  function renderSponsors(db) {
    const sp = db.sponsors;
    txt("spTitle", sp.title);
    txt("spText", sp.text);
    const soon = sp.soon === "si" || !db.sponsorList.length;
    const x = $("spX"); if (x) x.hidden = !soon;
    set("spList", db.sponsorList.map((p) => `
      <div class="logo-tile">
        <a href="${safeUrl(p.url) || "#"}" target="_blank" rel="noopener">${safeUrl(p.logo) ? `<img src="${safeUrl(p.logo)}" alt="${esc(p.name)}">` : esc(p.name)}</a>
        ${ctl("sponsorList", p.id)}
      </div>`).join("") + addTile("sponsorList", "Añadir patrocinador"));
  }

  function renderVideos(db) {
    const v = db.videos;
    txt("vidTitle", v.title);
    txt("vidText", v.text);
    document.querySelectorAll("[data-yt]").forEach((a) => (a.href = v.url || "#"));
  }

  function renderRosterHome(db) {
    set("tr-roster", db.roster.map(wrestlerCard).join("") + addTile("roster", "Añadir luchador"));
  }

  function renderRosterPage(db) {
    const box = $("rosterPage");
    if (!box) return;
    const active = box.dataset.filter || "all";
    const tabs = [`<button type="button" class="tab ${active === "all" ? "on" : ""}" data-filter="all">Todos</button>`]
      .concat(db.categories.map((c) => `<button type="button" class="tab ${active === c.id ? "on" : ""}" data-filter="${esc(c.id)}">${esc(c.label)}</button>`))
      .join("");
    set("rosterTabs", tabs);
    box.innerHTML = db.categories
      .filter((c) => active === "all" || c.id === active)
      .map((c) => {
        const list = db.roster.filter((w) => w.categoryId === c.id);
        return `<section class="cat">
          <div class="cat-head"><h2>${esc(c.label)}</h2>${ctl("categories", c.id, "Renombrar")}</div>
          <div class="grid">${list.map(wrestlerCard).join("")}
            ${addTile("roster", "Añadir a " + esc(c.label), `data-cat="${esc(c.id)}"`)}</div>
          ${list.length ? "" : `<p class="empty">Todavía no hay luchadores en esta sección.</p>`}
        </section>`;
      }).join("") + `<button type="button" class="btn b2 admin-only" data-act="add" data-col="categories">+ Añadir sección</button>`;
  }

  const showCard = (v) => {
    const id = ytId(v.url);
    const img = safeUrl(v.thumb) || (id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "");
    return `<article class="vcard">
      <a class="vthumb" href="${safeUrl(v.url) || "#"}" target="_blank" rel="noopener" aria-label="Ver ${esc(v.name)} en YouTube">
        ${img ? `<img src="${img}" alt="" loading="lazy" onerror="this.remove()">` : ""}
        <span class="vplay"></span>
      </a>
      <div class="vinfo"><p class="vdate">${esc(v.date)}</p><h3>${esc(v.name)}</h3>${v.desc ? `<p>${esc(v.desc)}</p>` : ""}
        <a class="btn b2 sm" href="${safeUrl(v.url) || "#"}" target="_blank" rel="noopener">Ver en YouTube</a></div>
      ${ctl("fullShows", v.id)}
    </article>`;
  };

  function renderFullShows(db) {
    set("showList", db.fullShows.map(showCard).join("") + addTile("fullShows", "Añadir show completo")
      + (db.fullShows.length ? "" : `<p class="empty">Todavía no hay shows publicados.</p>`));
    set("showLatest", db.fullShows.slice(0, 3).map(showCard).join(""));
  }

  function renderGuests(db) {
    set("tr-inv", db.guests.map((g, i) => `
      <article class="card"><div class="ph">${photo(g.photo, fig(i % 2, "#33363e"))}<span class="badge">Invitado</span></div>
        <div class="info"><h3>${esc(g.name)}</h3><p>${esc(g.from)}</p></div>${ctl("guests", g.id)}</article>`).join("")
      + addTile("guests", "Añadir invitado"));
  }

  function renderPartners(db) {
    set("partnerList", db.partners.map((p) => `
      <div class="logo-tile">
        <a href="${safeUrl(p.url) || "#"}" target="_blank" rel="noopener">${safeUrl(p.logo) ? `<img src="${safeUrl(p.logo)}" alt="${esc(p.name)}">` : esc(p.name)}</a>
        ${ctl("partners", p.id)}
      </div>`).join("") + (db.partners.length ? "" : `<div class="logo-tile ph-tile">Tu logo aquí</div>`) + addTile("partners", "Añadir colaborador"));
  }

  function renderContact(db) {
    txt("ctTitle", db.contact.title);
    txt("ctText", db.contact.text);
  }

  /* Puntitos de paginación debajo de cada carrusel (como PWR) */
  function renderDots() {
    document.querySelectorAll(".dots").forEach((d) => {
      const t = $(d.dataset.for); if (!t) return;
      const items = [...t.children].filter((c) => !c.classList.contains("add-tile"));
      d.innerHTML = items.map((_, i) => `<button type="button" data-i="${i}" tabindex="-1"></button>`).join("");
      const sync = () => {
        const i = Math.round(t.scrollLeft / ((items[0]?.offsetWidth || 1) + 18));
        [...d.children].forEach((b, k) => b.classList.toggle("on", k === Math.min(i, items.length - 1)));
      };
      t.onscroll = sync; sync();
      d.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) t.scrollTo({ left: items[+b.dataset.i].offsetLeft - t.offsetLeft, behavior: "smooth" }); };
    });
  }

  function renderAll() {
    const db = getDB();
    [renderSite, renderShow, renderSponsors, renderVideos, renderRosterHome, renderRosterPage, renderFullShows,
      renderGuests, renderPartners, renderContact]
      .forEach((fn) => { try { fn(db); } catch (e) { console.error(fn.name, e); } });
    renderDots();
  }

  /* ---------- perfil del luchador ---------- */

  function openProfile(id) {
    const db = getDB();
    const w = db.roster.find((x) => x.id === id);
    if (!w) return;
    const cat = db.categories.find((c) => c.id === w.categoryId);
    set("profileBody", `
      <div class="prof">
        <div class="prof-ph">${photo(w.photo, fig(true, "#3a3e47"))}</div>
        <div>
          <span class="badge ${w.type === "Rudo" ? "r" : ""}">${esc(w.type)}</span>
          <h2 id="profileName">${esc(w.name)}</h2>
          <p class="kick">${esc(w.role)}${cat ? " · " + esc(cat.label) : ""}</p>
          <p class="lead">${esc(w.bio)}</p>
          ${safeUrl(w.instagram) ? `<a class="btn b1" href="${safeUrl(w.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ""}
        </div>
      </div>`);
    openModal("profileModal");
  }

  /* ---------- modales y aviso ---------- */

  let lastFocus = null;
  function openModal(id) {
    lastFocus = document.activeElement;
    const m = $(id); if (!m) return;
    m.hidden = false;
    document.body.classList.add("modal-open");
    setTimeout(() => m.querySelector("input,textarea,select,button")?.focus(), 30);
  }
  function closeModal(id) {
    const m = $(id); if (!m) return;
    m.hidden = true;
    if (!document.querySelector(".modal:not([hidden])")) document.body.classList.remove("modal-open");
    lastFocus?.focus?.();
  }
  let toastT;
  function showToast(msg, bad) {
    const t = $("toast"); if (!t) return;
    t.textContent = msg; t.className = "toast show" + (bad ? " bad" : "");
    clearTimeout(toastT); toastT = setTimeout(() => (t.className = "toast"), 3200);
  }

  /* ---------- eventos generales ---------- */

  document.addEventListener("click", (e) => {
    const close = e.target.closest("[data-close]");
    if (close) return closeModal(close.dataset.close);
    if (e.target.classList.contains("modal")) return closeModal(e.target.id);
    const tab = e.target.closest(".tab[data-filter]");
    if (tab) { $("rosterPage").dataset.filter = tab.dataset.filter; return renderRosterPage(getDB()); }
    const card = e.target.closest("[data-open]");
    if (card && !e.target.closest(".ctl")) return openProfile(card.dataset.open);
    const arrow = e.target.closest(".car-btn");
    if (arrow) {
      const t = $(arrow.dataset.t), c = t.firstElementChild;
      t.scrollBy({ left: (c.offsetWidth + 18) * +arrow.dataset.d, behavior: "smooth" });
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { const m = document.querySelector(".modal:not([hidden])"); if (m) closeModal(m.id); }
    const card = e.target.closest?.("[data-open]");
    if (card && (e.key === "Enter" || e.key === " ") && !e.target.closest(".ctl")) { e.preventDefault(); openProfile(card.dataset.open); }
    const tr = e.target.closest?.(".track");
    if (tr && (e.key === "ArrowRight" || e.key === "ArrowLeft") && e.target === tr) {
      e.preventDefault();
      tr.scrollBy({ left: (tr.firstElementChild.offsetWidth + 18) * (e.key === "ArrowRight" ? 1 : -1), behavior: "smooth" });
    }
  });

  const burger = $("burger"), links = $("links");
  burger?.addEventListener("click", () => burger.setAttribute("aria-expanded", links.classList.toggle("open")));
  links?.addEventListener("click", (e) => { if (e.target.tagName === "A") { links.classList.remove("open"); burger.setAttribute("aria-expanded", false); } });

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll(".rv").forEach((el) => io.observe(el));
  txt("yr", new Date().getFullYear());

  window.ACW = { renderAll, openModal, closeModal, showToast };

  /* ---------- arranque ---------- */
  loadCachedDB();
  renderAll();
  window.ACW.ready = initDB().then(() => { renderAll(); document.dispatchEvent(new Event("acw:ready")); });
})();
