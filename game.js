// ===== ДВИЖОК =====  (сценарий лежит в story.js)
const $ = s => document.querySelector(s);
let S, cur, typing = false, tm, full = "", logArr = [], lockUntil = 0;

const fresh = (name, gd) => ({id:"start", name, g:gd || "m", bg:null, cast:"", aff:{yar:0,kira:0,ilya:0,lesha:0,andr:0}, f:{}});
const val = v => typeof v === "function" ? v(S) : v;
const fmt = t => val(t).replace(/\{n\}/g, S.name).replace(/\{([^{}|]+)\|([^{}|]*)\}/g, (m, a, b) => S.g === "f" ? b : a);   // {он|она}
const apply = fx => { if (fx) for (const k in fx) S.aff[k] += fx[k]; };

function setBg(k, force){
  unlock(k);
  if (!k || (S.bg === k && !force)) return;
  const u = `url(assets/bg/${k}.jpg?v=5)`, first = force || !S.bg;
  S.bg = k;
  if (first){ $("#bg").style.backgroundImage = u; $("#bg2").style.opacity = 0; return; }
  $("#bg2").style.backgroundImage = u; $("#bg2").style.opacity = 1;
  setTimeout(() => { $("#bg").style.backgroundImage = u; $("#bg2").style.opacity = 0; }, 1100);
}

const POS = {l:24, c:50, r:76, "1":14, "2":38, "3":62, "4":86};
const posOf = p => p in POS ? POS[p] : parseFloat(p.slice(1));   // "x47" = 47% по ширине
function setCast(arr, force){
  const key = arr.join(",");
  if (key === S.cast && !force) return;
  S.cast = key;
  const st = $("#stage"), want = {}, P = (typeof BGP !== "undefined" && BGP[S.bg]) || {};
  arr.forEach(c => { const [k, p, sc] = c.split(":"); want[k] = {x:posOf(p), s:+(sc || 1)}; });   // "id:поз[:масштаб]"
  if (force) st.innerHTML = "";
  [...st.children].forEach(el => { if (!el.dataset.gone && !(el.dataset.k in want)){ el.dataset.gone = 1; el.classList.remove("on"); setTimeout(() => el.remove(), 1900); } });
  for (const k in want){
    let el = [...st.children].find(e => e.dataset.k === k && !e.dataset.gone);
    if (!el){
      el = document.createElement("div"); el.className = "sp"; el.dataset.k = k;
      const im = document.createElement("img"); im.alt = ""; im.src = `assets/chars/${k}.png?v=6`; el.appendChild(im);
      el.style.left = (force ? want[k].x : want[k].x + (want[k].x < 50 ? -5 : 5)) + "%";   // выходит сбоку
      st.appendChild(el); void el.offsetWidth;
    }
    el.style.height = (112 * want[k].s) + "%"; el.style.bottom = (P.b !== undefined ? P.b : -14) + "%"; el.style.left = want[k].x + "%";
    requestAnimationFrame(() => el.classList.add("on"));
  }
}

function show(id, restore){
  clearInterval(tm);
  cur = N[id]; if (!cur) return console.error("Нет сцены:", id);
  S.id = id;
  if (restore){ setBg(S.bg, true); setCast(S.cast ? S.cast.split(",") : [], true); }
  else {
    if (cur.set) Object.assign(S.f, cur.set);
    apply(cur.fx);
    if (cur.bg) setBg(cur.bg);
    if (cur.cast) setCast(cur.cast);
  }
  if (cur.end){ endCard(); return; }
  if (cur.meet) [].concat(cur.meet).forEach(m => S.f["m_" + m] = 1);   // персонаж представился — теперь у него есть имя
  const C = CHARS[cur.who];
  $("#who").textContent = cur.who ? (cur.who === "me" ? S.name : (cur.who === "prof" || !S.f["m_" + cur.who]) ? "???" : C[0]) : "";
  $("#who").style.setProperty("--k", C ? C[1] : "#fff");
  const E = typeof EMO !== "undefined" && EMO[cur.who];
  if (E){ const e = E.includes(cur.emo) ? cur.emo : "n"; $("#port").src = `assets/emo/${cur.who}_${e}.png?v=5`; }
  $("#port").classList.toggle("hide", !E); $("#dlg").classList.toggle("hp", !!E);
  $("#dlg").classList.remove("hide", "x"); $("#dlg").classList.toggle("nar", !cur.who);
  $("#bar").classList.remove("hide");
  document.querySelectorAll(".sp").forEach(s => s.classList.toggle("dim", !!cur.who && cur.who !== "me" && s.dataset.k !== cur.who));
  $("#choices").innerHTML = "";
  full = fmt(cur.t);
  logArr.push([$("#who").textContent, full]);
  let i = 0; typing = true; $("#arrow").classList.add("hide");
  tm = setInterval(() => { $("#txt").textContent = full.slice(0, ++i); if (i >= full.length) finish(); }, 36);
}

function finish(){
  clearInterval(tm); typing = false; lockUntil = Date.now() + 500; $("#txt").textContent = full;
  if (cur.ch){
    cur.ch.forEach(c => {
      const ok = !c.if || c.if(S); if (!ok && !c.lock) return;   // lock:"подсказка" — показать запертым
      const b = document.createElement("button");
      b.className = "btn" + (ok ? "" : " lock");
      b.textContent = fmt(c.t) + (ok ? "" : "  ·  " + c.lock);
      if (ok) b.onclick = e => { e.stopPropagation(); apply(c.fx); if (c.set) Object.assign(S.f, c.set); show(val(c.go)); };
      $("#choices").appendChild(b);
    });
    const f = $("#choices").querySelector(".btn:not(.lock)"); if (f) f.focus();
  } else $("#arrow").classList.remove("hide");
}

