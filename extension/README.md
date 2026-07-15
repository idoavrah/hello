# GitHub Repo Watcher

Chrome extension that polls chosen GitHub repos' issues/PRs and flags anything
with new activity since you last looked.

## Install (unpacked)

1. Go to `chrome://extensions`, enable **Developer mode**.
2. Click **Load unpacked** and select this `extension/` folder.
3. Click the toolbar icon → **Settings**.
4. Paste a GitHub [Personal Access Token](https://github.com/settings/tokens)
   (fine-grained or classic; needs `repo` scope for private repos, no scope
   needed for public-only), add repos as `owner` / `repo`, and save.

## How it works

- Every N minutes (default 5, configurable), the background service worker
  fetches each repo's open issues and PRs (`GET /repos/:owner/:repo/issues`,
  which GitHub's API returns for both).
- The first poll for a repo just records a baseline — nothing is flagged yet,
  so you don't get flooded by every pre-existing open item.
- After that, any issue/PR whose `updated_at` moves forward is "pending."
- The toolbar badge shows a green dot when nothing's pending, and a red
  number (count of pending items) otherwise. A desktop notification also
  fires when new pending items appear.
- Clicking the icon opens a popup listing pending items; clicking one opens
  it in a new tab and marks it as read. **Open all** opens every pending item
  at once and marks them all as read.

## Notes / limitations

- "New activity" is defined as GitHub's `updated_at` changing on an open
  issue or PR (comments, labels, edits, etc. all bump it) — not specifically
  "someone is waiting on you."
- The PAT is stored in `chrome.storage.local`, unencrypted, local to your
  browser profile.
- Uses the unauthenticated-safe issues list endpoint; very large repos are
  capped at the last 50 updated open items per poll.
