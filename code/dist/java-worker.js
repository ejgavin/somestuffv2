const PLAYGROUND_ROOT = new URL("./vendor/teavm/", self.location.href).href;
let compiler = null;
let compilerReady = null;
let loadWasm = null;

function post(message) {
  self.postMessage(message);
}

async function fetchBytes(path) {
  const response = await fetch(`${PLAYGROUND_ROOT}${path}`, { mode: "cors", cache: "force-cache" });
  if (!response.ok) throw new Error("Could not load Java support files. Refresh the page and try again.");
  return new Int8Array(await response.arrayBuffer());
}

async function getCompiler() {
  if (compiler) return compiler;
  if (!compilerReady) {
    compilerReady = (async () => {
      post({ type: "status", language: "java", text: "Loading Java…" });
      ({ load: loadWasm } = await import(`${PLAYGROUND_ROOT}compiler.wasm-runtime.js`));
      const module = await loadWasm(`${PLAYGROUND_ROOT}compiler.wasm`);
      const api = module.exports;
      compiler = api.createCompiler();
      post({ type: "status", language: "java", text: "Preparing Java…" });
      const [sdk, runtimeLibrary] = await Promise.all([
        fetchBytes("compile-classlib-teavm.bin"),
        fetchBytes("runtime-classlib-teavm.bin"),
      ]);
      compiler.setSdk(sdk);
      compiler.setTeaVMClasslib(runtimeLibrary);
      post({ type: "ready", language: "java", version: "Java" });
      return compiler;
    })().catch((error) => {
      compilerReady = null;
      throw error;
    });
  }
  return compilerReady;
}

function captureProgramOutput() {
  const names = ["log", "info", "warn", "error"];
  const originals = new Map(names.map((name) => [name, console[name]]));
  for (const name of names) {
    console[name] = (...values) => {
      const text = values.map((value) => {
        if (typeof value === "string") return value;
        try { return JSON.stringify(value); } catch { return String(value); }
      }).join(" ");
      post({ type: name === "error" ? "stderr" : "stdout", text: `${text}\n` });
    };
  }
  return () => {
    for (const [name, original] of originals) console[name] = original;
  };
}

async function runJava({ id, code, filePath, files = [] }) {
  try {
    const activeCompiler = await getCompiler();
    activeCompiler.clearSourceFiles();
    activeCompiler.clearOutputFiles();
    const sources = files.filter((file) => file.kind === "text" && /\.java$/i.test(file.path));
    if (sources.length) {
      for (const file of sources) activeCompiler.addSourceFile(file.path, file.text || "");
    } else {
      activeCompiler.addSourceFile(filePath || "Main.java", code);
    }

    post({ type: "status", language: "java", text: "Compiling Java…", id });
    const diagnosticHandle = activeCompiler.onDiagnostic((diagnostic) => {
      post({
        type: "diagnostic",
        id,
        language: "java",
        severity: diagnostic.severity,
        fileName: diagnostic.fileName,
        lineNumber: diagnostic.lineNumber,
        message: diagnostic.message,
      });
    });
    let compiled = false;
    try {
      compiled = activeCompiler.compile();
    } finally {
      if (typeof diagnosticHandle === "function") diagnosticHandle();
      else if (typeof diagnosticHandle?.destroy === "function") diagnosticHandle.destroy();
    }

    if (!compiled) {
      post({ type: "complete", id, language: "java", ok: false, text: "Fix the Java compiler messages and run again." });
      return;
    }

    const mainClasses = activeCompiler.detectMainClasses();
    if (!mainClasses || mainClasses.length === 0) {
      post({ type: "complete", id, language: "java", ok: false, text: "No public static void main(String[] args) method was found." });
      return;
    }

    post({ type: "status", language: "java", text: "Preparing Java program…", id });
    const selectedName = (filePath || "Main.java").split("/").pop().replace(/\.java$/i, "");
    const mainClass = mainClasses.find((name) => name === selectedName || name.endsWith(`.${selectedName}`)) || mainClasses[0];
    const generated = activeCompiler.generateWebAssembly({ outputName: "program", mainClass });
    if (!generated) {
      post({ type: "complete", id, language: "java", ok: false, text: "This Java feature isn't supported here yet." });
      return;
    }
    const bytes = activeCompiler.getWebAssemblyOutputFile("program.wasm");
    post({ type: "status", language: "java", text: "Running Java…", id });
    const restoreConsole = captureProgramOutput();
    try {
      const program = await loadWasm(bytes);
      await program.exports.main([]);
    } finally {
      restoreConsole();
    }
    post({ type: "complete", id, language: "java", ok: true });
  } catch (error) {
    post({ type: "complete", id, language: "java", ok: false, text: error?.message || String(error) });
  }
}

self.onmessage = (event) => {
  const data = event.data || {};
  if (data.type === "run") runJava(data);
};
