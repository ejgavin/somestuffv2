import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.7/full/pyodide.mjs";

const PYODIDE_ROOT = "https://cdn.jsdelivr.net/pyodide/v314.0.7/full/";

const TURTLE_SHIM = String.raw`
import json
import math
import sys
import types
from js import postMessage

def _send(op, **data):
    postMessage(json.dumps({"type": "turtle-event", "event": {"op": op, **data}}))

def _css_color(value):
    if isinstance(value, (tuple, list)) and len(value) >= 3:
        parts = list(value[:3])
        if all(isinstance(part, (int, float)) and 0 <= part <= 1 for part in parts):
            parts = [round(part * 255) for part in parts]
        parts = [max(0, min(255, int(round(float(part))))) for part in parts]
        return "#" + "".join(f"{part:02x}" for part in parts)
    return str(value)

class _Screen:
    def bgcolor(self, *args):
        value = args[0] if len(args) == 1 else args
        _send("bg", color=_css_color(value))
        return value
    def clear(self):
        _send("clear")
    clearscreen = clear
    def resetscreen(self):
        _send("clear")
    def setup(self, *args, **kwargs):
        return None
    def screensize(self, *args, **kwargs):
        return (540, 320)
    def title(self, *args, **kwargs):
        return None
    def mode(self, *args, **kwargs):
        return "standard"
    def tracer(self, *args, **kwargs):
        return None
    def listen(self, *args, **kwargs):
        return None
    def mainloop(self, *args, **kwargs):
        return None
    done = mainloop
    def bye(self):
        return None
    exitonclick = bye

class Turtle:
    def __init__(self, *args, **kwargs):
        self._x = 0.0
        self._y = 0.0
        self._heading = 0.0
        self._pen_down = True
        self._pen_color = "#405d4a"
        self._fill_color = self._pen_color
        self._width = 2.0
        self._filling = False
        self._fill_points = []
        self._visible = True
        self._cursor()

    def _cursor(self):
        if self._visible:
            _send("cursor", x=self._x, y=self._y, heading=self._heading, color=self._pen_color)

    def _move_to(self, x, y):
        x, y = float(x), float(y)
        if self._pen_down:
            _send("line", x1=self._x, y1=self._y, x2=x, y2=y, color=self._pen_color, width=self._width)
        if self._filling:
            self._fill_points.append([x, y])
        self._x, self._y = x, y
        self._cursor()

    def forward(self, distance):
        distance = float(distance)
        angle = math.radians(self._heading)
        self._move_to(self._x + math.cos(angle) * distance, self._y + math.sin(angle) * distance)
    fd = forward

    def backward(self, distance):
        self.forward(-float(distance))
    back = backward
    bk = backward

    def right(self, angle):
        self._heading = (self._heading - float(angle)) % 360
        self._cursor()
    rt = right

    def left(self, angle):
        self._heading = (self._heading + float(angle)) % 360
        self._cursor()
    lt = left

    def goto(self, x, y=None):
        if y is None:
            x, y = x
        self._move_to(x, y)
    setpos = goto
    setposition = goto

    def setx(self, x):
        self._move_to(x, self._y)

    def sety(self, y):
        self._move_to(self._x, y)

    def setheading(self, angle):
        self._heading = float(angle) % 360
        self._cursor()
    seth = setheading

    def home(self):
        self.goto(0, 0)
        self.setheading(0)

    def position(self):
        return (self._x, self._y)
    pos = position

    def xcor(self):
        return self._x

    def ycor(self):
        return self._y

    def heading(self):
        return self._heading

    def penup(self):
        self._pen_down = False
        self._cursor()
    pu = penup
    up = penup

    def pendown(self):
        self._pen_down = True
        self._cursor()
    pd = pendown
    down = pendown

    def isdown(self):
        return self._pen_down

    def pensize(self, width=None):
        if width is None:
            return self._width
        self._width = max(0.25, float(width))
        return self._width
    width = pensize

    def pencolor(self, *args):
        if not args:
            return self._pen_color
        value = args[0] if len(args) == 1 else args
        self._pen_color = _css_color(value)
        self._cursor()
        return self._pen_color

    def fillcolor(self, *args):
        if not args:
            return self._fill_color
        value = args[0] if len(args) == 1 else args
        self._fill_color = _css_color(value)
        return self._fill_color

    def color(self, *args):
        if not args:
            return (self._pen_color, self._fill_color)
        if len(args) == 1:
            self._pen_color = self._fill_color = _css_color(args[0])
        else:
            self._pen_color = _css_color(args[0])
            self._fill_color = _css_color(args[1])
        self._cursor()
        return (self._pen_color, self._fill_color)

    def circle(self, radius, extent=360, steps=None):
        radius, extent = float(radius), float(extent)
        if radius == 0 or extent == 0:
            return
        count = max(1, int(steps or math.ceil(abs(extent) / 5)))
        direction = 1 if radius > 0 else -1
        start_angle = math.radians(self._heading)
        center_x = self._x - math.sin(start_angle) * radius
        center_y = self._y + math.cos(start_angle) * radius
        step_angle = math.radians(extent * direction / count)
        for step in range(1, count + 1):
            angle = start_angle + step_angle * step
            self._move_to(center_x + math.sin(angle) * radius, center_y - math.cos(angle) * radius)
        self._heading = (self._heading + extent * direction) % 360
        self._cursor()

    def dot(self, size=None, *args):
        color = self._pen_color if not args else _css_color(args[0])
        diameter = float(size) if size is not None else max(self._width + 4, 4)
        _send("dot", x=self._x, y=self._y, size=diameter, color=color)

    def begin_fill(self):
        self._filling = True
        self._fill_points = [[self._x, self._y]]

    def end_fill(self):
        if self._filling and len(self._fill_points) >= 3:
            _send("polygon", points=self._fill_points, color=self._fill_color)
        self._filling = False
        self._fill_points = []

    def clear(self):
        _send("clear")
        self._cursor()

    def reset(self):
        _send("clear")
        self.__init__()

    def hideturtle(self):
        self._visible = False
        _send("cursor", visible=False)
    ht = hideturtle

    def showturtle(self):
        self._visible = True
        self._cursor()
    st = showturtle

    def shape(self, *args):
        return "classic" if not args else args[0]

    def speed(self, *args):
        return 0 if not args else args[0]

    def stamp(self):
        self.dot(max(8, self._width + 5), self._pen_color)
        return 1

    def write(self, arg, move=False, align="left", font=("Arial", 8, "normal")):
        size = font[1] if isinstance(font, (tuple, list)) and len(font) > 1 else 12
        _send("text", x=self._x, y=self._y, text=str(arg), color=self._fill_color, size=float(size), align=align)
        if move:
            self.forward(len(str(arg)) * float(size) * 0.6)

    def speed(self, *args):
        return 0 if not args else args[0]

_screen = _Screen()
_default = Turtle()
_module = types.ModuleType("turtle")
_module.Turtle = Turtle
_module.RawTurtle = Turtle
_module.Screen = lambda: _screen
_module.ScrolledCanvas = object
for _name in ("forward", "fd", "backward", "back", "bk", "right", "rt", "left", "lt", "goto", "setpos", "setposition", "setx", "sety", "setheading", "seth", "home", "position", "pos", "xcor", "ycor", "heading", "penup", "pu", "up", "pendown", "pd", "down", "isdown", "pensize", "width", "pencolor", "fillcolor", "color", "circle", "dot", "begin_fill", "end_fill", "clear", "reset", "hideturtle", "ht", "showturtle", "st", "shape", "speed", "stamp", "write"):
    setattr(_module, _name, getattr(_default, _name))
_module.bgcolor = _screen.bgcolor
_module.screensize = _screen.screensize
_module.setup = _screen.setup
_module.title = _screen.title
_module.mode = _screen.mode
_module.tracer = _screen.tracer
_module.listen = _screen.listen
_module.done = lambda *args, **kwargs: None
_module.mainloop = _module.done
_module.exitonclick = _module.done
_module.bye = _module.done
_module.mainloop = _module.done
_module.__all__ = [name for name in dir(_module) if not name.startswith("_")]
sys.modules["turtle"] = _module
`;

