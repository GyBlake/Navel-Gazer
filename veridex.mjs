import { createVerificationReceipt } from "./src/veridex.mjs";
import { classifyMediaFile, mediaEvidenceChecks, VERIDEX_MEDIA_LIMITS } from "./src/veridex-media.mjs";
const $ = (selector) => document.querySelector(selector);
const receipts = [];
const statusClass = (value) => String(value || "invalid").toLowerCase();

function render() {
  const checks = receipts.flatMap((receipt) => receipt.checks);
  $("#receipt-count").textContent = String(receipts.length);
  $("#check-count").textContent = String(checks.length);
  const measured = checks.filter((check) => !["UNMEASURED", "INCONCLUSIVE"].includes(check.status));
  $("#pass-rate").textContent = measured.length
    ? Math.round((measured.filter((check) => check.status === "PASS").length / measured.length) * 100) + "%"
    : "—";
  $("#open-count").textContent = String(checks.filter((check) => ["UNMEASURED", "INCONCLUSIVE"].includes(check.status)).length);

  const list = $("#receipt-list");
  list.replaceChildren();
  if (!receipts.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    const symbol = document.createElement("span");
    symbol.textContent = "◌";
    const title = document.createElement("strong");
    title.textContent = "Your evidence register is clear.";
    const description = document.createElement("p");
    description.textContent = "Imported receipts will appear here with their status, timestamp, and individual checks.";
    empty.append(symbol, title, description);
    list.append(empty);
    return;
  }

  for (const receipt of receipts) {
    const node = $("#receipt-template").content.firstElementChild.cloneNode(true);
    node.querySelector(".receipt-subject").textContent = receipt.subject;
    node.querySelector(".receipt-time").textContent = new Date(receipt.observedAt).toLocaleString();
    const tag = node.querySelector(".receipt-status");
    tag.textContent = receipt.status;
    tag.classList.add(statusClass(receipt.status));
    const summary = receipt.aggregateMatch === false
      ? "Engine-computed status is " + receipt.aggregateExpected + "; imported status was " + String(receipt.declaredStatus) + ". The receipt's declared outcome does not match its checks."
      : receipt.imported
        ? "Receipt structure and status aggregation were validated by the Veridex engine. The underlying evidence has not been independently authenticated."
        : receipt.localMedia
          ? "Receipt assembled locally by the shared Veridex engine. File bytes, fingerprints, names, and metadata were not sent to the hosted receipt API."
          : "Receipt returned by the live Veridex engine.";
    node.querySelector(".receipt-summary").textContent = summary;
    node.querySelector(".check-total").textContent = receipt.checks.length + " checks";
    const checksNode = node.querySelector(".checks");
    for (const check of receipt.checks) {
      const row = document.createElement("div");
      row.className = "check";
      const name = document.createElement("strong");
      name.textContent = check.id;
      const badge = document.createElement("b");
      badge.className = "tag " + statusClass(check.status);
      badge.textContent = check.status;
      const detail = document.createElement("p");
      detail.textContent = check.detail;
      row.append(name, badge, detail);
      checksNode.append(row);
    }
    list.append(node);
  }
}

async function apiRequest(body) {
  const encoded = JSON.stringify(body);
  if (new TextEncoder().encode(encoded).byteLength > 128_000) {
    throw new Error("Request exceeds the 128 KB limit. Reduce the JSON payload and try again.");
  }
  const response = await fetch("/api/veridex", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: encoded,
    signal: AbortSignal.timeout(15000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Veridex API request failed.");
  return data;
}

function showResult(receipt, detail) {
  const result = $("#live-result");
  result.replaceChildren();
  const title = document.createElement("strong");
  title.textContent = receipt.subject;
  const badge = document.createElement("b");
  badge.className = "tag " + statusClass(receipt.status);
  badge.textContent = receipt.status;
  const note = document.createElement("p");
  note.textContent = detail;
  const pre = document.createElement("pre");
  pre.setAttribute("aria-label", "Verification receipt JSON");
  pre.textContent = JSON.stringify(receipt, null, 2);
  result.append(title, badge, note, pre);
}

async function loadReceipt(file) {
  if (!file) return;
  const notice = $("#notice");
  if (file.size > 128_000) {
    notice.textContent = "Receipt not loaded: file exceeds the 128 KB request limit.";
    return;
  }
  notice.textContent = "Checking imported receipt with the Veridex engine…";
  try {
    const parsed = JSON.parse(await file.text());
    const result = await apiRequest({ operation: "inspect-receipt", input: parsed });
    const receipt = {
      ...result.receipt,
      imported: true,
      declaredStatus: result.declaredStatus,
      aggregateExpected: result.expectedStatus,
      aggregateMatch: result.statusMatches
    };
    receipts.unshift(receipt);
    render();
    notice.textContent = result.statusMatches
      ? "Imported receipt validated by the Veridex engine. Its underlying evidence has not been independently authenticated."
      : "Imported receipt reviewed, but its declared status does not match the status computed by the Veridex engine.";
  } catch (error) {
    notice.textContent = "Receipt not loaded: " + error.message;
  }
}

const receiptInput = $("#receipt-file");
const dropzone = $("#dropzone");
$("#choose-receipt").addEventListener("click", () => receiptInput.click());
dropzone.addEventListener("click", () => receiptInput.click());
dropzone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    receiptInput.click();
  }
});
receiptInput.addEventListener("change", () => {
  loadReceipt(receiptInput.files[0]);
  receiptInput.value = "";
});
for (const eventName of ["dragenter", "dragover"]) {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("is-dragging");
  });
}
for (const eventName of ["dragleave", "drop"]) {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("is-dragging");
  });
}
dropzone.addEventListener("drop", (event) => loadReceipt(event.dataTransfer.files[0]));

