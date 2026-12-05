const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const D = window.SITE_DATA;
const h = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const rub = n => Number(n).toLocaleString("ru-RU").replace(/\s/g, " ") + " ₽";
const {text, photoSrc} = siteContent;
const big = src => src.startsWith("img/u/") ? photoSrc(src) : src.replace(/\.jpg$/, "-b.jpg");

/* ---------- basket (shared by catalog, gift, calc) ---------- */
const cart = new Map();
function addToOrder(key, text) {
  cart.set(key, text); renderBasket();
  $("#zakaz").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
}
function renderBasket() {
  $("#basket").hidden = !cart.size;
  $("#blist").innerHTML = [...cart].map(([k, t]) => `<li><span>${h(t)}</span><button type="button" data-k="${h(k)}" aria-label="Убрать из заявки">×</button></li>`).join("");
}
$("#blist").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { cart.delete(b.dataset.k); renderBasket(); } });

/* ---------- catalog ---------- */

const price = x => x.p ? (x.u === "кг" ? text("from") + " " + rub(x.p) + "/кг" : x.u ? rub(x.p) + "/" + x.u : rub(x.p)) : text("quote");
let kc = "bento", kn = 12;
const kgrid = $("#kgrid"), kmore = $("#kmore");
const norm = t => String(t || "").toLowerCase().replace(/ё/g, "е");
let kq = "";
function renderCat() {
  const words = norm(kq).split(/\s+/).filter(Boolean);
  const list = words.length
    ? D.cat.filter(x => { const t = norm(x.n + " " + x.w + " " + x.d + " " + text(x.c)); return words.every(w => t.includes(w)); })
    : D.cat.filter(x => x.c === kc);
  $("#ktabs").classList.toggle("is-off", !!words.length);
  $("#knone").hidden = !words.length || list.length > 0;
  kgrid.innerHTML = list.slice(0, kn).map(x => `<button class="card" type="button" data-id="${h(x.id)}">
    <span class="ph"><img src="${h(photoSrc(x.i[0]))}" alt="${h(text(x.c) + " " + x.n)}" loading="lazy" width="560" height="700"></span>
    <span class="tx"><span class="nm">${h(x.n)}</span><span class="mt">${h(x.w)}</span><span class="pr">${h(price(x))}<small>${h(text("details"))}</small></span></span></button>`).join("");
  kmore.parentElement.hidden = list.length <= kn;
  kmore.textContent = text("more") + " " + Math.min(12, list.length - kn);
}
$("#ktabs").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  kc = b.dataset.c; kn = 12;
  if (kq) { kqIn.value = kq = ""; kqX.hidden = true; }
  $$("#ktabs button").forEach(x => x.setAttribute("aria-selected", x === b));
  renderCat();
});
kmore.addEventListener("click", () => { kn += 12; renderCat(); });
const kqIn = $("#kq"), kqX = $("#kqx");
kqIn.addEventListener("input", () => { kq = kqIn.value; kn = 12; kqX.hidden = !kq; renderCat(); });
kqX.addEventListener("click", () => { kqIn.value = kq = ""; kn = 12; kqX.hidden = true; renderCat(); kqIn.focus(); });

