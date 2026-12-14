const $ = (selector) => document.querySelector(selector);
const statuses = new Set(["PASS", "FAIL", "UNMEASURED", "BLOCKED", "INCONCLUSIVE"]);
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
    body: encoded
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
fetch("/api/veridex?selftest=1")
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
