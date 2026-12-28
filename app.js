
const state = { commands: [], store: [], incidents: [], weather: [], races: [], xenotypes: [], traits: [], meta: {} };
const PAGE = 40;

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  const toast = document.getElementById("toast");
  toast.textContent = "КОМАНДА СКОПИРОВАНА";
  toast.classList.add("show");
  clearTimeout(copyText._t);
  copyText._t = setTimeout(() => toast.classList.remove("show"), 1200);
}

function copyBtn(text, label) {
  return '<button class="copy" data-copy="' + esc(text) + '"><svg class="copy-ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="5.2" y="2.4" width="8.2" height="10.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.2 5.4V13.4h7.2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>' + esc(label || "Копировать") + "</button>";
}

function syncChrome() {
  const tel = document.querySelector(".telemetry");
  if (!tel) return;
  document.documentElement.style.setProperty("--telemetry-h", tel.offsetHeight + "px");
}

function fillStats() {
  const c = (state.meta && state.meta.counts) || {};
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  set("statCommands", c.commandsEnabled != null ? c.commandsEnabled + " / " + c.commands : "—");
  set("statStore", c.store != null ? String(c.store) : "—");
  set("statEvents", c.incidents != null ? (c.incidents + (c.weather || 0)) : "—");
  set("statCurrency", state.meta.currencyRu || "—");
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-copy]");
  if (btn) copyText(btn.getAttribute("data-copy"));
  const tab = e.target.closest("[data-tab]");
  if (tab) showTab(tab.getAttribute("data-tab"));
});

function showTab(id) {
  document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("active", b.dataset.tab === id));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === id));
}

function commandHay(c) {
  return [c.command, c.live, c.label, c.description, c.usage, c.alias, c.english, c.categoryRu, c.subCategoryRu].join(" ").toLowerCase();
}

function commandCard(c, extraBadges) {
  const ru = c.liveUsable && c.live.toLowerCase() !== c.command.toLowerCase() ? '<div class="muted">По-русски в чате: <code>!' + esc(c.live) + "</code></div>" : "";
  const broken = !c.liveUsable ? '<div class="muted">Русское имя этой команды содержит пробел, поэтому используй английский вариант.</div>' : "";
  return '<article class="card' + (c.enabled ? "" : " off") + '">' +
    "<h3>" + esc(c.label) + "</h3>" +
    '<div class="cmd">' + esc(c.copy) + "</div>" +
    '<div class="row">' + (extraBadges || "") + '<span class="badge">' + esc(c.permissionRu) + '</span><span class="badge">кулдаун ' + esc(c.cooldown) + ' с</span>' + (c.enabled ? "" : '<span class="badge bad">выключена</span>') + "</div>" +
    '<p class="muted">' + esc(c.description) + "</p>" +
    '<div class="muted">Синтаксис: <code>' + esc(c.usage) + "</code></div>" +
    ru + broken +
    copyBtn(c.copy) +
  "</article>";
}

function bindChips(box, attr, onPick) {
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[" + attr + "]");
    if (!b) return;
    box.querySelectorAll(".chip").forEach(x => x.classList.toggle("active", x === b));
    onPick(b.getAttribute(attr));
  });
}