const operation = $("#live-operation");
const payload = $("#live-payload");
const runButton = $("#run-verification");
runButton.addEventListener("click", async () => {
  runButton.disabled = true;
  runButton.textContent = "Verifying…";
  $("#notice").textContent = "Request sent to the Veridex engine…";
  try {
    const input = JSON.parse(payload.value);
    const data = await apiRequest({ operation: operation.value, input });
    receipts.unshift({ ...data.receipt, aggregateMatch: true });
    render();
    showResult(data.receipt, data.check.detail);
    $("#notice").textContent = "The repository Veridex engine returned this verification receipt.";
  } catch (error) {
    const result = $("#live-result");
    result.replaceChildren();
    const message = document.createElement("p");
    message.className = "error-message";
    message.setAttribute("role", "alert");
    message.textContent = "Verification not completed: " + error.message;
    result.append(message);
    $("#notice").textContent = "No receipt created. " + error.message;
  } finally {
    runButton.disabled = false;
    runButton.textContent = "Run verification";
  }
});

const mode = $(".mode");
fetch("/api/veridex?selftest=1", { signal: AbortSignal.timeout(10000) })
  .then((response) => {
    if (!response.ok) throw new Error("Engine health request failed.");
    return response.json();
  })
  .then((data) => {
    const healthy = data.available && data.selfTest?.status === "PASS";
    mode.textContent = healthy ? "VERIDEX ONLINE · SELF-TEST PASS" : "ENGINE CHECK FAILED";
    mode.classList.toggle("is-unavailable", !healthy);
  })
  .catch(() => {
    mode.textContent = "ENGINE UNAVAILABLE";
    mode.classList.add("is-unavailable");
  });

render();


// Multimodal intake is deliberately local-first. The browser computes fingerprints
// and extracts only metadata exposed by native browser APIs; semantic analysis stays UNMEASURED.
const mediaInput = $("#media-files");
const mediaDrop = $("#media-dropzone");
const mediaAssets = $("#media-assets");
const mediaNotice = $("#media-notice");
let latestMediaReceipt = null;
let mediaBusy = false;
const localWorkspace = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const analyzerStatus = localWorkspace
  ? fetch("/api/analyzer-status", { signal: AbortSignal.timeout(5000) }).then(response => {
    if (!response.ok) throw new Error("Local analyzer status unavailable.");
    return response.json();
  }).catch(() => null)
  : Promise.resolve(null);