let pyodide = null;
let initialization = null;
const pendingInputs = new Map();
const manuallyInstalledPackages = new Map();
let nextInputRequestId = 0;

function post(message) {
  self.postMessage(message);
}

function requestProgramInput(id, prompt) {
  const requestId = ++nextInputRequestId;
  return new Promise((resolve) => {
    pendingInputs.set(requestId, { id, resolve });
    post({ type: "input-request", id, requestId, prompt: String(prompt ?? "") });
  });
}

function resolveProgramInput(data) {
  const pending = pendingInputs.get(data.requestId);
  if (!pending || pending.id !== data.id) return;
  pendingInputs.delete(data.requestId);
  pending.resolve(String(data.value ?? ""));
}

function packageKey(name) {
  return String(name).toLowerCase().replaceAll("_", "-");
}

function postPackageList() {
  if (!pyodide) return;
  const packages = new Map();
  const lockPackages = pyodide.lockfile?.packages || {};
  const getVersion = (name) => {
    const match = Object.entries(lockPackages).find(([key]) => packageKey(key) === packageKey(name));
    return match?.[1]?.version || "";
  };
  for (const name of Object.keys(pyodide.loadedPackages || {})) {
    if (packageKey(name) === "micropip") continue;
    packages.set(packageKey(name), { name, version: getVersion(name) });
  }
  for (const [key, name] of manuallyInstalledPackages) {
    const existing = packages.get(key);
    packages.set(key, { name: existing?.name || name, version: existing?.version || getVersion(name) });
  }
  const items = [...packages.values()].sort((left, right) => left.name.localeCompare(right.name));
  post({ type: "packages", packages: items });
}

