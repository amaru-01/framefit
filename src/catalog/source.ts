import { parseCatalog, type CatalogResult } from './schema'

/** Where frames come from. JSON now; a Neon-backed source can implement the same interface later. */
export interface CatalogSource {
  list(): Promise<CatalogResult>
}

export class JsonCatalogSource implements CatalogSource {
  constructor(
    private readonly url: string,
    private readonly fetchImpl: typeof fetch = (...a) => fetch(...a),
  ) {}

  async list(): Promise<CatalogResult> {
    try {
      const res = await this.fetchImpl(this.url)
      if (!res.ok) return { frames: [], warnings: [`catalog: could not load ${this.url} (HTTP ${res.status})`] }
      return parseCatalog(await res.json())
    } catch (e) {
      return { frames: [], warnings: [`catalog: could not load ${this.url} (${e instanceof Error ? e.message : String(e)})`] }
    }
  }
}