function startPanel() {
  const m = state.meta;
  const quick = [
    ["!bal", "Баланс монет и кармы"],
    ["!pawn Human", "Купить колониста-человека"],
    ["!mypawn", "Информация о своём колонисте"],
    ["!buy ", "Покупка предмета, дальше имя из магазина"],
    ["!event ", "Событие, дальше код из списка"],
    ["!weather Clear", "Ясная погода"],
    ["!commands", "Список доступных команд"],
    ["!openlootbox", "Открыть лутбокс"]
  ];
  document.getElementById("start").innerHTML =
    '<div class="hero">' +
      '<div class="card"><h3>Старт</h3><p class="muted">Новый зритель получает ' + m.startingCoins + ' монет. Валюта в чате: ' + esc(m.currencyRu) + '.</p></div>' +
      '<div class="card"><h3>Заработок</h3><p class="muted">За активность в чате начисляется ' + m.baseCoinReward + ' монет. VIP получает ещё +' + m.vipExtraCoins + ', модератор +' + m.modExtraCoins + '.</p></div>' +
      '<div class="card"><h3>Свой колонист</h3><p class="muted">Команда <code>!pawn</code> покупает колониста. Если рас несколько, укажи код расы: <code>!pawn Human</code>. Ксенотип добавляется следом.</p>' + copyBtn("!pawn Human") + '</div>' +
    '</div>' +
    '<div class="steps">' +
      '<div class="card"><h3>Как пользоваться</h3><p class="muted">Скопируй команду кнопкой и вставь её в чат Twitch. Префикс команд — <code>!</code>. Префикс <code>#</code> тоже принимается как начало команды, но надёжнее писать <code>!</code>.</p><p class="muted">Для предметов, событий, погоды, рас и черт сайт подставляет код, который мод понимает всегда: внутреннее имя defName. Русское название показано для поиска.</p></div>' +
      '<div class="grid">' + quick.map(([c, d]) => '<article class="card"><div class="cmd">' + esc(c) + '</div><div class="muted">' + esc(d) + '</div>' + copyBtn(c.trim()) + '</article>').join("") + '</div>' +
    '</div>';
}

function myPawnPanel() {
  const root = document.getElementById("mypawn");
  root.innerHTML =
    '<p class="intro muted">Команды для создания, экипировки и общения со своей пешкой. Скопируй нужную и вставь в чат.</p>' +
    '<div class="toolbar"><input id="pawnQ" placeholder="Поиск команды своей пешки"><div class="row" id="pawnSub"></div></div>' +
    '<div class="muted" id="pawnCount"></div>' +
    '<div class="grid" id="pawnList"></div>';
  const subs = [
    ["all", "Все"],
    ["pawn_core", "Создание и статус"],
    ["pawn_gear", "Экипировка и лечение"],
    ["pawn_build", "Внешность, черты и навыки"],
    ["pawn_social", "Общение и отношения"]
  ];
  let sub = "all";
  const box = document.getElementById("pawnSub");
  box.innerHTML = subs.map(([k, l]) => '<button class="chip' + (k === "all" ? " active" : "") + '" data-sub="' + k + '">' + l + "</button>").join("");
  function render() {
    const q = document.getElementById("pawnQ").value.trim().toLowerCase();
    const list = state.commands.filter(c => {
      if (c.category !== "pawn") return false;
      if (sub !== "all" && c.subCategory !== sub) return false;
      return !q || commandHay(c).includes(q);
    });
    document.getElementById("pawnCount").textContent = "Найдено: " + list.length;
    document.getElementById("pawnList").innerHTML = list.map(c => commandCard(c, '<span class="badge cat">' + esc(c.subCategoryRu) + "</span>")).join("") || '<p class="muted">Ничего не найдено.</p>';
  }
  document.getElementById("pawnQ").addEventListener("input", render);
  bindChips(box, "data-sub", (value) => { sub = value; render(); });
  render();
}