function next(){
  if (typing || Date.now() < lockUntil) return;   // пропускать текст нельзя
  if (cur.ch || cur.end) return;
  show(val(cur.next));
}

function endCard(){
  ["#dlg", "#bar"].forEach(s => $(s).classList.add("hide")); $("#choices").innerHTML = "";
  document.querySelectorAll(".sp").forEach(s => s.classList.remove("on"));
  const e = $("#endc"); e.classList.remove("hide", "ready", "go"); void e.offsetWidth; e.classList.add("go");
  setTimeout(() => e.classList.add("ready"), 10000);
}
$("#endc").onclick = () => { if ($("#endc").classList.contains("ready")) menu(); };

function menu(){
  $("#endc").classList.add("hide");
  $("#title").classList.remove("hide"); ["#dlg","#bar","#logp"].forEach(s => $(s).classList.add("hide"));
  $("#choices").innerHTML = ""; $("#stage").innerHTML = "";
  $("#bCont").classList.toggle("hide", !localStorage.getItem("vn2"));
  $("#gal").classList.add("hide"); $("#pv").classList.add("hide");
  const t = $("#title"); t.classList.remove("go"); void t.offsetWidth; t.classList.add("go");
}

function start(st, restore){
  S = st; logArr = []; $("#title").classList.add("hide");
  if (!restore){ S.bg = null; S.cast = ""; }
  show(S.id, restore);
}

$("#dlg").onclick = next;
document.addEventListener("keydown", e => {
  if (!$("#title").classList.contains("hide") || !$("#logp").classList.contains("hide")) return;
  if ((e.key === " " || e.key === "Enter") && document.activeElement.tagName !== "BUTTON"){ e.preventDefault(); next(); }
});
let G = "m";
const MALE = ["ваня","дима","миша","вова","гоша","коля","витя","петя","лёша","леша","гриша","паша","саня","сеня","лёня","костя","серёжа","сережа","юра","толя","слава","никита","илья","данила","фома","лука","кузьма","жора","андрюша"], AMBI = ["саша","женя","валя","шура","сева"];
function setG(x){ G = x; document.querySelectorAll("#gender .chip").forEach(c => c.classList.toggle("on", c.dataset.g === G)); }
function guessG(n){ n = n.trim().toLowerCase(); if (!n || AMBI.includes(n)) return G; if (MALE.includes(n)) return "m"; return /[ая]$/.test(n) ? "f" : "m"; }
$("#name").addEventListener("input", () => setG(guessG($("#name").value)));
document.querySelectorAll("#gender .chip").forEach(c => c.onclick = () => setG(c.dataset.g));
$("#bNew").onclick = () => start(fresh($("#name").value.trim() || "Новичок", G));
$("#bCont").onclick = () => start(JSON.parse(localStorage.getItem("vn2")), true);
$("#bSave").onclick = () => { try { localStorage.setItem("vn2", JSON.stringify(S)); $("#bSave").textContent = "Сохранено ✓"; setTimeout(() => $("#bSave").textContent = "Сохранить", 1200); } catch(e){ alert("Сохранение недоступно в этом режиме браузера"); } };
$("#bLoad").onclick = () => { const d = localStorage.getItem("vn2"); if (d) start(JSON.parse(d), true); };
$("#bLog").onclick = () => {
  const p = $("#logp");
  if (!p.classList.contains("hide")) return p.classList.add("hide");
  p.innerHTML = logArr.slice(-40).map(([w, t]) => `<p>${w ? `<b>${w}:</b> ` : ""}${t}</p>`).join("");
  p.classList.remove("hide"); p.scrollTop = p.scrollHeight;
};
$("#logp").onclick = () => $("#logp").classList.add("hide");
$("#bar").onclick = e => e.stopPropagation();
S = fresh(""); menu();

// Enter в поле имени = «Новая игра»
$("#name").addEventListener("keydown", e => { if (e.key === "Enter") $("#bNew").click(); });
// Если что-то пошло не так (например, не загрузился story.js), покажем причину на экране
window.addEventListener("error", e => { $("#title p").textContent = "Ошибка: " + e.message + " (" + (e.filename || "").split("/").pop() + ":" + e.lineno + ")"; });
if (typeof N === "undefined") $("#title p").textContent = "Не найден story.js — он должен лежать в одной папке с index.html";

// ===== ГАЛЕРЕЯ ИЛЛЮСТРАЦИЙ: локация открывается, когда игрок в ней побывал =====
const gGet = () => { try { return JSON.parse(localStorage.getItem("vn2g") || "[]").filter(k => k in LOCS); } catch(e){ return []; } };
function unlock(k){ const g = gGet(); if (k && k in LOCS && !g.includes(k)){ g.push(k); try { localStorage.setItem("vn2g", JSON.stringify(g)); } catch(e){} } }
function gallery(){
  const g = gGet();
  $("#gal").innerHTML = `<h2>Иллюстрации · ${g.length}/${Object.keys(LOCS).length}</h2><div class="grid">` +
    Object.entries(LOCS).map(([k, n]) => g.includes(k)
      ? `<div class="tile" style="background-image:url(assets/bg/${k}.jpg?v=5)"><span>${n}</span></div>`
      : `<div class="tile lk"><span>?</span></div>`).join("") + `</div><button class="btn" id="gBack">Назад</button>`;
  $("#gal").classList.remove("hide");
  $("#gBack").onclick = () => $("#gal").classList.add("hide");
  document.querySelectorAll("#gal .tile:not(.lk)").forEach(t => t.onclick = () => { $("#pv").style.backgroundImage = t.style.backgroundImage; $("#pv").classList.remove("hide"); });
}
$("#bGal").onclick = gallery;
$("#pv").onclick = () => $("#pv").classList.add("hide");
