import { mkdtempSync, rmSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  type DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import {
  LocalStorageAdapter,
  S3StorageAdapter,
  assertSafeKey,
  createStorage,
  type S3Like,
} from '../../../src/services/storage.service';

describe('storage keys', () => {
  it('refuses keys that could leave the storage root', () => {
    for (const bad of [
      '../etc/passwd',
      'a/../../b',
      '/abs',
      'a//b',
      'a\\b',
      '',
    ]) {
      expect(() => assertSafeKey(bad)).toThrow(/unsafe/);
    }
    expect(() =>
      assertSafeKey('companies/c1/profiles/p1/documents/d1.pdf'),
    ).not.toThrow();
  });
});

describe('LocalStorageAdapter', () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'ms-storage-'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('stores, reads back with its type, and deletes a file', async () => {
    const store = new LocalStorageAdapter(root);
    const body = Buffer.from('%PDF-1.7 test');
    await store.putObject('companies/c1/doc.pdf', body, 'application/pdf');
    expect(existsSync(path.join(root, 'companies/c1/doc.pdf'))).toBe(true);
    expect(await store.getObject('companies/c1/doc.pdf')).toEqual({
      body,
      contentType: 'application/pdf',
    });
    await store.deleteObject('companies/c1/doc.pdf');
    expect(await store.getObject('companies/c1/doc.pdf')).toBeNull();
  });

  it('has no presigned uploads', async () => {
    expect(await new LocalStorageAdapter(root).presignUpload()).toBeNull();
  });
});

describe('S3StorageAdapter (fake client)', () => {
  type Sent = PutObjectCommand | GetObjectCommand | DeleteObjectCommand;
  const sent: Sent[] = [];
  const objects = new Map<string, { body: Buffer; type: string }>();
  const fake: S3Like = {
    async send(command: Sent) {
      sent.push(command);
      const input = command.input as {
        Key: string;
        Body?: Buffer;
        ContentType?: string;
      };
      if (command instanceof PutObjectCommand) {
        objects.set(input.Key, {
          body: input.Body as Buffer,
          type: input.ContentType ?? '',
        });
        return {};
      }
      if (command instanceof GetObjectCommand) {
        const o = objects.get(input.Key);
        if (!o)
          throw Object.assign(new Error('missing'), { name: 'NoSuchKey' });
        return {
          Body: { transformToByteArray: async () => new Uint8Array(o.body) },
          ContentType: o.type,
        };
      }
      objects.delete(input.Key);
      return {};
    },
  };

  it('puts with server-side encryption, gets, and treats a missing key as null', async () => {
    const store = new S3StorageAdapter(fake, 'minishift-docs');
    await store.putObject(
      'companies/c1/a.png',
      Buffer.from([0x89, 0x50]),
      'image/png',
    );
    const put = sent[0].input as {
      Bucket: string;
      ServerSideEncryption: string;
    };
    expect(put.Bucket).toBe('minishift-docs');
    expect(put.ServerSideEncryption).toBe('AES256');
    expect((await store.getObject('companies/c1/a.png'))?.contentType).toBe(
      'image/png',
    );
    await store.deleteObject('companies/c1/a.png');
    expect(await store.getObject('companies/c1/a.png')).toBeNull();
  });

  it('signs a PUT URL for direct upload without calling the network', async () => {
    const signer = new S3Client({
      region: 'ap-southeast-2',
      credentials: {
        accessKeyId: 'AKIAEXAMPLE',
        secretAccessKey: 'example-only',
      },
    });
    const store = new S3StorageAdapter(fake, 'minishift-docs', signer);
    const upload = await store.presignUpload(
      'companies/c1/b.pdf',
      'application/pdf',
      120,
    );
    expect(upload?.method).toBe('PUT');
    expect(upload?.url).toContain('minishift-docs');
    expect(upload?.url).toContain('companies/c1/b.pdf');
    expect(upload?.url).toContain('X-Amz-Expires=120');
  });
});

describe('createStorage', () => {
  it('defaults to local and needs a bucket for s3', () => {
    expect(createStorage({ STORAGE_DIR: tmpdir() }).driver).toBe('local');
    expect(() => createStorage({ STORAGE_DRIVER: 's3' })).toThrow(
      /STORAGE_S3_BUCKET/,
    );
    expect(
      createStorage({ STORAGE_DRIVER: 's3', STORAGE_S3_BUCKET: 'b' }).driver,
    ).toBe('s3');
    expect(() => createStorage({ STORAGE_DRIVER: 'ftp' })).toThrow(
      /not supported/,
    );
  });
});
