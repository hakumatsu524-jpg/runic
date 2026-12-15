#!/usr/bin/env node
import { OrdClient } from './ord-client.js'
import { findOpenMints } from './scanner.js'

function parseArgs(args) {
  const options = { json: false, pages: 10, help: false }

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === '--help' || arg === '-h') options.help = true
    else if (arg === '--json') options.json = true
    else if (arg === '--pages') {
      const value = Number(args[++index])
      if (!Number.isInteger(value) || value < 1 || value > 1000) {
        throw new Error('--pages must be an integer between 1 and 1000')
      }
      options.pages = value
    } else if (arg === '--ord-url') {
      options.ordUrl = args[++index]
      if (!options.ordUrl) throw new Error('--ord-url requires a URL')
    } else {
      throw new Error(`Unknown option: ${arg}`)
    }
  }

  return options
}

function printHelp() {
  process.stdout.write(`Runic — read-only Bitcoin Runes open-mint finder\n\nUsage:\n  runic [--ord-url URL] [--pages N] [--json]\n\nOptions:\n  --ord-url URL  ord server base URL (default: http://127.0.0.1:80)\n  --pages N      Maximum rune-list pages to inspect (default: 10)\n  --json         Print machine-readable JSON\n  -h, --help     Show this help\n\nRunic only makes HTTP GET requests to ord. It never creates, signs, or broadcasts transactions.\n`)
}

function printTable(result) {
  process.stdout.write(`Bitcoin block height: ${result.height}\nScanned: ${result.scanned} runes across ${result.pagesRead} page(s)\n\n`)
  if (result.openMints.length === 0) {
    process.stdout.write('No currently open mints found in the scanned pages.\n')
    return
  }

  process.stdout.write(`Open mints (${result.openMints.length})\n`)
  for (const rune of result.openMints) {
    const terms = rune.entry.terms ?? {}
    const amount = terms.amount ?? 'unspecified'
    const cap = terms.cap ?? 'unspecified'
    const mints = rune.entry.mints ?? 'unknown'
    process.stdout.write(`- ${rune.name}  [${rune.id}]  amount=${amount} cap=${cap} mints=${mints}\n`)
  }
}

async function main() {
  let options
  try {
    options = parseArgs(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(`${error.message}\nRun 'runic --help' for usage.\n`)
    process.exitCode = 2
    return
  }

  if (options.help) {
    printHelp()
    return
  }

  const ordUrl = options.ordUrl ?? process.env.ORD_URL ?? 'http://127.0.0.1:80'
  try {
    const client = new OrdClient(ordUrl)
    const result = await findOpenMints(client, { pages: options.pages })
    if (options.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
    else printTable(result)
  } catch (error) {
    process.stderr.write(`Runic could not complete the read-only scan: ${error.message}\n`)
    process.stderr.write('Check that ord is reachable and has Rune indexing enabled (--index-runes).\n')
    process.exitCode = 1
  }
}

main()
