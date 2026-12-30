// Chat URLs and answer nodes. No Chrome APIs, so the tests can read this file.

const NEW_CHAT = new Set(['/', '/new', '/app', '/chat', '/c']);

const ANSWERS: Record<string, string[]> = {
  'chatgpt.com': [
    '[data-message-author-role="assistant"]',
    '[data-message-role="assistant"]',
    '[data-turn="assistant"]',
    '[data-content-search-unit-key$=":assistant"]',
    '[data-chatgpt-search-unit-key$=":assistant"]',
    '[data-conversation-role="assistant"]',
    '[data-testid="assistant-message"]',
    '[data-markdown-text-style="assistant-message"]:not([data-markdown-text-tone])',
    '[data-assistant-markdown-root]',
  ],
  'chat.openai.com': [
    '[data-message-author-role="assistant"]',
    '[data-message-role="assistant"]',
    '[data-turn="assistant"]',
    '[data-content-search-unit-key$=":assistant"]',
    '[data-chatgpt-search-unit-key$=":assistant"]',
    '[data-conversation-role="assistant"]',
    '[data-testid="assistant-message"]',
    '[data-markdown-text-style="assistant-message"]:not([data-markdown-text-tone])',
    '[data-assistant-markdown-root]',
  ],
  'claude.ai': ['.font-claude-response', '.font-claude-message'],
  'gemini.google.com': ['message-content'],
  'copilot.microsoft.com': ['[data-content="ai-message"]', '.ac-textBlock'],
  'www.bing.com': ['.ac-textBlock', '[data-content="ai-message"]'],
  'www.perplexity.ai': ['.prose', '[class*="answer"]'],
  'perplexity.ai': ['.prose', '[class*="answer"]'],
  'chat.deepseek.com': ['.ds-markdown', '.markdown-body'],
  'grok.com': ['[data-testid="message"]', '.message-bubble'],
  'grok.x.ai': ['[data-testid="message"]', '.message-bubble'],
  'poe.com': ['[class*="Message_botMessage"]', '.Markdown_markdownContainer'],
  'www.meta.ai': ['[data-testid="assistant-message"]'],
  'meta.ai': ['[data-testid="assistant-message"]'],
  'chat.mistral.ai': ['.prose', '[data-message-author-role="assistant"]'],
  'chat.qwen.ai': ['.markdown-body', '[data-role="assistant"]'],
  'you.com': ['[data-testid="youchat-answer"]', '.prose'],
};

export function chatPath(host: string, pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '') || '/';
  if (host === 'gemini.google.com') return trimmed.replace(/^\/u\/\d+(?=\/|$)/, '') || '/';
  return trimmed;
}

/** Conversation id once the site has assigned one. Null means this is still a new chat. */
export function conversationId(host: string, pathname: string): string | null {
  const path = chatPath(host, pathname);
  if (host === 'chatgpt.com' || host === 'chat.openai.com') return path.match(/\/(?:c|uc)\/([^/]+)/)?.[1] ?? null;
  if (host === 'claude.ai') return path.match(/^\/chat\/([^/]+)/)?.[1] ?? null;
  if (host === 'gemini.google.com') {
    return path.match(/^\/app\/([^/]+)/)?.[1] ?? path.match(/^\/gem\/[^/]+\/([^/]+)/)?.[1] ?? null;
  }
  return NEW_CHAT.has(path) ? null : path;
}

export function vaultKey(host: string, pathname: string, pageId: string): string {
  const id = conversationId(host, pathname);
  return id ? `v:${host}:${id}` : `v:${host}:new:${pageId}:${chatPath(host, pathname)}`;
}

export function isNewChatKey(key: string, pageId: string): boolean {
  return key.includes(`:new:${pageId}:`);
}

export function isTemporaryChatKey(key: string): boolean {
  return key.includes(':local-chatgpt:');
}

/** Carry labels when a new chat gets its address, or ChatGPT replaces a temporary id. */
export function shouldCarryVault(
  sentFromNewChat: boolean,
  holding: boolean,
  previousKey: string,
  nextKey: string,
  pageId: string,
): boolean {
  if (!previousKey || previousKey === nextKey) return false;
  if (isNewChatKey(previousKey, pageId) && (sentFromNewChat || holding)) return true;
  return isTemporaryChatKey(previousKey) && !isNewChatKey(nextKey, pageId);
}

export function answerSelectors(host: string): string[] {
  return ANSWERS[host] ?? [];
}