/* ---------- item dialog ---------- */
const dlg = $("#dlg"); let cur = null;
kgrid.addEventListener("click", e => { const b = e.target.closest(".card"); if (b) openItem(D.cat.find(x => x.id === b.dataset.id)); });
function showPhoto(i) {
  $("#dimg").src = big(cur.i[i]); $("#dimg").alt = cur.n;
  $$("#dth button").forEach((b, j) => b.setAttribute("aria-current", j === i));
}
function openItem(x) {
  cur = x;
  $("#dk").textContent = text(x.c); $("#dn").textContent = x.n; $("#dw").textContent = x.w;
  $("#dp").textContent = price(x); $("#dd").textContent = x.d;
  $("#dth").innerHTML = x.i.length > 1 ? x.i.map((s, i) => `<button type="button" data-i="${i}" aria-label="Фото ${i + 1}"><img src="${h(photoSrc(s))}" alt=""></button>`).join("") : "";
  showPhoto(0);
  let opt = "";
  if (x.c === "bento") {
    opt = `<label>${h(text("size"))}<select id="dsize">${D.sizes.map(s => `<option value="${h(s.w)}">${h(s.w + ", " + s.d + ", " + s.pp + " — " + rub(s.p))}</option>`).join("")}</select></label>
      <label>${h(text("filling"))}<select id="dfill">${D.bfills.map(f => `<option>${h(f)}</option>`).join("")}</select></label>`;
  } else if (x.c === "cake") {
    opt = `<label>${h(text("filling"))}<select id="dfill">${D.fills.map(f => `<option>${h(f.n + " — " + rub(f.p) + "/кг")}</option>`).join("")}</select></label>`;
  }
  $("#dopt").innerHTML = opt;
  if (x.c === "bento") { const s = D.sizes.find(s => x.w.startsWith(s.w.replace(" г", ""))); if (s) $("#dsize").value = s.w; }
  dlg.showModal();
}
$("#dth").addEventListener("click", e => { const b = e.target.closest("button"); if (b) showPhoto(+b.dataset.i); });
$(".dlg__x").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
$("#dadd").addEventListener("click", () => {
  const parts = [text(cur.c) + " «" + cur.n + "»"];
  if ($("#dsize")?.value) parts.push($("#dsize").value);
  if ($("#dfill")?.value) parts.push(text("itemFilling", {начинка:$("#dfill").value.split(" — ")[0]}));
  parts.push(price(cur));
  dlg.close();
  addToOrder("c-" + cur.id, parts.join(", "));
  $("#f-what").value = cur.c === "bento" ? "Бенто" : cur.c === "cake" ? "Торт" : "Набор бенто и капкейки";
});

/* ---------- gift builder ---------- */
const g = {s: 2, f: 0, r: 0};
function renderGift() {
  g.s = Math.max(0, Math.min(g.s, D.sizes.length - 1));
  g.f = Math.max(0, Math.min(g.f, D.bfills.length - 1));
  g.r = Math.max(0, Math.min(g.r, D.ribbons.length - 1));
  $("#gsize").innerHTML = D.sizes.map((s, i) => `<label class="opt"><input type="radio" name="gs" value="${i}"${i === g.s ? " checked" : ""}><span>${h(s.w)}<small>${h(s.d + ", " + s.pp)}</small><em>${rub(s.p)}</em></span></label>`).join("");
  $("#gfill").innerHTML = D.bfills.map((f, i) => `<label class="opt"><input type="radio" name="gf" value="${i}"${i === g.f ? " checked" : ""}><span>${h(f)}</span></label>`).join("");
  $("#grib").innerHTML = D.ribbons.map((r, i) => `<label title="${h(r.n)}"><input type="radio" name="gr" value="${i}"${i === g.r ? " checked" : ""} aria-label="${h(r.n)} лента"><span style="--c:${h(r.c)}"></span></label>`).join("");
  drawGift();
}
const stage = $(".gift__stage"), NS = "http://www.w3.org/2000/svg";
const ghearts = $("#ghearts");
for (let i = 0; i < 22; i++) {
  const a = i / 22 * Math.PI * 2, u = document.createElementNS(NS, "use");
  u.setAttribute("href", "#heart"); u.setAttribute("width", 12); u.setAttribute("height", 12);
  u.setAttribute("x", 200 + Math.cos(a) * 88 - 6); u.setAttribute("y", 200 + Math.sin(a) * 88 - 6);
  u.style.color = "#d8173f"; ghearts.appendChild(u);
}
function wrapText(t) {
  const words = t.trim().split(/\s+/).filter(Boolean), lines = [];
  let line = "";
  for (const w of words) { if ((line + " " + w).trim().length > 13 && line) { lines.push(line); line = w; } else line = (line + " " + w).trim(); }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}
