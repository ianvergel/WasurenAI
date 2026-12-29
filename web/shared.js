window.WASUREN_CONFIG = {
  GOOGLE_CLIENT_ID: "411862982151-iar3ckis7qicjfucc61j938lt8nghoql.apps.googleusercontent.com",
  ALLOWED_HR_DOMAIN: "awsys-i.com",
  ADMIN_EMAILS: ["krisper.caro@awsys-i.com", "ian.canete@awsys-i.com", "erl.montano@awsys-i.com"],
  DEMO_USER_EMAIL: "demo.user@awsys-i.com",
  APPS_SCRIPT_URL: "https://script.google.com/a/macros/awsys-i.com/s/AKfycbxmRCx9pJrJe0sB0HfjUluIIgHBWat2UJzyLckRxSB4OQfDCAKIOz7r6m7p125oacXy/exec",
  PORTAL_API_URL: "https://script.google.com/macros/s/AKfycbxyHRv-o776DS0eidI-TN2tAlAxgrJ_p2yjk2_3CTxCuNNmRXRrOt794xWLz1X3E5gb/exec",
  STORAGE_KEY: "wasurenai_state_v1"
};

function defaultState() {
  const demoInviteId = "demo-invite-1";
  return {
    categories: ["General Onboarding"],
    tasks: [
      {
        id: "t-1",
        category: "General Onboarding",
        title: "Government ID & Tax Form",
        description: "Upload a clear scan of your valid ID and signed tax form."
      }
    ],
    invites: {
      [demoInviteId]: { id: demoInviteId, label: "Sample Applicant", category: "General Onboarding" }
    },
    applicants: {}
  };
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(window.WASUREN_CONFIG.STORAGE_KEY)) || defaultState();
  } catch {
    return defaultState();
  }
}

function saveState(state) {
  localStorage.setItem(window.WASUREN_CONFIG.STORAGE_KEY, JSON.stringify(state));
}

function getAccountRole(email) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const admins = (window.WASUREN_CONFIG.ADMIN_EMAILS || []).map(v => String(v).trim().toLowerCase());
  if (admins.includes(normalizedEmail)) return "admin";
  const state = loadState();
  const role = state.accountRoles?.[normalizedEmail];
  return ["admin", "hr", "user"].includes(role) ? role : "user";
}

function setAccountRole(email, role) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail || !["admin", "hr", "user"].includes(role)) return false;
  const state = loadState();
  state.accountRoles = state.accountRoles || {};
  state.accountRoles[normalizedEmail] = role;
  saveState(state);
  return true;
}

function parseJwt(token) {
  const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(decodeURIComponent(atob(base64).split("").map(c =>
    "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)
  ).join("")));
}

function fileToPayload(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({
      name: file.name,
      type: file.type || "application/octet-stream",
      dataUrl: reader.result
    });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function apiCall(action, payload = {}, idToken = "") {
  const isPortalRequest = String(action || "").startsWith("portal.");

  if (isPortalRequest && window.google && window.google.script && window.google.script.run) {
    return new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler(resolve)
        .withFailureHandler(err => reject(new Error(err && err.message ? err.message : String(err))))
        .portalServerCall({ action, idToken, ...payload });
    });
  }

  const url = isPortalRequest
    ? window.WASUREN_CONFIG.PORTAL_API_URL
    : window.WASUREN_CONFIG.APPS_SCRIPT_URL;
  if (!url) return { demo: true };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, idToken, ...payload })
  });
  return res.json();
}

function portalBridgeCall(url, payload) {
  return new Promise((resolve, reject) => {
    const nonce = window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : "portal-" + Date.now() + "-" + Math.random().toString(36).slice(2);
    const frame = document.createElement("iframe");
    frame.name = "portal-bridge-" + nonce;
    frame.hidden = true;

    const form = document.createElement("form");
    form.method = "POST";
    form.target = frame.name;
    form.action = url + (url.includes("?") ? "&" : "?") + "bridge=1";

    const field = document.createElement("input");
    field.type = "hidden";
    field.name = "payload";
    field.value = JSON.stringify({ ...payload, nonce });
    form.appendChild(field);

    const allowedOrigins = [
      "https://script.google.com",
      "https://script.googleusercontent.com"
    ];

    const finish = (error, result) => {
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      form.remove();
      frame.remove();
      if (error) reject(error);
      else resolve(result);
    };

    const onMessage = event => {
      if (!allowedOrigins.includes(event.origin)) return;
      const message = event.data;
      if (!message || message.nonce !== nonce) return;
      finish(null, message.result);
    };

    const timer = window.setTimeout(() => {
      finish(new Error("Portal request timed out. Check the portal Apps Script deployment."));
    }, 30000);

    window.addEventListener("message", onMessage);
    document.body.appendChild(frame);
    document.body.appendChild(form);

    try {
      form.submit();
    } catch (error) {
      finish(error);
    }
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
