/**
 * admin.js — Modo administrador (igual que el sitio del dojo)
 * ------------------------------------------------------------------
 * Gesto oculto: 5 clics en menos de 2 segundos sobre el logo del menú
 * abren el login. Con la contraseña correcta se activa el "Modo
 * Edición" (.admin-mode en <body>): aparecen botones para editar,
 * añadir, mover y borrar en cada sección. Otros 5 clics en el logo
 * (o el botón "Salir") cierran la sesión.
 *
 * Los formularios salen de SCHEMAS: para añadir un campo nuevo a una
 * sección solo hay que añadirlo aquí y pintarlo en app.js.
 * ------------------------------------------------------------------
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const { renderAll, openModal, closeModal, showToast } = window.ACW;

  /* ---------------- Esquemas de formularios ---------------- */

  const TYPE_OPTS = ["Técnico", "Rudo"];

  const SCHEMAS = {
    site: { title: "Datos generales", fields: [
      ["tagline", "Etiqueta sobre el logo"], ["headline", "Titular (parte blanca)"], ["headlineAccent", "Titular (parte azul)"], ["heroSub", "Texto bajo el titular", "textarea"],
      ["whatsapp", "WhatsApp (solo números, con código: 1407...)"], ["location", "Ubicación (pie de página)"],
      ["instagram", "Instagram (URL)", "url"], ["facebook", "Facebook (URL)", "url"],
      ["youtube", "YouTube (URL)", "url"], ["tiktok", "TikTok (URL)", "url"], ["devCredit", "Crédito del desarrollador"] ] },
    show: { title: "Próximo show", fields: [
      ["name", "Nombre del show"], ["title", "Titular de la sección"], ["text", "Descripción", "textarea"],
      ["date", "Fecha"], ["doors", "Horario"], ["venue", "Lugar"], ["poster", "Póster", "photo"],
      ["ticketUrl", "Enlace de entradas (vacío = WhatsApp)", "url"] ] },
    sponsors: { title: "Patrocinadores", fields: [
      ["soon", "Mostrar \"Muy pronto\"", "select", ["si", "no"]], ["title", "Titular"], ["text", "Texto", "textarea"] ] },
    videos: { title: "Shows completos", fields: [
      ["title", "Titular"], ["text", "Texto", "textarea"], ["url", "Enlace del canal o playlist", "url"] ] },
    contact: { title: "Contacto", fields: [["title", "Titular"], ["text", "Texto", "textarea"]] },

    roster: { title: "luchador", prefix: "w", fields: [
      ["name", "Nombre"], ["categoryId", "Sección", "select", "categories"], ["type", "Bando", "select", TYPE_OPTS],
      ["role", "División o estilo"], ["photo", "Foto", "photo"], ["bio", "Biografía", "textarea"], ["instagram", "Instagram (URL)", "url"] ] },
    categories: { title: "sección del roster", prefix: "cat", fields: [["label", "Nombre de la sección"]] },
    fullShows: { title: "show completo", prefix: "fs", fields: [
      ["name", "Nombre del show"], ["date", "Fecha (ej. Noviembre 2026)"], ["url", "Enlace de YouTube", "url"],
      ["desc", "Descripción corta", "textarea"], ["thumb", "Miniatura (vacío = la de YouTube)", "photo"] ] },
    guests: { title: "invitado", prefix: "g", fields: [["name", "Nombre"], ["from", "Procedencia / empresa"], ["photo", "Foto", "photo"]] },
    sponsorList: { title: "patrocinador", prefix: "sp", fields: [["name", "Nombre"], ["logo", "Logo", "photo"], ["url", "Sitio o red social (URL)", "url"]] },
    partners: { title: "colaborador", prefix: "p", fields: [["name", "Nombre"], ["logo", "Logo", "photo"], ["url", "Sitio o red social (URL)", "url"]] },
  };

  /* ---------------- Gesto de 5 clics ---------------- */

  const WINDOW_MS = 2000, CLICKS = 5;
  let clicks = [], navTimer;
  const trigger = $("brandTrigger");

  trigger?.addEventListener("click", (e) => {
    e.preventDefault();
    const now = Date.now();
    clicks = clicks.filter((t) => now - t <= WINDOW_MS).concat(now);
    clearTimeout(navTimer);
    if (clicks.length >= CLICKS) {
      clicks = [];
      if (document.body.classList.contains("admin-mode")) return exitAdmin();
      $("loginForm").reset();
      $("loginError").hidden = true;
      return openModal("loginModal");
    }
    // Un clic normal sigue funcionando como enlace al inicio
    const href = trigger.getAttribute("href");
    navTimer = setTimeout(() => {
      if (href.startsWith("#")) document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
      else location.href = href;
    }, 450);
  });

  $("loginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.submitter; btn.disabled = true;
    try {
      await window.ACW.ready;
      await adminSignIn($("loginPass").value);
      try { sessionStorage.setItem(ADMIN_KEY, "1"); } catch {}
      closeModal("loginModal");
      enterAdmin(true);
    } catch (err) {
      $("loginError").textContent = /password|credential|incorrecta/i.test(err.message) ? "Contraseña incorrecta." : err.message;
      $("loginError").hidden = false;
    } finally { btn.disabled = false; }
  });

  function enterAdmin(announce) {
    document.body.classList.add("admin-mode");
    window.ACW_IS_ADMIN = true;
    $("adminMode").textContent = HAS_FIREBASE ? "Conectado a la base de datos" : "Modo demo: los cambios se guardan solo en este navegador";
    renderAll();
    if (announce) showToast("Modo administrador activado.");
  }

  async function exitAdmin() {
    await adminSignOut();
    try { sessionStorage.removeItem(ADMIN_KEY); } catch {}
    document.body.classList.remove("admin-mode");
    window.ACW_IS_ADMIN = false;
    renderAll();
    showToast("Modo administrador desactivado.");
  }

  window.ACW.ready.then(() => onAdminSession((ok) => { if (ok) enterAdmin(false); }));

  $("adminExit")?.addEventListener("click", exitAdmin);
  $("adminSite")?.addEventListener("click", () => editObject("site"));
  $("adminReset")?.addEventListener("click", () =>
    ask("Esto borra todos los cambios y vuelve al contenido de fábrica para todos los visitantes. No se puede deshacer.", "Restaurar todo", async () => {
      (await resetDB()) ? (renderAll(), showToast("Contenido restaurado.")) : showToast("No se pudo restaurar.", true);
    }));

  /* ---------------- Confirmación propia (sin confirm()) ---------------- */

  let onYes = null;
  function ask(msg, yesLabel, fn) {
    $("askText").textContent = msg;
    $("askYes").textContent = yesLabel;
    onYes = fn;
    openModal("askModal");
  }
  $("askYes")?.addEventListener("click", async () => { closeModal("askModal"); const f = onYes; onYes = null; f && (await f()); });

  /* ---------------- Formularios ---------------- */

  function fieldHTML([k, label, type, opts], value, db) {
    const id = "f_" + k, v = esc(value ?? "");
    if (type === "textarea") return `<label class="ff" for="${id}">${label}<textarea id="${id}" name="${k}" rows="4">${v}</textarea></label>`;
    if (type === "select") {
      const list = opts === "categories" ? db.categories.map((c) => [c.id, c.label]) : opts.map((o) => [o, o === "si" ? "Sí" : o === "no" ? "No" : o]);
      return `<label class="ff" for="${id}">${label}<select id="${id}" name="${k}">${list.map(([val, l]) =>
        `<option value="${esc(val)}" ${val === value ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
    }
    if (type === "photo") {
      const u = safeUrl(value);
      return `<div class="ff">${label}
        <div class="up">
          <div class="up-prev" id="prev_${k}">${u ? `<img src="${u}" alt="">` : "<span>Sin imagen</span>"}</div>
          <div class="up-ctl">
            <input type="file" id="file_${k}" accept="image/*${HAS_CLOUDINARY ? ",video/*" : ""}" data-photo="${k}" hidden>
            <label class="btn b2 sm" for="file_${k}">Subir foto</label>
            <button type="button" class="btn b2 sm" data-clear="${k}">Quitar</button>
            <span class="up-msg" id="msg_${k}" aria-live="polite"></span>
          </div>
        </div>
        <input type="text" id="${id}" name="${k}" value="${v}" placeholder="O pega la URL de una imagen" aria-label="${label}: URL">
      </div>`;
    }
    return `<label class="ff" for="${id}">${label}<input id="${id}" name="${k}" type="${type === "url" ? "url" : "text"}" value="${v}"></label>`;
  }

  let submitFn = null;
  function openForm(title, schema, values, fn) {
    const db = getDB();
    $("formTitle").textContent = title;
    $("formBody").innerHTML = schema.fields.map((f) => fieldHTML(f, values[f[0]], db)).join("");
    submitFn = fn;
    openModal("formModal");
  }

  $("formBody")?.addEventListener("change", async (e) => {
    const k = e.target.dataset.photo;
    if (!k || !e.target.files[0]) return;
    const msg = $("msg_" + k), save = $("formSave");
    msg.textContent = "Subiendo…"; save.disabled = true;
    try {
      const url = await uploadFile(e.target.files[0]);
      $("f_" + k).value = url;
      $("prev_" + k).innerHTML = `<img src="${safeUrl(url)}" alt="">`;
      msg.textContent = "Listo";
    } catch (err) { msg.textContent = err.message; }
    finally { save.disabled = false; e.target.value = ""; }
  });
  $("formBody")?.addEventListener("click", (e) => {
    const k = e.target.dataset.clear;
    if (!k) return;
    $("f_" + k).value = "";
    $("prev_" + k).innerHTML = "<span>Sin imagen</span>";
  });
  $("formBody")?.addEventListener("input", (e) => {
    const m = e.target.id.match(/^f_(.+)$/);
    if (m && $("prev_" + m[1])) { const u = safeUrl(e.target.value); $("prev_" + m[1]).innerHTML = u ? `<img src="${u}" alt="">` : "<span>Sin imagen</span>"; }
  });

  $("adminForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    Object.keys(data).forEach((k) => (data[k] = String(data[k]).trim()));
    const btn = $("formSave"); btn.disabled = true;
    try { if (submitFn) await submitFn(data); } finally { btn.disabled = false; }
  });

  async function commit(db, msg) {
    if (await saveDB(db)) { renderAll(); closeModal("formModal"); showToast(msg); return true; }
    showToast("No se pudo guardar. Revisa tu conexión o tu sesión.", true);
    return false;
  }

  /* ---------------- Acciones ---------------- */

  function editObject(key) {
    const sc = SCHEMAS[key];
    openForm("Editar · " + sc.title, sc, getDB()[key], async (data) => {
      const db = getDB(); db[key] = { ...db[key], ...data };
      await commit(db, "Cambios guardados.");
    });
  }

  function addItem(col, presets = {}) {
    const sc = SCHEMAS[col];
    const db = getDB();
    if (col === "roster" && !db.categories.length) return showToast("Primero crea una sección del roster.", true);
    const base = { ...(col === "roster" ? { type: "Técnico", categoryId: db.categories[0].id } : {}), ...presets };
    openForm("Añadir " + sc.title, sc, base, async (data) => {
      if (!(data.name || data.label)) return showToast("Ponle un nombre.", true);
      const fresh = getDB();
      fresh[col].push({ id: uid(sc.prefix), ...data });
      await commit(fresh, "Añadido.");
    });
  }

  function editItem(col, id) {
    const sc = SCHEMAS[col];
    const item = getDB()[col].find((x) => x.id === id);
    if (!item) return;
    openForm("Editar " + sc.title, sc, item, async (data) => {
      const db = getDB(); const i = db[col].findIndex((x) => x.id === id);
      db[col][i] = { ...db[col][i], ...data };
      await commit(db, "Cambios guardados.");
    });
  }

  function deleteItem(col, id) {
    const db = getDB();
    const item = db[col].find((x) => x.id === id);
    if (!item) return;
    if (col === "categories" && db.roster.some((w) => w.categoryId === id))
      return showToast("Esa sección tiene luchadores. Muévelos o bórralos primero.", true);
    ask(`¿Borrar "${item.name || item.label}"? No se puede deshacer.`, "Borrar", async () => {
      const fresh = getDB(); fresh[col] = fresh[col].filter((x) => x.id !== id);
      (await saveDB(fresh)) ? (renderAll(), showToast("Borrado.")) : showToast("No se pudo borrar.", true);
    });
  }

  async function moveItem(col, id, dir) {
    const db = getDB(), arr = db[col];
    const i = arr.findIndex((x) => x.id === id);
    // En el roster se mueve dentro de su misma sección
    const same = (x) => col !== "roster" || x.categoryId === arr[i].categoryId;
    let j = i + dir;
    while (j >= 0 && j < arr.length && !same(arr[j])) j += dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    (await saveDB(db)) ? renderAll() : showToast("No se pudo mover.", true);
  }

  document.addEventListener("click", (e) => {
    if (!document.body.classList.contains("admin-mode")) return;
    const b = e.target.closest("[data-act]");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const act = b.dataset.act;
    if (act === "edit-obj") return editObject(b.dataset.key);
    if (act === "add") return addItem(b.dataset.col, b.dataset.cat ? { categoryId: b.dataset.cat } : {});
    const box = b.closest(".ctl"), col = box?.dataset.col, id = box?.dataset.id;
    if (!col) return;
    if (act === "edit") editItem(col, id);
    if (act === "del") deleteItem(col, id);
    if (act === "up") moveItem(col, id, -1);
    if (act === "down") moveItem(col, id, 1);
  }, true);
})();