function drawGift() {
  const s = D.sizes[g.s], r = D.ribbons[g.r];
  const available = Boolean(s && r && D.bfills.length);
  $("#gorder").disabled = !available;
  if (!available) {
    $("#gsum").textContent = text("giftUnavailable");
    return;
  }
  $$("#gbox .rib").forEach(el => el.setAttribute("fill", r.c));
  $("#gbox .rib-c").style.color = r.c;
  const sc = [.82, .88, .96, 1.04][Math.min(3, g.s)];
  $("#gbento").style.setProperty("--sc", sc);
  $("#gbento").setAttribute("transform-origin", "200 200");
  const txt = $("#gwrite"), lines = wrapText($("#gtext").value || text("inscription"));
  txt.textContent = "";
  lines.forEach((l, i) => { const t = document.createElementNS(NS, "tspan"); t.setAttribute("x", 200); t.setAttribute("dy", i ? 30 : -(lines.length - 1) * 15 + 6); t.textContent = l; txt.appendChild(t); });
  txt.setAttribute("y", 200);
  const summary = text("giftSummary", {вес:s.w, диаметр:s.d, порции:s.pp, начинка:D.bfills[g.f], лента:r.n.toLowerCase()});
  $("#gsum").innerHTML = `<b>${rub(s.p)}</b>${h(summary)}`;
}
$("#gform").addEventListener("change", e => {
  const t = e.target; if (t.name === "gs") g.s = +t.value; if (t.name === "gf") g.f = +t.value; if (t.name === "gr") g.r = +t.value; drawGift();
});
$("#gtext").addEventListener("input", drawGift);
$("#gopen").addEventListener("click", () => {
  const open = stage.classList.toggle("open");
  $("#gopen").textContent = text(open ? "closeBow" : "openBow");
});
$("#gorder").addEventListener("click", () => {
  const s = D.sizes[g.s], r = D.ribbons[g.r], t = $("#gtext").value.trim();
  addToOrder("gift", text("giftOrder", {вес:s.w, начинка:D.bfills[g.f], лента:r.n.toLowerCase(),
    надпись:t ? text("giftNote", {текст:t}) : "", цена:rub(s.p)}));
  $("#f-what").value = "Бенто"; $("#f-fill").value = D.bfills[g.f]; if (t) $("#f-text").value = t;
});

/* ---------- fillings + calculator ---------- */
function renderFills() {
  const previous = $("#cfill").selectedOptions[0]?.dataset.name;
  $("#plist").innerHTML = D.fills.map(f => `<li><span>${h(f.n)}</span>${f.b ? `<i title="Есть в бенто">${h(text("bentoBadge"))}</i>` : ""}<b>${rub(f.p)}</b></li>`).join("");
  $("#cfill").innerHTML = D.fills.map((f, i) => `<option value="${i}" data-name="${h(f.n)}">${h(f.n)}, ${rub(f.p)}/кг</option>`).join("");
  $("#cfill").value = String(Math.max(0, D.fills.findIndex(f => f.n === (previous || "Молочная девочка"))));
  calc();
}
const guests = $("#guests");
const kgFor = n => Math.max(1, Math.ceil(n * 0.15 * 10) / 10);
let calcText = "";
function calc() {
  let n = Math.round(+guests.value || 4); n = Math.min(80, Math.max(4, n));
  const f = D.fills[+$("#cfill").value], kg = kgFor(n);
  $("#corder").disabled = !f;
  if (!f) {
    $("#cout").textContent = text("calcUnavailable");
    return {n};
  }
  const total = Math.round(kg * f.p / 10) * 10, pr = $("#cprint").checked;
  const kgT = kg.toLocaleString("ru-RU");
  const summary = text("cakeSummary", {вес:kgT, гости:n, торт:rub(total),
    печать:pr ? text("print") : "", декор:$("#cberry").checked ? text("berries") : ""});
  $("#cout").innerHTML = `<b>≈ ${rub(total)}</b>${h(summary)}`;
  calcText = text("cakeOrder", {вес:kgT, гости:n, начинка:f.n, печать:pr ? text("printOrder") : "",
    декор:$("#cberry").checked ? text("decorOrder") : "", цена:rub(total)});
  return {n, f};
}
$("#gminus").addEventListener("click", () => { guests.value = Math.max(4, (+guests.value || 4) - 1); calc(); });
$("#gplus").addEventListener("click", () => { guests.value = Math.min(80, (+guests.value || 4) + 1); calc(); });
["input", "change"].forEach(ev => $(".calc").addEventListener(ev, calc));
guests.addEventListener("blur", () => { guests.value = calc().n; });
$("#corder").addEventListener("click", () => { const {f} = calc(); addToOrder("calc", calcText); $("#f-what").value = "Торт"; $("#f-fill").value = f.n; });

