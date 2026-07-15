importScripts('common.js');

const ALARM_NAME = 'poll-repos';

chrome.runtime.onInstalled.addListener(() => {
  initAlarm().then(() => runCheck());
});

chrome.runtime.onStartup.addListener(() => {
  initAlarm().then(() => runCheck());
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) runCheck();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'settings-updated') {
    initAlarm().then(() => runCheck()).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'run-check-now') {
    runCheck().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'acknowledge-item') {
    acknowledgeItem(msg.item).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === 'acknowledge-all') {
    acknowledgeAll(msg.items).then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});

async function initAlarm() {
  const settings = await getSettings();
  const period = Math.max(1, settings.pollMinutes || 5);
  await chrome.alarms.clear(ALARM_NAME);
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: period, delayInMinutes: 0.1 });
}

async function runCheck() {
  const settings = await getSettings();
  if (!settings.token || !settings.repos || settings.repos.length === 0) {
    await setPending([]);
    await updateBadge(0);
    return;
  }

  const baseline = await getBaseline();
  const acknowledged = await getAcknowledged();
  const previousPending = await getPending();
  const previousKeys = new Set(previousPending.map((p) => p.key));

  const allItems = [];
  const errors = [];

  for (const repo of settings.repos) {
    const repoKey = `${repo.owner}/${repo.repo}`;
    try {
      const items = await githubFetch(
        `/repos/${repo.owner}/${repo.repo}/issues?state=open&sort=updated&direction=desc&per_page=50`,
        settings.token
      );
      const isFirstPoll = !baseline[repoKey];

      for (const item of items) {
        const type = item.pull_request ? 'pr' : 'issue';
        const itemKey = `${repoKey}#${item.number}`;

        if (isFirstPoll) {
          // Establish a baseline on first sight of a repo so we don't flood
          // the user with every pre-existing open issue/PR.
          acknowledged[itemKey] = item.updated_at;
          continue;
        }

        const ackTime = acknowledged[itemKey];
        if (!ackTime || new Date(item.updated_at) > new Date(ackTime)) {
          allItems.push({
            key: itemKey,
            owner: repo.owner,
            repo: repo.repo,
            number: item.number,
            title: item.title,
            type,
            url: item.html_url,
            updated_at: item.updated_at,
            author: item.user && item.user.login,
          });
        }
      }

      baseline[repoKey] = true;
    } catch (err) {
      errors.push(`${repoKey}: ${err.message}`);
    }
  }

  await setBaseline(baseline);
  await setAcknowledged(acknowledged);

  allItems.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
  await setPending(allItems);
  await updateBadge(allItems.length);

  const newItems = allItems.filter((i) => !previousKeys.has(i.key));
  if (newItems.length > 0) {
    notifyNewActivity(newItems, allItems.length);
  }

  if (errors.length > 0) {
    console.warn('GitHub Repo Watcher errors:', errors);
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setBadgeBackgroundColor({ color: '#e36209' });
  }
}

async function updateBadge(count) {
  if (count > 0) {
    chrome.action.setBadgeText({ text: String(count) });
    chrome.action.setBadgeBackgroundColor({ color: '#d73a49' });
  } else {
    chrome.action.setBadgeText({ text: '•' });
    chrome.action.setBadgeBackgroundColor({ color: '#28a745' });
  }
}

function notifyNewActivity(newItems, totalCount) {
  const title = newItems.length === 1 ? newItems[0].title : `${newItems.length} new updates`;
  const message =
    newItems.length === 1
      ? `${newItems[0].owner}/${newItems[0].repo} #${newItems[0].number}`
      : `${totalCount} item(s) waiting for your attention`;
  chrome.notifications.create({
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: `GitHub Repo Watcher: ${title}`,
    message,
  });
}

async function acknowledgeItem(item) {
  const acknowledged = await getAcknowledged();
  acknowledged[item.key] = item.updated_at;
  await setAcknowledged(acknowledged);

  const pending = await getPending();
  const updated = pending.filter((p) => p.key !== item.key);
  await setPending(updated);
  await updateBadge(updated.length);
}

async function acknowledgeAll(items) {
  const acknowledged = await getAcknowledged();
  for (const item of items) {
    acknowledged[item.key] = item.updated_at;
  }
  await setAcknowledged(acknowledged);
  await setPending([]);
  await updateBadge(0);
}
