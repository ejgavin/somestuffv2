"use strict";

const PlannerSync = (() => {
  const ENDPOINT = "https://somestuffserver.koyeb.app/api/planner-sync";
  const STORAGE = "margin.sync.v1";
  const KEY_FORMAT = /^pln_[A-Za-z0-9_-]{43}$/;
  const REVISION = /^[a-f0-9-]{36}$/;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder("utf-8",{fatal:true});
  const domain = encoder.encode("planner-sync-v1");
  const MAX_DATA = 2700000;
  const MAX_PLAIN = 6 * 1024 * 1024;

  function toBase64(bytes) {
    const chunks = [];
    for (let i = 0; i < bytes.length; i += 8192) chunks.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
    return btoa(chunks.join("")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  }

  function fromBase64(text) {
    return Uint8Array.from(atob(text.replace(/-/g,"+").replace(/_/g,"/")),char => char.charCodeAt(0));
  }

  async function keys(secret) {
    if (!globalThis.crypto?.subtle) throw Error("Open the planner in a browser that supports encrypted sync.");
    const bytes = KEY_FORMAT.test(secret) ? fromBase64(secret.slice(4)) : new Uint8Array();
    if (bytes.length !== 32 || "pln_" + toBase64(bytes) !== secret) throw Error("Enter a valid sync key.");
    const seed = await crypto.subtle.importKey("raw",bytes,"HKDF",false,["deriveKey","deriveBits"]);
    const params = info => ({name:"HKDF",hash:"SHA-256",salt:domain,info:encoder.encode(info)});
    const [encryption, authentication] = await Promise.all([
      crypto.subtle.deriveKey(params("encryption"),seed,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]),
      crypto.subtle.deriveBits(params("authentication"),seed,256)
    ]);
    return {encryption,token:toBase64(new Uint8Array(authentication))};
  }

  async function encrypt(snapshot,encryption) {
    const raw = encoder.encode(JSON.stringify(snapshot));
    if (raw.length > MAX_PLAIN) throw Error("This planner is too large to sync.");
    const compressed = typeof CompressionStream === "function"
      ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer())
      : raw;
    const useGzip = compressed.length < raw.length;
    const plain = new Uint8Array(1 + (useGzip ? compressed : raw).length);
    plain[0] = Number(useGzip);
    plain.set(useGzip ? compressed : raw,1);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:domain},encryption,plain);
    const result = new Uint8Array(iv.length + encrypted.byteLength);
    result.set(iv);
    result.set(new Uint8Array(encrypted),iv.length);
    const data = toBase64(result);
    if (data.length > MAX_DATA) throw Error("This planner is too large to sync. Try removing a large background image.");
    return data;
  }

  async function decompress(bytes) {
    if (typeof DecompressionStream !== "function") throw Error("Update your browser to read the synced planner.");
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    let total = 0;
    const chunks = [];
    for await (const chunk of stream) {
      total += chunk.byteLength;
      if (total > MAX_PLAIN) throw Error("The synced planner is too large.");
      chunks.push(chunk);
    }
    return new Uint8Array(await new Blob(chunks).arrayBuffer());
  }

  async function decrypt(data,encryption) {
    if (typeof data !== "string" || data.length > MAX_DATA) throw Error("The synced copy is invalid.");
    const bytes = fromBase64(data);
    const plain = new Uint8Array(await crypto.subtle.decrypt(
      {name:"AES-GCM",iv:bytes.subarray(0,12),additionalData:domain},encryption,bytes.subarray(12)
    ));
    if (plain[0] !== 0 && plain[0] !== 1) throw Error("This copy uses an unsupported sync format.");
    const content = plain[0] === 1 ? await decompress(plain.subarray(1)) : plain.subarray(1);
    return JSON.parse(decoder.decode(content));
  }

  async function request(credentials,body,known) {
    const headers = {Authorization:"Bearer " + credentials.token};
    if (known) headers["If-None-Match"] = '"' + known + '"';
    if (body) headers["Content-Type"] = "application/json";
    let response;
    try {
      response = await fetch(ENDPOINT,{
        method:body ? "PUT" : "GET",headers,body:body && JSON.stringify(body),
        credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",
        signal:AbortSignal.timeout(12000)
      });
    } catch {
      throw Error("Can’t reach sync. Changes stay on this device.");
    }
    if (response.status === 304 || response.status === 409) return {status:response.status};
    if (response.status === 404) throw Error("Sync key not found. Check the key or try again after the server is updated.");
    if (response.status === 429) throw Error("Sync is busy. Try again in a minute.");
    if (response.status === 507) throw Error("Sync storage is full. Changes stay on this device.");
    if (response.status === 413) throw Error("This planner is too large to sync.");
    if (response.status === 503) throw Error("Sync storage isn’t connected. Changes stay on this device.");
    if (!response.ok) throw Error("Sync is unavailable. Changes stay on this device.");
    const result = await response.json();
    if (!REVISION.test(result.revision)) throw Error("The sync server returned an invalid reply.");
    return result;
  }

  function readConfig() {
    try {
      const config = JSON.parse(localStorage.getItem(STORAGE));
      if (config && KEY_FORMAT.test(config.key) && REVISION.test(config.revision) &&
          Number.isSafeInteger(config.syncedAt) && config.syncedAt >= 0) return config;
    } catch { /* Local storage may be disabled. */ }
    return null;
  }

  function storeConfig(key,revision,syncedAt) {
    localStorage.setItem(STORAGE,JSON.stringify({key,revision,syncedAt}));
  }

  function sameConfig(config) {
    const current = readConfig();
    return current?.key === config.key && current.revision === config.revision;
  }

  function create({getState,normalize,apply,canApply,onStatus,onNewerCopy}) {
    let timer, busy = false, queued = false, status = "", cachedKey, cachedCredentials;

    function credentials(key) {
      if (key !== cachedKey) {
        cachedKey = key;
        cachedCredentials = keys(key);
      }
      return cachedCredentials;
    }

    function schedule(delay = 750) {
      if (!readConfig()) return;
      clearTimeout(timer);
      timer = setTimeout(check,delay);
    }

    function setStatus(value) {
      status = value;
      onStatus();
    }

    async function run(action) {
      if (busy) return false;
      busy = true;
      setStatus("Syncing…");
      try {
        const nextStatus = await action();
        setStatus(nextStatus || "Synced");
        return true;
      } catch (error) {
        setStatus(error instanceof Error && error.name === "Error" ? error.message :
          "Couldn’t sync. Changes stay on this device.");
        return false;
      } finally {
        busy = false;
        onStatus();
        if (queued) {
          queued = false;
          schedule();
        }
      }
    }

    async function readRemote(result,encryption) {
      try {
        const record = await decrypt(result.data,encryption);
        if (!Number.isSafeInteger(record.editedAt) || record.editedAt < 0) throw Error("Invalid edit time");
        return normalize(record);
      } catch {
        throw Error("Couldn’t read the synced copy. Check that this browser is up to date.");
      }
    }

    function check() {
      clearTimeout(timer);
      const config = readConfig();
      if (!config) return;
      if (busy) {
        queued = true;
        return;
      }
      if (!canApply()) return;
      return run(async () => {
        const secret = await credentials(config.key);
        const local = getState();
        const stamp = local.editedAt;
        const result = await request(secret,null,config.revision);
        if (!sameConfig(config) || !canApply()) return;
        if (getState().editedAt !== stamp) {
          queued = true;
          return "Changes pending";
        }

        const dirty = stamp > config.syncedAt;
        const remote = result.status === 304 ? null : await readRemote(result,secret.encryption);
        if (!sameConfig(config) || !canApply()) return;
        if (getState().editedAt !== stamp) {
          queued = true;
          return "Changes pending";
        }
        if (remote && (!dirty || remote.editedAt >= stamp)) {
          apply(remote);
          storeConfig(config.key,result.revision,remote.editedAt);
          if (dirty && stamp !== remote.editedAt) onNewerCopy();
          return;
        }

        if (!dirty) return;
        const data = await encrypt(local,secret.encryption);
        if (!sameConfig(config)) return;
        if (getState().editedAt !== stamp) {
          queued = true;
          return "Changes pending";
        }
        const saved = await request(secret,{base:remote ? result.revision : config.revision,data});
        if (!sameConfig(config)) return;
        if (saved.status === 409) {
          queued = true;
          return "Changes pending";
        }
        storeConfig(config.key,saved.revision,stamp);
        if (getState().editedAt !== stamp) {
          queued = true;
          return "Changes pending";
        }
      });
    }

    async function start() {
      if (readConfig()) return false;
      return run(async () => {
        if (!globalThis.crypto?.subtle) throw Error("Open the planner in a browser that supports encrypted sync.");
        const key = "pln_" + toBase64(crypto.getRandomValues(new Uint8Array(32)));
        const secret = await credentials(key);
        const local = getState();
        const stamp = local.editedAt;
        const data = await encrypt(local,secret.encryption);
        const result = await request(secret,{base:null,data});
        if (result.status === 409) throw Error("Couldn’t create a key. Try again.");
        if (readConfig()) throw Error("This browser is already connected.");
        storeConfig(key,result.revision,stamp);
        if (getState().editedAt !== stamp) queued = true;
      });
    }

    async function join(key) {
      if (readConfig()) return false;
      return run(async () => {
        const secret = await credentials(key);
        const stamp = getState().editedAt;
        const result = await request(secret);
        const remote = await readRemote(result,secret.encryption);
        if (readConfig() || getState().editedAt !== stamp) {
          throw Error("This planner changed while connecting. Try again.");
        }
        storeConfig(key,result.revision,remote.editedAt);
        try { apply(remote); }
        catch (error) {
          localStorage.removeItem(STORAGE);
          throw error;
        }
      });
    }

    function disconnect() {
      if (busy) return;
      localStorage.removeItem(STORAGE);
      clearTimeout(timer);
      queued = false;
      cachedKey = cachedCredentials = undefined;
      setStatus("");
    }

    window.addEventListener("storage",event => {
      if (event.key === STORAGE) {
        setStatus("");
        schedule(0);
      }
    });
    window.addEventListener("online",() => schedule(0));
    window.addEventListener("focus",() => schedule(100));
    document.addEventListener("visibilitychange",() => { if (!document.hidden) schedule(100); });
    setInterval(() => { if (!document.hidden) schedule(0); },30000);
    schedule(200);
    return {check,start,join,disconnect,schedule,config:readConfig,
      status:() => status,busy:() => busy};
  }

  return {create};
})();
