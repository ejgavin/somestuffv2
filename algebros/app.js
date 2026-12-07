'use strict';

const API_BASE = 'https://somestuffserver.koyeb.app/api';
const COURSE_URL = 'https://precalculus.flippedmath.com/ap-precalc.html';
const COURSE_HOST = 'precalculus.flippedmath.com';
const $ = id => document.getElementById(id);
const PDF_WORKER_URL = new URL('../books/vendor/pdf.worker.min.js',
  document.currentScript?.src || document.querySelector('base[href]')?.getAttribute('href') || location.href).href;
const state = { lessons: [], active: null, search: '', generation: 0 };
let pdfSession = null;
const unitNames = {
  '1A': 'Unit 1A · Polynomial & Rational Functions',
  '1B': 'Unit 1B · Polynomial & Rational Functions',
  '2A': 'Unit 2A · Exponential & Logarithmic Functions',
  '2B': 'Unit 2B · Exponential & Logarithmic Functions',
  '3A': 'Unit 3A · Trigonometric & Polar Functions',
  '3B': 'Unit 3B · Trigonometric & Polar Functions',
  '4A': 'Unit 4A · Parametrics, Vectors & Matrices',
  '4B': 'Unit 4B · Parametrics, Vectors & Matrices',
  'FRQ': 'FRQ Unit',
  'Other': 'More lessons',
};

