# vpcf-editor

VPCF Editor edits colors in Deadlock `.vpcf` particle files. Open a folder, pick a color, save.

## Features

**Color Editor** - See every color field in a file, change it with a hex input, RGB fields or the native picker, then save one file or all of them. Undo and redo are available for every edit.

**Shared Colors** - Find colors that appear across multiple files and change all of them at once. A slider controls how close two colors must be to count as a match.

**Raw Text** - Edit the file directly. Includes case-insensitive search and replace, plus batch find/replace and first-line rewrites across a folder.

**Color Palette** - Save colors you use often, organize them into named palettes, and apply them with a click. Drag to reorder, right-click to edit or delete.

**Edit History** - Every change is logged with a timestamp and color swatches. History is stored per folder and can be cleared.

**Backups** - A `backup` directory is created next to each file before its first save, keeping the original copy.

## Install

Download the installer for Windows from the [v1.0.0 release](https://github.com/yousv/vpcf-editor/releases/tag/v1.0.0). Both NSIS and MSI installers are published.

## Build

```bash
npm install
npm run test
npm run build
npm run tauri -- build
```

Requires [Node.js](https://nodejs.org) and [Rust](https://rustup.rs). Installers are written to `src-tauri/target/release/bundle`.

`npm run dev` starts the web frontend only. Use `npm run tauri dev` for the Tauri window.

## License

[MIT](LICENSE)

## Support

[PayPal](https://paypal.me/yousvv) · [Ko-Fi](http://ko-fi.com/yousv)

## Credits

Inspired by the-mrsir's [VPCF-color-editor](https://github.com/the-mrsir/VPCF-color-editor).
