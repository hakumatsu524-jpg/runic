const DEFAULT_TIMEOUT_MS = 10_000

export class OrdClient {
  constructor(baseUrl, { fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
    this.baseUrl = new URL(baseUrl)
    this.fetchImpl = fetchImpl
    this.timeoutMs = timeoutMs
  }

  async getJson(path) {
    const url = new URL(path, this.baseUrl)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs)

    try {
      const response = await this.fetchImpl(url, {
        method: 'GET',
        headers: { accept: 'application/json' },
        signal: controller.signal,
      })

      if (!response.ok) {
        throw new Error(`ord returned HTTP ${response.status} for ${url.pathname}`)
      }

      return await response.json()
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error(`Request timed out after ${this.timeoutMs}ms: ${url.pathname}`)
      }
      throw error
    } finally {
      clearTimeout(timeout)
    }
  }

  async getBlockHeight() {
    const url = new URL('/blockheight', this.baseUrl)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs)

    try {
      const response = await this.fetchImpl(url, {
        method: 'GET',
        headers: { accept: 'text/plain' },
        signal: controller.signal,
      })
      if (!response.ok) {
        throw new Error(`ord returned HTTP ${response.status} for /blockheight`)
      }
      const height = Number((await response.text()).trim())
      if (!Number.isSafeInteger(height) || height < 0) {
        throw new Error('ord returned an invalid block height')
      }
      return height
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error(`Request timed out after ${this.timeoutMs}ms: /blockheight`)
      }
      throw error
    } finally {
      clearTimeout(timeout)
    }
  }

  getRunePage(page) {
    return this.getJson(`/runes/${page}`)
  }

  getRune(id) {
    return this.getJson(`/rune/${encodeURIComponent(id)}`)
  }
}