function commandsPanel() {
  const root = document.getElementById("commands");
  root.innerHTML = '<div class="toolbar"><input id="cmdQ" placeholder="Поиск команды"><div class="row" id="cmdCat"></div><div class="row" id="cmdPerm"></div></div><div class="grid" id="cmdList"></div>';
  const cats = [
    ["all", "Все"],
    ["pawn", "Моя пешка"],
    ["economy", "Экономика и магазин"],
    ["world", "События и мир"],
    ["info", "Колония и справка"],
    ["mod", "Модерация"]
  ];
  const perms = [["all", "Все"], ["everyone", "Все зрители"], ["subscriber", "Подписчики"], ["vip", "VIP"], ["moderator", "Модераторы"]];
  let cat = "all";
  let perm = "all";
  const catBox = document.getElementById("cmdCat");
  const box = document.getElementById("cmdPerm");
  catBox.innerHTML = cats.map(([k, l]) => '<button class="chip' + (k === "all" ? " active" : "") + '" data-cat="' + k + '">' + l + "</button>").join("");
  box.innerHTML = perms.map(([k, l]) => '<button class="chip' + (k === "all" ? " active" : "") + '" data-perm="' + k + '">' + l + "</button>").join("");
  function render() {
    const q = document.getElementById("cmdQ").value.trim().toLowerCase();
    const list = state.commands.filter(c => {
      if (cat !== "all" && c.category !== cat) return false;
      if (perm !== "all" && c.permission !== perm) return false;
      return !q || commandHay(c).includes(q);
    });
    document.getElementById("cmdList").innerHTML = list.map(c => commandCard(c, '<span class="badge cat">' + esc(c.categoryRu) + "</span>")).join("") || '<p class="muted">Ничего не найдено.</p>';
  }
  document.getElementById("cmdQ").addEventListener("input", render);
  bindChips(catBox, "data-cat", (value) => { cat = value; render(); });
  bindChips(box, "data-perm", (value) => { perm = value; render(); });
  render();
}

function storePanel() {
  const root = document.getElementById("store");
  const cats = [...new Set(state.store.map(i => i.category))].sort((a, b) => a.localeCompare(b, "ru"));
  root.innerHTML = '<div class="toolbar"><input id="stQ" placeholder="Поиск по русскому или английскому названию"><select id="stCat"><option value="">Все категории</option>' + cats.map(c => "<option>" + esc(c) + "</option>").join("") + '</select><select id="stSort"><option value="name">По названию</option><option value="price">Сначала дешёвые</option><option value="priceDesc">Сначала дорогие</option></select><label class="muted">Кол-во <input id="stQty" type="number" min="1" value="1" style="width:80px;min-width:80px"></label></div><div class="muted" id="stCount"></div><div class="grid" id="stList"></div><div class="pager" id="stPager"></div>';
  let page = 1;
  function filtered() {
    const q = document.getElementById("stQ").value.trim().toLowerCase();
    const cat = document.getElementById("stCat").value;
    const sort = document.getElementById("stSort").value;
    let list = state.store.filter(i => {
      if (cat && i.category !== cat) return false;
      const hay = (i.name + " " + i.nameEn + " " + i.defName + " " + i.category).toLowerCase();
      return !q || hay.includes(q);
    });
    if (sort === "price") list = list.slice().sort((a, b) => a.price - b.price);
    else if (sort === "priceDesc") list = list.slice().sort((a, b) => b.price - a.price);
    return list;
  }
  function render() {
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    if (page > pages) page = pages;
    const slice = list.slice((page - 1) * PAGE, page * PAGE);
    const qty = Math.max(1, parseInt(document.getElementById("stQty").value || "1", 10) || 1);
    document.getElementById("stCount").textContent = "Найдено: " + list.length;
    document.getElementById("stList").innerHTML = slice.map(i => {
      const cmd = qty > 1 ? i.copy + " " + qty : i.copy;
      const extra = [];
      if (i.equip) extra.push(copyBtn("!equip " + i.defName, "Экипировать"));
      if (i.wear) extra.push(copyBtn("!wear " + i.defName, "Надеть"));
      if (i.usable) extra.push(copyBtn("!use " + i.defName, "Использовать"));
      return '<article class="card"><h3>' + esc(i.name) + '</h3><div class="muted">' + esc(i.defName) + " · " + esc(i.category) + '</div><div class="price">' + esc(i.price) + ' серебра</div><div class="cmd">' + esc(cmd) + '</div><div class="row">' + copyBtn(cmd, "Купить") + extra.join("") + "</div></article>";
    }).join("") || '<p class="muted">Ничего не найдено.</p>';
    document.getElementById("stPager").innerHTML = '<button class="pagebtn" id="stPrev">Назад</button><span>Стр. ' + page + " / " + pages + '</span><button class="pagebtn" id="stNext">Вперёд</button>';
    document.getElementById("stPrev").onclick = () => { page = Math.max(1, page - 1); render(); };
    document.getElementById("stNext").onclick = () => { page = Math.min(pages, page + 1); render(); };
  }
  ["stQ", "stCat", "stSort", "stQty"].forEach(id => document.getElementById(id).addEventListener("input", () => { page = 1; render(); }));
  render();
}

