async function render() {
  const pending = await getPending();
  const list = document.getElementById('list');
  const empty = document.getElementById('empty');
  const count = document.getElementById('count');
  list.innerHTML = '';
  count.textContent = pending.length > 0 ? String(pending.length) : '';

  if (pending.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  for (const item of pending) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = item.url;
    const typeSpan = `<span class="badge-type ${item.type === 'pr' ? 'type-pr' : 'type-issue'}">${item.type === 'pr' ? 'PR' : 'Issue'}</span>`;
    a.innerHTML = `${typeSpan}${escapeHtml(item.title)}<div class="meta">${escapeHtml(item.owner)}/${escapeHtml(item.repo)} #${item.number} · updated ${timeAgo(item.updated_at)}</div>`;
    a.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: item.url });
      chrome.runtime.sendMessage({ type: 'acknowledge-item', item });
      li.remove();
      updateCountAfterRemoval();
    });
    li.appendChild(a);
    list.appendChild(li);
  }
}

function updateCountAfterRemoval() {
  const list = document.getElementById('list');
  const count = document.getElementById('count');
  const empty = document.getElementById('empty');
  const remaining = list.children.length;
  count.textContent = remaining > 0 ? String(remaining) : '';
  if (remaining === 0) empty.style.display = 'block';
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

document.getElementById('refresh').addEventListener('click', async () => {
  const btn = document.getElementById('refresh');
  btn.disabled = true;
  btn.textContent = 'Refreshing…';
  await chrome.runtime.sendMessage({ type: 'run-check-now' });
  await render();
  btn.disabled = false;
  btn.textContent = 'Refresh';
});

document.getElementById('open-all').addEventListener('click', async () => {
  const pending = await getPending();
  for (const item of pending) {
    chrome.tabs.create({ url: item.url });
  }
  await chrome.runtime.sendMessage({ type: 'acknowledge-all', items: pending });
  await render();
});

document.getElementById('open-options').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

render();
