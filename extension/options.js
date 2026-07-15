let repos = [];

function renderRepos() {
  const container = document.getElementById('repos');
  container.innerHTML = '';
  repos.forEach((repo, idx) => {
    const row = document.createElement('div');
    row.className = 'repo-row';
    row.innerHTML = `
      <input type="text" data-idx="${idx}" data-field="owner" placeholder="owner" value="${escapeAttr(repo.owner)}" />
      <input type="text" data-idx="${idx}" data-field="repo" placeholder="repo" value="${escapeAttr(repo.repo)}" />
      <button class="remove" data-idx="${idx}">✕</button>
    `;
    container.appendChild(row);
  });

  container.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      repos[idx][field] = e.target.value.trim();
    });
  });

  container.querySelectorAll('button.remove').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const idx = Number(e.target.dataset.idx);
      repos.splice(idx, 1);
      renderRepos();
    });
  });
}

function escapeAttr(str) {
  return (str || '').replace(/"/g, '&quot;');
}

document.getElementById('add-repo').addEventListener('click', () => {
  repos.push({ owner: '', repo: '' });
  renderRepos();
});

document.getElementById('save').addEventListener('click', async () => {
  const token = document.getElementById('token').value.trim();
  const interval = Math.max(1, Number(document.getElementById('interval').value) || 5);
  const cleanRepos = repos
    .map((r) => ({ owner: r.owner.trim(), repo: r.repo.trim() }))
    .filter((r) => r.owner && r.repo);

  await setSettings({ token, repos: cleanRepos, pollMinutes: interval });
  chrome.runtime.sendMessage({ type: 'settings-updated' });

  const status = document.getElementById('status');
  status.textContent = 'Saved.';
  setTimeout(() => (status.textContent = ''), 2000);
});

(async function init() {
  const settings = await getSettings();
  document.getElementById('token').value = settings.token || '';
  document.getElementById('interval').value = settings.pollMinutes || 5;
  repos = settings.repos && settings.repos.length > 0 ? settings.repos.map((r) => ({ ...r })) : [{ owner: '', repo: '' }];
  renderRepos();
})();
