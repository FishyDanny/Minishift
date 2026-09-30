import { promises as fs } from 'fs';
import path from 'path';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

/**
 * Where uploaded files live (#86). HR documents today; Monitor screenshots
 * could use the same interface later.
 *
 * Two adapters, chosen by STORAGE_DRIVER:
 *   - `local` (default): files under STORAGE_DIR on the server's disk. For
 *     development and a single-machine deployment with a mounted volume.
 *   - `s3`: any S3-compatible store (AWS S3, Cloudflare R2, MinIO), from
 *     STORAGE_S3_BUCKET, STORAGE_S3_REGION, and optionally
 *     STORAGE_S3_ENDPOINT and STORAGE_S3_FORCE_PATH_STYLE; credentials from
 *     the standard AWS environment variables.
 *
 * Keys are always made by the server (see documentKey); nothing a client sends
 * becomes part of a path.
 */

export interface StoredObject {
  body: Buffer;
  contentType: string;
}

export interface PresignedUpload {
  url: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresInSeconds: number;
}

export interface StorageAdapter {
  readonly driver: 'local' | 's3';
  putObject(_key: string, _body: Buffer, _contentType: string): Promise<void>;
  /** Null when there is no such object. */
  getObject(_key: string): Promise<StoredObject | null>;
  deleteObject(_key: string): Promise<void>;
  /** A URL a browser can PUT to directly, or null if the driver cannot. */
  presignUpload(
    _key: string,
    _contentType: string,
    _expiresInSeconds?: number,
  ): Promise<PresignedUpload | null>;
}

/** A key made only of safe characters, with no way to climb out of a folder. */
const SAFE_KEY = /^[a-z0-9][a-z0-9/_.-]*$/i;

export function assertSafeKey(key: string): void {
  if (
    !SAFE_KEY.test(key) ||
    key.split('/').some((p) => p === '..' || p === '')
  ) {
    throw new Error(`Refusing unsafe storage key: ${key}`);
  }
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly driver = 'local' as const;
  private readonly root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
  }

  private fileFor(key: string): string {
    assertSafeKey(key);
    const file = path.resolve(this.root, key);
    if (!file.startsWith(this.root + path.sep)) {
      throw new Error(`Refusing storage key outside the root: ${key}`);
    }
    return file;
  }

  async putObject(key: string, body: Buffer, contentType: string) {
    const file = this.fileFor(key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, body);
    await fs.writeFile(`${file}.type`, contentType, 'utf8');
  }

  async getObject(key: string): Promise<StoredObject | null> {
    const file = this.fileFor(key);
    try {
      const [body, contentType] = await Promise.all([
        fs.readFile(file),
        fs
          .readFile(`${file}.type`, 'utf8')
          .catch(() => 'application/octet-stream'),
      ]);
      return { body, contentType };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw err;
    }
  }

  async deleteObject(key: string) {
    const file = this.fileFor(key);
    await Promise.all([
      fs.rm(file, { force: true }),
      fs.rm(`${file}.type`, { force: true }),
    ]);
  }

  async presignUpload(): Promise<PresignedUpload | null> {
    return null;
  }
}

/** The subset of S3Client this adapter uses, so tests can pass a fake. */
export interface S3Like {
  send(
    _command: PutObjectCommand | GetObjectCommand | DeleteObjectCommand,
  ): Promise<unknown>;
}

interface S3GetOutput {
  Body?: { transformToByteArray(): Promise<Uint8Array> };
  ContentType?: string;
}

export class S3StorageAdapter implements StorageAdapter {
  readonly driver = 's3' as const;

  private readonly client: S3Like;
  private readonly bucket: string;
  private readonly signer: S3Client | null;

  constructor(client: S3Like, bucket: string, signer: S3Client | null = null) {
    this.client = client;
    this.bucket = bucket;
    this.signer = signer;
  }

  async putObject(key: string, body: Buffer, contentType: string) {
    assertSafeKey(key);
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ServerSideEncryption: 'AES256',
      }),
    );
  }

  async getObject(key: string): Promise<StoredObject | null> {
    assertSafeKey(key);
    try {
      const out = (await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      )) as S3GetOutput;
      if (!out.Body) return null;
      return {
        body: Buffer.from(await out.Body.transformToByteArray()),
        contentType: out.ContentType ?? 'application/octet-stream',
      };
    } catch (err) {
      const name = (err as { name?: string }).name;
      if (name === 'NoSuchKey' || name === 'NotFound') return null;
      throw err;
    }
  }

  async deleteObject(key: string) {
    assertSafeKey(key);
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async presignUpload(
    key: string,
    contentType: string,
    expiresInSeconds = 300,
  ): Promise<PresignedUpload | null> {
    assertSafeKey(key);
    if (!this.signer) return null;
    const url = await getSignedUrl(
      this.signer,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: expiresInSeconds },
    );
    return {
      url,
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      expiresInSeconds,
    };
  }
}

export function createStorage(
  env: NodeJS.ProcessEnv = process.env,
): StorageAdapter {
  const driver = (env.STORAGE_DRIVER ?? 'local').trim().toLowerCase();
  if (driver === '' || driver === 'local') {
    return new LocalStorageAdapter(
      env.STORAGE_DIR || path.resolve(process.cwd(), 'storage'),
    );
  }
  if (driver === 's3') {
    const bucket = env.STORAGE_S3_BUCKET;
    if (!bucket) throw new Error('STORAGE_DRIVER=s3 needs STORAGE_S3_BUCKET.');
    const client = new S3Client({
      region: env.STORAGE_S3_REGION || 'auto',
      endpoint: env.STORAGE_S3_ENDPOINT || undefined,
      forcePathStyle: env.STORAGE_S3_FORCE_PATH_STYLE === 'true',
    });
    return new S3StorageAdapter(client, bucket, client);
  }
  throw new Error(
    `STORAGE_DRIVER=${driver} is not supported. Use "local" or "s3".`,
  );
}

let storage: StorageAdapter | null = null;

export const Storage = {
  get(): StorageAdapter {
    return (storage ??= createStorage());
  },
  /** Replace the adapter (tests). */
  setAdapter(next: StorageAdapter): void {
    storage = next;
  },
};
