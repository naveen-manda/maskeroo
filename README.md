# Maskeroo

Public site: [https://maskeroo.com](https://maskeroo.com)

Maskeroo hides private details in text before you ask an AI, then restores those details in the answer on your device.

It runs as a website and as a Chrome extension. The website cannot read another site, so you paste the prompt and the answer yourself. The extension can check a supported AI chat as you paste, type, or send, and it can restore the latest answer in Maskeroo's own panel.

Detection can miss private details. Read the safe text before you send it. Images and files are not read yet.

## What stays on the device

The page and the extension are built so they cannot open a network connection while they check text. The security rule is `connect-src 'none'`.

The name model ships with the build. It does not download weights at runtime.

## Build

You need Node.js 20 or newer.

```bash
npm install
npm test
```

That writes the website to `dist/web` and the unpacked extension to `dist/extension`.

To open the website locally:

```bash
npm start
```

Then visit `http://127.0.0.1:4173`.

The public website is the files in `dist/web`.

## Load the extension

1. Run `npm test`.
2. Open `chrome://extensions`.
3. Turn on Developer mode.
4. Choose **Load unpacked** and select `dist/extension`.
5. Open a supported AI chat and reload the tab.

On first use, Maskeroo asks before it reads the chat. Checking stays off until you choose **Start checking**.

## Supported chats

The extension runs on ChatGPT, Claude, Gemini, Microsoft Copilot, Bing Chat, Perplexity, DeepSeek, Grok, Poe, Meta AI, Mistral, Qwen, and You.com. Host pages change. If a chat box is not found, the badge stays hidden.

## Privacy

Read [https://maskeroo.com/privacy.html](https://maskeroo.com/privacy.html) or [web/privacy.html](web/privacy.html). The extension reads chat text on the listed sites, keeps the label map in Chrome session storage, and keeps the always-hide word list in local storage. It does not send that text to Maskeroo.

## License

Maskeroo is licensed under the Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
