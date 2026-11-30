# BMIS 235 · HTML-4 Final · Path 2 (Full build)

**Name:** Conner White
**GU username:** cwhite10

My live page: (Cloudflare link goes here once it's connected)

Instructions: https://gu-27.github.io/html-module/html-4.html#full-build

## What's in this folder

- `index.html`: the home page (The Problem, My Tools, Did It Work?)
- `styles.css`: shared styles for every page
- `pdf-reader.html`: **Audio Reader**. Reads a PDF, link or pasted text aloud with highlighting and dyslexia-friendly reading settings
- `connect.html`: **Real-World Connector**. Turns a passage into its big idea plus everyday business examples from a college student's life (AI)
- `functions/api/fetch.js`: Cloudflare helper that opens links some sites block
- `functions/api/connect.js`: Cloudflare helper that calls Workers AI for the Connector
- `lib/`: PDF.js 3.11.174 (Mozilla, Apache 2.0), used to read PDFs

## Cloudflare setup for the Connector

Pages project → Settings → Bindings → Add → **Workers AI**, variable name `AI` → save, then redeploy.
