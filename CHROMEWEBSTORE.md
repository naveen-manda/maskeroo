# Chrome Web Store listing

Use this copy in the Developer Dashboard. Keep it aligned with the privacy page and the built extension.

## Single purpose

Hide private details in AI chat prompts and restore those details locally in the answer.

## Short description

Hide private details before you ask AI, and put them back in the answer.

## Detailed description

Maskeroo checks the text you paste, type, or send on supported AI chat pages. When it finds private details, it lists them and can replace them with labels such as [EMAIL_1] before the message is sent.

After the AI answers, Restore shows the answer with your details put back. The restored text stays in Maskeroo's panel. It is not written into the chat page.

The check runs on your device. The extension cannot open a network connection. The name model is inside the extension package.

Detection can miss private details. Read the safe text before you send it. Images and files are not read yet.

You can turn checking off from the badge or the side panel.

Supported chats: ChatGPT, Claude, Gemini, Microsoft Copilot, Bing Chat, Perplexity, DeepSeek, Grok, Poe, Meta AI, Mistral, Qwen, and You.com.

## Category

Productivity

## Permission justifications

**storage:** Saves the always-hide word list, the on/off setting, and the first-run consent choice in local storage. Keeps the label map for the current chat in session storage so Restore can put the original values back. Nothing in storage is sent to Maskeroo.

**sidePanel:** Shows the restored answer, the hidden details, the always-hide word list, and the checking switch.

**Host access on the listed AI chat sites:** Reads the draft in the chat box and the latest answer on that page so Maskeroo can find private details, hold a paste or send when needed, and restore labels. The extension runs only on the sites named in the manifest.

## Privacy practices

The extension handles user data on the device. It does not transmit that data to Maskeroo or to any other server.

Declare these as handled locally, not sold, and not used for ads or credit:

- Personally identifiable information
- Health information
- Financial and payment information
- Authentication information
- Personal communications
- Website content

Remote code: No. The model and WebAssembly runtime ship inside the package.

Homepage URL: `https://maskeroo.com`

Privacy policy URL: `https://maskeroo.com/privacy.html`

## Graphic assets still needed at submit time

- 128×128 store icon: `dist/extension/icon-128.png`
- At least one 1280×800 screenshot of the current extension on a supported chat
- Optional: 440×280 small promo tile

## Package

```bash
npm test
```

Upload a zip of the files inside `dist/extension`, with `manifest.json` at the zip root.