if (localWorkspace) {
  analyzerStatus.then(status => {
    if (!status) {
      mediaNotice.textContent = "Local analyzer status unavailable. Browser fingerprinting is still available.";
      return;
    }
    if (status.provider === "ollama") {
      const modelReady = (status.models || []).some(model => model === status.selectedModel || model.startsWith(status.selectedModel + ":"));
      mediaNotice.textContent = status.localRuntimeAvailable
        ? (modelReady ? "Local Ollama connected · " + status.selectedModel + ". Files stay on this device." : "Ollama is running, but " + status.selectedModel + " is not installed. Pull the model to enable semantic analysis.")
        : "Local Ollama is not running. Fingerprinting is available; semantic analysis remains UNMEASURED until the local model runtime is started.";
    } else if (status.provider === "openai-compatible" && status.hostedEnabled) {
      mediaNotice.textContent = "Hosted analysis is configured. You will be asked before prepared evidence is sent off this device.";
    } else {
      mediaNotice.textContent = "No analyzer is enabled. Browser fingerprinting remains available.";
    }
  });
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}
function hexDigest(buffer) {
  return [...new Uint8Array(buffer)].map(value => value.toString(16).padStart(2, "0")).join("");
}
async function readBrowserMetadata(file, modality) {
  if (modality === "image" && typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const metadata = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return metadata;
    } catch { return {}; }
  }
  if ((modality === "audio" || modality === "video") && typeof document.createElement("video").canPlayType === "function") {
    const url = URL.createObjectURL(file);
    try {
      return await new Promise(resolve => {
        const element = document.createElement(modality === "audio" ? "audio" : "video");
        let settled = false;
        let timer;
        const finish = value => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          element.onloadedmetadata = null;
          element.onerror = null;
          element.removeAttribute("src");
          element.load();
          URL.revokeObjectURL(url);
          resolve(value);
        };
        timer = setTimeout(() => finish({}), 8000);
        element.preload = "metadata";
        element.onloadedmetadata = () => finish({
          ...(Number.isFinite(element.duration) ? { durationSeconds: element.duration } : {}),
          ...(element.videoWidth && element.videoHeight ? { width: element.videoWidth, height: element.videoHeight } : {})
        });
        element.onerror = () => finish({});
        element.src = url;
      });
    } catch { URL.revokeObjectURL(url); return {}; }
  }
  if (modality === "document" && /\.(txt|md|csv|tsv|json|xml)$/i.test(file.name) && file.size <= 5 * 1024 * 1024) {
    try { return { textCharacters: (await file.text()).length }; } catch { return {}; }
  }
  return {};
}
function renderMediaAssets(assets) {
  mediaAssets.replaceChildren();
  for (const asset of assets) {
    const card = document.createElement("article");
    card.className = "media-asset";
    const heading = document.createElement("div");
    heading.className = "media-asset-head";
    const name = document.createElement("strong");
    name.textContent = asset.name;
    const kind = document.createElement("span");
    kind.textContent = asset.modality.toUpperCase();
    heading.append(name, kind);
    const facts = document.createElement("p");
    facts.textContent = [formatBytes(asset.size), asset.mime || "MIME unavailable", asset.sha256.slice(0, 16) + "…"].join(" · ");
    card.append(heading, facts);
    if (asset.metadata.width && asset.metadata.height) {
      const dimensions = document.createElement("p");
      dimensions.textContent = "Dimensions: " + asset.metadata.width + " × " + asset.metadata.height + " px";
      card.append(dimensions);
    }
    if (asset.metadata.durationSeconds !== undefined) {
      const duration = document.createElement("p");
      duration.textContent = "Duration: " + asset.metadata.durationSeconds.toFixed(2) + " seconds";
      card.append(duration);
    }
    if (asset.analysis) {
      const analysis = document.createElement("div");
      analysis.className = "media-analysis";
      const status = document.createElement("strong");
      status.textContent = "AI analysis: " + asset.analysis.status + " · " + (asset.analysis.provider || "local");
      analysis.append(status);
      const summary = document.createElement("p");
      summary.textContent = asset.analysis.analysis?.summary || asset.analysis.reason || "No model summary returned.";
      analysis.append(summary);
      for (const observation of (asset.analysis.analysis?.observations || []).slice(0, 5)) {
        const item = document.createElement("p");
        item.textContent = "• " + observation;
        analysis.append(item);
      }
      card.append(analysis);
    }
    mediaAssets.append(card);
  }
}
async function processMediaFiles(fileList) {
  const files = [...fileList];
  if (!files.length || mediaBusy) return;
  mediaBusy = true;
  $("#choose-media").disabled = true;
  try { await inspectMediaFiles(files); }
  finally {
    mediaBusy = false;
    $("#choose-media").disabled = false;
  }
}

