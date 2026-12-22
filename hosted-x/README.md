---
title: Socialworth X agent
emoji: 🔎
colorFrom: indigo
colorTo: purple
sdk: gradio
sdk_version: 5.49.1
app_file: app.py
license: mit
pinned: false
---

Hosted open-source experiment for [Socialworth](https://github.com/ashugh12/socialworth). Opens a public X profile through a fresh, isolated Chromium browser. Freefall's Linux screen capture and change detection verify the visible browser surface, and Agent Reach's explicit public-web search supplements public post discovery. The worker reports only observed, authored posts and visible counters; missing data stays missing. It stops when access is restricted. No X account, cookies, or user credentials are stored.

The public demo is bounded and runs one analysis at a time. This is an experimental browser/evidence connector and access to X may be unavailable. An individual post view count is a public displayed metric.

## Running the isolated test

`Dockerfile` is the small HTTP worker for a Linux host with Chromium and Xvfb. Build with the `hosted-x` directory as its context. POST `{"profile":"@username"}` to `/api/x/analyze`; the result includes observed evidence, coverage and an isolated screen preview when available. The HTTP worker responds to one analysis at a time, accepts only X profile handles, and has no authenticated browser state.

The repository's `Hosted X evidence test` workflow runs on a GitHub-hosted Ubuntu runner. It verifies the public HTML parser using a fixture before sending a real HTTP request to the independently hosted test worker. Missing live X engagement deliberately fails the final assertion. It publishes a concise diagnostic result and does not retain screen images or raw post text.