function pythonErrorMessage(error) {
  const message = error?.message || String(error);
  return /jsdelivr|cdn|failed to fetch|network error|module script|dynamic import/i.test(message)
    ? "Could not load Python. Check your internet connection, then try again."
    : message;
}

async function getPyodide() {
  if (pyodide) return pyodide;
  if (!initialization) {
    initialization = (async () => {
      post({ type: "status", text: "Loading Python…" });
      pyodide = await loadPyodide({ indexURL: PYODIDE_ROOT });
      pyodide.setStdout({ batched: (text) => post({ type: "stdout", text: `${text}\n` }) });
      pyodide.setStderr({ batched: (text) => post({ type: "stderr", text: `${text}\n` }) });
      pyodide.runPython(TURTLE_SHIM);
      const version = pyodide.runPython("import sys; f'Python {sys.version_info.major}.{sys.version_info.minor}'");
      post({ type: "ready", language: "python", version });
      return pyodide;
    })().catch((error) => {
      initialization = null;
      throw error;
    });
  }
  return initialization;
}

function safeProjectPath(path) {
  const parts = String(path || "").replace(/\\/g, "/").split("/").filter((part) => part && part !== "." && part !== "..");
  return parts.join("/");
}

function prepareProject(runtime, files) {
  runtime.runPython("import os, shutil\nos.chdir('/home/pyodide')\nshutil.rmtree('/project', ignore_errors=True)\nos.makedirs('/project', exist_ok=True)");
  for (const file of files || []) {
    const relativePath = safeProjectPath(file.path);
    if (!relativePath) continue;
    const destination = `/project/${relativePath}`;
    const parent = destination.slice(0, destination.lastIndexOf("/"));
    runtime.FS.mkdirTree(parent);
    if (file.kind === "asset") {
      const bytes = file.bytes instanceof ArrayBuffer ? new Uint8Array(file.bytes) : new Uint8Array(file.bytes || []);
      runtime.FS.writeFile(destination, bytes);
    } else {
      runtime.FS.writeFile(destination, file.text || "", { encoding: "utf8" });
    }
  }
}

