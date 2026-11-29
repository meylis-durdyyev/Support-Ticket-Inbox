# Support Ticket Inbox

**What happens when saving a ticket fails?**

[![Open live demo](https://img.shields.io/badge/Open-live%20demo-1E624C?style=for-the-badge)](https://meylis-durdyyev.github.io/Support-Ticket-Inbox/)
[![Build and publish](https://github.com/meylis-durdyyev/Support-Ticket-Inbox/actions/workflows/verify.yml/badge.svg)](https://github.com/meylis-durdyyev/Support-Ticket-Inbox/actions/workflows/verify.yml)

A React and TypeScript support queue with a Node REST API and a reproducible save failure.

## Try it in 60 seconds

[Launch the browser demo](https://meylis-durdyyev.github.io/Support-Ticket-Inbox/).

1. Open **Charged twice for one order** and change its status.
2. Select **Simulate a failed save**, then save. The draft stays on screen while the queue reflects the last confirmed status.
3. Select **Retry save**. The status updates after the server confirms it.

The hosted demo uses an in-browser mock. Run the local Node service to try the same workflow over HTTP. Open the server and inspect the `GET /api/tickets` and `PATCH /api/tickets/:id` requests in browser DevTools. Changes persist in the running server's memory and reset when it restarts. The downloadable standalone HTML uses an in-browser mock and browser storage.

Press Tab to move through the inbox. Activate a ticket with Enter to move focus to its details. **Back to queue** returns focus to the search field.

## Run locally

Use Node 24 and pnpm.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

For the full HTTP workflow, run `pnpm build:api` and `pnpm start:api`.
