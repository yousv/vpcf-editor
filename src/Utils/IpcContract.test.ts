import { describe, expect, it } from 'vitest';
import CommandsSource from '../../src-tauri/src/Commands.rs?raw';
import TauriCommandsSource from './TauriCommands.ts?raw';

function CollectRustCommandNames(): string[] {
  const Names: string[] = [];
  const Pattern = /#\[tauri::command\][\s\S]*?fn (\w+)/g;
  let Match: RegExpExecArray | null;
  while ((Match = Pattern.exec(CommandsSource)) !== null) Names.push(Match[1]);
  return Names.sort();
}

function CollectInvokeNames(): string[] {
  const Names: string[] = [];
  const Pattern = /invoke\('(\w+)'/g;
  let Match: RegExpExecArray | null;
  while ((Match = Pattern.exec(TauriCommandsSource)) !== null) Names.push(Match[1]);
  return Names.sort();
}

describe('IPC contract', () => {
  it('invokes exactly the commands the Rust backend registers', () => {
    const RustNames = CollectRustCommandNames();
    expect(RustNames.length).toBeGreaterThan(0);
    expect(CollectInvokeNames()).toEqual(RustNames);
  });
});