async function runPython({ id, code, filePath, files = [] }) {
  try {
    const runtime = await getPyodide();
    const packageScan = files
      .filter((file) => file.kind === "text" && /\.(?:py|pyw)$/i.test(file.path))
      .map((file) => file.text || "")
      .join("\n")
      .replace(/^\s*(?:from\s+turtle\b|import\s+turtle\b)[^\n]*/gm, "");
    if (packageScan.trim()) {
      post({ type: "status", text: "Checking packages…", id });
      await runtime.loadPackagesFromImports(packageScan);
    }
    postPackageList();
    prepareProject(runtime, files);
    post({ type: "status", text: "Running Python…", id });
    const relativePath = safeProjectPath(filePath) || "main.py";
    runtime.globals.set("__bench_code", code);
    runtime.globals.set("__bench_file", `/project/${relativePath}`);
    runtime.globals.set("__bench_input_bridge", (prompt) => requestProgramInput(id, prompt));
    try {
      await runtime.runPythonAsync(`
import ast, os, sys
os.chdir('/project')
if '/project' not in sys.path:
    sys.path.insert(0, '/project')
_bench_file = os.path.abspath(__bench_file)
_bench_dir = os.path.dirname(_bench_file)
if _bench_dir not in sys.path:
    sys.path.insert(0, _bench_dir)

class _BenchInputScanner(ast.NodeVisitor):
    def __init__(self):
        self.functions = {}
        self.scope = None
    def visit_FunctionDef(self, node):
        self._visit_function(node)
    def visit_AsyncFunctionDef(self, node):
        self._visit_function(node)
    def _visit_function(self, node):
        self.functions.setdefault(node.name, {'input': False, 'calls': set()})
        previous = self.scope
        self.scope = node.name
        for statement in node.body:
            self.visit(statement)
        self.scope = previous
    def visit_Call(self, node):
        if self.scope is not None:
            if isinstance(node.func, ast.Name):
                if node.func.id == 'input':
                    self.functions[self.scope]['input'] = True
                else:
                    self.functions[self.scope]['calls'].add(node.func.id)
            elif isinstance(node.func, ast.Attribute):
                self.functions[self.scope]['calls'].add(node.func.attr)
        self.generic_visit(node)

class _BenchInputTransformer(ast.NodeTransformer):
    def __init__(self, async_names):
        self.async_names = async_names
        self.await_allowed = True
    def _visit_function(self, node, make_async):
        previous = self.await_allowed
        self.await_allowed = False
        decorators = [self.visit(item) for item in node.decorator_list]
        args = self.visit(node.args)
        returns = self.visit(node.returns) if node.returns is not None else None
        self.await_allowed = make_async
        body = [self.visit(item) for item in node.body]
        self.await_allowed = previous
        if not make_async:
            node.decorator_list = decorators
            node.args = args
            node.returns = returns
            node.body = body
            return node
        result = ast.AsyncFunctionDef(
            name=node.name,
            args=args,
            body=body,
            decorator_list=decorators,
            returns=returns,
            type_comment=getattr(node, 'type_comment', None),
            type_params=getattr(node, 'type_params', []),
        )
        return ast.copy_location(result, node)
    def visit_FunctionDef(self, node):
        return self._visit_function(node, node.name in self.async_names)
    def visit_AsyncFunctionDef(self, node):
        return self._visit_function(node, True)
    def visit_Lambda(self, node):
        previous = self.await_allowed
        self.await_allowed = False
        node.args = self.visit(node.args)
        node.body = self.visit(node.body)
        self.await_allowed = previous
        return node
    def visit_Call(self, node):
        node = self.generic_visit(node)
        name = node.func.id if isinstance(node.func, ast.Name) else node.func.attr if isinstance(node.func, ast.Attribute) else None
        if not self.await_allowed:
            return node
        if name == 'input':
            node.func = ast.Name(id='__bench_input', ctx=ast.Load())
            return ast.copy_location(ast.Await(value=node), node)
        if name in self.async_names:
            return ast.copy_location(ast.Await(value=node), node)
        return node

async def _bench_input(prompt=''):
    return await __bench_input_bridge(str(prompt))

_bench_tree = ast.parse(__bench_code, filename=_bench_file)
_bench_scanner = _BenchInputScanner()
_bench_scanner.visit(_bench_tree)
_bench_async_names = {name for name, info in _bench_scanner.functions.items() if info['input']}
_bench_changed = True
while _bench_changed:
    _bench_changed = False
    for _bench_name, _bench_info in _bench_scanner.functions.items():
        if _bench_name not in _bench_async_names and _bench_info['calls'] & _bench_async_names:
            _bench_async_names.add(_bench_name)
            _bench_changed = True
_bench_tree = _BenchInputTransformer(_bench_async_names).visit(_bench_tree)
ast.fix_missing_locations(_bench_tree)
_bench_globals = {'__name__': '__main__', '__file__': _bench_file, '__bench_input': _bench_input}
try:
    _bench_result = eval(compile(_bench_tree, _bench_file, 'exec', flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT), _bench_globals)
    if _bench_result is not None:
        await _bench_result
finally:
    for _bench_name in ('_bench_file', '_bench_dir', '_bench_tree', '_bench_scanner', '_bench_async_names', '_bench_changed', '_bench_name', '_bench_info', '_bench_globals', '_bench_result', '_BenchInputScanner', '_BenchInputTransformer', '_bench_input'):
        globals().pop(_bench_name, None)
`);
    } finally {
      runtime.globals.delete("__bench_code");
      runtime.globals.delete("__bench_file");
      runtime.globals.delete("__bench_input_bridge");
    }
    post({ type: "complete", id, language: "python", ok: true });
  } catch (error) {
    postPackageList();
    post({ type: "complete", id, language: "python", ok: false, text: pythonErrorMessage(error) });
  }
}

async function installPackage({ id, packageName }) {
  try {
    const runtime = await getPyodide();
    post({ type: "status", text: `Installing ${packageName}…`, id });
    await runtime.loadPackage("micropip");
    await runtime.runPythonAsync(`import micropip\nawait micropip.install('${packageName}')`);
    manuallyInstalledPackages.set(packageKey(packageName), packageName);
    postPackageList();
    post({ type: "complete", id, language: "python", operation: "install", ok: true, text: packageName });
  } catch (error) {
    postPackageList();
    post({ type: "complete", id, language: "python", operation: "install", ok: false, text: pythonErrorMessage(error) });
  }
}

self.onmessage = (event) => {
  const data = event.data || {};
  if (data.type === "run") runPython(data);
  if (data.type === "input-response") resolveProgramInput(data);
  if (data.type === "install") installPackage(data);
  if (data.type === "list-packages") postPackageList();
};