function cleanText(value) { return String(value || '').replace(/[\u200b\u200c\u200d\ufeff]/g, '').replace(/\s+/g, ' ').trim(); }
function safeCourseUrl(value, base) {
  try {
    const url = new URL(value, base);
    if (url.protocol !== 'https:' || url.hostname !== COURSE_HOST || !/\.html?$/i.test(url.pathname)) return null;
    url.hash = '';
    return url;
  } catch { return null; }
}
function safePdfUrl(value, base) {
  try {
    const url = new URL(value, base);
    if (url.protocol !== 'https:' || url.hostname !== COURSE_HOST || !url.pathname.startsWith('/uploads/') || !/\.pdf$/i.test(url.pathname)) return null;
    url.hash = '';
    return url;
  } catch { return null; }
}
function unitFor(title) {
  if (/^FRQ\s*#?\s*\d+/i.test(title)) return 'FRQ';
  const review = title.match(/^Unit\s+(\d+)\s*([AB])?/i);
  if (review) return review[2] ? review[1] + review[2].toUpperCase() : 'Other';
  const match = title.match(/^(\d+)\.(\d+)/);
  if (!match) return 'Other';
  const unit = Number(match[1]), lesson = Number(match[2]);
  if (unit === 1) return lesson <= 6 ? '1A' : '1B';
  if (unit === 2) return lesson <= 8 ? '2A' : '2B';
  if (unit === 3) return lesson <= 7 ? '3A' : '3B';
  if (unit === 4) return lesson <= 7 ? '4A' : '4B';
  return 'Other';
}
function parseCourse(source) {
  let html = source;
  try { const data = JSON.parse(source); if (data && typeof data.source === 'string') html = data.source; } catch {}
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const root = doc.querySelector('#wsite-content') || doc.body;
  const seen = new Set();
  const lessons = [];
  for (const link of root.querySelectorAll('a[href]')) {
    const title = cleanText(link.textContent);
    if (!/^(?:\d+\.\d+[A-Z]?\b|Unit\s+\d+\s*[AB]?\s+Review\b|FRQ\s*#?\s*\d+)/i.test(title)) continue;
    const url = safeCourseUrl(link.getAttribute('href'), COURSE_URL);
    if (!url || url.pathname.toLowerCase() === '/ap-precalc.html' || seen.has(url.href)) continue;
    seen.add(url.href);
    lessons.push({ title, url: url.href, unit: unitFor(title) });
  }
  return lessons;
}
function setCourseStatus(message, error) {
  const node = $('courseStatus'); node.textContent = message; node.classList.toggle('error', !!error);
}
function lessonCode(title) {
  const match = title.match(/^((?:\d+\.\d+[A-Z]?)|(?:FRQ\s*#?\s*\d+)|(?:Unit\s+\d+\s*[AB]?\s+Review))/i);
  return match ? cleanText(match[1]) : '•';
}
function renderLessons() {
  const query = state.search.toLocaleLowerCase();
  const visible = state.lessons.filter(item => !query || item.title.toLocaleLowerCase().includes(query) || (unitNames[item.unit] || '').toLocaleLowerCase().includes(query));
  const groups = new Map();
  for (const lesson of visible) {
    if (!groups.has(lesson.unit)) groups.set(lesson.unit, []);
    groups.get(lesson.unit).push(lesson);
  }
  const nav = $('lessonNav');
  nav.replaceChildren();
  for (const [unit, lessons] of groups) {
    const group = document.createElement('section'); group.className = 'unit-group';
    const heading = document.createElement('div'); heading.className = 'unit-title';
    const label = document.createElement('span'); label.textContent = unitNames[unit] || unitNames.Other;
    const count = document.createElement('span'); count.textContent = String(lessons.length).padStart(2, '0');
    heading.append(label, count); group.append(heading);
    for (const lesson of lessons) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'lesson-link' + (state.active && state.active.url === lesson.url ? ' active' : '');
      const code = document.createElement('span'); code.className = 'lesson-number'; code.textContent = lessonCode(lesson.title);
      const title = document.createElement('span'); title.textContent = lesson.title.replace(/^(?:\d+\.\d+[A-Z]?\s*|FRQ\s*#?\s*\d+\s*[-:]?\s*)/i, '');
      button.append(code, title); button.onclick = () => loadLesson(lesson); group.append(button);
    }
    nav.append(group);
  }
  $('lessonCount').textContent = String(state.lessons.length);
  if (!visible.length && state.lessons.length) {
    const empty = document.createElement('p'); empty.className = 'course-status'; empty.textContent = 'No lessons match that search.'; nav.append(empty);
  }
}
async function fetchScrapedPage(url, signal) {
  const endpoint = new URL(API_BASE + '/scrape');
  endpoint.searchParams.set('url', url);
  const response = await fetch(endpoint.href, { signal, headers: { Accept: 'text/html, text/plain;q=0.9' } });
  const text = await response.text();
  if (!response.ok) {
    let message = 'The course source returned HTTP ' + response.status + '.';
    try { const error = JSON.parse(text); if (error.error) message = error.error; } catch {}
    throw new Error(message);
  }
  if (!/<(?:!doctype\s+html|html|head|body|div|iframe)\b/i.test(text)) throw new Error('The course scraper returned an unexpected response.');
  return text;
}
async function loadCourse() {
  setCourseStatus('Fetching course lessons…');
  $('lessonNav').replaceChildren();
  try {
    const source = await fetchScrapedPage(COURSE_URL);
    state.lessons = parseCourse(source);
    if (!state.lessons.length) throw new Error('No AP lessons were found in the course page.');
    setCourseStatus(''); renderLessons();
  } catch (error) {
    setCourseStatus(error.message || 'Could not load the course list.', true);
    const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'lesson-link'; retry.textContent = 'Try again'; retry.onclick = loadCourse; $('lessonNav').append(retry);
  }
}
function youtubeEmbed(value) {
  let url;
  try { url = new URL(value, COURSE_URL); } catch { return ''; }
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  let id = '';
  if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0] || '';
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'm.youtube.com') {
    if (url.pathname.startsWith('/embed/')) id = url.pathname.split('/')[2] || '';
    else if (url.pathname.startsWith('/shorts/')) id = url.pathname.split('/')[2] || '';
    else id = url.searchParams.get('v') || '';
  }
  if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return '';
  const embed = new URL('https://www.youtube-nocookie.com/embed/' + id);
  for (const key of ['start', 'end', 'si']) if (url.searchParams.has(key)) embed.searchParams.set(key, url.searchParams.get(key));
  embed.searchParams.set('rel', '0');
  return embed.href;
}
function findVideo(root) {
  for (const frame of root.querySelectorAll('iframe[src]')) {
    const embed = youtubeEmbed(frame.getAttribute('src'));
    if (embed) return embed;
  }
  for (const link of root.querySelectorAll('a[href]')) {
    const embed = youtubeEmbed(link.getAttribute('href'));
    if (embed) return embed;
  }
  return '';
}
function pdfLabel(url, heading) {
  const name = url.split('/').pop().toLowerCase();
  if (name.includes('packet')) return 'Worksheet packet';
  if (name.includes('solution')) return 'Practice solutions';
  const assignment = name.match(/ca(\d)/);
  if (assignment) return 'Corrective assignment ' + assignment[1];
  return heading || 'Worksheet PDF';
}
function collectPdfs(root) {
  const items = [], seen = new Set();
  let heading = 'Worksheet PDF';
  for (const node of root.querySelectorAll('h2,h3,h4,a[href]')) {
    if (/^H[234]$/.test(node.tagName)) { heading = cleanText(node.textContent) || heading; continue; }
    const url = safePdfUrl(node.getAttribute('href'), state.active.url);
    if (!url || seen.has(url.href)) continue;
    seen.add(url.href); items.push({ title: pdfLabel(url.href, heading), filename: decodeURIComponent(url.pathname.split('/').pop()), url: url.href });
  }
  return items;
}
function renderResources(resources) {
  const section = $('resourcesSection'), list = $('resourceList');
  list.replaceChildren(); $('resourceCount').textContent = resources.length ? resources.length + ' file' + (resources.length === 1 ? '' : 's') : '';
  section.hidden = !resources.length;
  $('jumpToResources').hidden = !resources.length;
  for (const item of resources) {
    const card = document.createElement('article'); card.className = 'resource-item';
    const meta = document.createElement('div'); meta.className = 'resource-meta';
    const title = document.createElement('strong'); title.textContent = item.title;
    const filename = document.createElement('span'); filename.textContent = item.filename;
    meta.append(title, filename);
    const actions = document.createElement('div'); actions.className = 'resource-buttons';
    const view = document.createElement('button'); view.type = 'button'; view.className = 'view-resource'; view.textContent = 'View'; view.onclick = () => openPdf(item);
    const download = document.createElement('a'); download.className = 'download-button'; download.textContent = 'Download'; download.title = 'Download ' + item.title; download.setAttribute('aria-label', download.title); download.target = '_blank'; download.rel = 'noopener'; download.href = pdfEndpoint(item.url, true);
    actions.append(view, download); card.append(meta, actions); list.append(card);
  }
}
function pdfEndpoint(url, download) {
  const endpoint = new URL(API_BASE + '/pdf'); endpoint.searchParams.set('url', url);
  if (download) endpoint.searchParams.set('download', '1');
  return endpoint.href;
}
function scrollLessonTo(node) {
  const area = $('lessonArea');
  const top = area.scrollTop + node.getBoundingClientRect().top - area.getBoundingClientRect().top - 16;
  area.scrollTop = Math.max(0, top);
}
function setPdfStatus(message, error = false) {
  $('pdfStatus').textContent = message;
  $('pdfStatus').classList.toggle('error', error);
}
function closePdf() {
  const old = pdfSession;
  pdfSession = null;
  if (old) {
    old.controller.abort();
    old.renderTask?.cancel();
    if (old.loadingTask) old.loadingTask.destroy().catch(() => {});
  }
  $('pdfSurface').replaceChildren();
  $('pdfControls').hidden = true;
  $('pdfViewer').hidden = true;
  setPdfStatus('');
}
async function renderPdfPage(session) {
  if (pdfSession !== session || !session.document) return;
  const sequence = ++session.sequence;
  session.renderTask?.cancel();
  const pageNumber = session.page;
  $('pdfPrevious').disabled = pageNumber <= 1;
  $('pdfNext').disabled = pageNumber >= session.document.numPages;
  $('pdfPageLabel').textContent = pageNumber + ' / ' + session.document.numPages;
  setPdfStatus('Rendering page…');
  try {
    const page = await session.document.getPage(pageNumber);
    if (pdfSession !== session || sequence !== session.sequence) return;
    const original = page.getViewport({ scale: 1 });
    const width = Math.max(1, $('pdfViewer').clientWidth);
    const zoom = $('pdfZoom').value;
    const scale = zoom === 'fit' ? width / original.width : Number(zoom);
    const viewport = page.getViewport({ scale });
    const pixels = Math.min(devicePixelRatio || 1, 2, Math.sqrt(8000000 / (viewport.width * viewport.height)));
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-label', 'Worksheet page ' + pageNumber);
    canvas.width = Math.max(1, Math.floor(viewport.width * pixels));
    canvas.height = Math.max(1, Math.floor(viewport.height * pixels));
    canvas.style.width = viewport.width + 'px';
    canvas.style.height = viewport.height + 'px';
    session.renderTask = page.render({
      canvasContext: canvas.getContext('2d'), viewport,
      transform: pixels === 1 ? null : [pixels, 0, 0, pixels, 0, 0]
    });
    await session.renderTask.promise;
    if (pdfSession !== session || sequence !== session.sequence) return;
    $('pdfSurface').replaceChildren(canvas);
    $('pdfSurface').scrollLeft = 0;
    setPdfStatus('');
  } catch (error) {
    if (pdfSession !== session || sequence !== session.sequence || error.name === 'RenderingCancelledException') return;
    setPdfStatus(error.message || 'Could not render this PDF page.', true);
  }
}
async function openPdf(item) {
  closePdf();
  const session = { controller: new AbortController(), loadingTask: null, document: null, renderTask: null, page: 1, sequence: 0 };
  pdfSession = session;
  $('pdfTitle').textContent = item.title;
  $('downloadPdf').href = pdfEndpoint(item.url, true);
  $('pdfViewer').hidden = false;
  $('pdfZoom').value = 'fit';
  setPdfStatus('Loading worksheet…');
  scrollLessonTo($('pdfViewer'));
  try {
    if (!window.pdfjsLib) throw new Error('The PDF viewer could not load. Please refresh the page.');
    const response = await fetch(pdfEndpoint(item.url, false), { signal: session.controller.signal });
    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      throw new Error(detail?.error || 'PDF request failed (HTTP ' + response.status + ').');
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (pdfSession !== session) return;
    if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes('%PDF-')) throw new Error('The server did not return a valid PDF.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
    session.loadingTask = window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, enableScripting: false });
    session.document = await session.loadingTask.promise;
    if (pdfSession !== session) return;
    $('pdfControls').hidden = false;
    await renderPdfPage(session);
    if (pdfSession === session) scrollLessonTo($('pdfViewer'));
  } catch (error) {
    if (pdfSession === session) setPdfStatus(error.message || 'Could not load the worksheet.', true);
  }
}
function turnPdfPage(delta) {
  const session = pdfSession;
  if (!session?.document) return;
  session.page = Math.max(1, Math.min(session.document.numPages, session.page + delta));
  renderPdfPage(session);
  scrollLessonTo($('pdfViewer'));
}
function extractObjectives(root) {
  const headings = Array.from(root.querySelectorAll('h2,h3,h4'));
  const heading = headings.find(node => /AP Learning Objectives/i.test(node.textContent));
  if (!heading) return '';
  const next = heading.nextElementSibling;
  return cleanText((next && next.textContent) || heading.parentElement?.textContent.replace(heading.textContent, ''));
}
function showLessonLoading(lesson) {
  $('welcome').hidden = true; $('lessonView').hidden = false; closePdf();
  document.body.classList.add('has-lesson');
  $('lessonArea').scrollTop = 0;
  $('lessonTitle').textContent = lesson.title;
  $('lessonUnit').textContent = unitNames[lesson.unit] || 'AP Precalculus';
  $('lessonStatus').textContent = 'Fetching lesson, video, and worksheet links…'; $('lessonStatus').classList.remove('error');
  $('videoFrame').removeAttribute('src');
  $('videoSection').hidden = true; $('resourcesSection').hidden = true; $('objectiveCard').hidden = true;
  $('jumpToResources').hidden = true;
  $('previousLesson').disabled = state.lessons.indexOf(lesson) <= 0;
  $('nextLesson').disabled = state.lessons.indexOf(lesson) >= state.lessons.length - 1;
}
async function loadLesson(lesson) {
  state.active = lesson;
  const generation = ++state.generation;
  showLessonLoading(lesson); renderLessons();
  $('previousLesson').onclick = () => { const i = state.lessons.indexOf(state.active); if (i > 0) loadLesson(state.lessons[i - 1]); };
  $('nextLesson').onclick = () => { const i = state.lessons.indexOf(state.active); if (i >= 0 && i + 1 < state.lessons.length) loadLesson(state.lessons[i + 1]); };
  try {
    const source = await fetchScrapedPage(lesson.url);
    if (generation !== state.generation) return;
    const doc = new DOMParser().parseFromString(source, 'text/html');
    const root = doc.querySelector('#wsite-content') || doc.body;
    const heading = root.querySelector('h1,h2');
    if (heading) $('lessonTitle').textContent = cleanText(heading.textContent) || lesson.title;
    const video = findVideo(root);
    if (video) { $('videoFrame').src = video; $('videoSection').hidden = false; }
    const resources = collectPdfs(root);
    renderResources(resources);
    const objectives = extractObjectives(root);
    if (objectives) { $('objectivesText').textContent = objectives; $('objectiveCard').hidden = false; }
    $('lessonStatus').textContent = !video && !resources.length ? 'The lesson loaded, but no video or worksheet links were found.' : '';
    document.title = $('lessonTitle').textContent + ' · Algebros';
  } catch (error) {
    if (generation !== state.generation) return;
    $('lessonStatus').textContent = error.message || 'Could not load this lesson. Try refreshing.';
    $('lessonStatus').classList.add('error');
  }
}

$('lessonSearch').addEventListener('input', event => { state.search = event.target.value; renderLessons(); });
$('reloadCourse').addEventListener('click', () => { state.search = ''; $('lessonSearch').value = ''; loadCourse(); });
$('backToCourse').addEventListener('click', () => {
  state.generation++; state.active = null; closePdf();
  $('videoFrame').removeAttribute('src');
  $('lessonView').hidden = true; $('welcome').hidden = false;
  document.body.classList.remove('has-lesson');
  $('lessonArea').scrollTop = 0;
  document.title = 'Algebros · AP Precalculus'; renderLessons();
});
$('jumpToResources').addEventListener('click', () => scrollLessonTo($('resourcesSection')));
$('closePdf').addEventListener('click', () => { closePdf(); scrollLessonTo($('resourcesSection')); });
$('pdfPrevious').addEventListener('click', () => turnPdfPage(-1));
$('pdfNext').addEventListener('click', () => turnPdfPage(1));
$('pdfZoom').addEventListener('change', () => { if (pdfSession?.document) renderPdfPage(pdfSession); });
let pdfResizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(pdfResizeTimer);
  pdfResizeTimer = setTimeout(() => {
    if (pdfSession?.document && $('pdfZoom').value === 'fit') renderPdfPage(pdfSession);
  }, 150);
});
loadCourse();
