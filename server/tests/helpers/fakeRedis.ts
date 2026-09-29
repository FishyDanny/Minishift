/**
 * A small in-memory stand-in for the ioredis calls the auth code makes, with
 * TTLs driven by a clock the test controls. Only what is used is here.
 */
export class FakeRedis {
  private readonly store = new Map<
    string,
    { value: string; expiresAt: number | null }
  >();
  now = 0;

  private live(key: string): string | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt !== null && entry.expiresAt <= this.now) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  /** Move the clock forward, expiring keys whose TTL has run out. */
  advanceSeconds(seconds: number): void {
    this.now += seconds * 1000;
  }

  keys(): string[] {
    return Array.from(this.store.keys()).filter((k) => this.live(k) !== null);
  }

  async get(key: string): Promise<string | null> {
    return this.live(key);
  }

  async set(
    key: string,
    value: string,
    mode?: 'EX',
    seconds?: number,
  ): Promise<'OK'> {
    const expiresAt =
      mode === 'EX' && typeof seconds === 'number'
        ? this.now + seconds * 1000
        : null;
    this.store.set(key, { value, expiresAt });
    return 'OK';
  }

  async getdel(key: string): Promise<string | null> {
    const value = this.live(key);
    this.store.delete(key);
    return value;
  }

  async del(...keys: string[]): Promise<number> {
    let removed = 0;
    for (const k of keys) {
      if (this.live(k) !== null) removed += 1;
      this.store.delete(k);
    }
    return removed;
  }

  async exists(key: string): Promise<number> {
    return this.live(key) === null ? 0 : 1;
  }

  async mget(...keys: string[]): Promise<Array<string | null>> {
    return keys.map((k) => this.live(k));
  }

  /** Returns everything matching in one page, which is a valid SCAN answer. */
  async scan(
    _cursor: string,
    _match: 'MATCH',
    pattern: string,
  ): Promise<[string, string[]]> {
    const prefix = pattern.replace(/\*$/, '');
    return ['0', this.keys().filter((k) => k.startsWith(prefix))];
  }
}
