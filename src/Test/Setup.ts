import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(cleanup);

export const MockAppVersion = '1.0.0';

export const MockInvoke = vi.fn(async (Command: string, Arguments?: Record<string, unknown>): Promise<unknown> => {
  switch (Command) {
    case 'GetConfigCmd':
      return {
        folderPath: null,
        palettes: [],
        colorMatchThreshold: 30,
        colorDisplayMode: 'hex',
      };
    case 'GetColorlessFilesCmd':
      return [];
    case 'LoadHistoryCmd':
      return [];
    case 'LoadFolder':
      return [];
    case 'ReadFileContent':
      return '';
    case 'GetFileMtimeCmd':
      return 1;
    case 'ComputeSharedColorsCmd':
      return [];
    case 'OpenFolderDialog':
      return null;
    case 'CheckForUpdates':
      return { version: MockAppVersion };
    case 'SaveConfigCmd':
    case 'SaveHistoryCmd':
    case 'SaveFileColors':
    case 'SaveRawText':
    case 'OpenUrl':
    case 'OpenConfigFolder':
      return undefined;
    default:
      throw new Error(`Unmocked Tauri command: ${Command} ${JSON.stringify(Arguments ?? {})}`);
  }
});

vi.mock('@tauri-apps/api/core', () => ({ invoke: MockInvoke }));
vi.mock('@tauri-apps/api/app', () => ({ getVersion: vi.fn(async () => MockAppVersion) }));

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (Query: string) => ({
    matches: false,
    media: Query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

Object.defineProperty(navigator, 'clipboard', {
  configurable: true,
  value: { writeText: vi.fn(async () => undefined) },
});

Element.prototype.scrollIntoView = () => {};