async function inspectMediaFiles(files) {
  if (!files.length) return;
  if (files.length > VERIDEX_MEDIA_LIMITS.maxFiles) {
    mediaNotice.textContent = "Selection rejected: choose no more than " + VERIDEX_MEDIA_LIMITS.maxFiles + " files at a time.";
    return;
  }
  const tooLarge = files.find(file => file.size > VERIDEX_MEDIA_LIMITS.maxFileBytes);
  if (tooLarge) {
    mediaNotice.textContent = "Selection rejected: " + tooLarge.name + " exceeds the 100 MB per-file limit.";
    return;
  }
  if (!globalThis.crypto?.subtle) {
    mediaNotice.textContent = "Secure browser hashing is unavailable. Open Veridex in a secure browser context and try again.";
    return;
  }
  latestMediaReceipt = null;
  if ($("#download-media-receipt")) $("#download-media-receipt").disabled = true;
  const status = await analyzerStatus;
  let analyzeLocally = localWorkspace && status?.provider === "ollama" && status.localRuntimeAvailable;
  if (localWorkspace && status?.provider === "openai-compatible" && status.hostedEnabled) {
    analyzeLocally = window.confirm("Hosted analysis will send prepared text or images from this selected batch to the configured external provider. Continue? Cancel keeps evidence in browser-only intake.");
  }
  const assets = [];
  const checks = [];
  for (let index = 0; index < files.length; index++) {
    const file = files[index];
    mediaNotice.textContent = "Inspecting file " + (index + 1) + " of " + files.length + ": " + file.name;
    try {
      const classification = classifyMediaFile(file);
      const [digest, metadata] = await Promise.all([
        file.arrayBuffer().then(buffer => crypto.subtle.digest("SHA-256", buffer)).then(hexDigest),
        readBrowserMetadata(file, classification.modality)
      ]);
      const asset = {
        name: file.name, size: file.size, mime: file.type || "", modality: classification.modality,
        extension: classification.extension, sha256: digest, metadata
      };
      let semanticAnalysis = null;
      if (analyzeLocally && classification.recognized && file.size > 0) {
        try {
          const response = await fetch("/api/analyze", {
            method: "POST",
            headers: {
              "content-type": "application/octet-stream",
              "x-veridex-filename": encodeURIComponent(file.name),
              "x-veridex-mime": file.type || "",
              "x-veridex-modality": classification.modality
            },
            body: file,
            signal: AbortSignal.timeout(240000)
          });
          const payload = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(payload.error || "Local analyzer request failed.");
          semanticAnalysis = payload.result;
        } catch (error) {
          semanticAnalysis = { status: "UNMEASURED", reason: error?.message || "Local analyzer did not respond." };
        }
      }
      if (semanticAnalysis) asset.analysis = semanticAnalysis;
      assets.push(asset);
      const semanticDetail = semanticAnalysis?.analysis?.summary
        ? semanticAnalysis.analysis.summary.slice(0, 1500) + " Provider: " + semanticAnalysis.provider + ". Model output is advisory."
        : semanticAnalysis?.reason || "";
      checks.push(...mediaEvidenceChecks({
        name: String(index + 1) + "-" + file.name, classification, sha256: digest, metadata,
        semanticStatus: semanticAnalysis?.status || "UNMEASURED", semanticDetail
      }));
    } catch (error) {
      checks.push({
        id: "intake-" + (index + 1), status: "FAIL",
        detail: "Browser intake failed for " + file.name + ": " + (error?.message || "unknown error")
      });
    }
  }
  if (!checks.length) {
    mediaNotice.textContent = "No file could be inspected.";
    return;
  }
  try {
    // Execute the same canonical receipt engine in the browser. No filename,
    // digest, metadata or model observation is posted to the hosted API.
    const receipt = createVerificationReceipt({
      subject: "Multimedia intake · " + assets.length + " asset" + (assets.length === 1 ? "" : "s"),
      checks
    });
    latestMediaReceipt = receipt;
    receipts.unshift({ ...receipt, localMedia: true });
    render();
    renderMediaAssets(assets);
    const semanticChecks = checks.filter(check => check.id.startsWith("content-"));
    const analyzed = semanticChecks.filter(check => check.status === "INCONCLUSIVE").length;
    const unmeasured = semanticChecks.filter(check => check.status === "UNMEASURED").length;
    mediaNotice.textContent = assets.length + " asset(s) fingerprinted locally. Veridex generated a " + receipt.status + " local receipt. " +
      (localWorkspace ? analyzed + " AI analysis result(s) are INCONCLUSIVE; " + unmeasured + " remain UNMEASURED. Model output is advisory." : "Open the local workspace for private semantic analysis. No file or receipt metadata was sent to the hosted engine.");
    if (!$("#download-media-receipt")) {
      const button = document.createElement("button");
      button.id = "download-media-receipt";
      button.className = "upload media-export";
      button.type = "button";
      button.textContent = "Export intake receipt";
      button.addEventListener("click", () => {
        if (!latestMediaReceipt) return;
        const blob = new Blob([JSON.stringify(latestMediaReceipt, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "veridex-media-intake-receipt.json";
        link.click();
        URL.revokeObjectURL(url);
      });
      mediaNotice.insertAdjacentElement("afterend", button);
    }
    $("#download-media-receipt").disabled = false;
  } catch (error) {
    mediaNotice.textContent = "Files were fingerprinted locally, but the local receipt engine could not assemble the intake receipt: " + error.message;
    renderMediaAssets(assets);
  }
}
$("#choose-media").addEventListener("click", () => mediaInput.click());
mediaInput.addEventListener("change", () => {
  processMediaFiles(mediaInput.files);
  mediaInput.value = "";
});
for (const eventName of ["dragenter", "dragover"]) mediaDrop.addEventListener(eventName, event => {
  event.preventDefault(); mediaDrop.classList.add("is-dragging");
});
for (const eventName of ["dragleave", "drop"]) mediaDrop.addEventListener(eventName, event => {
  event.preventDefault(); mediaDrop.classList.remove("is-dragging");
});
mediaDrop.addEventListener("drop", event => processMediaFiles(event.dataTransfer.files));
