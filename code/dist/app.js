(async () => {
  const PYTHON_STARTER = `import turtle

pen = turtle.Turtle()
pen.speed(0)
pen.pensize(2)
colors = ["#e77b5d", "#608c72", "#d8b768"]

for i in range(12):
    pen.pencolor(colors[i % len(colors)])
    pen.circle(72)
    pen.left(30)
`;

  const PYTHON_QUICK_START = `name = "friend"
for number in range(1, 4):
    print(f"Hello, {name}! This is run {number}.")
`;

  const JAVA_STARTER = `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from Java!");
        System.out.println("A small program, right in your browser.");
    }
}
`;

  const examples = {
    turtle: { language: "python", code: PYTHON_STARTER, view: "drawing" },
    python: { language: "python", code: PYTHON_QUICK_START, view: "console" },
    java: { language: "java", code: JAVA_STARTER, view: "console" },
  };
  const legacyStorageKey = "code-bench-drafts-v1";
  const fallbackStorageKey = "code-bench-files-v1";
  const activePathStorageKeys = { python: "code-bench-python-file-v1", java: "code-bench-java-file-v1" };
  const activeProjectStorageKey = "code-bench-active-project-v1";
  const projectDbName = "code-bench-project-v1";
  const projectStoreName = "files";
  const elements = {
    editor: document.querySelector("#editor"),
    editorFrame: document.querySelector("#editorFrame"),
    editorHighlightCode: document.querySelector("#editorHighlightCode"),
    assetPreview: document.querySelector("#assetPreview"),
    assetImage: document.querySelector("#assetImage"),
    assetInfo: document.querySelector("#assetInfo"),
    lineNumbers: document.querySelector("#lineNumbers"),
    pythonTab: document.querySelector('[data-language="python"]'),
    javaTab: document.querySelector('[data-language="java"]'),
    fileName: document.querySelector("#fileName"),
    runtimeName: document.querySelector("#runtimeName"),
    editorStatusbar: document.querySelector("#editorStatusbar"),
    runtimeDot: document.querySelector("#runtimeDot"),
    runtimeStatus: document.querySelector("#runtimeStatus"),
    cursorPosition: document.querySelector("#cursorPosition"),
    outputDot: document.querySelector("#outputDot"),
    outputStatus: document.querySelector("#outputStatus"),
    outputCount: document.querySelector("#outputCount"),
    consoleOutput: document.querySelector("#consoleOutput"),
    consoleInputForm: document.querySelector("#consoleInputForm"),
    consoleInputLabel: document.querySelector("#consoleInputLabel"),
    consoleInput: document.querySelector("#consoleInput"),
    drawingView: document.querySelector("#drawingView"),
    consoleView: document.querySelector("#consoleView"),
    canvas: document.querySelector("#turtleCanvas"),
    canvasNote: document.querySelector("#canvasNote"),
    runButton: document.querySelector("#runButton"),
    stopButton: document.querySelector("#stopButton"),
    packageToggle: document.querySelector("#packageToggle"),
    packageButtonCount: document.querySelector("#packageButtonCount"),
    packagePanel: document.querySelector("#packagePanel"),
    packageForm: document.querySelector("#packageForm"),
    packageInput: document.querySelector("#packageInput"),
    packageCount: document.querySelector("#packageCount"),
    packageList: document.querySelector("#packageList"),
    packageEmpty: document.querySelector("#packageEmpty"),
    resetButton: document.querySelector("#resetButton"),
    exampleSelect: document.querySelector("#exampleSelect"),
    toast: document.querySelector("#toast"),
    renameDialog: document.querySelector("#renameDialog"),
    renameDialogMessage: document.querySelector("#renameDialogMessage"),
    renameFileInput: document.querySelector("#renameFileInput"),
    cancelRenameButton: document.querySelector("#cancelRenameButton"),
    confirmRenameButton: document.querySelector("#confirmRenameButton"),
    deleteDialog: document.querySelector("#deleteDialog"),
    deleteDialogMessage: document.querySelector("#deleteDialogMessage"),
    cancelDeleteButton: document.querySelector("#cancelDeleteButton"),
    confirmDeleteButton: document.querySelector("#confirmDeleteButton"),
    fileList: document.querySelector("#fileList"),
    projectFilesHeading: document.querySelector("#projectFilesHeading"),
    addFileButton: document.querySelector("#addFileButton"),
    uploadFilesButton: document.querySelector("#uploadFilesButton"),
    uploadFolderButton: document.querySelector("#uploadFolderButton"),
    uploadInput: document.querySelector("#uploadInput"),
    folderInput: document.querySelector("#folderInput"),
    newFileForm: document.querySelector("#newFileForm"),
    newFileInput: document.querySelector("#newFileInput"),
    cancelNewFile: document.querySelector("#cancelNewFile"),
    downloadProject: document.querySelector("#downloadProject"),
  };

  let projectDB = null;
  let projectMaps = { python: new Map(), java: new Map() };
  let projectFiles = projectMaps.python;
  let activePaths = { python: "main.py", java: "Main.java" };
  let activePath = "main.py";
  let activeCodePath = "main.py";
  let activeLanguage = "python";
  let pythonWorker = null;
  let javaWorker = null;
  let activeJob = null;
  let nextJobId = 0;
  let toastTimer = null;
  let pendingRenamePath = null;
  let pendingDeletePath = null;
  let canvasScene = [];
  let canvasQueue = [];
  let canvasQueueIndex = 0;
  let canvasBackground = "#ffffff";
  let cursor = null;
  let canvasFrameQueued = false;
  let activeImageUrl = null;
  let fileSaveTimer = null;
  const pythonHighlightKeywords = new Set("and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case".split(" "));
  const javaHighlightKeywords = new Set("abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record sealed permits".split(" "));
  const pythonHighlightConstants = new Set(["True", "False", "None"]);
  const javaHighlightConstants = new Set(["true", "false", "null"]);
  const pythonBuiltins = new Set("print input open range len str int float bool list dict set tuple sum min max abs round sorted reversed enumerate zip map filter any all isinstance type super".split(" "));

  await initializeWorkspace();
  updateLineNumbers();
  clearCanvas();
  selectOutput(activeLanguage === "python" ? "drawing" : "console");
  updateCanvasNote();

  function loadLegacyFiles() {
    try {
      const saved = JSON.parse(localStorage.getItem(legacyStorageKey) || "{}");
      return [
        { path: "main.py", project: "python", kind: "text", text: typeof saved.python === "string" ? saved.python : PYTHON_STARTER },
        { path: "Main.java", project: "java", kind: "text", text: typeof saved.java === "string" ? saved.java : JAVA_STARTER },
      ];
    } catch {
      return [
        { path: "main.py", project: "python", kind: "text", text: PYTHON_STARTER },
        { path: "Main.java", project: "java", kind: "text", text: JAVA_STARTER },
      ];
    }
  }

  async function openProjectDatabase() {
    if (!window.indexedDB) return null;
    return new Promise((resolve) => {
      const request = window.indexedDB.open(projectDbName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(projectStoreName)) db.createObjectStore(projectStoreName, { keyPath: "path" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    });
  }

  async function readProjectFiles() {
    if (projectDB) {
      const storedFiles = await new Promise((resolve) => {
        const request = projectDB.transaction(projectStoreName, "readonly").objectStore(projectStoreName).getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => resolve([]);
      });
      if (storedFiles.length) {
        const migratedFiles = new Map();
        const currentFiles = [];
        for (const record of storedFiles) {
          if (record?.project && record?.filePath) currentFiles.push(record);
          else if (record?.path) {
            const project = languageForPath(record.path) || "python";
            migratedFiles.set(`${project}\u0000${record.path}`, { ...record, project });
          }
        }
        for (const record of currentFiles) {
          const file = { ...record, path: record.filePath, project: record.project };
          delete file.filePath;
          migratedFiles.set(`${file.project}\u0000${file.path}`, file);
        }
        return [...migratedFiles.values()];
      }
    }
    try {
      const fallback = JSON.parse(localStorage.getItem(fallbackStorageKey) || "[]");
      if (Array.isArray(fallback) && fallback.length) {
        return fallback.filter((file) => file && file.path).map((file) => {
          const project = file.project || languageForPath(file.path) || "python";
          if (file.kind === "asset" && file.base64) {
            const binary = atob(file.base64);
            const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
            return { ...file, project, bytes: bytes.buffer };
          }
          return { ...file, project };
        });
      }
    } catch { /* Use the saved draft or starter files. */ }
    return loadLegacyFiles().map((file) => ({ ...file, project: file.project || languageForPath(file.path) || "python" }));
  }

  async function initializeWorkspace() {
    projectDB = await openProjectDatabase();
    const files = await readProjectFiles();
    projectMaps = { python: new Map(), java: new Map() };
    for (const file of files) {
      const project = file.project === "java" ? "java" : languageForPath(file.path) || "python";
      if (project === "java" && isPythonFile(file.path)) continue;
      if (project === "python" && isJavaFile(file.path)) continue;
      projectMaps[project].set(file.path, { ...file, path: file.path, project });
    }
    if (![...projectMaps.python.keys()].some(isPythonFile)) {
      projectMaps.python.set("main.py", { path: "main.py", project: "python", kind: "text", text: PYTHON_STARTER });
    }
    if (![...projectMaps.java.keys()].some(isJavaFile)) {
      projectMaps.java.set("Main.java", { path: "Main.java", project: "java", kind: "text", text: JAVA_STARTER });
    }
    const oldActivePath = localStorage.getItem("code-bench-active-file-v1") || "main.py";
    const savedLanguage = localStorage.getItem(activeProjectStorageKey) || languageForPath(oldActivePath) || "python";
    activeLanguage = savedLanguage === "java" ? "java" : "python";
    activePaths.python = localStorage.getItem(activePathStorageKeys.python) || (activeLanguage === "python" ? oldActivePath : "main.py");
    activePaths.java = localStorage.getItem(activePathStorageKeys.java) || (activeLanguage === "java" ? oldActivePath : "Main.java");
    projectFiles = projectMaps[activeLanguage];
    activeCodePath = findMainFile(activeLanguage);
    activePath = projectFiles.has(activePaths[activeLanguage]) ? activePaths[activeLanguage] : activeCodePath;
    for (const filesByLanguage of Object.values(projectMaps)) {
      for (const file of filesByLanguage.values()) void persistProjectFile(file);
    }
    updateLanguageUI();
    loadActiveFile();
    renderFileList();
  }

  function persistProjectFile(file) {
    const project = file.project === "java" ? "java" : "python";
    if (projectDB) {
      return new Promise((resolve) => {
        try {
          const transaction = projectDB.transaction(projectStoreName, "readwrite");
          const record = { ...file, project, filePath: file.path, path: `${project}\u0000${file.path}` };
          transaction.objectStore(projectStoreName).put(record);
          transaction.oncomplete = () => resolve(true);
          transaction.onerror = () => resolve(false);
          transaction.onabort = () => resolve(false);
        } catch { resolve(false); }
      });
    }
    try {
      const allFiles = Object.entries(projectMaps).flatMap(([language, files]) => [...files.values()].map((entry) => {
        if (entry.kind !== "asset") return entry;
        const bytes = entry.bytes instanceof ArrayBuffer ? new Uint8Array(entry.bytes) : new Uint8Array(entry.bytes || []);
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
        }
        return { ...entry, project: language, bytes: undefined, base64: btoa(binary) };
      }));
      localStorage.setItem(fallbackStorageKey, JSON.stringify(allFiles));
      return Promise.resolve(true);
    } catch {
      return Promise.resolve(false);
    }
  }

  function removePersistedProjectFile(file) {
    const project = file.project === "java" ? "java" : "python";
    if (projectDB) {
      return new Promise((resolve) => {
        try {
          const transaction = projectDB.transaction(projectStoreName, "readwrite");
          transaction.objectStore(projectStoreName).delete(`${project}\u0000${file.path}`);
          transaction.oncomplete = () => resolve(true);
          transaction.onerror = () => resolve(false);
          transaction.onabort = () => resolve(false);
        } catch { resolve(false); }
      });
    }
    const remaining = Object.values(projectMaps).flatMap((files) => [...files.values()])[0];
    return remaining ? persistProjectFile(remaining) : Promise.resolve(false);
  }

  function scheduleFileSave(file) {
    clearTimeout(fileSaveTimer);
    const snapshot = { ...file };
    fileSaveTimer = setTimeout(() => { void persistProjectFile(snapshot); }, 250);
  }

  function saveActiveFile() {
    const file = projectFiles.get(activePath);
    if (!file || file.kind !== "text") return;
    file.text = elements.editor.value;
    scheduleFileSave(file);
  }

  function normalizeProjectPath(path) {
    const parts = String(path || "").replace(/\\/g, "/").split("/").filter((part) => part && part !== "." && part !== "..");
    return parts.join("/");
  }

  function fileExtension(path) {
    const name = path.split("/").pop() || "";
    const dot = name.lastIndexOf(".");
    return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  }

  function isPythonFile(path) { return ["py", "pyw"].includes(fileExtension(path)); }
  function isJavaFile(path) { return fileExtension(path) === "java"; }
  function isSourceFile(path) { return isPythonFile(path) || isJavaFile(path); }
  function languageForPath(path) { return isPythonFile(path) ? "python" : isJavaFile(path) ? "java" : null; }

  function findMainFile(language) {
    const paths = [...projectMaps[language].keys()].filter((path) => languageForPath(path) === language).sort();
    const preferred = language === "python" ? "main.py" : "Main.java";
    return paths.find((path) => path.split("/").pop() === preferred) || paths[0] || (language === "python" ? "main.py" : "Main.java");
  }

  function loadActiveFile() {
    const file = projectFiles.get(activePath);
    if (!file) return;
    elements.fileName.textContent = activePath;
    const isAsset = file.kind === "asset";
    elements.editorFrame.hidden = isAsset;
    elements.assetPreview.hidden = !isAsset;
    elements.editorStatusbar.hidden = isAsset;
    if (activeImageUrl) URL.revokeObjectURL(activeImageUrl);
    activeImageUrl = null;
    elements.assetImage.hidden = true;
    elements.assetInfo.textContent = "";
    if (isAsset) {
      const bytes = file.bytes instanceof ArrayBuffer ? file.bytes : file.bytes?.buffer;
      const size = bytes?.byteLength || 0;
      elements.assetInfo.textContent = `${activePath} · ${formatSize(size)}`;
      if (file.mime?.startsWith("image/") && bytes) {
        activeImageUrl = URL.createObjectURL(new Blob([bytes], { type: file.mime }));
        elements.assetImage.src = activeImageUrl;
        elements.assetImage.alt = activePath;
        elements.assetImage.hidden = false;
      }
    } else {
      elements.editor.value = file.text || "";
      updateLineNumbers();
      updateCursorPosition();
    }
    const canRun = isSourceFile(activePath);
    elements.runButton.disabled = !canRun;
    elements.resetButton.disabled = !canRun;
    elements.packageToggle.disabled = !canRun || activeLanguage !== "python";
    activePaths[activeLanguage] = activePath;
    localStorage.setItem(activePathStorageKeys[activeLanguage], activePath);
    localStorage.setItem(activeProjectStorageKey, activeLanguage);
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function renderFileList() {
    elements.fileList.replaceChildren();
    for (const file of [...projectFiles.values()].sort((a, b) => a.path.localeCompare(b.path))) {
      const row = document.createElement("div");
      row.className = `file-row${file.path === activePath ? " is-active" : ""}`;
      row.setAttribute("role", "listitem");
      row.title = file.path;
      const depth = Math.max(0, file.path.split("/").length - 1);
      row.style.paddingLeft = `${6 + depth * 12}px`;
      const openButton = document.createElement("button");
      openButton.type = "button";
      openButton.className = "file-open";
      openButton.setAttribute("aria-label", `Open ${file.path}`);
      const icon = document.createElement("span");
      icon.className = "file-row-icon";
      icon.textContent = file.kind === "asset" ? "▧" : isSourceFile(file.path) ? "›" : "·";
      const name = document.createElement("span");
      name.className = "file-row-name";
      name.textContent = file.path.split("/").pop();
      openButton.append(icon, name);
      openButton.addEventListener("click", () => selectFile(file.path));
      const renameButton = document.createElement("button");
      renameButton.type = "button";
      renameButton.className = "file-rename";
      renameButton.textContent = "✎";
      renameButton.title = `Rename ${file.path}`;
      renameButton.setAttribute("aria-label", `Rename ${file.path}`);
      renameButton.addEventListener("click", () => requestRenameProjectFile(file.path));
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "file-delete";
      deleteButton.textContent = "×";
      deleteButton.title = `Delete ${file.path}`;
      deleteButton.setAttribute("aria-label", `Delete ${file.path}`);
      deleteButton.addEventListener("click", () => requestDeleteProjectFile(file.path));
      row.append(openButton, renameButton, deleteButton);
      elements.fileList.append(row);
    }
  }

  function requestRenameProjectFile(path) {
    if (activeJob) return;
    const file = projectFiles.get(path);
    if (!file) return;
    pendingRenamePath = path;
    elements.renameDialogMessage.classList.remove("is-error");
    elements.renameDialogMessage.textContent = `Rename “${path}”. The file will stay in the same folder.`;
    elements.renameFileInput.value = path.split("/").pop();
    elements.renameDialog.showModal();
    elements.renameFileInput.focus();
    elements.renameFileInput.select();
  }

  function confirmRenameProjectFile() {
    if (activeJob) return;
    const oldPath = pendingRenamePath;
    const file = projectFiles.get(oldPath);
    if (!oldPath || !file) {
      elements.renameDialog.close();
      return;
    }
    const name = elements.renameFileInput.value.trim();
    if (!name || name === "." || name === ".." || name.includes("/") || name.includes("\\") || /[\u0000-\u001f\u007f]/.test(name)) {
      elements.renameDialogMessage.textContent = "Enter a file name without a folder path.";
      elements.renameDialogMessage.classList.add("is-error");
      elements.renameFileInput.focus();
      return;
    }
    const folder = oldPath.includes("/") ? oldPath.slice(0, oldPath.lastIndexOf("/") + 1) : "";
    const newPath = normalizeProjectPath(`${folder}${name}`);
    if (!newPath || newPath === oldPath) {
      elements.renameDialog.close();
      return;
    }
    if (projectFiles.has(newPath)) {
      elements.renameDialogMessage.textContent = "A file with that name already exists.";
      elements.renameDialogMessage.classList.add("is-error");
      elements.renameFileInput.focus();
      elements.renameFileInput.select();
      return;
    }
    const oldLanguage = languageForPath(oldPath);
    const newLanguage = languageForPath(newPath);
    if (oldLanguage !== newLanguage || (file.kind === "asset" && newLanguage)) {
      elements.renameDialogMessage.textContent = oldLanguage ? "Keep this file’s Python or Java extension." : "Keep this file as a non-code file.";
      elements.renameDialogMessage.classList.add("is-error");
      elements.renameFileInput.focus();
      elements.renameFileInput.select();
      return;
    }

    const wasActive = activePath === oldPath;
    if (wasActive) {
      clearTimeout(fileSaveTimer);
      fileSaveTimer = null;
      if (file.kind === "text") file.text = elements.editor.value;
    }
    const renamedFile = { ...file, path: newPath };
    projectFiles.delete(oldPath);
    projectFiles.set(newPath, renamedFile);
    if (activePaths[activeLanguage] === oldPath) activePaths[activeLanguage] = newPath;
    if (activeCodePath === oldPath) activeCodePath = newPath;
    else if (!projectFiles.has(activeCodePath) || !isSourceFile(activeCodePath)) activeCodePath = findMainFile(activeLanguage);
    localStorage.setItem(activePathStorageKeys[activeLanguage], activePaths[activeLanguage]);
    if (wasActive) {
      activePath = newPath;
      loadActiveFile();
    }
    renderFileList();
    elements.renameDialog.close();
    void (async () => {
      await removePersistedProjectFile(file);
      await persistProjectFile(renamedFile);
    })();
    showToast(`Renamed to ${newPath}.`);
    if (wasActive && isSourceFile(newPath)) elements.editor.focus();
    else {
      const renamedRow = [...elements.fileList.querySelectorAll(".file-row")].find((row) => row.title === newPath);
      renamedRow?.querySelector(".file-open")?.focus();
    }
  }

  function requestDeleteProjectFile(path) {
    if (activeJob) return;
    const file = projectFiles.get(path);
    if (!file) return;
    if (isSourceFile(path) && [...projectFiles.values()].filter((item) => isSourceFile(item.path)).length <= 1) {
      showToast("Keep at least one code file in this project.", true);
      return;
    }
    pendingDeletePath = path;
    elements.deleteDialogMessage.textContent = `Delete “${path}”? This can’t be undone.`;
    elements.deleteDialog.showModal();
  }

  function confirmDeleteProjectFile() {
    const path = pendingDeletePath;
    elements.deleteDialog.close();
    if (path) deleteProjectFile(path);
  }

  function deleteProjectFile(path) {
    if (activeJob) return;
    const file = projectFiles.get(path);
    if (!file) return;
    if (isSourceFile(path) && [...projectFiles.values()].filter((item) => isSourceFile(item.path)).length <= 1) {
      showToast("Keep at least one code file in this project.", true);
      return;
    }
    if (activePath === path) {
      clearTimeout(fileSaveTimer);
      fileSaveTimer = null;
    }
    projectFiles.delete(path);
    void removePersistedProjectFile(file);
    if (activePaths[activeLanguage] === path) {
      activePaths[activeLanguage] = findMainFile(activeLanguage);
    }
    if (activePath === path) {
      const nextFile = projectFiles.get(activePaths[activeLanguage])
        || [...projectFiles.values()].find((item) => isSourceFile(item.path))
        || projectFiles.values().next().value;
      activePath = nextFile.path;
      activePaths[activeLanguage] = activePath;
      activeCodePath = findMainFile(activeLanguage);
      loadActiveFile();
    }
    renderFileList();
    showToast(`Deleted ${path}.`);
  }

  function selectFile(path, saveCurrent = true) {
    const file = projectFiles.get(path);
    if (!file || activeJob) return;
    if (saveCurrent) saveActiveFile();
    activePath = path;
    const language = languageForPath(path);
    if (language) {
      activeCodePath = path;
      if (language !== activeLanguage) {
        activeLanguage = language;
        projectFiles = projectMaps[language];
        activePaths[language] = path;
        localStorage.setItem(activeProjectStorageKey, language);
        updateLanguageUI();
      }
    }
    loadActiveFile();
    renderFileList();
  }

  function updateLineNumbers() {
    const count = Math.max(1, elements.editor.value.split("\n").length);
    elements.lineNumbers.textContent = Array.from({ length: count }, (_, index) => index + 1).join("\n");
    elements.lineNumbers.scrollTop = elements.editor.scrollTop;
    try {
      updateSyntaxHighlight();
    } catch {
      elements.editorHighlightCode.textContent = elements.editor.value;
      syncEditorScroll();
    }
  }

  function syncEditorScroll() {
    elements.editorHighlightCode.style.transform = `translate(${-elements.editor.scrollLeft}px, ${-elements.editor.scrollTop}px)`;
  }

  function updateSyntaxHighlight() {
    const codeElement = elements.editorHighlightCode;
    if (!codeElement) return;
    const source = elements.editor.value;
    const keywords = activeLanguage === "python" ? pythonHighlightKeywords : javaHighlightKeywords;
    const constants = activeLanguage === "python" ? pythonHighlightConstants : javaHighlightConstants;
    const tokens = /(?:\"\"\"[\s\S]*?\"\"\"|'''[\s\S]*?'''|\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|#[^\n]*|\/\/[^\n]*|\/\*[\s\S]*?\*\/|\b(?:0[xX][\da-fA-F]+|\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)\b|[A-Za-z_$][\w$]*|\s+|.)/g;
    let previousWord = "";
    codeElement.replaceChildren();
    let match;
    while ((match = tokens.exec(source))) {
      const token = match[0];
      const start = match.index + token.length;
      const nextCharacterMatch = source.slice(start).match(/^\s*([^\n])/);
      const nextCharacter = nextCharacterMatch ? nextCharacterMatch[1] : "";
      let tokenClass = "";
      if (/^\s+$/.test(token)) {
        codeElement.append(document.createTextNode(token));
        continue;
      }
      if (token.startsWith("#") || token.startsWith("//") || token.startsWith("/*")) tokenClass = "token-comment";
      else if (/^(?:\"|'|`)/.test(token)) tokenClass = "token-string";
      else if (/^\d/.test(token)) tokenClass = "token-number";
      else if (/^[A-Za-z_$][\w$]*$/.test(token)) {
        if (keywords.has(token)) tokenClass = "token-keyword";
        else if (constants.has(token)) tokenClass = "token-constant";
        else if (previousWord === "def") tokenClass = "token-definition";
        else if (previousWord === "class" || (activeLanguage === "java" && /^[A-Z]/.test(token))) tokenClass = "token-type";
        else if (token === "self" || token === "this") tokenClass = "token-self";
        else if (nextCharacter === "(" || (activeLanguage === "python" && pythonBuiltins.has(token))) tokenClass = "token-function";
      } else if (/^[=+\-*%<>!&|^~:]+$/.test(token)) tokenClass = "token-operator";
      if (tokenClass) {
        const span = document.createElement("span");
        span.className = tokenClass;
        span.textContent = token;
        codeElement.append(span);
      } else {
        codeElement.append(document.createTextNode(token));
      }
      if (/^[A-Za-z_$][\w$]*$/.test(token)) previousWord = token;
      else previousWord = "";
    }
    syncEditorScroll();
  }

  function updateCursorPosition() {
    const beforeCursor = elements.editor.value.slice(0, elements.editor.selectionStart);
    const lines = beforeCursor.split("\n");
    elements.cursorPosition.textContent = `Ln ${lines.length}, Col ${lines.at(-1).length + 1}`;
  }

  function statementHeader(line, language = activeLanguage) {
    if (language === "java") return /\{\s*$/.test(line.replace(/\/\/.*$/, "").trim());
    const code = line.replace(/\s+#.*$/, "").trim();
    return /^(?:(?:async\s+)?def|class|if|elif|else|for|while|try|except|finally|with|match|case)\b.*:\s*$/.test(code);
  }

  function pairFor(character) {
    return ({ "(": ")", "[": "]", "{": "}", "'": "'", '"': '"', "`": "`" })[character];
  }

  function findMatchingOpen(text, closing) {
    const opening = ({ ")": "(", "]": "[", "}": "{" })[closing];
    if (!opening) return -1;
    let depth = 0;
    for (let index = text.length - 1; index >= 0; index -= 1) {
      if (text[index] === closing) depth += 1;
      else if (text[index] === opening) {
        depth -= 1;
        if (depth === 0) return index;
      }
    }
    return -1;
  }

  function replaceEditorText(value, selectionStart, selectionEnd = selectionStart) {
    elements.editor.value = value;
    elements.editor.setSelectionRange(selectionStart, selectionEnd);
    elements.editor.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function changeSelectedLines(transform) {
    const editor = elements.editor;
    const text = editor.value;
    const oldStart = editor.selectionStart;
    const oldEnd = editor.selectionEnd;
    const selectedEnd = oldEnd > oldStart && text[oldEnd - 1] === "\n" ? oldEnd - 1 : oldEnd;
    const blockStart = text.lastIndexOf("\n", oldStart - 1) + 1;
    const blockEndCandidate = text.indexOf("\n", selectedEnd);
    const blockEnd = blockEndCandidate < 0 ? text.length : blockEndCandidate;
    const originalLines = text.slice(blockStart, blockEnd).split("\n");
    const changes = [];
    const newLines = originalLines.map((line) => {
      const next = transform(line);
      changes.push(next.length - line.length);
      return next;
    });
    const changedText = text.slice(0, blockStart) + newLines.join("\n") + text.slice(blockEnd);
    const mapPosition = (position) => {
      if (position < blockStart) return position;
      if (position >= blockEnd) return position + changes.reduce((sum, change) => sum + change, 0);
      const lineIndex = text.slice(blockStart, position).split("\n").length - 1;
      const precedingChanges = changes.slice(0, lineIndex).reduce((sum, change) => sum + change, 0);
      const lineStart = text.lastIndexOf("\n", position - 1) + 1;
      const mapped = position + precedingChanges + changes[lineIndex];
      return Math.max(lineStart + precedingChanges, mapped);
    };
    replaceEditorText(changedText, mapPosition(oldStart), mapPosition(oldEnd));
  }

  function indentSelection(backward = false) {
    const editor = elements.editor;
    if (editor.selectionStart === editor.selectionEnd && !backward) {
      const start = editor.selectionStart;
      replaceEditorText(editor.value.slice(0, start) + "    " + editor.value.slice(start), start + 4);
      return;
    }
    changeSelectedLines((line) => {
      if (!backward) return `    ${line}`;
      return line.replace(/^(?: {1,4}|\t)/, "");
    });
  }

  function matchingBlockIndent(lines, currentIndex, kind, fallback) {
    const patterns = {
      case: /^match\b.*:\s*(?:#.*)?$/,
      exception: /^try\b.*:\s*(?:#.*)?$/,
      alternate: /^(?:if|for|while|try)\b.*:\s*(?:#.*)?$/,
    };
    for (let index = currentIndex - 1; index >= 0; index -= 1) {
      const candidate = lines[index];
      const indent = candidate.match(/^\s*/)[0];
      if (indent.length >= fallback.length || !patterns[kind].test(candidate.trim())) continue;
      return kind === "case" ? `${indent}    ` : indent;
    }
    return fallback.slice(0, Math.max(0, fallback.length - 4));
  }

  function dedentAlternateHeader(event) {
    if (activeLanguage !== "python" || event.inputType !== "insertText" || event.data !== ":") return;
    const editor = elements.editor;
    const caret = editor.selectionStart;
    const lineStart = editor.value.lastIndexOf("\n", caret - 1) + 1;
    const line = editor.value.slice(lineStart, caret);
    const match = line.match(/^(\s*)(elif|else|except|finally|case)\b.*:\s*(?:#.*)?$/);
    if (!match) return;
    const kind = match[2] === "case" ? "case" : ["except", "finally"].includes(match[2]) ? "exception" : "alternate";
    const lines = editor.value.slice(0, lineStart).split("\n");
    const targetIndent = matchingBlockIndent(lines, lines.length, kind, match[1]);
    if (targetIndent.length >= match[1].length) return;
    editor.setRangeText(targetIndent, lineStart, lineStart + match[1].length, "preserve");
    editor.setSelectionRange(caret + targetIndent.length - match[1].length, caret + targetIndent.length - match[1].length);
  }

  function handleEnter() {
    const editor = elements.editor;
    const text = editor.value;
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const lineEndCandidate = text.indexOf("\n", start);
    const lineEnd = lineEndCandidate < 0 ? text.length : lineEndCandidate;
    const before = text.slice(lineStart, start);
    const baseIndent = before.match(/^\s*/)[0];
    const beforeCode = before.slice(baseIndent.length);
    const opening = before.at(-1);
    const closing = pairFor(opening);
    const emptyPair = start === end && closing && text[start] === closing && "([{".includes(opening);

    if (emptyPair) {
      const innerIndent = `${baseIndent}    `;
      const insertion = `\n${innerIndent}\n${baseIndent}`;
      const next = text.slice(0, start) + insertion + text.slice(end);
      replaceEditorText(next, start + 1 + innerIndent.length);
      return;
    }

    let nextIndent = baseIndent;
    if (activeLanguage === "python" && statementHeader(before)) nextIndent += "    ";
    if (activeLanguage === "java" && statementHeader(before, "java")) nextIndent += "    ";
    if (/[(\[{]\s*$/.test(before) && !statementHeader(before)) nextIndent += "    ";
    if (beforeCode.endsWith("\\")) nextIndent += "    ";
    const insertion = `\n${nextIndent}`;
    const next = text.slice(0, start) + insertion + text.slice(end);
    replaceEditorText(next, start + insertion.length);
  }

  function toggleComments() {
    const prefix = activeLanguage === "python" ? "#" : "//";
    changeSelectedLines((line) => {
      const indent = line.match(/^\s*/)[0];
      const content = line.slice(indent.length);
      if (!content) return line;
      const commented = content.startsWith(prefix);
      return commented ? `${indent}${content.slice(prefix.length).replace(/^ /, "")}` : `${indent}${prefix} ${content}`;
    });
  }

  function moveOrDuplicateLine(direction, duplicate = false) {
    const editor = elements.editor;
    const text = editor.value;
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const lineEnd = text.indexOf("\n", Math.max(start, end));
    const actualEnd = lineEnd < 0 ? text.length : lineEnd;
    const line = text.slice(lineStart, actualEnd);
    if (duplicate) {
      if (direction < 0) {
        const insertion = `${line}\n`;
        const nextStart = lineStart + start - lineStart;
        replaceEditorText(text.slice(0, lineStart) + insertion + text.slice(lineStart), nextStart, nextStart + end - start);
      } else {
        const insertion = `\n${line}`;
        replaceEditorText(text.slice(0, actualEnd) + insertion + text.slice(actualEnd), start + insertion.length, end + insertion.length);
      }
      return;
    }
    const previousStart = text.lastIndexOf("\n", lineStart - 2) + 1;
    if ((direction < 0 && lineStart === 0) || (direction > 0 && lineEnd < 0)) return;
    const nextStart = lineEnd + 1;
    const nextEndCandidate = text.indexOf("\n", nextStart);
    const nextEnd = nextEndCandidate < 0 ? text.length : nextEndCandidate;
    let changed;
    if (direction < 0) {
      const previousLine = text.slice(previousStart, lineStart - 1);
      changed = text.slice(0, previousStart) + line + "\n" + previousLine + text.slice(actualEnd);
      replaceEditorText(changed, previousStart + start - lineStart, previousStart + end - lineStart);
    } else {
      const nextLine = text.slice(nextStart, nextEnd);
      changed = text.slice(0, lineStart) + nextLine + "\n" + line + text.slice(nextEnd);
      const delta = nextLine.length + 1;
      replaceEditorText(changed, start + delta, end + delta);
    }
  }

  function quoteCanPair(quote, textBefore) {
    const lineStart = textBefore.lastIndexOf("\n") + 1;
    const line = textBefore.slice(lineStart);
    const commentStart = activeLanguage === "python" ? line.indexOf("#") : line.indexOf("//");
    if (commentStart >= 0) return false;
    let quoteCount = 0;
    for (let index = 0; index < line.length; index += 1) {
      if (line[index] === quote && line[index - 1] !== "\\") quoteCount += 1;
    }
    if (quoteCount % 2) return false;
    const previous = textBefore.at(-1) || "";
    if (/[A-Za-z0-9_]$/.test(textBefore) && !/[fFrRbBuU]$/.test(textBefore)) return false;
    return Boolean(quote);
  }

  function insertClosingCharacter(character) {
    const editor = elements.editor;
    const text = editor.value;
    const caret = editor.selectionStart;
    const lineStart = text.lastIndexOf("\n", caret - 1) + 1;
    const linePrefix = text.slice(lineStart, caret);
    if (linePrefix.trim()) return false;
    const openingIndex = findMatchingOpen(text.slice(0, lineStart), character);
    if (openingIndex < 0) return false;
    const openingLineStart = text.lastIndexOf("\n", openingIndex - 1) + 1;
    const openingIndent = text.slice(openingLineStart, openingIndex).match(/^\s*/)[0];
    const replacement = `${openingIndent}${character}`;
    replaceEditorText(text.slice(0, lineStart) + replacement + text.slice(caret), lineStart + replacement.length);
    return true;
  }

  function updateLanguageUI() {
    const isPython = activeLanguage === "python";
    elements.projectFilesHeading.textContent = isPython ? "Python files" : "Java files";
    elements.pythonTab.classList.toggle("is-active", isPython);
    elements.pythonTab.setAttribute("aria-selected", String(isPython));
    elements.javaTab.classList.toggle("is-active", !isPython);
    elements.javaTab.setAttribute("aria-selected", String(!isPython));
    elements.editor.setAttribute("aria-label", `${isPython ? "Python" : "Java"} code editor`);
    elements.runtimeName.textContent = isPython ? "Python" : "Java";
    elements.packageToggle.hidden = !isPython;
    if (!isPython) closePackagePanel();
    if (isPython) {
      setIdleStatus(pythonWorker ? "Python ready" : "Ready when you are");
    } else {
      setIdleStatus(javaWorker ? "Java ready" : "Ready when you are");
    }
    updateCanvasNote();
  }

  function setIdleStatus(message, hasError = false) {
    elements.runtimeStatus.textContent = message;
    elements.runtimeDot.className = `status-dot${hasError ? " is-error" : ""}`;
    elements.outputStatus.textContent = hasError ? "Needs attention" : "Idle";
    elements.outputDot.className = `status-dot${hasError ? " is-error" : ""}`;
    elements.runtimeName.textContent = activeLanguage === "python" ? "Python" : "Java";
  }

  function setBusy(message) {
    elements.runButton.hidden = true;
    elements.stopButton.hidden = false;
    elements.pythonTab.disabled = true;
    elements.javaTab.disabled = true;
    elements.resetButton.disabled = true;
    elements.exampleSelect.disabled = true;
    elements.runtimeStatus.textContent = message;
    elements.runtimeDot.className = "status-dot is-working";
    elements.outputStatus.textContent = "Working";
    elements.outputDot.className = "status-dot is-working";
  }

  function finishBusy(message = "Ready", hasError = false) {
    elements.runButton.hidden = false;
    elements.stopButton.hidden = true;
    elements.pythonTab.disabled = false;
    elements.javaTab.disabled = false;
    elements.resetButton.disabled = false;
    elements.exampleSelect.disabled = false;
    elements.runtimeStatus.textContent = message;
    elements.runtimeDot.className = `status-dot${hasError ? " is-error" : ""}`;
    elements.outputStatus.textContent = hasError ? "Finished with errors" : "Finished";
    elements.outputDot.className = `status-dot${hasError ? " is-error" : ""}`;
  }

  function switchLanguage(language, code) {
    if (activeJob) return;
    saveActiveFile();
    if (language !== activeLanguage) {
      clearConsole();
      clearCanvas();
    }
    activePaths[activeLanguage] = activePath;
    localStorage.setItem(activePathStorageKeys[activeLanguage], activePath);
    activeLanguage = language;
    projectFiles = projectMaps[language];
    localStorage.setItem(activeProjectStorageKey, language);
    activeCodePath = findMainFile(language);
    if (!projectFiles.has(activeCodePath)) {
      projectFiles.set(activeCodePath, { path: activeCodePath, project: language, kind: "text", text: code ?? (language === "python" ? PYTHON_STARTER : JAVA_STARTER) });
      void persistProjectFile(projectFiles.get(activeCodePath));
    }
    if (code !== undefined) {
      projectFiles.get(activeCodePath).text = code;
      void persistProjectFile(projectFiles.get(activeCodePath));
    }
    activePath = code === undefined && projectFiles.has(activePaths[language]) ? activePaths[language] : activeCodePath;
    activePaths[language] = activePath;
    updateLanguageUI();
    loadActiveFile();
    renderFileList();
    selectOutput(language === "python" ? "drawing" : "console");
    elements.editor.focus();
  }

  function selectOutput(view) {
    document.querySelectorAll(".output-tab").forEach((tab) => {
      const active = tab.dataset.output === view;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    elements.drawingView.hidden = view !== "drawing";
    elements.consoleView.hidden = view !== "console";
    if (view === "drawing") queueCanvasRender();
  }

  function updateCanvasNote() {
    elements.canvasNote.textContent = activeLanguage === "java"
      ? "Java prints to the Console tab."
      : "Run the code to see turtle drawings.";
    elements.canvasNote.hidden = canvasScene.length > 0;
  }

  function clearConsole() {
    elements.consoleOutput.replaceChildren();
    const placeholder = document.createElement("span");
    placeholder.className = "console-placeholder";
    placeholder.textContent = "Output will appear here.";
    elements.consoleOutput.append(placeholder);
    elements.outputCount.textContent = "0";
  }

  function appendConsole(text, kind = "normal") {
    const placeholder = elements.consoleOutput.querySelector(".console-placeholder");
    if (placeholder) placeholder.remove();
    const line = document.createElement("span");
    if (kind === "error") line.className = "console-error";
    if (kind === "info") line.className = "console-info";
    line.textContent = text;
    elements.consoleOutput.append(line);
    const allText = elements.consoleOutput.textContent;
    const lineCount = allText ? Math.max(1, allText.trimEnd().split("\n").length) : 0;
    elements.outputCount.textContent = String(lineCount);
    elements.consoleOutput.scrollTop = elements.consoleOutput.scrollHeight;
  }

  function clearCanvas() {
    canvasScene = [];
    canvasQueue = [];
    canvasQueueIndex = 0;
    canvasBackground = "#ffffff";
    cursor = null;
    updateCanvasNote();
    queueCanvasRender();
  }

  function addCanvasCommand(command) {
    if (!command || !command.op) return;
    canvasQueue.push(command);
    if (!["clear", "bg", "cursor"].includes(command.op)) elements.canvasNote.hidden = true;
    const maximumQueuedCommands = 24000;
    while (canvasQueue.length - canvasQueueIndex > maximumQueuedCommands) {
      applyCanvasCommand(canvasQueue[canvasQueueIndex++]);
    }
    compactCanvasQueue();
    queueCanvasRender();
  }

  function applyCanvasCommand(command) {
    if (command.op === "clear") {
      canvasScene = [];
      canvasBackground = "#ffffff";
      cursor = null;
    } else if (command.op === "bg") {
      canvasBackground = command.color || "#ffffff";
    } else if (command.op === "cursor") {
      cursor = command.visible === false ? null : command;
    } else {
      canvasScene.push(command);
      if (canvasScene.length > 12000) canvasScene.shift();
    }
    updateCanvasNote();
  }

  function compactCanvasQueue() {
    if (canvasQueueIndex >= canvasQueue.length) {
      canvasQueue = [];
      canvasQueueIndex = 0;
    } else if (canvasQueueIndex > 1000 && canvasQueueIndex * 2 >= canvasQueue.length) {
      canvasQueue = canvasQueue.slice(canvasQueueIndex);
      canvasQueueIndex = 0;
    }
  }

  function hasPendingCanvasCommands() {
    return canvasQueueIndex < canvasQueue.length;
  }

  function queueCanvasRender() {
    if (canvasFrameQueued) return;
    canvasFrameQueued = true;
    requestAnimationFrame(renderCanvas);
  }

  function renderCanvas() {
    canvasFrameQueued = false;
    const canvas = elements.canvas;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const commandBudget = reducedMotion ? Number.POSITIVE_INFINITY : 8;
    let handledCommands = 0;
    while (hasPendingCanvasCommands() && handledCommands < commandBudget) {
      applyCanvasCommand(canvasQueue[canvasQueueIndex++]);
      handledCommands += 1;
    }
    compactCanvasQueue();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * ratio);
    const height = Math.round(rect.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, rect.width, rect.height);
    context.fillStyle = canvasBackground;
    context.fillRect(0, 0, rect.width, rect.height);
    const scale = Math.min(rect.width / 560, rect.height / 320);
    context.setTransform(ratio * scale, 0, 0, -ratio * scale, (rect.width * ratio) / 2, (rect.height * ratio) / 2);
    for (const command of canvasScene) drawCommand(context, command);
    if (cursor) drawCursor(context, cursor);
    if (hasPendingCanvasCommands()) {
      queueCanvasRender();
    } else if (elements.outputStatus.textContent === "Drawing…") {
      elements.outputStatus.textContent = "Finished";
      elements.outputDot.className = "status-dot";
    }
  }

  function drawCommand(context, command) {
    context.save();
    if (command.op === "line") {
      context.strokeStyle = command.color || "#405d4a";
      context.lineWidth = Math.max(.4, Number(command.width) || 1);
      context.lineCap = "round";
      context.lineJoin = "round";
      context.beginPath();
      context.moveTo(Number(command.x1) || 0, Number(command.y1) || 0);
      context.lineTo(Number(command.x2) || 0, Number(command.y2) || 0);
      context.stroke();
    } else if (command.op === "circle") {
      context.strokeStyle = command.color || "#405d4a";
      context.lineWidth = Number(command.width) || 1;
      context.beginPath();
      context.arc(Number(command.x) || 0, Number(command.y) || 0, Math.abs(Number(command.radius) || 1), 0, Math.PI * 2);
      context.stroke();
    } else if (command.op === "dot") {
      context.fillStyle = command.color || "#405d4a";
      context.beginPath();
      context.arc(Number(command.x) || 0, Number(command.y) || 0, Math.max(1, (Number(command.size) || 4) / 2), 0, Math.PI * 2);
      context.fill();
    } else if (command.op === "polygon" && Array.isArray(command.points) && command.points.length > 2) {
      context.fillStyle = command.color || "#405d4a";
      context.beginPath();
      context.moveTo(Number(command.points[0][0]) || 0, Number(command.points[0][1]) || 0);
      for (let index = 1; index < command.points.length; index += 1) {
        context.lineTo(Number(command.points[index][0]) || 0, Number(command.points[index][1]) || 0);
      }
      context.closePath();
      context.fill();
    } else if (command.op === "text") {
      context.scale(1, -1);
      context.fillStyle = command.color || "#405d4a";
      context.font = `${Math.max(8, Number(command.size) || 12)}px sans-serif`;
      context.textAlign = ["left", "center", "right"].includes(command.align) ? command.align : "left";
      context.textBaseline = "bottom";
      context.fillText(String(command.text ?? ""), Number(command.x) || 0, -(Number(command.y) || 0));
    }
    context.restore();
  }

  function drawCursor(context, item) {
    const angle = (Number(item.heading) || 0) * Math.PI / 180;
    const x = Number(item.x) || 0;
    const y = Number(item.y) || 0;
    const forward = 9;
    const back = 6;
    const wing = 5;
    const tipX = x + Math.cos(angle) * forward;
    const tipY = y + Math.sin(angle) * forward;
    const baseX = x - Math.cos(angle) * back;
    const baseY = y - Math.sin(angle) * back;
    context.save();
    context.fillStyle = item.color || "#405d4a";
    context.beginPath();
    context.moveTo(tipX, tipY);
    context.lineTo(baseX - Math.sin(angle) * wing, baseY + Math.cos(angle) * wing);
    context.lineTo(baseX + Math.sin(angle) * wing, baseY - Math.cos(angle) * wing);
    context.closePath();
    context.fill();
    context.restore();
  }

  function ensurePythonWorker() {
    if (pythonWorker) return pythonWorker;
    pythonWorker = new Worker("./python-worker.js?v=7", { type: "module" });
    pythonWorker.onmessage = (event) => handleWorkerMessage("python", event.data);
    pythonWorker.onerror = (event) => handleWorkerCrash("python", event.message || "The Python worker stopped unexpectedly.");
    return pythonWorker;
  }

  function ensureJavaWorker() {
    if (javaWorker) return javaWorker;
    javaWorker = new Worker("./java-worker.js?v=7");
    javaWorker.onmessage = (event) => handleWorkerMessage("java", event.data);
    javaWorker.onerror = (event) => handleWorkerCrash("java", event.message || "The Java worker stopped unexpectedly.");
    return javaWorker;
  }

  function handleWorkerMessage(language, data) {
    if (!data) return;
    if (typeof data === "string") {
      try {
        const decoded = JSON.parse(data);
        if (decoded.type === "turtle-event") data = { type: "turtle", command: decoded.event };
        else return;
      } catch { return; }
    }
    if (data.type === "ready") {
      if (language === "python" && pythonWorker) {
        pythonWorker.readyVersion = data.version;
        pythonWorker.postMessage({ type: "list-packages" });
      }
      return;
    }
    if (data.type === "packages") {
      if (language === "python") renderPackages(data.packages);
      return;
    }
    if (data.type === "status") {
      if (activeJob?.language === language && (!data.id || data.id === activeJob.id)) {
        elements.runtimeStatus.textContent = data.text || "Working…";
      }
      return;
    }
    if (data.type === "input-request") {
      if (activeJob?.language !== language || activeJob.id !== data.id) return;
      activeJob.inputRequestId = data.requestId;
      activeJob.sawOutput = true;
      if (data.prompt) appendConsole(data.prompt, "normal");
      elements.consoleInput.value = "";
      elements.consoleInputLabel.textContent = "Program input";
      elements.consoleInput.setAttribute("aria-label", data.prompt ? `Response to ${data.prompt}` : "Program input");
      elements.consoleInputForm.hidden = false;
      selectOutput("console");
      elements.runtimeStatus.textContent = "Waiting for input";
      elements.runtimeDot.className = "status-dot is-working";
      elements.outputStatus.textContent = "Needs input";
      elements.outputDot.className = "status-dot is-working";
      elements.consoleInput.focus();
      return;
    }
    if (data.type === "stdout" || data.type === "stderr") {
      appendConsole(data.text || "", data.type === "stderr" ? "error" : "normal");
      if (activeJob?.language === language && data.text) activeJob.sawOutput = true;
      return;
    }
    if (data.type === "diagnostic") {
      const location = data.fileName ? `${data.fileName}${data.lineNumber ? `:${data.lineNumber}` : ""}: ` : "";
      appendConsole(`${location}${data.message || "Compiler message"}\n`, data.severity === "error" ? "error" : "info");
      if (data.severity === "error" && activeJob?.language === language) activeJob.hasCompilerErrors = true;
      return;
    }
    if (data.type === "turtle") {
      if (activeJob?.language === "python" && data.command?.op !== "cursor" && data.command?.op !== "bg") {
        activeJob.sawDrawing = true;
      }
      addCanvasCommand(data.command);
      return;
    }
    if (data.type === "error") {
      if (activeJob?.language === language && data.text) appendConsole(`${data.text}\n`, "error");
      return;
    }
    if (data.type === "complete") {
      finishJob(data);
    }
  }

  function handleWorkerCrash(language, message) {
    if (language === "python") pythonWorker = null;
    if (language === "java") javaWorker = null;
    if (language === "python") renderPackages([]);
    if (language === "python" && /jsdelivr|cdn|failed to fetch|network error|module script/i.test(message)) {
      message = "Could not load Python. Check your internet connection, then try again.";
    }
    if (activeJob?.language === language) {
      elements.consoleInputForm.hidden = true;
      finishJob({ id: activeJob.id, language, ok: false, text: message });
    }
  }

  function finishJob(result) {
    if (!activeJob || result.id !== activeJob.id) return;
    const job = activeJob;
    activeJob = null;
    elements.consoleInputForm.hidden = true;
    elements.consoleInput.value = "";
    if (job.operation === "install") {
      if (result.ok) {
        elements.packageInput.value = "";
        showToast(`Installed ${result.text}.`);
        finishBusy(`Installed ${result.text}`);
      } else {
        appendConsole(`${result.text || "Package installation failed."}\n`, "error");
        finishBusy("Package install failed", true);
      }
      return;
    }
    if (!result.ok && result.text) appendConsole(`${result.text}\n`, "error");
    if (result.ok && !job.sawOutput && !job.sawDrawing) {
      appendConsole("Program finished with no output.\n", "info");
    }
    if (!result.ok) {
      selectOutput("console");
    } else if (job.language === "python") {
      if (job.sawDrawing) selectOutput("drawing");
      else if (job.sawOutput) selectOutput("console");
    } else {
      selectOutput("console");
    }
    const statusText = result.ok ? (job.language === "python" ? "Python ready" : "Java ready") : "Run finished with an error";
    finishBusy(statusText, !result.ok);
    if (result.ok && job.language === "python" && job.sawDrawing && hasPendingCanvasCommands()) {
      elements.outputStatus.textContent = "Drawing…";
      elements.outputDot.className = "status-dot is-working";
    }
  }

  function runCode() {
    if (activeJob || !isSourceFile(activePath)) return;
    saveActiveFile();
    clearConsole();
    elements.consoleInputForm.hidden = true;
    elements.consoleInput.value = "";
    const id = ++nextJobId;
    const language = languageForPath(activePath);
    const currentFile = projectFiles.get(activePath);
    const files = [...projectFiles.values()].map((file) => file.kind === "asset"
      ? { path: file.path, kind: "asset", mime: file.mime, bytes: file.bytes instanceof ArrayBuffer ? file.bytes.slice(0) : file.bytes?.buffer?.slice(0) }
      : { path: file.path, kind: "text", text: file.text || "" });
    const job = { id, language, sawOutput: false, sawDrawing: false, operation: "run" };
    activeJob = job;
    if (language === "python") {
      clearCanvas();
      selectOutput("drawing");
      setBusy("Starting Python…");
      ensurePythonWorker().postMessage({ type: "run", id, code: currentFile.text || "", filePath: activePath, files });
    } else {
      selectOutput("console");
      setBusy("Starting Java…");
      ensureJavaWorker().postMessage({ type: "run", id, code: currentFile.text || "", filePath: activePath, files });
    }
  }

  function stopCode() {
    if (!activeJob) return;
    const language = activeJob.language;
    if (language === "python" && pythonWorker) {
      pythonWorker.terminate();
      pythonWorker = null;
      renderPackages([]);
    }
    if (language === "java" && javaWorker) {
      javaWorker.terminate();
      javaWorker = null;
    }
    activeJob = null;
    elements.consoleInputForm.hidden = true;
    elements.consoleInput.value = "";
    finishBusy("Stopped · run again to restart");
    elements.outputStatus.textContent = "Stopped";
  }

  function togglePackagePanel() {
    const shouldOpen = elements.packagePanel.hidden;
    elements.packagePanel.hidden = !shouldOpen;
    elements.packageToggle.setAttribute("aria-expanded", String(shouldOpen));
    if (shouldOpen) {
      elements.packageInput.focus();
      if (pythonWorker) pythonWorker.postMessage({ type: "list-packages" });
    }
  }

  function renderPackages(packages) {
    const items = Array.isArray(packages) ? packages : [];
    elements.packageCount.textContent = String(items.length);
    elements.packageButtonCount.textContent = String(items.length);
    elements.packageList.replaceChildren();
    elements.packageList.hidden = items.length === 0;
    elements.packageEmpty.hidden = items.length > 0;
    for (const item of items) {
      const row = document.createElement("li");
      row.className = "package-item";
      const name = document.createElement("span");
      name.textContent = item.name || "Package";
      row.append(name);
      if (item.version) {
        const version = document.createElement("span");
        version.className = "package-item-version";
        version.textContent = item.version;
        row.append(version);
      }
      elements.packageList.append(row);
    }
  }

  function closePackagePanel() {
    elements.packagePanel.hidden = true;
    elements.packageToggle.setAttribute("aria-expanded", "false");
  }

  function installPackage(event) {
    event.preventDefault();
    if (activeJob) return;
    const packageName = elements.packageInput.value.trim();
    if (!/^[A-Za-z0-9_.-]+$/.test(packageName)) {
      showToast("Enter a package name using letters, numbers, dots, dashes, or underscores.", true);
      elements.packageInput.focus();
      return;
    }
    const id = ++nextJobId;
    activeJob = { id, language: "python", operation: "install", sawOutput: false, sawDrawing: false };
    clearConsole();
    selectOutput("console");
    setBusy(`Installing ${packageName}…`);
    ensurePythonWorker().postMessage({ type: "install", id, packageName });
  }

  function showToast(message, error = false) {
    clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.toggle("is-error", error);
    elements.toast.hidden = false;
    toastTimer = setTimeout(() => { elements.toast.hidden = true; }, 2800);
  }

  function openNewFileForm() {
    if (activeJob) return;
    elements.newFileForm.hidden = false;
    elements.newFileInput.value = "";
    elements.newFileInput.focus();
  }

  function addNewFile(event) {
    event.preventDefault();
    if (activeJob) return;
    const rawPath = elements.newFileInput.value.trim();
    const path = normalizeProjectPath(rawPath);
    if (!path || rawPath.split(/[\\/]/).includes("..")) {
      showToast("Enter a file name or folder/file name.", true);
      return;
    }
    const pathLanguage = languageForPath(path);
    if (pathLanguage && pathLanguage !== activeLanguage) {
      showToast(`Switch to ${pathLanguage === "python" ? "Python" : "Java"} to add that file.`, true);
      return;
    }
    if (projectFiles.has(path)) {
      showToast("That file is already in the project.", true);
      return;
    }
    const file = { path, project: activeLanguage, kind: "text", text: "" };
    projectFiles.set(path, file);
    void persistProjectFile(file);
    elements.newFileForm.hidden = true;
    selectFile(path);
  }

  function looksLikeTextFile(file, path) {
    const extension = fileExtension(path);
    const textExtensions = new Set(["py", "pyw", "java", "txt", "md", "json", "csv", "tsv", "html", "htm", "css", "js", "mjs", "xml", "yaml", "yml", "toml", "ini", "properties", "sh"]);
    return file.type.startsWith("text/") || file.type === "application/json" || textExtensions.has(extension);
  }

  async function importProjectFiles(fileList, stripFolderRoot = false) {
    if (activeJob) return;
    saveActiveFile();
    const sources = [...fileList];
    const rootNames = new Set(sources
      .map((source) => normalizeProjectPath(source.webkitRelativePath).split("/")[0])
      .filter(Boolean));
    const folderRoot = stripFolderRoot && rootNames.size === 1 ? [...rootNames][0] : "";
    const importedPaths = [];
    let skippedCount = 0;
    for (const source of sources) {
      const sourcePath = normalizeProjectPath(source.webkitRelativePath || source.name);
      const relativePath = folderRoot && sourcePath.startsWith(`${folderRoot}/`)
        ? sourcePath.slice(folderRoot.length + 1)
        : sourcePath;
      const path = normalizeProjectPath(relativePath);
      if (!path) continue;
      const pathLanguage = languageForPath(path);
      if (pathLanguage && pathLanguage !== activeLanguage) {
        skippedCount += 1;
        continue;
      }
      let file;
      if (looksLikeTextFile(source, path)) {
        file = { path, project: activeLanguage, kind: "text", text: await source.text() };
      } else {
        file = { path, project: activeLanguage, kind: "asset", mime: source.type || "application/octet-stream", bytes: await source.arrayBuffer() };
      }
      projectFiles.set(path, file);
      importedPaths.push(path);
      await persistProjectFile(file);
    }
    if (!importedPaths.length) {
      showToast(`No ${activeLanguage === "python" ? "Python" : "Java"} files could be added.`, true);
      return;
    }
    renderFileList();
    const preferred = importedPaths.find((path) => path.split("/").pop() === (activeLanguage === "python" ? "main.py" : "Main.java"))
      || importedPaths.find((path) => languageForPath(path) === activeLanguage)
      || importedPaths.find(isSourceFile)
      || importedPaths[0];
    selectFile(preferred, false);
    const addedMessage = `${importedPaths.length} file${importedPaths.length === 1 ? "" : "s"} added to ${activeLanguage === "python" ? "Python" : "Java"}.`;
    showToast(skippedCount ? `${addedMessage} ${skippedCount} other-language file${skippedCount === 1 ? " was" : "s were"} skipped.` : addedMessage);
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  async function downloadProjectArchive() {
    saveActiveFile();
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let localOffset = 0;
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
    const dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    for (const file of [...projectFiles.values()].sort((a, b) => a.path.localeCompare(b.path))) {
      const name = encoder.encode(file.path);
      const data = file.kind === "asset"
        ? new Uint8Array(file.bytes instanceof ArrayBuffer ? file.bytes : file.bytes?.buffer || new ArrayBuffer(0))
        : encoder.encode(file.text || "");
      const checksum = crc32(data);
      const local = new Uint8Array(30 + name.length);
      const localView = new DataView(local.buffer);
      localView.setUint32(0, 0x04034b50, true);
      localView.setUint16(4, 20, true);
      localView.setUint16(6, 0x0800, true);
      localView.setUint16(8, 0, true);
      localView.setUint16(10, dosTime, true);
      localView.setUint16(12, dosDate, true);
      localView.setUint32(14, checksum, true);
      localView.setUint32(18, data.length, true);
      localView.setUint32(22, data.length, true);
      localView.setUint16(26, name.length, true);
      localView.setUint16(28, 0, true);
      local.set(name, 30);
      localParts.push(local, data);

      const central = new Uint8Array(46 + name.length);
      const centralView = new DataView(central.buffer);
      centralView.setUint32(0, 0x02014b50, true);
      centralView.setUint16(4, 20, true);
      centralView.setUint16(6, 20, true);
      centralView.setUint16(8, 0x0800, true);
      centralView.setUint16(10, 0, true);
      centralView.setUint16(12, dosTime, true);
      centralView.setUint16(14, dosDate, true);
      centralView.setUint32(16, checksum, true);
      centralView.setUint32(20, data.length, true);
      centralView.setUint32(24, data.length, true);
      centralView.setUint16(28, name.length, true);
      centralView.setUint16(30, 0, true);
      centralView.setUint16(32, 0, true);
      centralView.setUint16(34, 0, true);
      centralView.setUint16(36, 0, true);
      centralView.setUint32(38, 0, true);
      centralView.setUint32(42, localOffset, true);
      central.set(name, 46);
      centralParts.push(central);
      localOffset += local.length + data.length;
    }

    const centralSize = centralParts.reduce((size, part) => size + part.length, 0);
    const end = new Uint8Array(22);
    const endView = new DataView(end.buffer);
    endView.setUint32(0, 0x06054b50, true);
    endView.setUint16(8, centralParts.length, true);
    endView.setUint16(10, centralParts.length, true);
    endView.setUint32(12, centralSize, true);
    endView.setUint32(16, localOffset, true);
    const url = URL.createObjectURL(new Blob([...localParts, ...centralParts, end], { type: "application/zip" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `code-bench-${activeLanguage}.zip`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast("Project downloaded.");
  }

  elements.editor.addEventListener("input", (event) => {
    dedentAlternateHeader(event);
    updateLineNumbers();
    saveActiveFile();
    updateCursorPosition();
  });
  elements.editor.addEventListener("blur", saveActiveFile);
  elements.editor.addEventListener("keyup", updateCursorPosition);
  elements.editor.addEventListener("click", updateCursorPosition);
  elements.editor.addEventListener("wheel", (event) => {
    if (!event.deltaY || event.ctrlKey) return;
    const scale = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? window.innerHeight : 1;
    const deltaY = event.deltaY * scale;
    const deltaX = event.deltaX * scale;
    const editor = elements.editor;
    const canScrollEditor = editor.scrollHeight > editor.clientHeight + 1;
    const atTop = editor.scrollTop <= 0;
    const atBottom = editor.scrollTop + editor.clientHeight >= editor.scrollHeight - 1;
    if (!canScrollEditor || (deltaY < 0 && atTop) || (deltaY > 0 && atBottom)) {
      event.preventDefault();
      window.scrollBy({ top: deltaY, left: deltaX, behavior: "auto" });
    }
  }, { passive: false });
  elements.editor.addEventListener("scroll", () => {
    elements.lineNumbers.scrollTop = elements.editor.scrollTop;
    syncEditorScroll();
  });
  elements.editor.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      indentSelection(event.shiftKey);
    } else if ((event.metaKey || event.ctrlKey) && event.key === "/") {
      event.preventDefault();
      toggleComments();
    } else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      runCode();
    } else if (event.key === "Enter") {
      event.preventDefault();
      handleEnter();
    } else if (event.altKey && ["ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      const direction = event.key === "ArrowUp" ? -1 : 1;
      moveOrDuplicateLine(direction, event.shiftKey);
    } else if (event.key === "Backspace" && elements.editor.selectionStart === elements.editor.selectionEnd) {
      const caret = elements.editor.selectionStart;
      const opening = elements.editor.value[caret - 1];
      if (pairFor(opening) && elements.editor.value[caret] === pairFor(opening)) {
        event.preventDefault();
        replaceEditorText(elements.editor.value.slice(0, caret - 1) + elements.editor.value.slice(caret + 1), caret - 1);
      }
    } else if ([")", "]", "}"].includes(event.key) && elements.editor.selectionStart === elements.editor.selectionEnd) {
      const caret = elements.editor.selectionStart;
      if (elements.editor.value[caret] === event.key) {
        event.preventDefault();
        elements.editor.setSelectionRange(caret + 1, caret + 1);
      } else if (insertClosingCharacter(event.key)) {
        event.preventDefault();
      }
    } else if (["(", "[", "{", "'", '"'].includes(event.key)) {
      const editor = elements.editor;
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      const closing = pairFor(event.key);
      if (start === end && ["(", "[", "{"].includes(editor.value[start]) && editor.value[start] === event.key) {
        event.preventDefault();
        editor.setSelectionRange(start + 1, start + 1);
      } else if (event.key === "'" || event.key === '"' ? quoteCanPair(event.key, editor.value.slice(0, start)) : true) {
        event.preventDefault();
        const selected = editor.value.slice(start, end);
        const next = editor.value.slice(0, start) + event.key + selected + closing + editor.value.slice(end);
        replaceEditorText(next, start + 1, start + 1 + selected.length);
      }
    }
  });
  elements.pythonTab.addEventListener("click", () => switchLanguage("python"));
  elements.javaTab.addEventListener("click", () => switchLanguage("java"));
  elements.runButton.addEventListener("click", runCode);
  elements.stopButton.addEventListener("click", stopCode);
  elements.consoleInputForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!activeJob || activeJob.language !== "python" || activeJob.inputRequestId == null) return;
    const worker = pythonWorker;
    const requestId = activeJob.inputRequestId;
    const value = elements.consoleInput.value;
    const jobId = activeJob.id;
    activeJob.inputRequestId = null;
    appendConsole(`${value}\n`);
    elements.consoleInput.value = "";
    elements.consoleInputForm.hidden = true;
    if (worker) worker.postMessage({ type: "input-response", id: jobId, requestId, value });
  });
  elements.resetButton.addEventListener("click", () => {
    const file = projectFiles.get(activePath);
    if (!file || file.kind !== "text" || !isSourceFile(activePath)) return;
    file.text = activeLanguage === "python" ? PYTHON_STARTER : JAVA_STARTER;
    elements.editor.value = file.text;
    updateLineNumbers();
    saveActiveFile();
    if (activeLanguage === "python") clearCanvas();
    else clearConsole();
    elements.editor.focus();
  });
  elements.addFileButton.addEventListener("click", openNewFileForm);
  elements.cancelRenameButton.addEventListener("click", () => elements.renameDialog.close());
  elements.confirmRenameButton.addEventListener("click", confirmRenameProjectFile);
  elements.renameFileInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      confirmRenameProjectFile();
    }
  });
  elements.renameFileInput.addEventListener("input", () => {
    if (!pendingRenamePath) return;
    elements.renameDialogMessage.textContent = "Rename “" + pendingRenamePath + "”. The file will stay in the same folder.";
    elements.renameDialogMessage.classList.remove("is-error");
  });
  elements.renameDialog.addEventListener("close", () => { pendingRenamePath = null; });
  elements.renameDialog.addEventListener("click", (event) => {
    if (event.target === elements.renameDialog) elements.renameDialog.close();
  });
  elements.cancelDeleteButton.addEventListener("click", () => elements.deleteDialog.close());
  elements.confirmDeleteButton.addEventListener("click", confirmDeleteProjectFile);
  elements.deleteDialog.addEventListener("close", () => { pendingDeletePath = null; });
  elements.deleteDialog.addEventListener("click", (event) => {
    if (event.target === elements.deleteDialog) elements.deleteDialog.close();
  });
  elements.newFileForm.addEventListener("submit", addNewFile);
  elements.cancelNewFile.addEventListener("click", () => { elements.newFileForm.hidden = true; });
  elements.uploadFilesButton.addEventListener("click", () => elements.uploadInput.click());
  elements.uploadFolderButton.addEventListener("click", () => elements.folderInput.click());
  elements.uploadInput.addEventListener("change", async () => {
    await importProjectFiles(elements.uploadInput.files || []);
    elements.uploadInput.value = "";
  });
  elements.folderInput.addEventListener("change", async () => {
    await importProjectFiles(elements.folderInput.files || [], true);
    elements.folderInput.value = "";
  });
  elements.downloadProject.addEventListener("click", downloadProjectArchive);
  elements.packageToggle.addEventListener("click", togglePackagePanel);
  document.querySelector("#closePackagePanel").addEventListener("click", closePackagePanel);
  elements.packageForm.addEventListener("submit", installPackage);
  document.querySelector("#clearCanvas").addEventListener("click", clearCanvas);
  document.querySelector("#clearConsole").addEventListener("click", clearConsole);
  document.querySelectorAll(".output-tab").forEach((tab) => tab.addEventListener("click", () => selectOutput(tab.dataset.output)));
  elements.exampleSelect.addEventListener("change", () => {
    const example = examples[elements.exampleSelect.value];
    if (!example) return;
    switchLanguage(example.language, example.code);
    selectOutput(example.view);
    elements.exampleSelect.value = "";
  });
  window.addEventListener("resize", queueCanvasRender);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    saveActiveFile();
    const file = projectFiles.get(activePath);
    if (file?.kind === "text") void persistProjectFile(file);
  });
})();
