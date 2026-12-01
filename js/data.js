/**
 * data.js — All Combat Wrestling
 * ------------------------------------------------------------------
 * Todo el contenido editable del sitio vive en un solo objeto (DB).
 * DEFAULT_DB son los valores de fábrica.
 *
 * BACKEND
 *  - Base de datos: Firebase Firestore (documento "acw-site/main").
 *    Todos los visitantes ven lo mismo, desde cualquier dispositivo.
 *  - Login de admin: Firebase Authentication (correo + contraseña).
 *    La contraseña NO está en el código; las reglas de Firestore
 *    (firestore.rules) solo dejan escribir al correo del admin.
 *  - Fotos: Cloudinary (gratis). En Firestore solo se guarda la URL.
 *
 * MODO DEMO
 *  Si FIREBASE_CONFIG está vacío, el sitio funciona igual pero guarda
 *  en este navegador (localStorage) y usa DEMO_PASSWORD. Sirve para
 *  probar antes de conectar Firebase. Ver README.md.
 * ------------------------------------------------------------------
 */

/* ========== CONFIGURACIÓN (llenar al conectar el backend) ========== */

// Pega aquí el bloque firebaseConfig de tu proyecto de Firebase.
const FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

// Correo del usuario admin que creaste en Firebase Authentication.
const ADMIN_EMAIL = "admin@allcombatwrestling.com";

// Cloudinary (fotos). Cloud name + upload preset "Unsigned".
const CLOUDINARY_CLOUD_NAME = "";
const CLOUDINARY_UPLOAD_PRESET = "";

// Solo para MODO DEMO (sin Firebase). Cámbiala o ignórala en producción.
const DEMO_PASSWORD = "acw2026";

/* =================================================================== */

const ADMIN_KEY = "ACW_ADMIN_SESSION";
const CACHE_KEY = "ACW_CACHE_V7";
const HAS_FIREBASE = !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
const HAS_CLOUDINARY = !!(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET);

const DEFAULT_DB = {
  site: {
    tagline: "Lucha libre profesional · Orlando, Florida",
    headline: "Aquí se pelea",
    headlineAccent: "de verdad",
    heroSub: "Lucha libre profesional en vivo desde Orlando. Shows en vivo con el mejor talento de Florida en un solo ring.",
    location: "Orlando, Florida",
    whatsapp: "14070000000",
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
    youtube: "https://youtube.com/",
    tiktok: "https://tiktok.com/",
    devCredit: "Tryhard Web Solution",
  },
  show: {
    name: "Guerra Total",
    title: "La cartelera ya está encendida",
    text: "Una noche completa de combates y rivalidades. Asegura tu asiento antes de que se agote.",
    date: "Sábado 17 de enero, 2027",
    doors: "6:00 PM · Show 7:00 PM",
    venue: "Arena de ejemplo, Orlando, FL",
    poster: "",
    ticketUrl: "",
  },
  sponsors: {
    soon: "si",
    title: "Muy pronto",
    text: "Una nueva alianza se une al combate. El anuncio oficial llega pronto. ¿Tu marca quiere estar aquí?",
  },
  sponsorList: [],
  videos: {
    title: "Revive la acción",
    text: "¿Te perdiste un show? Aquí tienes los últimos shows completos y sin cortes.",
    url: "https://youtube.com/",
    thumb: "",
  },
  fullShows: [
    { id: "fs-1", name: "Guerra Total", date: "Noviembre 2026", url: "https://youtube.com/", thumb: "", desc: "Show completo." },
    { id: "fs-2", name: "Noche de Combate", date: "Octubre 2026", url: "https://youtube.com/", thumb: "", desc: "Show completo." },
    { id: "fs-3", name: "Sin Piedad", date: "Septiembre 2026", url: "https://youtube.com/", thumb: "", desc: "Show completo." },
  ],
  categories: [
    { id: "cat-hombres", label: "División masculina" },
    { id: "cat-mujeres", label: "División femenil" },
    { id: "cat-parejas", label: "Parejas" },
  ],
  roster: [
    { id: "w-1", categoryId: "cat-hombres", name: "El Titán", role: "Peso completo", type: "Técnico", photo: "", bio: "Fuerza bruta y corazón de campeón.", instagram: "" },
    { id: "w-2", categoryId: "cat-hombres", name: "Sombra Negra", role: "Peso crucero", type: "Rudo", photo: "", bio: "Nadie lo ve venir.", instagram: "" },
    { id: "w-3", categoryId: "cat-hombres", name: "Rayo Azul", role: "High flyer", type: "Técnico", photo: "", bio: "Vuela más alto que nadie en Florida.", instagram: "" },
    { id: "w-4", categoryId: "cat-hombres", name: "Krueger", role: "Peso completo", type: "Rudo", photo: "", bio: "Pesadilla de cualquier técnico.", instagram: "" },
    { id: "w-5", categoryId: "cat-mujeres", name: "La Furia", role: "División femenil", type: "Técnico", photo: "", bio: "Rápida, técnica e imparable.", instagram: "" },
    { id: "w-6", categoryId: "cat-mujeres", name: "Vendetta", role: "División femenil", type: "Rudo", photo: "", bio: "No olvida, no perdona.", instagram: "" },
    { id: "w-7", categoryId: "cat-parejas", name: "Los Hermanos Acero", role: "Equipo", type: "Técnico", photo: "", bio: "Dos cuerpos, un solo golpe.", instagram: "" },
  ],
  guests: [
    { id: "g-1", name: "Invitado 1", from: "México · Lucha libre AAA", photo: "" },
    { id: "g-2", name: "Invitado 2", from: "Estados Unidos · Independiente", photo: "" },
    { id: "g-3", name: "Invitado 3", from: "República Dominicana", photo: "" },
  ],
  partners: [],
  contact: {
    title: "Únete al combate",
    text: "Marcas, patrocinadores, luchadores y fanáticos: escríbenos directo y síguenos para no perderte nada.",
  },
};

