const DEFAULT_SETTINGS = { token: '', repos: [], pollMinutes: 5 };

function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ settings: DEFAULT_SETTINGS }, (data) => resolve(data.settings));
  });
}

function setSettings(settings) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ settings }, resolve);
  });
}

function getPending() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ pending: [] }, (data) => resolve(data.pending));
  });
}

function setPending(pending) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ pending }, resolve);
  });
}

function getAcknowledged() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ acknowledged: {} }, (data) => resolve(data.acknowledged));
  });
}

function setAcknowledged(acknowledged) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ acknowledged }, resolve);
  });
}

function getBaseline() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ baseline: {} }, (data) => resolve(data.baseline));
  });
}

function setBaseline(baseline) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ baseline }, resolve);
  });
}

async function githubFetch(path, token) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub API ${res.status} for ${path}: ${body.slice(0, 200)}`);
  }
  return res.json();
}
