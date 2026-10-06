# Books

Simple, responsive book search and reader for somestuffv2. Search, covers, viewing and downloads all pass through somestuffserver; the browser never fetches Bookracy directly.

## Backend

The sibling somestuffserver contains `books.js` and `books-core.mjs`. Its existing dynamic dispatcher automatically loads `/api/books` and `/api/books/*`; no changes to server.js are required. Start/redeploy the existing server normally. It already depends on `cloudscraper`.

`config.js` points directly at `https://somestuffserver.koyeb.app`. The backend supplies CORS headers for search, covers, files, preflight requests, and errors. Change `apiBase` if the backend address changes. The API must be deployed before searches work on the hosted frontend. Nothing is deployed by copying these files.

Local preview, from somestuffserver:

```sh
node books-preview.mjs
```

Open http://127.0.0.1:8788/books/. The preview uses the local backend automatically. The regular backend does not serve static frontend files; somestuffv2 hosts them.

## API

- `GET /api/books?query=alice&lang=en&limit=40&page=1` returns filtered metadata and temporary backend URLs.
- `GET /api/books/file/<token>` returns EPUB, PDF, or text for viewing, converting other supported formats when necessary.
- `GET /api/books/file/<token>?download=1` returns the book with attachment headers.
- `GET /api/books/cover/<token>` returns a cover image.

Every upstream request uses cloudscraper with binary responses preserved, Origin: https://bookracy.com and Referer: https://bookracy.com/. The API only fetches approved Bookracy search/download/cover URLs; clients cannot submit an arbitrary source URL. Book links expire after one hour or a server restart. The shelf refreshes links by searching for the saved edition when opening it.

Optional backend environment settings:

- `BOOKS_ALLOWED_ORIGINS`: comma-separated frontend origins. Default `*`, consistent with the backend's public read-only proxy APIs. No credentials are used. Restrict this if desired.
- `BOOKS_MAX_MB`: maximum upstream download size, default 100 MB. The reader also has a 100 MB limit.
- `BOOKRACY_DOWNLOAD_HOSTS`: comma-separated additional exact HTTPS hosts if Bookracy redirects downloads to a separate host. Default permits only api.bookracy.com; redirects to other hosts fail closed.
- `BOOKS_ROOT`: frontend directory for local preview if it is not in sibling somestuffv2/books.

cloudscraper can solve some Cloudflare challenges, but it cannot guarantee access through modern Turnstile or blocked IPs. A challenged request produces a clear error; HTML challenge pages are never handed to the reader as EPUB/PDF files. The live API returned a challenge during development, so live searches/downloads require verification from the deployed server's IP.

## Reader & shelf

EPUB: chapter dropdown, page turning, keyboard arrows, text size, three themes, fullscreen, saved reading position. EPUB scripts are disabled and book markup is sanitized before rendering. Remote content is blocked inside chapter pages.

PDF: canvas rendering with the bundled PDF.js worker, chapter outline where provided, page navigation, direct page entry, zoom, and saved page. Text: scroll reader. Additional formats are converted by the backend as described below.

Recent reads (up to 30), the saved shelf, and positions stay in localStorage on the current browser. Favorites keep metadata, not downloaded books. Downloads go through backend-issued URLs and are saved by the browser with the book's filename.

## Content filtering limits

Filtering is always applied in the backend to title, author, description, series, and alternative titles using an adult-content term list. Obvious adult searches are blocked. Unsupported file extensions and duplicate hashes are removed. This is a best-effort metadata filter, not an age-rating service or full-text review. Bookracy's example includes no ratings and mostly empty descriptions. Filtering remains enabled in the backend; the frontend does not display a filter badge.

## Bundled libraries

EPUB.js 0.3.93, JSZip 3.10.1, PDF.js 3.11.174, DOMPurify 3.2.7. All runtime assets are local, with license files in vendor/. No third-party CDN is needed to read.

## Additional reader formats

The existing Node service reads MOBI/AZW/AZW3/PRC, FB2/FBZ, HTML/HTM, RTF, DOCX, and ODT with pure JavaScript dependencies. It presents extracted text in the reader, with headings, a chapter menu, theme, font size, and saved position. The downloaded file keeps its original format.

Other formats use optional tools detected by that same Node process: Calibre (`ebook-convert`) handles additional ebook and comic formats, DjVuLibre (`ddjvu`) renders scanned DjVu to PDF, and libarchive (`bsdtar`) helps prepare CBR/CB7 comics. Set `BOOKS_EBOOK_CONVERT`, `BOOKS_DDJVU`, or `BOOKS_BSDTAR` if a tool is installed outside PATH. No separate Dockerfile or converter service is used. The reader checks `GET /api/books/capabilities` and only shows Read for formats the current runtime can open. A plain Node runtime still reads the pure-JavaScript formats and keeps original downloads available.

Initial conversion may take longer than opening EPUB/PDF. Prepared books are cached with bounded memory; at most two conversions run at once, with size limits, a two-minute timeout, and temporary-directory cleanup.
An encrypted/DRM-protected or damaged edition may not convert. Text extraction does not preserve all images or layout; some AZW3 books also lose section structure. Other converted editions may paginate differently from the original. EPUB scripts remain disabled and markup is sanitized before rendering. No third-party online conversion service receives book files.