/* ---------------- Almacenamiento ---------------- */

let _db = null;
let _firestoreDoc = null;

function _merge(data) {
  return { ...structuredClone(DEFAULT_DB), ...(data || {}) };
}

function _lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function _lsSet(k, v) { try { localStorage.setItem(k, v); } catch {} }

/** Copia rápida de este navegador para que la página abra al instante. */
function loadCachedDB() {
  const raw = _lsGet(CACHE_KEY);
  try { _db = _merge(raw ? JSON.parse(raw) : null); } catch { _db = _merge(null); }
}

function _loadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = fail;
    document.head.appendChild(s);
  });
}

/** Conecta con Firebase (si está configurado) y trae los datos reales. */
async function initDB() {
  if (!HAS_FIREBASE) return;
  try {
    const v = "10.13.0";
    await _loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`);
    await _loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-auth-compat.js`);
    await _loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-firestore-compat.js`);
    firebase.initializeApp(FIREBASE_CONFIG);
    _firestoreDoc = firebase.firestore().collection("acw-site").doc("main");
    const snap = await _firestoreDoc.get();
    if (snap.exists) {
      _db = _merge(snap.data());
      _lsSet(CACHE_KEY, JSON.stringify(_db));
    }
  } catch (err) {
    console.error("No se pudo conectar con Firebase; se usa lo último guardado.", err);
  }
}

function getDB() {
  return structuredClone(_db || DEFAULT_DB);
}

/** Guarda en Firestore (para todos) o en este navegador (modo demo). */
async function saveDB(db) {
  try {
    if (HAS_FIREBASE) {
      if (!_firestoreDoc) throw new Error("Firebase no está conectado.");
      await _firestoreDoc.set(db);
    }
    _db = structuredClone(db);
    _lsSet(CACHE_KEY, JSON.stringify(_db));
    return true;
  } catch (err) {
    console.error("No se pudo guardar.", err);
    return false;
  }
}

async function resetDB() {
  return saveDB(structuredClone(DEFAULT_DB));
}

/* ---------------- Autenticación ---------------- */

async function adminSignIn(password) {
  if (HAS_FIREBASE) {
    await firebase.auth().signInWithEmailAndPassword(ADMIN_EMAIL, password);
    return true;
  }
  if (password === DEMO_PASSWORD) return true;
  throw new Error("Contraseña incorrecta.");
}

async function adminSignOut() {
  if (HAS_FIREBASE && window.firebase?.auth) await firebase.auth().signOut();
}

/** En Firebase la sesión la recuerda Auth; en demo, sessionStorage. */
function onAdminSession(cb) {
  if (HAS_FIREBASE && window.firebase?.auth) {
    firebase.auth().onAuthStateChanged((u) => cb(!!u && u.email === ADMIN_EMAIL));
  } else {
    let on = false;
    try { on = sessionStorage.getItem(ADMIN_KEY) === "1"; } catch {}
    cb(on);
  }
}

/* ---------------- Fotos ---------------- */

/** Sube a Cloudinary y devuelve la URL. Sin Cloudinary, guarda una versión reducida en base64 (solo para demo). */
async function uploadFile(file) {
  if (HAS_CLOUDINARY) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    fd.append("folder", "acw");
    const type = file.type.startsWith("video/") ? "video" : "image";
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${type}/upload`, { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok || !data.secure_url) throw new Error(data?.error?.message || "Error al subir a Cloudinary.");
    return data.secure_url;
  }
  if (!file.type.startsWith("image/")) throw new Error("En modo demo solo se pueden subir fotos. Conecta Cloudinary para videos.");
  return _shrinkImage(file, 900);
}

function _shrinkImage(file, max) {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      ok(c.toDataURL("image/webp", 0.82));
    };
    img.onerror = fail;
    img.src = URL.createObjectURL(file);
  });
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

/** Escapa texto antes de meterlo en HTML. */
function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Solo deja pasar URLs http(s), data:image o rutas relativas. */
function safeUrl(u) {
  const s = String(u || "").trim();
  if (/^(https?:\/\/|data:image\/|\/|\.\/|assets\/|#)/i.test(s)) return esc(s);
  return "";
}

/** Saca el ID de un enlace de YouTube (watch, youtu.be, shorts, live, embed). */
function ytId(url) {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : "";
}
