"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const KEY = "margin.student-planner.v1";
const MS = 86400000;
const TYPES = {assignment:"Assignment", project:"Project", test:"Test", quiz:"Quiz", study:"Study session", other:"Other"};
const FILTERS = {all:"All types",assignment:"Homework",assessments:"Tests & quizzes",project:"Projects",study:"Study",other:"Other"};
const PALETTES = {mist:"Mist", sage:"Sage", lavender:"Lavender", sand:"Sand"};
const DEFAULT_PALETTE = "mist";
const COLORS = {green:"#63815a", blue:"#5d83ac", purple:"#9475a7", orange:"#b97b49", pink:"#b56a8a", teal:"#4c9087", red:"#bb625b", yellow:"#b19342", navy:"#465e83", lime:"#82954c", coral:"#cb7562", lavender:"#8b78ad", brown:"#8a6850", gray:"#828780"};
const TITLES = {today:"Today", week:"This week", month:"This month", calendar:"Calendar", priority:"Priority", all:"All work"};
const ICONS = {
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  week:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18m-12 0v11m6-11v11"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  inbox:'<path d="M4 4h16l2 10v5a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-5L4 4Z"/><path d="M2 14h6l2 2h4l2-2h6"/>',
  settings:'<path d="M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4"/>',
  search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  left:'<path d="m14 6-6 6 6 6"/>',
  right:'<path d="m10 6 6 6-6 6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  star:'<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-8l1-8Z"/>',
  external:'<path d="M13 4h7v7m0-7-9 9m7 0v6H5V6h6"/>',
  trash:'<path d="M4 7h16m-14 0 1 14h10l1-14M9 7V4h6v3m-5 3v7m4-7v7"/>',
  edit:'<path d="m13 6 5 5M4 20l1-5L17 3l4 4L9 19l-5 1Z"/>',
  widgets:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
const id = () => globalThis.crypto?.randomUUID?.() || `m-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const dateKey = (date = new Date()) => [date.getFullYear(), date.getMonth()+1, date.getDate()].map((part,i) => String(part).padStart(i ? 2 : 4, "0")).join("-");
const day = key => new Date(key + "T12:00:00");
const addDays = (key, n) => { const date = day(key); date.setDate(date.getDate() + n); return dateKey(date); };
const first = key => key.slice(0,7) + "-01";
const monthShift = (key, n) => { const date = day(first(key)); date.setMonth(date.getMonth() + n); return dateKey(date); };
const weekStart = key => addDays(key, -((day(key).getDay() + 6) % 7));
const days = (start,n) => Array.from({length:n}, (_,i) => addDays(start,i));
const fmt = (key,options) => day(key).toLocaleDateString(undefined,options);
const shortDate = key => fmt(key,{weekday:"short",month:"short",day:"numeric"});
const longDate = key => fmt(key,{weekday:"long",month:"long",day:"numeric"});
const monthName = key => fmt(key,{month:"long",year:"numeric"});
const timeLabel = time => new Date("2000-01-01T" + time).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
const today = () => dateKey();
const isLate = item => Boolean(!item.done && item.due && (item.due < today() ||
  (item.due === today() && item.time && new Date(item.due + "T" + item.time) < new Date())));
const weekLabel = key => {
  const start = weekStart(key), end = addDays(start,6);
  return start.slice(0,7) === end.slice(0,7)
    ? `${shortDate(start)}–${day(end).getDate()}` : `${shortDate(start)} – ${shortDate(end)}`;
};

function cleanDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= "1900-01-01" && value <= "2199-12-31" && dateKey(day(value)) === value ? value : "";
}

const WEEKDAYS = /^(?:(next|this) )?(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)$/;
const WEEKDAY_INDEX = ["mon","tue","wed","thu","fri","sat","sun"];
const MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];

function typedDate(value, reference = today()) {
  const text = value.trim().toLowerCase().replace(/\s+/g," ");
  if (!text) return "";
  const relative = {today:0,tomorrow:1,yesterday:-1};
  if (Object.hasOwn(relative,text)) return addDays(reference,relative[text]);
  const weekday = text.match(WEEKDAYS);
  if (weekday) {
    const start = weekStart(reference);
    const date = addDays(start,WEEKDAY_INDEX.indexOf(weekday[2].slice(0,3)));
    return weekday[1] === "next" || (!weekday[1] && date < reference) ? addDays(date,7) : date;
  }

  const asDate = (year,month,date) =>
    cleanDate(`${year}-${String(month).padStart(2,"0")}-${String(date).padStart(2,"0")}`);
  const yearFirst = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (yearFirst) return asDate(Number(yearFirst[1]),Number(yearFirst[2]),Number(yearFirst[3]));

  const numeric = text.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2}|\d{4}))?$/);
  const named = text.match(/^([a-z]+)\.? (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?$/);
  if (!numeric && !named) return "";
  const month = numeric ? Number(numeric[1]) : MONTHS.findIndex(m => m === named[1] || m.slice(0,3) === named[1] ||
    (m === "september" && named[1] === "sept")) + 1;
  const date = Number((numeric || named)[2]);
  const explicitYear = (numeric || named)[3];
  if (explicitYear) return asDate(Number(explicitYear) + (explicitYear.length === 2 ? 2000 : 0),month,date);

  const year = day(reference).getFullYear();
  for (let candidateYear = year; candidateYear <= year + 8; candidateYear++) {
    const candidate = asDate(candidateYear,month,date);
    if (candidate && candidate >= reference) return candidate;
  }
  return "";
}

function safeURL(value, widget = false) {
  try {
    const url = new URL(value);
    const allowed = widget ? url.protocol === "https:" && url.origin !== location.origin : ["https:","http:"].includes(url.protocol);
    return allowed && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

function emptyState() {
  return {version:1, editedAt:0, items:[], classes:[], widgets:[], settings:{palette:DEFAULT_PALETTE, mode:"system", background:"", paletteVersion:1}};
}

function demoState() {
  const state = emptyState();
  state.classes = [
    {id:"math",name:"Algebra II",color:"green",sample:true}, {id:"english",name:"English",color:"purple",sample:true},
    {id:"chem",name:"Chemistry",color:"blue",sample:true}, {id:"history",name:"U.S. History",color:"orange",sample:true}
  ];
  const now = today();
  const add = (title,subject,type,due,plan,star = false,done = false,extra = {}) => {
    state.items.push({id:id(),title,subject,type,due,plan,star,done:done ? now : "",time:"",priority:"normal",notes:"",url:"",minutes:0,steps:[],sample:true,...extra});
  };
  add("Revise the rhetorical analysis","english","assignment",addDays(now,2),now,true,false,{minutes:35,priority:"high",steps:[{text:"Check that each paragraph supports the thesis",done:true},{text:"Tighten the conclusion",done:false}]});
  add("Practice balancing equations","chem","study","",now,false,false,{minutes:20,notes:"Try five equations from memory before checking the answer key."});
  add("Quadratic functions problem set","math","assignment",now,"",false,false,{time:"23:59"});
  add("Read Chapter 8 and annotate","history","assignment",now,"",false,true);
  add("Chemical reactions quiz","chem","quiz",addDays(now,2),"",true);
  add("Primary-source analysis","history","project",addDays(now,5),"");
  add("Unit 4 test","math","test",addDays(now,7),"",false);
  return state;
}

function normalize(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.items) || !Array.isArray(raw.classes) ||
      !Array.isArray(raw.widgets) || !raw.settings) throw Error("Choose a planner backup file.");
  if (raw.items.length > 10000 || raw.classes.length > 500 || raw.widgets.length > 40) throw Error("This backup exceeds the planner’s capacity.");
  const state = emptyState();
  if (Number.isSafeInteger(raw.editedAt) && raw.editedAt >= 0) state.editedAt = raw.editedAt;
  const str = (v,n) => typeof v === "string" ? v.trim().slice(0,n) : "";
  function unique(records, convert) {
    const seen = new Set();
    return records.map(record => {
      if (!record || !str(record.id,90) || seen.has(str(record.id,90))) throw Error("This backup contains an invalid or repeated ID.");
      const key = str(record.id,90);
      seen.add(key);
      return {id:key,...convert(record)};
    });
  }
  state.classes = unique(raw.classes, record => {
    const name = str(record.name,45);
    if (!name) throw Error("A class in this backup is missing a name.");
    return {name,color:Object.hasOwn(COLORS,record.color) ? record.color : "gray",sample:record.sample === true};
  });
  const classIds = new Set(state.classes.map(record => record.id));
  state.items = unique(raw.items, record => {
    const title = str(record.title,140);
    if (!title) throw Error("An item in this backup is missing a title.");
    return {
      title,subject:classIds.has(record.subject) ? record.subject : "",
      type:Object.hasOwn(TYPES,record.type) ? record.type : "assignment",
      due:cleanDate(record.due),plan:cleanDate(record.plan),done:cleanDate(record.done),
      time:cleanDate(record.due) && /^([01]\d|2[0-3]):[0-5]\d$/.test(record.time) ? record.time : "",
      priority:["high","normal","low"].includes(record.priority) ? record.priority : "normal",
      minutes:Math.min(720,Math.max(0,Math.round(Number(record.minutes) || 0))),
      star:record.star === true,notes:str(record.notes,4000),url:safeURL(str(record.url,2000)),
      steps:Array.isArray(record.steps) ? record.steps.slice(0,30).filter(step => str(step?.text,180)).map(step => ({text:str(step.text,180),done:step.done === true})) : [],
      sample:record.sample === true
    };
  });
  state.widgets = unique(raw.widgets, record => {
    const name = str(record.name,60), url = safeURL(str(record.url,3000),true);
    if (!name || !url) throw Error("A widget in this backup has an invalid name or URL.");
    return {name,url,height:Math.min(520,Math.max(110,Math.round(Number(record.height) || 200))),hideTitle:record.hideTitle === true};
  });
  const {palette,mode,background,paletteVersion} = raw.settings;
  state.settings = {
    palette:Object.hasOwn(PALETTES,palette) && (palette !== "sage" || paletteVersion === 1) ? palette : DEFAULT_PALETTE,
    paletteVersion:1,
    mode:["system","light","dark"].includes(mode) ? mode : "system",
    background:typeof background === "string" && background.length < 1800000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(background) ? background : ""
  };
  return state;
}

let stored = true;
function load() {
  try {
    const value = localStorage.getItem(KEY);
    if (value) return normalize(JSON.parse(value));
  } catch { stored = false; return emptyState(); }
  return demoState();
}
let state = load();
const prefs = matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let pageAnimation;
let view = "all";
let anchor = today(), subject = "all", kind = "all", status = "all", query = "";
let allGrouping = "date";
try {
  allGrouping = localStorage.getItem("margin.all-work-layout.v1") === "class" ? "class" : "date";
} catch { /* Use the date layout when browser storage is unavailable. */ }
let shownToday = today();
let toastTimer, undo;
let dialogOrigin;
const modal = $("#modal");

function save(edited = true) {
  if (edited) state.editedAt = Math.max(Date.now(),state.editedAt + 1,(cloud.config()?.syncedAt || 0) + 1);
  try {
    localStorage.setItem(KEY,JSON.stringify(state));
    stored = true;
  } catch { stored = false; }
  $("#storage-warning").hidden = stored;
  if (edited) cloud.schedule();
}
function clearToast() {
  const toast = $("#toast");
  const focused = toast.contains(document.activeElement);
  clearTimeout(toastTimer);
  undo = undefined;
  toast.replaceChildren();
  if (focused) $(".topbar [data-action='add']").focus({preventScroll:true});
}
function announce(message, action) {
  clearTimeout(toastTimer);
  undo = action;
  $("#toast").replaceChildren(document.createTextNode(message));
  if (action) {
    $("#toast").insertAdjacentHTML("beforeend",'<button type="button" data-action="undo">Undo</button>' +
      iconButton("Dismiss notification","close",'data-action="dismiss"'));
  }
  toastTimer = setTimeout(clearToast,3000);
}
function applyTheme() {
  const {palette,mode,background} = state.settings;
  document.documentElement.dataset.palette = palette;
  document.documentElement.toggleAttribute("data-dark",mode === "dark" || (mode === "system" && prefs.matches));
  document.body.classList.toggle("has-image",Boolean(background));
  document.body.style.setProperty("--wallpaper",background ? `url("${background}")` : "none");
}
function classOf(item) { return state.classes.find(record => record.id === item.subject); }
function colorOf(item) { return COLORS[classOf(item)?.color] || COLORS.gray; }
function dot(color) { return `<i class="dot" style="--class-color:${color}" aria-hidden="true"></i>`; }
function find(id) { return state.items.find(item => item.id === id); }
function iconButton(label, name, attributes = "") {
  return `<button type="button" class="icon" title="${escape(label)}" aria-label="${escape(label)}" ${attributes}>${icon(name)}</button>`;
}
function opt(value, label, selected) {
  return `<option value="${escape(value)}" ${value === selected ? "selected" : ""}>${escape(label)}</option>`;
}
function subjectOptions(selected, all = false) {
  return opt(all ? "all" : "",all ? "All classes" : "No class",selected) +
    state.classes.map(record => opt(record.id,record.name,selected)).join("");
}
function matches(item) {
  return (subject === "all" || item.subject === subject) &&
    (kind === "all" || (kind === "assessments" ? ["quiz","test"].includes(item.type) : item.type === kind)) &&
    (status === "all" || (status === "starred" ? item.star && !item.done :
      status === "high" ? item.priority === "high" && !item.done : (status === "done") === Boolean(item.done))) &&
    (!query || [item.title,item.notes,TYPES[item.type],classOf(item)?.name,...item.steps.map(step => step.text)].join(" ").toLowerCase().includes(query.toLowerCase()));
}
function sortItems(items) {
  const ranks = {high:0,normal:1,low:2};
  return [...items].sort((a,b) =>
    Number(Boolean(a.done)) - Number(Boolean(b.done)) || ranks[a.priority] - ranks[b.priority] ||
    Number(b.star) - Number(a.star) ||
    ((a.due || a.plan || "~") + (a.time || "99")).localeCompare((b.due || b.plan || "~") + (b.time || "99")) ||
    a.title.localeCompare(b.title));
}
function row(item, context = "") {
  const record = classOf(item);
  const meta = [];
  if (record) meta.push(`<span>${dot(COLORS[record.color])}${escape(record.name)}</span>`);
  meta.push(`<span class="kind">${TYPES[item.type]}</span>`);
  if (item.plan) {
    meta.push(`<span>Work ${shortDate(item.plan)}</span>`);
  }
  if (item.due) {
    const overdue = isLate(item);
    const label = overdue ? `${context === "overdue" ? "" : "Overdue · "}${shortDate(item.due)}` :
      `Due ${shortDate(item.due)}`;
    const dueInfo = [label,item.time && timeLabel(item.time)].filter(Boolean).join(" · ");
    if (dueInfo) meta.push(`<span class="${overdue ? "urgent" : ""}">${dueInfo}</span>`);
  }
  if (item.priority !== "normal") meta.push(`<span class="${item.priority === "high" ? "urgent" : ""}">${item.priority === "high" ? "High priority" : "Low priority"}</span>`);
  if (item.minutes) meta.push(`<span>${item.minutes} min</span>`);
  if (item.steps.length) meta.push(`<span>${item.steps.filter(step => step.done).length}/${item.steps.length} steps</span>`);
  if (item.done && (view === "all" || context === "completed")) meta.push(`<span>Completed ${shortDate(item.done)}</span>`);
  const key = escape(item.id);
  const steps = item.steps.map((step,index) => `<label class="task-step${step.done ? " is-done" : ""}"><input type="checkbox" data-action="step" data-item="${key}" data-step="${index}" ${step.done ? "checked" : ""} aria-label="${step.done ? "Reopen" : "Complete"} step: ${escape(step.text)}"><span>${escape(step.text)}</span></label>`).join("");
  return `<article class="row${item.done ? " is-done" : ""}">
    <button class="check" type="button" data-item="${key}" data-action="done" aria-pressed="${Boolean(item.done)}" aria-label="Complete ${escape(item.title)}" title="${item.done ? "Reopen" : "Complete"}"><span>${item.done ? icon("check") : ""}</span></button>
    <div class="item-content">
      <button class="item-main" type="button" data-action="edit" data-item="${key}"><span class="item-name${!item.done && item.due && isLate(item) ? " overdue" : !item.done && item.due === today() ? " due-today" : ""}">${escape(item.title)}</span><span class="meta">${meta.join("")}</span></button>
      ${steps ? `<div class="task-steps">${steps}</div>` : ""}
    </div>
    <button class="icon ${item.star ? "starred" : ""}" type="button" data-action="star" data-item="${key}" aria-pressed="${item.star}" aria-label="Star ${escape(item.title)}" title="${item.star ? "Unstar" : "Star as important"}">${icon("star")}</button>
    <button class="icon" type="button" data-action="plan" data-item="${key}" aria-pressed="${item.plan === today()}" aria-label="Work today on ${escape(item.title)}" title="${item.plan === today() ? "Remove from today’s plan" : "Plan to work today"}">${icon("bolt")}</button>
  </article>`;
}
function group(title,items,options = {}) {
  if (!items.length) return "";
  return `<section class="group"><header class="group-heading"><h2 class="${options.warn ? "danger" : ""}">${escape(title)}</h2></header>
    <div class="group-body">${(options.preserveOrder ? items : sortItems(items)).map(item => row(item,options.context)).join("")}</div></section>`;
}
function empty(title,action = "") {
  return `<div class="empty"><h2>${title}</h2>${action}</div>`;
}
function dateItems(items,key) {
  return items.filter(item => item.plan === key || item.due === key || item.done === key);
}
function renderDay(items) {
  const dayItems = dateItems(items,anchor);
  const active = dayItems.filter(item => !item.done);
  const current = anchor === today();
  const past = current ? items.filter(isLate) : [];
  const pastSet = new Set(past);
  const planned = active.filter(item => item.plan === anchor && !pastSet.has(item));
  const due = active.filter(item => item.due === anchor && item.plan !== anchor && !pastSet.has(item));
  const missed = current ? items.filter(item => !item.done && item.plan && item.plan < anchor &&
    (!item.due || item.due > anchor)) : [];
  const content = group("Overdue",past,{warn:true,context:"overdue"}) + group("Planned",planned,{context:"planned"}) +
    group(current ? "Due today" : "Due",due,{context:"due"}) + group("Unfinished plans",missed) +
    group("Completed",dayItems.filter(item => item.done === anchor),{context:"completed"});
  return content || emptyView("Nothing scheduled");
}
function emptyView(title) {
  if (subject !== "all" || kind !== "all" || status !== "all" || query) {
    return empty("No matching work",'<button class="secondary" data-action="reset-filters">Clear filters</button>');
  }
  return empty(title,`<button class="secondary" data-action="add">${icon("plus")} Add work</button>`);
}
function renderPeriod(items) {
  const weekly = view === "week";
  const start = weekly ? weekStart(anchor) : first(anchor);
  const end = weekly ? addDays(start,7) : monthShift(start,1);
  const range = days(start,Math.round((day(end)-day(start))/MS));
  const content = range.map(key => group(key === today() ? `Today · ${longDate(key)}` : longDate(key),
    items.filter(item => item.done ? item.done === key : item.plan === key || item.due === key))).join("");
  return content || emptyView("Nothing scheduled");
}
function renderPriority(items) {
  const open = items.filter(item => !item.done);
  const now = today();
  const dueRank = item => {
    if (item.due) {
      if (item.due < now) return 0;
      if (item.due === now) return 1;
      return 2;
    }
    return item.plan ? 3 : 4;
  };
  const ordered = [...open].sort((a,b) =>
    dueRank(a) - dueRank(b) ||
    ((a.due || a.plan || "9999-99-99").localeCompare(b.due || b.plan || "9999-99-99")) ||
    Number(b.priority === "high") - Number(a.priority === "high") ||
    Number(b.star) - Number(a.star) ||
    Number(["test","quiz"].includes(b.type)) - Number(["test","quiz"].includes(a.type)) ||
    (a.minutes || 0) - (b.minutes || 0) ||
    a.title.localeCompare(b.title));
  return group("Suggested order",ordered,{preserveOrder:true}) || emptyView("No open work");
}
function renderAll(items) {
  const visible = items.filter(item => !item.done || item.done === today());
  if (allGrouping === "class") {
    const sections = state.classes.map(record =>
      group(record.name,visible.filter(item => item.subject === record.id))
    ).join("");
    const unassigned = group("No class",visible.filter(item => !classOf(item)));
    return sections + unassigned || emptyView("No work yet");
  }
  const open = visible.filter(item => !item.done);
  return (group("Overdue",open.filter(isLate),{warn:true,context:"overdue"}) +
    group("Dated work",open.filter(item => (item.due || item.plan) && !isLate(item))) +
    group("No date",open.filter(item => !item.due && !item.plan)) +
    group("Completed",visible.filter(item => item.done === today()),{context:"completed"})) || emptyView("No work yet");
}
function renderCalendar(items) {
  const start = weekStart(first(anchor)), last = addDays(monthShift(anchor,1),-1);
  const count = Math.round((day(weekStart(last))-day(start))/MS) + 7;
  const headings = days(start,7).map(key => `<span>${fmt(key,{weekday:"short"})}</span>`).join("");
  const cells = days(start,count).map(key => {
    const list = sortItems(items.filter(item => item.done ? item.done === key : item.due === key || item.plan === key));
    const labels = list.slice(0,2).map(item => `<button class="cal-item${item.done ? " is-done" : ""}" style="--class-color:${colorOf(item)}" data-action="edit" data-item="${escape(item.id)}" title="${escape(item.title)}">${item.plan === key && item.due !== key ? "↳ " : ""}${escape(item.title)}</button>`).join("");
    const dots = list.slice(0,3).map(item => dot(colorOf(item))).join("");
    return `<div class="cal-day${first(key) !== first(anchor) ? " outside" : ""}${key === anchor ? " selected" : ""}">
      <button class="cal-number" data-action="cal-day" data-date="${key}" aria-label="${longDate(key)}, ${list.length} scheduled" aria-pressed="${key === anchor}" ${key === today() ? 'aria-current="date"' : ""}>${day(key).getDate()}</button>
      ${labels}${list.length > 2 ? `<button class="cal-more" data-action="cal-day" data-date="${key}">+${list.length-2} more</button>` : ""}
      <span class="cal-dots" aria-hidden="true">${dots}${list.length > 3 ? "+" : ""}</span></div>`;
  }).join("");
  const selected = items.filter(item => item.done ? item.done === anchor : item.due === anchor || item.plan === anchor);
  const add = `<button class="text-button" data-action="add">${icon("plus")} Add for this day</button>`;
  return `<div class="cal"><div class="cal-head">${headings}</div><div class="cal-grid">${cells}</div></div>
    <p class="cal-key">↳ Planned</p>
    <div class="cal-agenda">${group(longDate(anchor),selected) ||
      empty(`${longDate(anchor)} · Nothing scheduled`,add)}${selected.length ? add : ""}</div>`;
}

function railItem(item) {
  return `<button type="button" data-action="edit" data-item="${escape(item.id)}">${item.star ? icon("star") : dot(colorOf(item))}
    <span>${escape(item.title)}<small>${escape(TYPES[item.type])}${item.due ? " · " + shortDate(item.due) : ""}</small></span></button>`;
}
function renderOverview() {
  const now = today(), active = state.items.filter(item => !item.done);
  const important = sortItems(active.filter(item => item.star)).slice(0,4);
  const assessments = active.filter(item => ["test","quiz"].includes(item.type) && item.due >= now)
    .sort((a,b) => (a.due + a.time).localeCompare(b.due + b.time)).slice(0,3);
  const strip = days(weekStart(now),7).map(key => {
    const count = active.filter(item => item.due === key).length;
    return `<button data-action="jump" data-date="${key}" aria-label="${longDate(key)}, ${count} due" ${key === now ? 'aria-current="date"' : ""}>
      <small>${fmt(key,{weekday:"short"}).slice(0,2)}</small><strong>${day(key).getDate()}</strong><i class="${count ? "has-due" : ""}"></i></button>`;
  }).join("");
  $("#overview").innerHTML = `
    <section class="rail-section"><div class="card-top"><h2>This week</h2></div><div class="week-strip">${strip}</div></section>
    ${important.length ? `<section class="rail-section"><div class="card-top"><h2>Starred</h2></div><div class="side-list">${important.map(railItem).join("")}</div></section>` : ""}
    ${assessments.length ? `<section class="rail-section"><div class="card-top"><h2>Upcoming tests &amp; quizzes</h2></div><div class="side-list">${assessments.map(railItem).join("")}</div></section>` : ""}`;
}
let widgetSignature;
function renderWidgets() {
  const signature = JSON.stringify(state.widgets);
  if (signature === widgetSignature) return;
  widgetSignature = signature;
  $("#widgets").innerHTML = state.widgets.map(widget => `<section class="side-card widget-card">
    <div class="card-top${widget.hideTitle ? " title-hidden" : ""}">${widget.hideTitle ? "" : `<h2>${escape(widget.name)}</h2>`}<div class="widget-actions">
      <a class="icon" href="${escape(widget.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escape(widget.name)} in a new tab" title="Open in a new tab">${icon("external")}</a>
      ${iconButton("Edit " + widget.name,"edit",`data-action="widget" data-id="${escape(widget.id)}"`)}</div></div>
    <iframe src="${escape(widget.url)}" title="${escape(widget.name)}" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-forms allow-popups" style="height:${widget.height}px"></iframe>
    </section>`).join("") + `<button class="text-button widget-add" data-action="widget">${icon("widgets")} Add widget</button>`;
}

function render() {
  const active = document.activeElement;
  const {action,item,date:activeDate,step:activeStep} = active?.dataset || {};
  const hadWorkFocus = active && $("#work-content").contains(active);
  const hadOverviewFocus = active && $("#overview").contains(active);
  applyTheme();
  shownToday = today();
  const record = state.classes.find(c => c.id === subject);
  const heading = query ? "Search results" : view === "today" && anchor !== today() ? fmt(anchor,{weekday:"long"}) :
    view === "week" && weekStart(anchor) !== weekStart(today()) ? weekLabel(anchor) :
    view === "month" && first(anchor) !== first(today()) ? fmt(anchor,{month:"long"}) :
    view === "all" && record ? record.name : TITLES[view];
  $("#eyebrow").textContent = view === "today" ? (anchor === today() ? longDate(anchor) : fmt(anchor,{month:"long",day:"numeric",year:"numeric"})) : view === "week" ? `${weekLabel(anchor)} · ${day(anchor).getFullYear()}` :
    ["month","calendar"].includes(view) ? monthName(anchor) : "";
  $("#page-title").textContent = heading;
  $("#layout").classList.toggle("calendar-layout",view === "calendar");
  const atCurrent = view === "week" ? weekStart(anchor) === weekStart(today()) :
    view === "month" ? first(anchor) === first(today()) : anchor === today();
  $("#date-nav").innerHTML = ["all","priority"].includes(view)
    ? `<div class="view-toggle" aria-label="All work layout">
        <button type="button" data-action="all-group" data-group="date" aria-pressed="${allGrouping === "date"}">By date</button>
        <button type="button" data-action="all-group" data-group="class" aria-pressed="${allGrouping === "class"}">By class</button>
      </div>`
    : (atCurrent ? "" : '<button class="text-button" data-action="current">Today</button>') +
      iconButton("Previous period","left",'data-action="previous"') +
      iconButton("Next period","right",'data-action="next"');
  document.querySelectorAll(".nav button").forEach(button => {
    if (button.dataset.view === view) button.setAttribute("aria-current","page");
    else button.removeAttribute("aria-current");
  });
  $("#classes").innerHTML = state.classes.map(c => `<button data-action="subject" data-id="${escape(c.id)}" ${subject === c.id ? 'aria-current="true"' : ""}>${dot(COLORS[c.color])}<span class="class-name">${escape(c.name)}</span></button>`).join("");
  $("#kind-filter").innerHTML = Object.entries(FILTERS).map(([key,label]) => opt(key,label,kind)).join("");
  $("#subject-filter").innerHTML = subjectOptions(subject,true);
  $("#status-filter").value = status;
  const items = state.items.filter(matches);
  $("#work-content").innerHTML = view === "today" ? renderDay(items) : view === "all" ? renderAll(items) :
    view === "priority" ? renderPriority(items) : view === "calendar" ? renderCalendar(items) : renderPeriod(items);
  renderOverview();
  renderWidgets();
  $("#clear-samples").hidden = !state.items.some(item => item.sample);
  $("#storage-warning").hidden = stored;

  if (!active?.isConnected && (hadWorkFocus || hadOverviewFocus)) {
    const root = hadWorkFocus ? $("#work-content") : $("#overview");
    const candidates = [...root.querySelectorAll("button, input[data-action='step']")];
    const match = candidates.find(button => button.dataset.action === action && button.dataset.item === item && button.dataset.date === activeDate && button.dataset.step === activeStep);
    (match || candidates[0] || $(".topbar [data-action='add']")).focus({preventScroll:true});
  } else if (active instanceof HTMLButtonElement && !active.isConnected && action) {
    preserveFocus(active);
  }
}

function navigate(next, key = today(), keepSearch = false) {
  const animate = view !== next || anchor !== key;
  view = next;
  anchor = key;
  if (!keepSearch) {
    query = "";
    $("#search").value = "";
  }
  history.replaceState(null,"","#" + view);
  render();
  if (animate && !reducedMotion.matches && document.contentType === "text/html") {
    pageAnimation?.cancel();
    try {
      pageAnimation = $("#work-content").animate(
        [{opacity:0.6,transform:"translateY(3px)"},{opacity:1,transform:"translateY(0)"}],
        {duration:150,easing:"ease-out"}
      );
    } catch (_) {
      // Some SVG-hosted XHTML documents expose Web Animations but cannot
      // initialize an animation effect. Navigation itself should still work.
      pageAnimation = null;
    }
  }
}

function showDialog(title,body,footer,formName) {
  if (!modal.open) dialogOrigin = document.activeElement;
  modal.innerHTML = `<form data-form="${formName}">
    <header class="dialog-head"><h2 id="modal-title">${title}</h2>${iconButton("Close","close",'data-action="close"')}</header>
    <div class="dialog-body">${body}<p class="error" role="alert" hidden></p></div>
    ${footer ? `<footer class="dialog-footer">${footer}</footer>` : ""}</form>`;
  if (!modal.open) modal.showModal();
  (modal.querySelector("[autofocus]") || modal.querySelector("button"))?.focus();
}
const field = (name,control,help = "") => `<label class="field">${name}${control}${help ? `<small>${help}</small>` : ""}</label>`;
const input = (name,type,value,attrs = "") => `<input name="${name}" type="${type}" value="${escape(value)}" ${attrs}>`;
const submit = label => `<button class="primary" type="submit">${label}</button>`;
const cancel = '<button class="secondary" type="button" data-action="close">Cancel</button>';

const DATE_HINT = "Try Monday, next Thursday, or M/D/YYYY.";
function dateField(name,label,value) {
  return `<div class="field date-field">
    <label for="work-${name}">${label}</label>
    <div class="date-input">
      ${input(name,"text",value,`id="work-${name}" data-date-text autocomplete="off" maxlength="40" placeholder="${name === "due" ? "e.g. Monday" : "e.g. tomorrow"}" aria-describedby="work-${name}-preview"`)}
      ${iconButton("Pick " + label.toLowerCase(),"calendar",'data-action="date-picker"')}
      <input type="date" data-picker tabindex="-1" aria-label="${label} calendar" min="1900-01-01" max="2199-12-31" value="${escape(value)}">
    </div>
    <small class="date-preview" id="work-${name}-preview" aria-live="polite"></small>
  </div>`;
}

function syncDate(text,showError = false) {
  const value = typedDate(text.value);
  const invalid = Boolean(text.value.trim() && !value);
  const picker = $("[data-picker]",text.parentElement);
  const preview = $(".date-preview",text.closest(".date-field"));
  if (picker.value !== value) picker.value = value;
  text.setCustomValidity(invalid ? DATE_HINT : "");
  preview.classList.toggle("danger",invalid);
  const message = value ? fmt(value,{weekday:"short",month:"short",day:"numeric",year:"numeric"}) :
    invalid && showError ? DATE_HINT : "";
  if (preview.textContent !== message) preview.textContent = message;
  if (invalid && showError) text.setAttribute("aria-invalid","true");
  else text.removeAttribute("aria-invalid");
  if (text.name === "due") text.form.elements.time.disabled = !value;
  return value;
}
function editWork(item) {
  const defaultDue = view === "calendar" || (view === "today" && anchor !== today()) ? anchor : "";
  const record = item || {title:"",subject:subject === "all" ? "" : subject,type:kind === "assessments" ? "test" : Object.hasOwn(TYPES,kind) ? kind : "assignment",
    due:defaultDue,time:"",plan:"",priority:"normal",star:false,minutes:0,notes:"",url:"",steps:[]};
  const workType = Object.entries(TYPES).map(([key,label]) => opt(key,label,record.type)).join("");
  const priorities = ["normal","high","low"].map(key => opt(key,key[0].toUpperCase()+key.slice(1),record.priority)).join("");
  const stepList = record.steps.map((step,i) => `<label class="inline-check"><input type="checkbox" name="step-${i}" ${step.done ? "checked" : ""}> ${escape(step.text)}</label>`).join("");
  showDialog(item ? "Edit work" : "Add work",
    `${field("Title",input("title","text",record.title,'maxlength="140" required autofocus placeholder="e.g. Finish geometry proof"'))}
    <div class="fields">${field("Class",`<select name="subject">${subjectOptions(record.subject)}</select>`)}
    ${field("Type",`<select name="type">${workType}</select>`)}</div>
    <div class="fields">${dateField("due","Due date",record.due)}
    ${field("Time due",input("time","time",record.time,record.due ? "" : "disabled"))}</div>
    <div class="fields"><div>${dateField("plan","Work on",record.plan)}<button class="text-button quick-today" type="button" data-action="plan-field">Use today</button></div>
    ${field("Priority",`<select name="priority">${priorities}</select>`)}</div>
    <label class="inline-check"><input name="star" type="checkbox" ${record.star ? "checked" : ""}> Star as important</label>
    ${stepList ? `<div class="step-list"><h3 class="setting-title">Checklist</h3>${stepList}</div>` : ""}
    <details><summary>Notes, link &amp; checklist</summary><div class="detail-fields">
      <div class="fields">${field("Estimate (minutes)",input("minutes","number",record.minutes || "",'min="1" max="720"'))}
      ${field("Link",input("url","url",record.url,'maxlength="2000" placeholder="https://…"'))}</div>
      ${record.url ? `<a href="${escape(record.url)}" target="_blank" rel="noopener noreferrer">Open saved link ${icon("external")}</a>` : ""}
      ${field("Notes",`<textarea name="notes" maxlength="4000">${escape(record.notes)}</textarea>`)}
      ${field("Checklist steps",`<textarea name="steps" maxlength="5500">${escape(record.steps.map(step => step.text).join("\n"))}</textarea>`,"One step per line, up to 30.")}
    </div></details>`,
    `${item ? '<button type="button" class="text-button danger left" data-action="delete-work">Delete</button>' : ""}${cancel}${submit(item ? "Save changes" : "Add work")}`,"work");
  modal.querySelector("form").dataset.id = item?.id || "";
  modal.querySelectorAll("[data-date-text]").forEach(text => syncDate(text));
}

function editClass(record) {
  const options = Object.keys(COLORS).map(color => opt(color,color[0].toUpperCase()+color.slice(1),record?.color || "green")).join("");
  showDialog(record ? "Edit class" : "Add class",
    field("Class name",input("name","text",record?.name,'maxlength="45" required autofocus placeholder="e.g. Biology"')) +
    field("Color",`<select name="color">${options}</select>`),
    `${record ? '<button type="button" class="text-button danger left" data-action="delete-class">Delete class</button>' : ""}${cancel}${submit("Save class")}`,"class");
  modal.querySelector("form").dataset.id = record?.id || "";
}
function editWidget(record) {
  showDialog(record ? "Edit widget" : "Add widget",
    field("Name",input("name","text",record?.name,'maxlength="60" required autofocus placeholder="e.g. Study timer"')) +
    field("Embed URL or iframe code",`<textarea name="embed" required maxlength="7000" placeholder="https://…">${escape(record?.url)}</textarea>`,
      "Some providers block embedding.") +
    field("Height (px)",input("height","number",record?.height || 200,'min="110" max="520" required')) +
    `<label class="inline-check"><input name="hideTitle" type="checkbox" ${record?.hideTitle ? "checked" : ""}> Hide title</label>`,
    `${record ? '<button type="button" class="text-button danger left" data-action="delete-widget">Remove widget</button>' : ""}${cancel}${submit("Save widget")}`,"widget");
  modal.querySelector("form").dataset.id = record?.id || "";
}
function showSettings() {
  const {palette,mode,background} = state.settings;
  const list = state.classes.map(c => `<div class="settings-class">
    <span>${dot(COLORS[c.color])} ${escape(c.name)}</span>
    <div class="class-actions">
      ${iconButton("Edit " + c.name,"edit",`data-action="class" data-id="${escape(c.id)}"`)}
      ${iconButton("Delete " + c.name,"trash",`data-action="delete-class" data-id="${escape(c.id)}"`)}
    </div></div>`).join("");
  showDialog("Settings",`
    <section class="settings-group">
      <h3 class="setting-title">Appearance</h3>
      <div class="fields">${field("Palette",`<select name="palette">${Object.entries(PALETTES).map(([key,label]) => opt(key,label,palette)).join("")}</select>`)}
      ${field("Color mode",`<select name="mode">${opt("system","Match device",mode)}${opt("light","Light",mode)}${opt("dark","Dark",mode)}</select>`)}</div>
      ${field("Background image",'<input type="file" name="background" accept="image/*">')}
      ${background ? '<div><button class="text-button danger" type="button" data-action="remove-bg">Remove image</button></div>' : ""}
    </section>
    <section class="settings-group"><h3 class="setting-title">Classes</h3>${list}<div class="setting-row"><button type="button" class="secondary" data-action="class">${icon("plus")} Add class</button></div></section>
    <section class="settings-group"><h3 class="setting-title">Widgets</h3>
      ${state.widgets.map(widget => `<div class="settings-class"><span>${escape(widget.name)}</span>${iconButton("Edit " + widget.name,"edit",`data-action="widget" data-id="${escape(widget.id)}"`)}</div>`).join("")}
      <div class="setting-row"><button class="secondary" type="button" data-action="widget">${icon("plus")} Add widget</button></div>
    </section>
    <section class="settings-group"><h3 class="setting-title">Keyboard shortcuts</h3><p><kbd>N</kbd> Add work &nbsp; <kbd>/</kbd> Search</p></section>
    <section class="settings-group"><h3 class="setting-title">Sync</h3><div class="setting-row"><button class="secondary" type="button" data-action="sync-settings">Manage sync</button></div></section>
    <section class="settings-group"><h3 class="setting-title">Backup</h3>
      <div class="setting-row"><button class="secondary" type="button" data-action="export">Export backup</button><button class="secondary" type="button" data-action="import">Import backup</button>
      ${state.items.some(item => item.sample) ? '<button class="text-button" type="button" data-action="clear-sample">Clear sample work</button>' : ""}</div>
    </section>`,submit("Done"),"settings");
}

function refreshSync() {
  const form = $('form[data-form="sync"]',modal);
  if (!form) return;
  const message = cloud.status() || (cloud.config() ? "Connected" : "Sync is off");
  const output = $("#sync-status",form);
  if (output.textContent !== message) output.textContent = message;
  form.querySelectorAll("[data-sync-control]").forEach(button => { button.disabled = cloud.busy(); });
}

function showSync() {
  const connected = Boolean(cloud.config());
  showDialog("Sync",`
    <p id="sync-status" role="status"></p>
    ${connected ? `
      <div class="setting-row">
        <button class="secondary" type="button" data-action="sync-now" data-sync-control>Sync now</button>
        <button class="secondary" type="button" data-action="sync-reveal" aria-expanded="false" aria-controls="sync-key-box">Show key</button>
      </div>
      <div id="sync-key-box" class="settings-group" hidden>
        ${field("Sync key",'<input type="text" id="sync-key-value" readonly spellcheck="false">',"Use this key on another device. Keep it private.")}
        <div><button class="secondary" type="button" data-action="sync-copy">Copy key</button></div>
      </div>
      <div><button class="text-button danger" type="button" data-action="sync-disconnect" data-sync-control>Disconnect this device</button></div>
    ` : `
      <div><button class="primary" type="button" data-action="sync-start" data-sync-control>Create sync key</button></div>
      <details><summary>Use an existing key</summary><div class="detail-fields">
        ${field("Sync key",'<input type="password" name="syncKey" maxlength="80" autocomplete="off" spellcheck="false" placeholder="pln_…">',"Loads the synced planner on this device and replaces its local copy.")}
        <div><button class="secondary" type="submit" data-sync-control>Connect</button></div>
      </div></details>
    `}`,`<button type="button" class="secondary" data-action="close">Done</button>`,"sync");
  refreshSync();
}

function finishConnecting(form,revealKey = false) {
  if (!form?.isConnected || !modal.open) return;
  showSync();
  if (revealKey) {
    const reveal = $('[data-action="sync-reveal"]',modal);
    reveal.click();
    reveal.focus();
  }
}

function revealSyncKey(button) {
  const box = $("#sync-key-box",modal);
  box.hidden = !box.hidden;
  button.setAttribute("aria-expanded",String(!box.hidden));
  button.textContent = box.hidden ? "Show key" : "Hide key";
  $("#sync-key-value",box).value = box.hidden ? "" : cloud.config()?.key || "";
}

async function copySyncKey() {
  const field = $("#sync-key-value",modal);
  if (!field?.value) return;
  try {
    await navigator.clipboard.writeText(field.value);
    if (field.isConnected) $("#sync-status",modal).textContent = "Key copied";
  } catch {
    field.focus();
    field.select();
    $("#sync-status",modal).textContent = "Press ⌘C or Ctrl+C to copy the key.";
  }
}

function confirmClassDeletion(record,returnToSettings) {
  const count = state.items.filter(item => item.subject === record.id).length;
  const workOption = count ? `
    <p>Its work will become unassigned by default.</p>
    <label class="inline-check"><input type="checkbox" name="deleteWork"> Also delete its work (${count})</label>` : "";
  showDialog(`Delete ${escape(record.name)}?`,workOption,
    `${cancel}<button class="primary" type="submit">Delete class</button>`,"delete-class");
  const form = $("form",modal);
  form.dataset.id = record.id;
  form.dataset.returnToSettings = String(returnToSettings);
  $('[data-action="close"].secondary',form).focus();
}
function returnFromClassDeletion() {
  const form = $("form",modal);
  if (form?.dataset.form !== "delete-class" || form.dataset.returnToSettings !== "true") return false;
  showSettings();
  const button = [...modal.querySelectorAll('[data-action="delete-class"]')].find(button => button.dataset.id === form.dataset.id);
  button?.focus();
  return true;
}
function confirmAction(title,description,action,label) {
  showDialog(title,`<p>${escape(description)}</p>`,`${cancel}<button class="primary" data-action="${action}" type="button">${label}</button>`,"confirm");
}
function formError(message, form = modal.querySelector("form")) {
  const output = $(".error",form);
  output.hidden = false;
  output.textContent = message;
}
function updateItem(item, field, next, message) {
  const previous = item[field];
  item[field] = next;
  item.sample = false;
  save();
  render();
  announce(message,() => {
    const current = find(item.id);
    if (current && current[field] === next) current[field] = previous;
  });
}
function preserveFocus(button) {
  if (button.isConnected) return;
  const candidates = Array.from(document.querySelectorAll("button"));
  const replacement = candidates.find(candidate =>
    candidate.dataset.action === button.dataset.action && candidate.dataset.id === button.dataset.id &&
    candidate.dataset.date === button.dataset.date && candidate.dataset.item === button.dataset.item);
  (replacement || $(".topbar [data-action='add']")).focus({preventScroll:true});
}

let pendingImport;
document.addEventListener("change",event => {
  const control = event.target.closest?.('input[data-action="step"]');
  if (!control) return;
  const item = find(control.dataset.item);
  const index = Number(control.dataset.step);
  const step = item?.steps[index];
  if (!step || !Number.isInteger(index)) return;
  const previous = step.done;
  const stepText = step.text;
  step.done = control.checked;
  item.sample = false;
  save();
  render();
  announce(step.done ? "Step completed." : "Step reopened.",() => {
    const current = find(item.id);
    if (current?.steps[index]?.text === stepText) current.steps[index].done = previous;
  });
});
document.addEventListener("click",event => {
  const control = event.target.closest("button[data-action], [data-view]");
  if (!control) return;
  const {action,item:key,id:recordId,date} = control.dataset;
  if (control.dataset.view) {
    event.preventDefault();
    navigate(control.dataset.view);
    return;
  }
  const item = key && find(key);
  switch (action) {
    case "all-group":
      allGrouping = control.dataset.group === "class" ? "class" : "date";
      try { localStorage.setItem("margin.all-work-layout.v1",allGrouping); }
      catch { /* Keep the selection for this session. */ }
      render();
      control.focus({preventScroll:true});
      break;
    case "add": editWork(); break;
    case "edit": if (item) editWork(item); break;
    case "done": if (item) updateItem(item,"done",item.done ? "" : today(),item.done ? "Work reopened." : "Marked complete."); break;
    case "star": if (item) updateItem(item,"star",!item.star,item.star ? "Removed from starred work." : "Added to starred work."); break;
    case "plan": if (item) updateItem(item,"plan",item.plan === today() ? "" : today(),item.plan === today() ? "Removed from today’s plan." : "Added to today’s plan."); break;
    case "close": if (!returnFromClassDeletion()) modal.close(); break;
    case "date-picker": {
      const picker = $("[data-picker]",control.parentElement);
      try { picker.showPicker(); }
      catch { picker.classList.add("picker-fallback"); picker.focus(); }
      break;
    }
    case "plan-field": {
      const text = modal.querySelector('input[name="plan"]');
      text.value = today();
      syncDate(text);
      break;
    }
    case "settings": showSettings(); break;
    case "sync-settings": showSync(); break;
    case "sync-start": {
      const form = control.form;
      cloud.start().then(ok => { if (ok) finishConnecting(form,true); });
      break;
    }
    case "sync-now": cloud.check(); break;
    case "sync-reveal": revealSyncKey(control); break;
    case "sync-copy": copySyncKey(); break;
    case "sync-disconnect": cloud.disconnect(); showSync(); break;
    case "class": editClass(state.classes.find(c => c.id === recordId)); break;
    case "widget": editWidget(state.widgets.find(widget => widget.id === recordId)); break;
    case "subject":
      subject = subject === recordId ? "all" : recordId;
      navigate("all");
      preserveFocus(control);
      break;
    case "current": navigate(view); $('#date-nav [data-action="previous"]').focus(); break;
    case "jump": navigate("today",date); $("#page-title").setAttribute("tabindex","-1"); $("#page-title").focus(); break;
    case "cal-day": anchor = date; render(); preserveFocus(control); break;
    case "previous":
    case "next": {
      const direction = action === "next" ? 1 : -1;
      const next = ["month","calendar"].includes(view) ? monthShift(anchor,direction) : addDays(anchor,view === "week" ? direction*7 : direction);
      if (cleanDate(next)) navigate(view,next);
      preserveFocus(control);
      break;
    }
    case "reset-filters":
      subject = kind = status = "all";
      navigate(view,anchor);
      break;
    case "delete-work": {
      const record = find(modal.querySelector("form").dataset.id);
      if (!record) break;
      state.items = state.items.filter(item => item.id !== record.id);
      modal.close();
      save(); render();
      announce("Work deleted.",() => { if (!find(record.id)) state.items.push(record); });
      break;
    }
    case "delete-class": {
      const form = $("form",modal);
      const record = state.classes.find(c => c.id === (recordId || form?.dataset.id));
      if (record) confirmClassDeletion(record,form?.dataset.form === "settings");
      break;
    }
    case "delete-widget":
      state.widgets = state.widgets.filter(widget => widget.id !== modal.querySelector("form").dataset.id);
      modal.close(); save(); render(); announce("Widget removed.");
      break;
    case "clear-sample": {
      const samples = state.items.filter(item => item.sample);
      state.items = state.items.filter(item => !item.sample);
      const usedClasses = new Set(state.items.map(item => item.subject));
      const sampleClasses = state.classes.filter(c => c.sample && !usedClasses.has(c.id));
      state.classes = state.classes.filter(c => !sampleClasses.includes(c));
      if (sampleClasses.some(c => c.id === subject)) subject = "all";
      if (modal.open) showSettings();
      save(); render(); preserveFocus(control);
      announce("Sample work cleared.",() => {
        state.classes.push(...sampleClasses.filter(c => !state.classes.some(current => current.id === c.id)));
        state.items.push(...samples.filter(item => !find(item.id)));
      });
      break;
    }
    case "dismiss": clearToast(); break;
    case "undo":
      undo?.();
      save(); render(); announce("Change undone.");
      $(".topbar [data-action='add']").focus({preventScroll:true});
      break;
    case "remove-bg":
      state.settings.background = "";
      save(); applyTheme(); showSettings();
      break;
    case "export": exportBackup(); break;
    case "import": $("#import-file").click(); break;
    case "confirm-import":
      if (!pendingImport) break;
      state = pendingImport;
      pendingImport = null;
      subject = kind = status = "all";
      modal.close(); save(); navigate("today"); announce(stored ? "Backup restored." : "Backup loaded for this session.");
      break;
  }
});

modal.addEventListener("cancel",event => {
  if (returnFromClassDeletion()) event.preventDefault();
});
modal.addEventListener("close",() => {
  if (!modal.open && dialogOrigin instanceof HTMLElement) {
    (dialogOrigin.isConnected ? dialogOrigin : $(".topbar [data-action='add']")).focus({preventScroll:true});
    cloud.schedule(100);
  }
});
modal.addEventListener("input",event => {
  const target = event.target;
  if (target.matches("[data-date-text]")) syncDate(target);
});
modal.addEventListener("focusout",event => {
  if (event.target.matches("[data-picker]")) event.target.classList.remove("picker-fallback");
});
modal.addEventListener("invalid",event => {
  if (event.target.matches("[data-date-text]")) syncDate(event.target,true);
},true);
modal.addEventListener("change",async event => {
  const target = event.target, form = target.form;
  if (target.matches("[data-date-text]")) syncDate(target,true);
  if (target.matches("[data-picker]")) {
    const text = $("[data-date-text]",target.parentElement);
    text.value = target.value;
    syncDate(text);
  }
  if (form.dataset.form !== "settings") return;
  if (target.name === "palette" || target.name === "mode") {
    state.settings[target.name] = target.value;
    save(); applyTheme();
  }
  if (target.name !== "background" || !target.files[0]) return;
  form.querySelector('button[type="submit"]').disabled = true;
  try {
    const imageData = await resizeBackground(target.files[0]);
    if (!form.isConnected || !modal.open) return;
    state.settings.background = imageData;
    save(); applyTheme(); showSettings();
  } catch {
    if (form.isConnected) formError("Choose an image file that your browser can open.",form);
  } finally {
    form.querySelector('button[type="submit"]').disabled = false;
  }
});
modal.addEventListener("submit",event => {
  event.preventDefault();
  const form = event.target, data = Object.fromEntries(new FormData(form)), key = form.dataset.id;
  if (form.dataset.form === "sync") {
    const key = data.syncKey?.trim();
    if (key) cloud.join(key).then(ok => { if (ok) finishConnecting(form); });
    else formError("Enter your sync key.",form);
  } else if (form.dataset.form === "work") {
    const title = data.title.trim();
    if (!title) return formError("Enter a title.");
    const record = find(key);
    const url = data.url.trim() ? safeURL(data.url.trim()) : "";
    if (data.url.trim() && !url) return formError("Use a link that begins with https:// or http://.");
    const oldSteps = (record?.steps || []).map((step,i) => ({...step,done:data["step-" + i] === "on"}));
    const steps = data.steps.split("\n").map(line => line.trim().slice(0,180)).filter(Boolean).slice(0,30).map(text => {
      const index = oldSteps.findIndex(step => step.text === text);
      return index < 0 ? {text,done:false} : oldSteps.splice(index,1)[0];
    });
    const due = syncDate(form.elements.due,true), plan = syncDate(form.elements.plan,true);
    if ((data.due.trim() && !due) || (data.plan.trim() && !plan)) return form.reportValidity();
    const updated = {id:key || id(),title,subject:data.subject,type:data.type,due,plan,time:due ? data.time || "" : "",
      priority:data.priority,star:data.star === "on",minutes:Number(data.minutes) || 0,notes:data.notes.trim(),url,steps,done:record?.done || "",sample:false};
    if (record) Object.assign(record,updated);
    else state.items.push(updated);
    modal.close(); save();
    if (!record && (!matches(updated) || (!due && !plan && view !== "all"))) {
      subject = kind = status = "all";
      navigate("all");
    } else if (!record && (due || plan) && view !== "all") {
      const dates = [plan,due].filter(Boolean);
      const samePeriod = date => view === "today" ? date === anchor :
        view === "week" ? weekStart(date) === weekStart(anchor) : first(date) === first(anchor);
      if (!dates.some(samePeriod) || view === "calendar") navigate(view,dates.find(samePeriod) || dates[0]);
      else render();
    } else render();
    announce(record ? "Changes saved." : "Work added.");
  } else if (form.dataset.form === "class") {
    const name = data.name.trim();
    if (!name) return formError("Enter a class name.");
    if (state.classes.some(c => c.id !== key && c.name.toLowerCase() === name.toLowerCase())) return formError("A class with this name already exists.");
    const record = state.classes.find(c => c.id === key);
    if (record) Object.assign(record,{name,color:data.color,sample:false});
    else state.classes.push({id:id(),name,color:data.color});
    modal.close(); save(); render(); announce("Class saved.");
  } else if (form.dataset.form === "delete-class") {
    if (state.classes.some(c => c.id === key)) {
      state.classes = state.classes.filter(c => c.id !== key);
      if (data.deleteWork === "on") {
        state.items = state.items.filter(item => item.subject !== key);
      } else {
        state.items.forEach(item => { if (item.subject === key) item.subject = ""; });
      }
      if (subject === key) subject = "all";
      save();
      render();
      announce(data.deleteWork === "on" ? "Class and its work deleted." : "Class deleted.");
    }
    if (!returnFromClassDeletion()) modal.close();
  } else if (form.dataset.form === "widget") {
    const name = data.name.trim();
    if (!name) return formError("Enter a widget name.");
    const embed = data.embed.trim();
    const iframe = embed.match(/<iframe\b[^>]*>/i)?.[0];
    const src = iframe?.match(/\s+src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i)?.slice(1).find(Boolean);
    const url = safeURL(iframe ? (src || "").replace(/&amp;|&#38;|&#x26;/gi,"&") : embed,true);
    if (!url) return formError("Enter an HTTPS embed URL or iframe with an HTTPS source.");
    if (url.length > 3000) return formError("The widget URL is too long.");
    const record = state.widgets.find(widget => widget.id === key);
    if (!record && state.widgets.length >= 40) return formError("Remove an existing widget before adding another.");
    const widget = {name,url,height:Number(data.height),hideTitle:data.hideTitle === "on"};
    if (record) Object.assign(record,widget);
    else state.widgets.push({id:id(),...widget});
    modal.close(); save(); render(); announce("Widget saved.");
  } else if (form.dataset.form === "settings") {
    modal.close();
  }
});

async function resizeBackground(file) {
  if (!file.type.startsWith("image/") || file.size > 25*1024*1024) throw Error("Invalid image");
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const scale = Math.min(1,1440 / Math.max(image.naturalWidth,image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height = Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f7f7f2";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL("image/jpeg",0.74);
  } finally { URL.revokeObjectURL(source); }
}
function exportBackup() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = `margin-backup-${today()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),5000);
}
$("#import-file").addEventListener("change",async event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size > 20*1024*1024) throw Error("This backup file is too large.");
    let parsed;
    try { parsed = JSON.parse(await file.text()); }
    catch { throw Error("Choose a valid JSON backup."); }
    pendingImport = normalize(parsed);
    confirmAction("Restore this backup?",`This will replace your current planner with ${pendingImport.items.length} work items, ${pendingImport.classes.length} classes, and ${pendingImport.widgets.length} widgets.`,"confirm-import","Restore backup");
  } catch (error) {
    if (modal.open) formError(error.message);
    else announce(error.message);
  }
});
$("#search").addEventListener("input",event => {
  if (!query && event.target.value.trim()) subject = kind = status = "all";
  query = event.target.value.trim();
  if (query) navigate("all",anchor,true);
  else render();
});
$("#kind-filter").addEventListener("change",event => { kind = event.target.value; render(); });
$("#subject-filter").addEventListener("change",event => { subject = event.target.value; render(); });
$("#status-filter").addEventListener("change",event => { status = event.target.value; render(); });
document.addEventListener("keydown",event => {
  if (modal.open || event.defaultPrevented || event.altKey) return;
  const editing = event.target.closest?.("input, textarea, select, [contenteditable]");
  if ((event.key === "/" && !editing && !event.metaKey && !event.ctrlKey) ||
      (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey))) {
    event.preventDefault();
    $("#search").focus();
  } else if (event.key.toLowerCase() === "n" && !editing && !event.metaKey && !event.ctrlKey) {
    event.preventDefault();
    editWork();
  }
});
window.addEventListener("hashchange",() => {
  const hash = location.hash.slice(1);
  if (Object.hasOwn(TITLES,hash) && hash !== view) navigate(hash);
});
window.addEventListener("storage",event => {
  if (event.key !== KEY || !event.newValue) return;
  try {
    state = normalize(JSON.parse(event.newValue));
    if (subject !== "all" && !state.classes.some(c => c.id === subject)) subject = "all";
    render();
  } catch { /* Keep the active planner if the external value is invalid. */ }
});
prefs.addEventListener("change",applyTheme);
document.addEventListener("visibilitychange",() => {
  if (!document.hidden) {
    if (anchor === shownToday) anchor = today();
    render();
  }
});
setInterval(() => {
  if (document.hidden || modal.open) return;
  if (shownToday !== today() && anchor === shownToday) anchor = today();
  render();
},60000);

document.querySelectorAll("[data-icon]").forEach(element => element.insertAdjacentHTML("afterbegin",icon(element.dataset.icon)));
const cloud = PlannerSync.create({
  getState:() => state,
  normalize,
  apply:incoming => {
    try { localStorage.setItem(KEY,JSON.stringify(incoming)); }
    catch { throw Error("There isn’t enough browser storage to load the synced planner."); }
    state = incoming;
    stored = true;
    if (subject !== "all" && !state.classes.some(c => c.id === subject)) subject = "all";
    render();
  },
  canApply:() => !modal.open || $("form",modal)?.dataset.form === "sync",
  onStatus:refreshSync,
  onNewerCopy:() => announce("Synced newer changes from another device.")
});
if (stored) save(false);
render();
