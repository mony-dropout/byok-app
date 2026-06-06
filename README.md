# Local BYOK Chat

A simple local-first ChatGPT-style app for personal use with your OpenAI API key.

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## API Key Storage

The API key is stored in your browser `localStorage` under this app's local origin. It is not committed, logged, or stored on the server. For each message, the browser sends it to the local Next.js route at `/api/chat`, and that route sends the request to OpenAI with the official Node SDK.

## Models

The model dropdown includes:

- `gpt-5.5`
- `gpt-5.5-pro`
- `gpt-5.4`
- `gpt-5.4-mini`

You can type any custom model string in the model field. The selected model is saved per chat. If your account does not have access to a model, the UI will show a friendly model availability error.

## Web Search

When Web search is enabled for a chat, `/api/chat` calls the OpenAI Responses API with:

```ts
tools: [{ type: "web_search" }]
```

If the model and account return URL citation annotations, the app renders them under the assistant message. It does not invent citations when none are returned.

## Local Data

Chats, settings, and the API key are stored locally in browser `localStorage`. There is no database, Docker, or external service besides OpenAI. The Settings modal can export chats as JSON, import chats from JSON, clear chats, update or delete the key, and reset the default system prompt.

## Common Errors

- Invalid API key: update the key in Settings.
- Model unavailable: try another model string.
- Web search unavailable: turn Web search off or try a model/account that supports it.
- Rate limited: wait and retry.
- Network error: make sure `npm run dev` is still running and your internet connection works.
