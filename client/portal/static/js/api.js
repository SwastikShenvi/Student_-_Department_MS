/*
 
 *
 * One small wrapper around the Fetch API, used consistently by every
 * other script — this is the only file that knows the backend's base URL
 * and how to build a request. Everything else calls apiGet/apiPost/
 * apiPut/apiPatch/apiDelete and gets back parsed JSON, or a thrown
 * ApiError carrying the backend's field-level messages.
 */
const API_BASE = window.API_BASE_URL || "http://127.0.0.1:8000/api";

class ApiError extends Error {
  constructor(status, data) {
    super(`API request failed with status ${status}`);
    this.status = status;
    this.data = data;
  }
}

async function request(method, path, body) {
  const options = { method, headers: { "Content-Type": "application/json" } };
  if (body !== undefined) options.body = JSON.stringify(body);

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, options);
  } catch (networkError) {
    throw new ApiError(0, { detail: "Could not reach the server. Check your connection and that the API is running." });
  }

  if (response.status === 204) return null;

  let data = null;
  try {
    data = await response.json();
  } catch (parseError) {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(response.status, data || { detail: `Request failed (${response.status})` });
  }
  return data;
}

const apiGet = (path) => request("GET", path);
const apiPost = (path, body) => request("POST", path, body);
const apiPut = (path, body) => request("PUT", path, body);
const apiPatch = (path, body) => request("PATCH", path, body);
const apiDelete = (path) => request("DELETE", path);

/*
 * Toast lifecycle: append hidden -> animate in on the next frame -> hold
 * -> animate out -> remove from the DOM. The two CSS classes do all the
 * visual work; this just times them.
 */
function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("toast-visible"));
  setTimeout(() => {
    toast.classList.remove("toast-visible");
    toast.classList.add("toast-hiding");
    setTimeout(() => toast.remove(), 250);
  }, 3800);
}

/* Plain state text (used for empty/error/success states — no spinner). */
function setState(elementId, message, type = "info") {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message || "";
  el.className = `state-message${message ? " state-" + type : ""}`;
}

/* Same as setState but prefixes a small spinning indicator — used only
   while a request is actually in flight. */
function setLoading(elementId, message = "Loading...") {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.className = "state-message state-info";
  el.innerHTML = `<span class="spinner"></span>${message}`;
}

function renderFieldErrors(formElement, errorData) {
  formElement.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
  if (!errorData || typeof errorData !== "object") return;

  let shownAny = false;
  for (const [field, messages] of Object.entries(errorData)) {
    const target = formElement.querySelector(`[data-error-for="${field}"]`);
    const text = Array.isArray(messages) ? messages.join(" ") : String(messages);
    if (target) {
      target.textContent = text;
      shownAny = true;
    }
  }
  if (!shownAny) {
    showToast(errorData.detail || "Something went wrong. Please check your input and try again.", "error");
  }
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value ?? "";
  return div.innerHTML;
}