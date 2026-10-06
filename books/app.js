'use strict';
const $ = id => document.getElementById(id);
const sameBackend = /^\/(?:books)(?:\/|$)/.test(location.pathname) && ['localhost', '127.0.0.1', 'somestuffserver.koyeb.app'].includes(location.hostname);
const apiBase = (sameBackend ? '' : window.BOOKS_CONFIG?.apiBase || '').replace(/\/$/, '');
const apiURL = path => apiBase + path;
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('openleaf.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('openleaf.' + key, JSON.stringify(value)); } catch {} },
};
let shelf = store.get('shelf', []);
if (!Array.isArray(shelf)) shelf = [];
shelf = shelf.filter(b => b && typeof b.id === 'string' && typeof b.title === 'string').slice(0, 200);
let recents = store.get('recents', []);
if (!Array.isArray(recents)) recents = [];
recents = recents.filter(b => b && typeof b.id === 'string' && typeof b.title === 'string').slice(0, 30);
let books = [], mode = 'discover', currentQuery = '', page = 1, hasMore = false, searchController, searchGeneration = 0;
let session = null, readerGeneration = 0, downloadBusy = false;
const readableFormats = new Set(['epub', 'pdf', 'txt']);
const canRead = book => readableFormats.has(book.format);
async function loadReaderCapabilities() {
  try {
    const response = await fetch(apiURL('/api/books/capabilities'));
    const data = await response.json();
    if (response.ok && Array.isArray(data.formats)) {
      readableFormats.clear();
      for (const format of data.formats) if (typeof format === 'string') readableFormats.add(format);
    }
  } catch {}
  renderBooks();
}
const palette = ['#34594b', '#a65f42', '#616b84', '#997b4f', '#49676b', '#825c66'];
const notify = message => { $('toast').textContent = message; $('toast').hidden = false; clearTimeout(notify.timer); notify.timer = setTimeout(() => $('toast').hidden = true, 3500); };
function text(tag, value, cls) { const element = document.createElement(tag); element.textContent = value; if (cls) element.className = cls; return element; }
function saved(book) { return shelf.some(b => b.id === book.id); }
function setSaved(book) {
  if (saved(book)) { shelf = shelf.filter(b => b.id !== book.id); notify('Removed from your shelf'); }
  else { shelf.unshift({ ...book, savedQuery: currentQuery || book.savedQuery || book.title }); shelf = shelf.slice(0, 200); notify('Added to your shelf'); }
  store.set('shelf', shelf); $('shelfCount').textContent = shelf.length; renderBooks();
}
function fallbackCover(book) {
  const node = document.createElement('div'); node.className = 'cover-fallback';
  const hash = [...book.title].reduce((n, c) => n + c.charCodeAt(0), 0);
  node.style.setProperty('--cover', palette[hash % palette.length]);
  node.append(text('span', book.title, 'cover-title'), text('span', book.author, 'cover-author'), text('span', '❧', 'cover-flower'));
  return node;
}
function cover(book) {
  const box = document.createElement('div'); box.className = 'detail-cover';
  box.append(fallbackCover(book));
  if (book.cover?.startsWith('/api/books/cover/')) {
    const img = new Image(); img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
    img.onload = () => box.replaceChildren(img); img.src = apiURL(book.cover);
  }
  return box;
}
function setStatus(message = '', loading = false) { $('status').textContent = message; $('status').hidden = !message; $('status').classList.toggle('loading', loading); }
function createCard(book, resume = false) {
  const card = document.createElement('article'); card.className = 'book-card';
  const view = document.createElement('button'); view.className = 'cover-button'; view.setAttribute('aria-label', (resume ? 'Continue reading ' : 'Details for ') + book.title);
  const artwork = cover(book); artwork.className = ''; artwork.style.height = '100%'; view.append(artwork);
  view.onclick = () => resume && canRead(book) ? openReader(book) : openDetails(book);
  const save = text('button', saved(book) ? '♥' : '♡', 'save-button' + (saved(book) ? ' saved' : ''));
  save.setAttribute('aria-label', (saved(book) ? 'Remove from' : 'Add to') + ' shelf: ' + book.title); save.setAttribute('aria-pressed', saved(book)); save.onclick = () => setSaved(book);
  const meta = document.createElement('div'); meta.className = 'book-meta';
  const position = store.get('position.' + book.id, {});
  const progress = resume ? position.page ? `Page ${position.page}` : position.chapter ? `Chapter ${position.chapter}` : 'Continue reading' : [book.year, book.size].filter(Boolean).join(' · ');
  meta.append(text('span', book.format, 'format-chip'), text('span', progress));
  card.append(view, save, text('h3', book.title), text('p', book.author, 'author'), meta);
  return card;
}
function renderRecents() {
  const list = recents.slice(0, 6);
  $('recentSection').hidden = mode !== 'discover' || !!currentQuery || !list.length;
  $('recentBooks').replaceChildren(...list.map(book => createCard(book, true)));
}
function rememberBook(value) {
  if (!currentSession(value)) return;
  const book = { ...value.book, savedQuery: value.book.savedQuery || currentQuery || value.book.title, readAt: Date.now() };
  recents = [book, ...recents.filter(b => b.id !== book.id)].slice(0, 30);
  store.set('recents', recents); renderBooks();
}
function renderBooks() {
  const format = $('format').value;
  const source = mode === 'shelf' ? shelf : mode === 'recent' ? recents : books;
  const list = source.filter(b => format === 'all' || (format === 'readable' ? canRead(b) : b.format === format));
  $('results').replaceChildren(...list.map(book => createCard(book, mode === 'recent')));
  $('welcome').hidden = !!list.length || mode === 'discover' && !!currentQuery || mode === 'discover' && recents.length > 0;
  $('welcome').querySelector('h3').textContent = mode === 'shelf' ? 'No saved books' : mode === 'recent' ? 'No recent reads' : 'Find a book';
  $('welcome').querySelector('p').textContent = mode === 'shelf' ? 'Tap the heart on a book to save it.' : mode === 'recent' ? 'Books you read will appear here.' : 'Search above to start reading.';
  $('loadMore').hidden = mode !== 'discover' || !hasMore;
  $('clearRecent').hidden = mode !== 'recent' || !recents.length;
  $('shelfCount').textContent = shelf.length;
  $('resultsLabel').textContent = list.length ? `${list.length} ${list.length === 1 ? 'book' : 'books'}` : mode === 'discover' && currentQuery ? 'No results' : mode === 'discover' ? 'Search by title or author.' : '';
  $('resultsHint').textContent = mode === 'discover' && currentQuery ? `“${currentQuery}”` : '';
  renderRecents();
}
function switchMode(next) {
  if (next !== 'discover') { searchController?.abort(); searchGeneration++; $('searchButton').disabled = false; $('loadMore').disabled = false; }
  mode = next;
  $('discoverNav').classList.toggle('active', next === 'discover'); $('shelfNav').classList.toggle('active', next === 'shelf'); $('recentNav').classList.toggle('active', next === 'recent');
  $('search').hidden = next !== 'discover'; document.querySelector('.chips').hidden = next !== 'discover';
  $('sectionTitle').textContent = next === 'shelf' ? 'Saved books' : next === 'recent' ? 'Recently read' : 'Search books';
  setStatus(); renderBooks();
}
async function search(query, more = false) {
  searchController?.abort(); searchController = new AbortController(); const generation = ++searchGeneration;
  if (!more) { books = []; page = 1; currentQuery = query.trim(); hasMore = false; $('query').value = currentQuery; switchMode('discover'); }
  $('searchButton').disabled = true; $('loadMore').disabled = true;
  setStatus(more ? 'Finding more books…' : 'Searching…', true); renderBooks();
  try {
    const nextPage = more ? page + 1 : 1;
    const response = await fetch(apiURL('/api/books?' + new URLSearchParams({ query: currentQuery, lang: 'en', limit: '40', page: String(nextPage) })), { signal: searchController.signal });
    const data = await response.json().catch(() => { throw new Error('The books service returned an unexpected response.'); });
    if (!response.ok) throw new Error(data.error || 'Search is unavailable. Please try again.');
    if (generation !== searchGeneration) return;
    const seen = new Set(books.map(b => b.id));
    books.push(...(data.results || []).filter(b => !seen.has(b.id)));
    page = nextPage; hasMore = !!data.hasMore;
    setStatus(books.length ? '' : data.filtered ? 'No results remain after filtering. Try another title or author.' : 'No books found. Try another title or author.');
    renderBooks();
  } catch (error) { if (error.name !== 'AbortError' && generation === searchGeneration) setStatus(error.message === 'Failed to fetch' ? 'Could not reach the books service. Check your connection and the backend address in config.js.' : error.message); }
  finally { if (generation === searchGeneration) { $('searchButton').disabled = false; $('loadMore').disabled = false; } }
}
async function refreshBook(book) {
  // Shelf links expire; a fresh search gives this same edition new backend links.
  const response = await fetch(apiURL('/api/books?' + new URLSearchParams({ query: book.savedQuery || book.title, lang: 'en', limit: '100', page: '1' })));
  const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Could not refresh this book.');
  let updated = data.results.find(b => b.id === book.id);
  if (!updated) throw new Error('This saved edition is no longer in the results. Search again to choose another edition.');
  updated = { ...updated, savedQuery: book.savedQuery };
  shelf = shelf.map(b => b.id === book.id ? updated : b); store.set('shelf', shelf);
  books = books.map(b => b.id === book.id ? updated : b);
  recents = recents.map(b => b.id === book.id ? { ...updated, readAt: b.readAt } : b); store.set('recents', recents);
  return updated;
}
async function getFile(book, download = false, signal) {
  let current = book;
  if (mode === 'shelf' || mode === 'recent' || book.readAt) current = await refreshBook(book);
  const path = download ? current.downloadUrl : current.viewUrl;
  if (!path || !/^\/api\/books\/file\/[a-f0-9-]{36}(?:\?download=1)?$/.test(path)) throw new Error('This book has no available file.');
  let response = await fetch(apiURL(path), { signal });
  if (response.status === 410) { current = await refreshBook(current); response = await fetch(apiURL(download ? current.downloadUrl : current.viewUrl), { signal }); }
  if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.error || 'The book could not be downloaded.'); }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > 100 * 1024 * 1024) throw new Error('This book is too large to open in this browser.');
  return { buffer, book: current };
}
async function downloadBook(book) {
  if (downloadBusy) return; downloadBusy = true; notify('Preparing your download…');
  try {
    const { buffer, book: current } = await getFile(book, true);
    const blob = new Blob([buffer], { type: 'application/octet-stream' }); const link = document.createElement('a');
    link.href = URL.createObjectURL(blob); link.download = `${current.title.replace(/[\\/:*?"<>|]/g, '_')}.${current.format}`;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 60000); notify('Your download is ready');
  } catch (error) { notify(error.message); } finally { downloadBusy = false; }
}
function openDetails(book) {
  const layout = document.createElement('div'); layout.className = 'detail-layout'; const info = document.createElement('div'); info.className = 'detail-text';
  info.append(text('h2', book.title), text('p', book.author, 'detail-author'));
  const metadata = document.createElement('div'); metadata.className = 'detail-meta';
  for (const value of [book.format.toUpperCase(), book.language, book.year, book.size].filter(Boolean)) metadata.append(text('span', value, 'format-chip'));
  info.append(metadata, text('p', book.description || 'No description available.', 'detail-description'));
  const actions = document.createElement('div'); actions.className = 'detail-actions';
  if (canRead(book)) { const read = text('button', 'Read now →', 'primary'); read.onclick = () => { $('details').close(); openReader(book); }; actions.append(read); }
  const dl = text('button', 'Download ↓', 'secondary'); dl.onclick = () => downloadBook(book); actions.append(dl);
  const save = text('button', saved(book) ? '♥ On your shelf' : '♡ Save', 'secondary'); save.onclick = () => { setSaved(book); save.textContent = saved(book) ? '♥ On your shelf' : '♡ Save'; }; actions.append(save);
  info.append(actions, text('p', canRead(book) ? 'Your reading position is saved on this device.' : 'This format is download-only. Open it with a compatible reading app.', 'detail-note'));
  layout.append(cover(book), info); $('detailContent').replaceChildren(layout); $('details').showModal();
}
function setReaderStatus(message = '') { $('readerStatus').textContent = message; }
function setTurnDisabled(previous, next) {
  $('prevPage').disabled = $('turnLeft').disabled = previous;
  $('nextPage').disabled = $('turnRight').disabled = next;
}
function currentSession(value) { return session === value && !value.controller.signal.aborted; }
function savePosition(value, position) { if (currentSession(value)) store.set('position.' + value.book.id, position); }
function applyTheme() {
  const themes = { paper: ['#f5f0e4', '#302f2a'], light: ['#fff', '#252b28'], dark: ['#1c2421', '#dce0d5'] };
  const [background, color] = themes[$('theme').value] || themes.paper;
  $('reader').style.setProperty('--reader-bg', background); $('reader').style.setProperty('--reader-fg', color);
  if (session?.rendition) {
    session.rendition.themes.default({ body: { background, color, 'font-family': 'Georgia, serif !important', 'line-height': '1.8 !important' }, a: { color }, img: session.comic ? { 'max-width': '100% !important', 'max-height': Math.max(100, $('readingSurface').clientHeight - 40) + 'px !important', width: 'auto !important', height: 'auto !important', 'object-fit': 'contain', display: 'block', margin: '0 auto' } : { 'max-width': '100% !important', height: 'auto' } });
    session.rendition.themes.fontSize($('fontSize').value + '%');
  }
  if (session?.readerFormat === 'markdown') $('markdownView').style.fontSize = $('fontSize').value + '%';
  store.set('theme', $('theme').value); store.set('font', $('fontSize').value);
}
async function sanitizeEPUB(buffer) {
  const zip = await JSZip.loadAsync(buffer); const entries = Object.values(zip.files);
  let total = 0;
  if (entries.length > 3000) throw new Error('This EPUB contains too many files.');
  for (const entry of entries) {
    total += entry._data?.uncompressedSize || 0;
    if (total > 100 * 1024 * 1024 || (entry._data?.uncompressedSize || 0) > 15 * 1024 * 1024) throw new Error('This EPUB is too large to unpack safely.');
    if (!entry.dir && /\.(xhtml|html|htm|svg)$/i.test(entry.name)) {
      const content = await entry.async('string');
      let clean = DOMPurify.sanitize(content, { WHOLE_DOCUMENT: true, ADD_ATTR: ['epub:type', 'xmlns:epub'], FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'base', 'meta', 'audio', 'video'], FORBID_ATTR: ['srcdoc', 'target'] });
      if (!/\.svg$/i.test(entry.name)) {
        const doc = new DOMParser().parseFromString(clean, 'text/html');
        for (const element of doc.querySelectorAll('[src], [href]')) {
          for (const attribute of ['src', 'href']) {
            if (/^(?:https?:|\/\/|javascript:)/i.test(element.getAttribute(attribute) || '')) {
              if (attribute === 'src' && element.tagName === 'IMG') element.remove();
              else element.removeAttribute(attribute);
            }
          }
        }
        const csp = doc.createElement('meta'); csp.httpEquiv = 'Content-Security-Policy';
        csp.content = "default-src 'none'; img-src blob: data:; style-src 'unsafe-inline' blob:; font-src blob: data:; script-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'";
        doc.head.prepend(csp); clean = new XMLSerializer().serializeToString(doc.documentElement);
      }
      zip.file(entry.name, clean);
    }
  }
  return zip.generateAsync({ type: 'arraybuffer' });
}
function safeMarkdownHTML(source) {
  const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const inline = value => escape(value).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/__(.+?)__/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/_(.+?)_/g, '<em>$1</em>');
  const output = []; let paragraph = [], list = '', code = false, codeLines = [];
  const closeList = () => { if (list) { output.push(`</${list}>`); list = ''; } };
  const flushParagraph = () => { if (paragraph.length) { closeList(); output.push(`<p>${paragraph.map(inline).join('<br>')}</p>`); paragraph = []; } };
  for (const line of source.replace(/\r/g, '').split('\n')) {
    if (/^\s*```/.test(line)) { if (code) { output.push(`<pre><code>${escape(codeLines.join('\n'))}</code></pre>`); codeLines = []; } else { flushParagraph(); closeList(); } code = !code; continue; }
    if (code) { codeLines.push(line); continue; }
    const heading = line.match(/^\s{0,3}(#{1,4})\s+(.+?)\s*#*\s*$/);
    const bullet = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    const quote = line.match(/^\s*>\s?(.*)$/);
    if (heading) { flushParagraph(); closeList(); const depth = heading[1].length; output.push(`<h${depth}>${inline(heading[2])}</h${depth}>`); }
    else if (bullet || ordered) { flushParagraph(); const kind = bullet ? 'ul' : 'ol'; if (list && list !== kind) closeList(); if (!list) { output.push(`<${kind}>`); list = kind; } output.push(`<li>${inline((bullet || ordered)[1])}</li>`); }
    else if (quote) { flushParagraph(); closeList(); output.push(`<blockquote><p>${inline(quote[1])}</p></blockquote>`); }
    else if (/^\s*[-*_]{3,}\s*$/.test(line)) { flushParagraph(); closeList(); output.push('<hr>'); }
    else if (!line.trim()) flushParagraph();
    else { closeList(); paragraph.push(line); }
  }
  if (code) output.push(`<pre><code>${escape(codeLines.join('\n'))}</code></pre>`);
  flushParagraph(); closeList();
  return DOMPurify.sanitize(output.join(''), { ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'p', 'strong', 'em', 'code', 'pre', 'ul', 'ol', 'li', 'blockquote', 'hr', 'br'], ALLOWED_ATTR: [] });
}
function populateTOC(items, value, depth = 0) {
  value.chapters ||= [];
  for (const item of items) {
    const index = value.chapters.push(item) - 1;
    const option = text('option', `${'  '.repeat(depth)}${item.label || item.title || 'Chapter'}`); option.value = String(index);
    $('chapterSelect').append(option);
    if (item.subitems) populateTOC(item.subitems, value, depth + 1);
  }
  $('chapterSelect').disabled = !value.chapters.length;
}
function syncChapter(value, location) {
  if (!value.chapters?.length) return;
  let index = -1;
  if (value.rendition && location) {
    const spine = value.epub.spine.get(location.start.index);
    index = value.chapters.findIndex(item => item.href && value.epub.spine.get(item.href.split('#')[0])?.index === spine?.index);
  } else if (value.pdf) {
    for (let i = 0; i < value.chapters.length; i++) if (value.chapters[i].page <= value.pdfPage) index = i;
  }
  if (index >= 0) {
    $('chapterSelect').value = String(index);
    if (value.rendition && location) {
      $('pageLabel').textContent = `${value.comic ? 'Page' : 'Chapter'} ${index + 1} of ${value.chapters.length}${!value.comic && location.start.displayed ? ` · Page ${location.start.displayed.page} of ${location.start.displayed.total}` : ''}`;
      savePosition(value, { cfi: location.start.cfi, chapter: index + 1 });
    }
  }
}
async function openReader(book) {
  closeReader(); const value = { book, comic: ['cbz', 'cbr', 'cb7', 'cbc'].includes(book.format), generation: ++readerGeneration, controller: new AbortController(), pdfPage: 1, renderSequence: 0 };
  session = value;
  const readingFormat = book.readerFormat || (['epub', 'pdf', 'txt'].includes(book.format) ? book.format : book.format === 'djvu' ? 'pdf' : 'epub');
  $('readerTitle').textContent = book.title; $('readerAuthor').textContent = book.author;
  $('chapterSelect').replaceChildren(text('option', 'Loading chapters…')); $('chapterSelect').disabled = true; $('epubView').replaceChildren(); value.readerFormat = readingFormat; $('epubView').hidden = readingFormat !== 'epub'; $('pdfView').hidden = readingFormat !== 'pdf'; $('markdownView').hidden = readingFormat !== 'markdown'; $('markdownView').replaceChildren(); $('textView').hidden = readingFormat !== 'txt'; $('textView').textContent = '';
  $('fontControl').hidden = readingFormat === 'pdf' || value.comic; $('zoomControl').hidden = readingFormat !== 'pdf'; $('pdfPageControl').hidden = readingFormat !== 'pdf'; $('chapterControl').hidden = readingFormat === 'txt';
  setTurnDisabled(true, true); $('pageLabel').textContent = 'Opening book…';
  $('readerDownload').onclick = event => { event.preventDefault(); downloadBook(value.book); };
  $('theme').value = store.get('theme', 'paper'); $('fontSize').value = store.get('font', '110'); applyTheme();
  $('reader').showModal(); $('readingSurface').focus({ preventScroll: true }); $('chapterLabel').textContent = value.comic ? 'Page' : 'Chapter'; setReaderStatus(book.needsConversion || readingFormat !== book.format ? 'Preparing this edition for reading…' : 'Opening book…');
  try {
    const result = await getFile(book, false, value.controller.signal); if (!currentSession(value)) return; value.book = result.book;
    const bytes = new Uint8Array(result.buffer); const position = store.get('position.' + book.id, null);
    if (readingFormat === 'epub') {
      if (bytes[0] !== 80 || bytes[1] !== 75) throw new Error('The download is not a valid EPUB.');
      setReaderStatus('Loading chapters…');
      const buffer = await sanitizeEPUB(result.buffer); if (!currentSession(value)) return;
      value.epub = ePub(buffer, { replacements: 'blobUrl' });
      value.epub.on('openFailed', () => { if (currentSession(value)) setReaderStatus('This EPUB could not be opened. Try another edition.'); });
      await value.epub.ready; if (!currentSession(value)) return;
      value.rendition = value.epub.renderTo('epubView', { width: '100%', height: '100%', spread: 'none', allowScriptedContent: false, allowPopups: false });
      value.rendition.on('relocated', location => {
        if (!currentSession(value)) return; value.location = location; savePosition(value, { cfi: location.start.cfi, chapter: location.start.index + 1 });
        $('pageLabel').textContent = `Chapter ${location.start.index + 1} of ${value.epub.spine.length}${location.start.displayed ? ` · Page ${location.start.displayed.page} of ${location.start.displayed.total}` : ''}`;
        syncChapter(value, location);
        setTurnDisabled(location.atStart, location.atEnd);
      });
      value.rendition.on('keydown', event => readerKey(event));
      value.rendition.on('displayError', () => { if (currentSession(value)) setReaderStatus('This chapter could not be displayed. Try another chapter or edition.'); });
      applyTheme();
      const navigation = await value.epub.loaded.navigation;
      const firstChapter = book.needsConversion || readingFormat !== book.format ? navigation.toc[0]?.href : undefined;
      try { await value.rendition.display(position?.cfi || firstChapter); } catch { await value.rendition.display(firstChapter); }
      if (!currentSession(value)) return; value.ready = true; setReaderStatus();
      const nav = await value.epub.loaded.navigation;
      if (currentSession(value)) {
        $('chapterSelect').replaceChildren();
        const chapters = nav.toc.length ? nav.toc : value.epub.spine.spineItems.map((item, index) => ({ label: `Chapter ${index + 1}`, href: item.href }));
        populateTOC(chapters, value); syncChapter(value, value.location);
      }
    } else if (readingFormat === 'pdf') {
      if (new TextDecoder().decode(bytes.slice(0, 1024)).indexOf('%PDF-') < 0) throw new Error('The download is not a valid PDF.');
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
      value.loadingTask = pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, enableScripting: false });
      value.pdf = await value.loadingTask.promise; if (!currentSession(value)) return;
      value.pdfPage = Math.max(1, Math.min(value.pdf.numPages, position?.page || 1)); $('pdfPage').max = value.pdf.numPages;
      await renderPDF(value); setReaderStatus();
      const outline = await value.pdf.getOutline();
      if (outline && currentSession(value)) {
        async function chapters(items) { const result = []; for (const i of items) { const dest = typeof i.dest === 'string' ? await value.pdf.getDestination(i.dest) : i.dest; if (!dest) continue; const index = typeof dest[0] === 'number' ? dest[0] : await value.pdf.getPageIndex(dest[0]); result.push({ label: i.title, page: index + 1, subitems: await chapters(i.items || []) }); } return result; }
        const items = await chapters(outline); if (currentSession(value)) { $('chapterSelect').replaceChildren(); populateTOC(items, value); syncChapter(value); $('chapterControl').hidden = !items.length; }
      }
      if (currentSession(value) && !value.chapters?.length) { $('chapterSelect').replaceChildren(text('option', 'No chapter outline')); $('chapterControl').hidden = true; }
    } else if (readingFormat === 'markdown') {
      $('markdownView').innerHTML = safeMarkdownHTML(new TextDecoder().decode(bytes));
      $('readingSurface').scrollTop = position?.scroll || 0;
      value.chapters = [...$('markdownView').querySelectorAll('h1, h2, h3')].map(element => ({ label: element.textContent, element }));
      $('chapterSelect').replaceChildren();
      if (value.chapters.length) {
        value.chapters.forEach((chapter, index) => { const option = text('option', chapter.label || `Chapter ${index + 1}`); option.value = String(index); $('chapterSelect').append(option); });
        $('chapterSelect').disabled = false;
      } else $('chapterControl').hidden = true;
      $('pageLabel').textContent = value.chapters.length ? `${value.chapters.length} sections` : 'Text edition'; setReaderStatus();
      setTurnDisabled(false, false); applyTheme();
    } else {
      $('textView').textContent = new TextDecoder().decode(bytes); $('readingSurface').scrollTop = position?.scroll || 0; $('pageLabel').textContent = 'Text edition'; setReaderStatus();
      setTurnDisabled(false, false);
    }
    if (currentSession(value)) rememberBook(value);
  } catch (error) { if (currentSession(value)) { setReaderStatus(error.message || 'This book could not be opened. Try another edition.'); $('pageLabel').textContent = 'Unable to open this edition'; } }
}
async function renderPDF(value) {
  if (!currentSession(value) || !value.pdf) return;
  const sequence = ++value.renderSequence; value.renderTask?.cancel();
  const pdfPage = await value.pdf.getPage(value.pdfPage); if (!currentSession(value) || sequence !== value.renderSequence) return;
  const original = pdfPage.getViewport({ scale: 1 });
  const width = Math.max(180, $('readingSurface').clientWidth - (innerWidth < 760 ? 24 : 48));
  const scale = $('zoom').value === 'fit' ? Math.min(2.5, width / original.width) : Number($('zoom').value);
  const viewport = pdfPage.getViewport({ scale }); const canvas = $('pdfCanvas');
  const pixels = Math.min(devicePixelRatio || 1, 2, Math.sqrt(6000000 / (viewport.width * viewport.height)));
  canvas.width = Math.floor(viewport.width * pixels); canvas.height = Math.floor(viewport.height * pixels); canvas.style.width = viewport.width + 'px'; canvas.style.height = viewport.height + 'px';
  value.renderTask = pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport, transform: pixels === 1 ? null : [pixels, 0, 0, pixels, 0, 0] });
  try { await value.renderTask.promise; } catch (e) { if (e.name === 'RenderingCancelledException') return; throw e; }
  if (!currentSession(value) || sequence !== value.renderSequence) return;
  $('pageLabel').textContent = `Page ${value.pdfPage} of ${value.pdf.numPages}`; $('pdfPage').value = value.pdfPage;
  setTurnDisabled(value.pdfPage <= 1, value.pdfPage >= value.pdf.numPages);
  savePosition(value, { page: value.pdfPage }); syncChapter(value); $('readingSurface').scrollTop = 0;
}
function closeReader() {
  if (session) { const old = session; session = null; old.controller.abort(); old.renderTask?.cancel(); old.loadingTask?.destroy(); old.epub?.destroy(); }
  if ($('reader').open) $('reader').close();
  renderBooks();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
async function turnPage(direction) {
  const value = session; if (!value) return;
  try {
    if (value.rendition) await (direction < 0 ? value.rendition.prev() : value.rendition.next());
    else if (value.pdf) { value.pdfPage = Math.max(1, Math.min(value.pdf.numPages, value.pdfPage + direction)); await renderPDF(value); }
    else $('readingSurface').scrollBy({ top: direction * $('readingSurface').clientHeight * .85, behavior: 'smooth' });
  } catch (error) { if (currentSession(value)) setReaderStatus('Could not turn the page. Try a chapter from the contents.'); }
}
function readerKey(event) {
  if (!$('reader').open || /INPUT|SELECT|TEXTAREA|BUTTON/.test(event.target?.tagName)) return;
  const previous = ['ArrowLeft', 'ArrowUp', 'PageUp'];
  const next = ['ArrowRight', 'ArrowDown', 'PageDown'];
  if (previous.includes(event.key)) { event.preventDefault(); turnPage(-1); }
  else if (next.includes(event.key)) { event.preventDefault(); turnPage(1); }
}
$('search').onsubmit = event => { event.preventDefault(); const q = $('query').value.trim(); if (q) search(q); };
for (const button of document.querySelectorAll('[data-query]')) button.onclick = () => search(button.dataset.query);
$('loadMore').onclick = () => search(currentQuery, true); $('format').onchange = renderBooks;
$('discoverNav').onclick = () => switchMode('discover'); $('shelfNav').onclick = () => switchMode('shelf');
$('recentNav').onclick = () => switchMode('recent'); $('allRecent').onclick = () => switchMode('recent');
$('clearRecent').onclick = () => { recents = []; store.set('recents', recents); renderBooks(); };
$('closeDetails').onclick = () => $('details').close(); $('details').onclick = event => { if (event.target === $('details')) { const r = $('details').getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) $('details').close(); } };
$('closeReader').onclick = closeReader; $('reader').addEventListener('cancel', event => { event.preventDefault(); closeReader(); });
$('prevPage').onclick = $('turnLeft').onclick = () => turnPage(-1);
$('nextPage').onclick = $('turnRight').onclick = () => turnPage(1);
document.addEventListener('keydown', readerKey);
$('chapterSelect').onchange = async () => {
  const value = session; const chapter = value?.chapters?.[Number($('chapterSelect').value)];
  if (!chapter || !currentSession(value)) return;
  try { if (value.rendition) await value.rendition.display(chapter.href); else if (value.pdf) { value.pdfPage = chapter.page; await renderPDF(value); } else if (value.readerFormat === 'markdown' && chapter.element) { chapter.element.scrollIntoView({ behavior: 'smooth', block: 'start' }); $('pageLabel').textContent = `Chapter ${Number($('chapterSelect').value) + 1} of ${value.chapters.length}`; savePosition(value, { scroll: $('readingSurface').scrollTop, chapter: Number($('chapterSelect').value) + 1 }); } }
  catch { if (currentSession(value)) setReaderStatus('Could not open this chapter.'); }
};
$('theme').onchange = applyTheme; $('fontSize').onchange = applyTheme; $('zoom').onchange = () => { if (session?.pdf) renderPDF(session).catch(e => setReaderStatus(e.message)); };
$('pdfPage').onchange = () => { if (!session?.pdf) return; session.pdfPage = Math.max(1, Math.min(session.pdf.numPages, Number($('pdfPage').value) || 1)); renderPDF(session).catch(e => setReaderStatus(e.message)); };
$('readingSurface').addEventListener('scroll', () => { if (session?.readerFormat === 'txt' || session?.readerFormat === 'markdown') savePosition(session, { scroll: $('readingSurface').scrollTop }); }, { passive: true });
$('fullscreen').onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else $('reader').requestFullscreen?.().catch(() => notify('Fullscreen is not available in this browser.')); };
let resizeTimer; window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (session?.pdf) renderPDF(session).catch(() => {}); if (session?.ready && session.rendition?.manager?.layout) { if (session.comic) applyTheme(); session.rendition.resize(); } }, 150); });
renderBooks();
loadReaderCapabilities();
