# Learning Arabic Story Builder

A local React + Vite + TypeScript app with a Node/Express API for learning spoken Levantine Arabic from approved vocabulary.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and set your OpenAI API key:

```bash
OPENAI_API_KEY=your_key_here
```

3. Start the app:

```bash
npm run dev
```

The API runs on port `8787`; Vite prints the local web URL in the terminal.

## Notes

Runtime user data is stored locally under `data/` and is intentionally not committed.