function eventsPanel() {
  const root = document.getElementById("events");
  root.innerHTML = '<div class="toolbar"><input id="evQ" placeholder="Поиск события или погоды"><div class="row" id="evKind"></div></div><div class="grid" id="evList"></div><div class="pager" id="evPager"></div>';
  const kinds = [["all", "Все"], ["Good", "Позитивные"], ["Neutral", "Нейтральные"], ["Bad", "Опасные"], ["Doom", "Катастрофы"], ["weather", "Погода"]];
  let kind = "all";
  let page = 1;
  document.getElementById("evKind").innerHTML = kinds.map(([k, l]) => '<button class="chip' + (k === "all" ? " active" : "") + '" data-kind="' + k + '">' + l + "</button>").join("");
  function render() {
    const q = document.getElementById("evQ").value.trim().toLowerCase();
    let list = [];
    if (kind === "weather") list = state.weather.map(w => ({ ...w, kind: "weather" }));
    else {
      list = state.incidents.filter(i => kind === "all" || i.karma === kind).map(i => ({ ...i, kind: "event" }));
      if (kind === "all") list = list.concat(state.weather.map(w => ({ ...w, kind: "weather" })));
    }
    list = list.filter(i => !q || (i.name + " " + i.defName + " " + (i.description || "")).toLowerCase().includes(q));
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    if (page > pages) page = pages;
    const slice = list.slice((page - 1) * PAGE, page * PAGE);
    document.getElementById("evList").innerHTML = slice.map(i => {
      const cls = i.karma === "Good" ? "good" : i.karma === "Bad" ? "bad" : i.karma === "Doom" ? "doom" : "neutral";
      const kindCls = i.kind === "weather" ? " weather" : "";
      return '<article class="card ' + cls + kindCls + '"><h3>' + esc(i.name) + '</h3><div class="row"><span class="badge ' + cls + '">' + esc(i.kind === "weather" ? "Погода · " : "") + esc(i.karmaRu) + '</span><span class="price">' + esc(i.price) + '</span></div><div class="muted">' + esc(i.defName) + '</div><div class="cmd">' + esc(i.copy) + "</div>" + copyBtn(i.copy) + "</article>";
    }).join("") || '<p class="muted">Ничего не найдено.</p>';
    document.getElementById("evPager").innerHTML = '<button class="pagebtn" id="evPrev">Назад</button><span>Стр. ' + page + " / " + pages + '</span><button class="pagebtn" id="evNext">Вперёд</button>';
    document.getElementById("evPrev").onclick = () => { page = Math.max(1, page - 1); render(); };
    document.getElementById("evNext").onclick = () => { page = Math.min(pages, page + 1); render(); };
  }
  document.getElementById("evQ").addEventListener("input", () => { page = 1; render(); });
  document.getElementById("evKind").addEventListener("click", (e) => {
    const b = e.target.closest("[data-kind]");
    if (!b) return;
    kind = b.dataset.kind;
    page = 1;
    document.querySelectorAll("#evKind .chip").forEach(x => x.classList.toggle("active", x === b));
    render();
  });
  render();
}

