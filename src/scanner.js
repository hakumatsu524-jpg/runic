function readPageEntries(payload) {
  if (!Array.isArray(payload?.entries)) {
    throw new Error('Unexpected /runes response: expected an entries array')
  }

  return payload.entries.map((item) => {
    if (Array.isArray(item) && item.length >= 2) {
      return { id: String(item[0]), entry: item[1] }
    }
    if (item && typeof item === 'object') {
      const id = item.id ?? item.rune_id
      return id == null ? null : { id: String(id), entry: item.entry ?? item }
    }
    return null
  }).filter(Boolean)
}

function runeName(detail, fallback) {
  return String(detail?.entry?.rune ?? detail?.rune ?? fallback)
}

function isCurrentlyMintable(detail) {
  return detail?.mintable === true
}

export async function findOpenMints(client, { pages = 10, concurrency = 8 } = {}) {
  if (!Number.isInteger(pages) || pages < 1 || pages > 1000) {
    throw new Error('pages must be an integer between 1 and 1000')
  }
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 32) {
    throw new Error('concurrency must be an integer between 1 and 32')
  }

  const ids = []
  let page = 0
  let pagesRead = 0

  while (pagesRead < pages) {
    const result = await client.getRunePage(page)
    ids.push(...readPageEntries(result).map(({ id }) => id))
    pagesRead += 1

    if (result.more !== true || result.next == null) break
    page = Number(result.next)
    if (!Number.isSafeInteger(page) || page < 0) {
      throw new Error('ord returned an invalid next-page value')
    }
  }

  const height = await client.getBlockHeight()
  const details = new Array(ids.length)
  let nextIndex = 0

  async function worker() {
    while (true) {
      const index = nextIndex
      nextIndex += 1
      if (index >= ids.length) return
      details[index] = await client.getRune(ids[index])
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, ids.length) }, worker))

  const openMints = details
    .filter(isCurrentlyMintable)
    .map((detail, index) => ({
      id: ids[index],
      name: runeName(detail, ids[index]),
      entry: detail.entry ?? {},
    }))

  return { height, pagesRead, scanned: ids.length, openMints }
}
