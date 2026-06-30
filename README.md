# trove-desktop

A desktop vault manager — the GUI front-end for [`trove-core`](https://github.com/antimatter-studios/trove).

Built with Tauri 2 (Rust backend) and React + Vite (frontend). The Rust side links
`trove-core` directly and exposes a small command surface; the unlocked vault lives
in backend memory and the UI only ever sees non-secret entry summaries until it asks
for a specific field.

## Status

Early scaffold. Working vertical slice: open a `.kdbx` vault with a master password
and browse its entries. Creating entries, editing fields, and copy-to-clipboard are
not built yet.

## Develop

```sh
npm install
npm run tauri dev      # run the desktop app
npm test               # frontend unit tests (Vitest)
npm run test:rust      # backend tests (cargo)
```

`trove-core` is consumed by path (`../../trove/crates/trove-core`) until it is
published to crates.io, after which this will track a released version.

## License

MIT — see [LICENSE](LICENSE).
