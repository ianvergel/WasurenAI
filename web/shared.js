window.WASUREN_CONFIG = {
  GOOGLE_CLIENT_ID: "411862982151-iar3ckis7qicjfucc61j938lt8nghoql.apps.googleusercontent.com",
  ALLOWED_HR_DOMAIN: "awsys-i.com", // e.g., "awsys-i.com"
  APPS_SCRIPT_URL: "https://script.google.com/a/macros/awsys-i.com/s/AKfycbwaR0nBANNxBc0qJSjWZSLe9BaHz6UwjwsD8XvJxBFCEvaqnlezBwYBWvX57ukxwSNSmw/exec",  // Blank uses localStorage demo mode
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
  const url = window.WASUREN_CONFIG.APPS_SCRIPT_URL;
  if (!url) return { demo: true };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, idToken, ...payload })
  });
  return res.json();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}