/* ---------- reviews ---------- */
let rn = 4;
const stars = '<svg width="16" height="16"><use href="#star"/></svg>'.repeat(5);
function renderRevs() {
  $("#revs").innerHTML = D.reviews.slice(0, rn).map(r => `<article class="rev"><p style="color:#ffb000;display:flex;gap:2px;margin-bottom:8px" aria-label="5 из 5">${stars}</p><p>${h(r.t)}</p><p class="rev__by">${h(r.n)}<small>${h(r.d)}, ${h(text("reviewSource"))}</small></p></article>`).join("");
  $("#rmore").parentElement.hidden = rn >= D.reviews.length;
}
$("#rmore").addEventListener("click", () => { rn = D.reviews.length; renderRevs(); });

/* ---------- faq ---------- */
function renderFaq() {
  $("#faqs").innerHTML = D.faq.map((f, i) => `<details${i === 0 ? " open" : ""}><summary>${h(f.q)}</summary><p>${h(f.a)}</p></details>`).join("");
}
/* ---------- lead form ---------- */
const LEAD_URL = "https://script.google.com/macros/s/AKfycbxOTnoSPq6odHByTpwGDF_2Yn3mfxswM_SDJHWbMLEnMAQLEWBN5xzPEe0-olVtml1k0g/exec";
const form = $("#form"), sent = $("#sent"), failed = $("#failed"), sendBtn = form.querySelector('[type="submit"]');
form.addEventListener("input", e => { if (e.target.setCustomValidity) e.target.setCustomValidity(""); sent.hidden = failed.hidden = true; });
form.addEventListener("submit", async e => {
  e.preventDefault(); if (sendBtn.disabled) return;
  const f = form.elements;
  if (f.name.value.trim().length < 2) f.name.setCustomValidity(text("invalidName"));
  if (!/^(?:[78]\d{10}|\d{10})$/.test(f.phone.value.replace(/\D/g, ""))) f.phone.setCustomValidity(text("invalidPhone"));
  if (!form.reportValidity()) return;
  const clean = s => s.trim().replace(/\s*\n\s*/g, "; ");
  const comment = clean(f.comment.value);
  const order = [...cart.values()].join("; ");
  const details = ["Сайт Лакомое Счастье", "что: " + (order || f.what.selectedOptions[0].textContent), f.when.value.trim() && "когда: " + clean(f.when.value), f.filling.value.trim() && "начинка: " + clean(f.filling.value), f.text.value.trim() && "надпись: " + clean(f.text.value), "связь: " + f.contact.value, comment].filter(Boolean).join(", ");
  const payload = {site: location.hostname, name: f.name.value.trim(), phone: f.phone.value.replace(/\D/g, "").replace(/^(\d{10})$/, "7$1"), details, comment, website: f.website.value};
  sendBtn.disabled = true; sendBtn.textContent = text("sending"); sent.hidden = failed.hidden = true;
  try {
    const r = await fetch(LEAD_URL, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000)});
    if (!r.ok || (await r.json()).ok !== true) throw new Error("lead");
    form.reset(); cart.clear(); renderBasket(); sent.hidden = false;
    if (!payload.website) window.ym?.(114882789, "reachGoal", "lead");
  } catch { failed.hidden = false; }
  finally { sendBtn.textContent = text("submit"); sendBtn.disabled = false; }
});
renderBasket();

/* ---------- floating button ---------- */
const fab = $(".fab");
const fabTick = () => { const o = $("#zakaz").getBoundingClientRect(); fab.classList.toggle("show", scrollY > 900 && o.top > innerHeight * .6); };
addEventListener("scroll", fabTick, {passive: true}); fabTick();

function renderSite(data, previews) {
  Object.assign(D, data);
  siteContent.apply(D, previews);
  $$("#ktabs button").forEach(b => { $("i", b).textContent = D.cat.filter(x => x.c === b.dataset.c).length; });
  renderCat();
  renderGift();
  renderFills();
  renderRevs();
  renderFaq();
  $("#gopen").textContent = text(stage.classList.contains("open") ? "closeBow" : "openBow");
  sendBtn.textContent = text(sendBtn.disabled ? "sending" : "submit");
}
renderSite(D);

document.addEventListener("click", event => {
  const link = event.target.closest("a[href]");
  if (link && (link.protocol === "tel:" || ["max.ru", "vk.me", "wa.me", "t.me"].includes(link.hostname))) {
    window.ym?.(114882789, "reachGoal", "contact");
  }
});