function racesPanel() {
  const root = document.getElementById("races");
  root.innerHTML = '<div class="toolbar"><input id="rcQ" placeholder="Поиск расы, ксенотипа или черты"><div class="row" id="rcKind"></div></div><div class="grid" id="rcList"></div><div class="pager" id="rcPager"></div>';
  let kind = "races";
  let page = 1;
  document.getElementById("rcKind").innerHTML = [["races", "Расы"], ["xeno", "Ксенотипы"], ["traits", "Черты"]].map(([k, l]) => '<button class="chip' + (k === "races" ? " active" : "") + '" data-kind="' + k + '">' + l + "</button>").join("");
  function render() {
    const q = document.getElementById("rcQ").value.trim().toLowerCase();
    let list = [];
    if (kind === "races") list = state.races.filter(i => !q || (i.name + " " + i.defName).toLowerCase().includes(q));
    if (kind === "xeno") list = state.xenotypes.filter(i => !q || (i.name + " " + i.defName + " " + i.raceName + " " + i.race).toLowerCase().includes(q));
    if (kind === "traits") list = state.traits.filter(i => !q || (i.name + " " + i.defName + " " + (i.description || "")).toLowerCase().includes(q));
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    if (page > pages) page = pages;
    const slice = list.slice((page - 1) * PAGE, page * PAGE);
    document.getElementById("rcList").innerHTML = slice.map(i => {
      if (kind === "traits") {
        return '<article class="card"><h3>' + esc(i.name) + '</h3><div class="muted">' + esc(i.defName) + '</div><p class="muted">' + esc(i.description) + '</p><div class="row"><span class="price">добавить ' + esc(i.addPrice) + '</span><span class="price">убрать ' + esc(i.removePrice) + '</span></div><div class="cmd">' + esc(i.copy) + '</div><div class="row">' + copyBtn(i.copy, "Добавить") + copyBtn(i.copyRemove, "Убрать") + "</div></article>";
      }
      if (kind === "xeno") {
        return '<article class="card"><h3>' + esc(i.name) + '</h3><div class="muted">Раса: ' + esc(i.raceName) + " · " + esc(i.defName) + '</div><div class="price">' + esc(i.price) + '</div><div class="cmd">' + esc(i.copy) + "</div>" + copyBtn(i.copy) + "</article>";
      }
      return '<article class="card"><h3>' + esc(i.name) + '</h3><div class="muted">' + esc(i.defName) + '</div><div class="price">' + esc(i.price) + '</div><div class="cmd">' + esc(i.copy) + "</div>" + copyBtn(i.copy) + "</article>";
    }).join("") || '<p class="muted">Ничего не найдено.</p>';
    document.getElementById("rcPager").innerHTML = '<button class="pagebtn" id="rcPrev">Назад</button><span>Стр. ' + page + " / " + pages + '</span><button class="pagebtn" id="rcNext">Вперёд</button>';
    document.getElementById("rcPrev").onclick = () => { page = Math.max(1, page - 1); render(); };
    document.getElementById("rcNext").onclick = () => { page = Math.min(pages, page + 1); render(); };
  }
  document.getElementById("rcQ").addEventListener("input", () => { page = 1; render(); });
  document.getElementById("rcKind").addEventListener("click", (e) => {
    const b = e.target.closest("[data-kind]");
    if (!b) return;
    kind = b.dataset.kind;
    page = 1;
    document.querySelectorAll("#rcKind .chip").forEach(x => x.classList.toggle("active", x === b));
    render();
  });
  render();
}

syncChrome();
window.addEventListener("resize", syncChrome);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncChrome);

async function load() {
  const names = ["meta", "commands", "store", "incidents", "weather", "races", "xenotypes", "traits"];
  const vals = await Promise.all(names.map(n => fetch("data/" + n + ".json").then(r => r.json())));
  names.forEach((n, i) => state[n] = vals[i]);
  fillStats();
  startPanel();
  myPawnPanel();
  commandsPanel();
  storePanel();
  eventsPanel();
  racesPanel();
}
load().catch(err => {
  document.querySelector("main").innerHTML = "<p>Не удалось загрузить данные: " + esc(err.message) + "</p>";
});
