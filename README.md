# Runic

CA: 2MhTsYeUA7LNuon9AVBJGkWKd5PL2WLqegToADZupump

![Runic amber pickaxe logo](https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Runed%20Amber%20Stone%20Pickaxe-82WUot1i9soNCsBRSrl9PBKvuYmnPM.png)

A command-line finder for currently open Bitcoin Runes mints. Runic reads Rune state from an `ord` server with Rune indexing enabled; it does not mine proof-of-work, create transactions, sign, or broadcast.

## Requirements

- Node.js 20 or newer
- A reachable [`ord`](https://github.com/ordinals/ord) server started with `--index-runes`

Runic uses only the `GET /runes/{page}`, `GET /rune/{rune}`, and `GET /blockheight` endpoints. No wallet, private key, API token, or transaction credentials are needed.

## Use

```sh
npm test
npm start -- --help
npm start -- --ord-url http://127.0.0.1:80 --pages 10
npm start -- --ord-url http://127.0.0.1:80 --pages 10 --json
```

Or run the executable directly:

```sh
node src/cli.js --ord-url http://127.0.0.1:80
```

`ORD_URL` can be set instead of passing `--ord-url`. The default is `http://127.0.0.1:80`. `--pages` limits how many rune-list pages are inspected (default 10; maximum 1,000). `--json` emits the scan height, page count, scanned count, and open-mint entries as JSON.

Runic treats `mintable: true` from the `ord` Rune endpoint as the source of truth, so its results reflect the connected node's current indexed state. A scan is not a guarantee that a mint will remain open or that any transaction would succeed. Verify terms and current chain state independently before taking any action.

## Safety

Runic is intentionally read-only. It performs HTTP GET requests only and has no transaction-building, wallet, signing, or broadcast code. It is an informational scanner, not financial advice.

## Development

```sh
npm test
npm run check
```

## License

MIT
