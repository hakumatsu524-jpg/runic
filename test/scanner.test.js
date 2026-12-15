import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import test from 'node:test'
import { OrdClient } from '../src/ord-client.js'
import { findOpenMints } from '../src/scanner.js'

async function withOrdServer(handler, run) {
  const server = createServer(handler)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  try {
    await run(new OrdClient(`http://127.0.0.1:${address.port}`))
  } finally {
    server.close()
    await once(server, 'close')
  }
}

test('finds only runes the ord index marks mintable and follows pages', async () => {
  const requested = []
  await withOrdServer((request, response) => {
    requested.push(`${request.method} ${request.url}`)
    response.setHeader('content-type', 'application/json')

    if (request.url === '/runes/0') {
      response.end(JSON.stringify({ entries: [['840000:1', {}]], more: true, next: 1 }))
    } else if (request.url === '/runes/1') {
      response.end(JSON.stringify({ entries: [['840001:2', {}]], more: false, next: null }))
    } else if (request.url === '/blockheight') {
      response.setHeader('content-type', 'text/plain')
      response.end('850000')
    } else if (request.url === '/rune/840000%3A1') {
      response.end(JSON.stringify({ mintable: true, entry: { rune: 'OPEN•RUNE', mints: '4', terms: { amount: '100', cap: '10' } } }))
    } else if (request.url === '/rune/840001%3A2') {
      response.end(JSON.stringify({ mintable: false, entry: { rune: 'CLOSED' } }))
    } else {
      response.statusCode = 404
      response.end('{}')
    }
  }, async (client) => {
    const result = await findOpenMints(client, { pages: 2, concurrency: 1 })
    assert.equal(result.height, 850000)
    assert.equal(result.pagesRead, 2)
    assert.equal(result.scanned, 2)
    assert.deepEqual(result.openMints.map(({ name }) => name), ['OPEN•RUNE'])
    assert.ok(requested.every((item) => item.startsWith('GET ')))
  })
})

test('rejects invalid page and concurrency limits', async () => {
  const client = { getRunePage() { throw new Error('should not be called') } }
  await assert.rejects(findOpenMints(client, { pages: 0 }), /pages must be/)
  await assert.rejects(findOpenMints(client, { concurrency: 33 }), /concurrency must be/)
})
