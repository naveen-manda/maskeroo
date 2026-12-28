// Only the browser APIs this extension uses. Saves a third-party types package.
declare namespace chrome {
  namespace storage {
    interface Area {
      get(key: string | string[]): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
    }
    const local: Area;
    const session: Area & { setAccessLevel(options: { accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' }): Promise<void> };
    const onChanged: { addListener(fn: (changes: Record<string, { newValue?: unknown }>, area: string) => void): void };
  }
  namespace runtime {
    const id: string | undefined;
    function sendMessage(message: unknown): Promise<unknown>;
    const onMessage: { addListener(fn: (message: any, sender: unknown, reply: (response: unknown) => void) => boolean | void): void };
  }
  namespace tabs {
    function query(info: { active: boolean; currentWindow: boolean }): Promise<{ id?: number }[]>;
    function sendMessage(tabId: number, message: unknown): Promise<any>;
    const onActivated: { addListener(fn: () => void): void };
    const onUpdated: { addListener(fn: (tabId: number, change: { status?: string }) => void): void };
  }
  namespace sidePanel {
    function setPanelBehavior(behavior: { openPanelOnActionClick: boolean }): Promise<void>;
  }
}
