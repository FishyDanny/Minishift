import {
  EmailService,
  MemoryTransport,
  LogOnlyTransport,
  createTransport,
  isDeliverableAddress,
  maskAddress,
  type EmailMessage,
  type EmailTransport,
} from '../../../src/services/email.service';
import {
  passwordResetEmail,
  rosterPublishedEmail,
  staffInviteEmail,
  appUrl,
} from '../../../src/services/email-templates';
import { loadRequiredEnv } from '../../../src/utils/env';
import { logger } from '../../../src/utils/logger';

const message = (to: string): EmailMessage => ({
  kind: 'roster_published',
  to,
  subject: 'Your shifts',
  text: 'Mon 06:00 to 11:00',
});

describe('email transport selection', () => {
  it('defaults to the log-only transport, which never delivers', () => {
    const t = createTransport({} as NodeJS.ProcessEnv);
    expect(t.name).toBe('log');
    expect(t.delivers).toBe(false);
  });

  it('offers an in-memory transport for tests', () => {
    expect(createTransport({ EMAIL_TRANSPORT: 'memory' }).name).toBe('memory');
  });

  it('refuses a provider name nobody has configured', () => {
    expect(() => createTransport({ EMAIL_TRANSPORT: 'resend' })).toThrow(
      /not supported/,
    );
    expect(() =>
      loadRequiredEnv({
        DATABASE_URL: 'x',
        REDIS_URL: 'x',
        JWT_SECRET: 'x',
        PORT: '1',
        CORS_ORIGIN: 'x',
        EMAIL_TRANSPORT: 'smtp',
      } as NodeJS.ProcessEnv),
    ).toThrow(/EMAIL_TRANSPORT/);
  });
});

describe('LogOnlyTransport', () => {
  let infoSpy: jest.SpyInstance;
  beforeEach(() => {
    infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => undefined);
  });
  afterEach(() => infoSpy.mockRestore());

  it('logs a masked recipient and leaves the body out in production', async () => {
    await new LogOnlyTransport(false).send(message('sara@example.com'));
    const logged = JSON.stringify(infoSpy.mock.calls[0][0]);
    expect(logged).toContain('s***@example.com');
    expect(logged).not.toContain('sara@example.com');
    expect(logged).not.toContain('06:00');
  });

  it('includes the body outside production so links can be followed locally', async () => {
    await new LogOnlyTransport(true).send(message('sara@example.com'));
    expect(JSON.stringify(infoSpy.mock.calls[0][0])).toContain('06:00');
  });
});

describe('EmailService.send', () => {
  let outbox: MemoryTransport;
  let previous: EmailTransport | null;

  beforeEach(() => {
    outbox = new MemoryTransport();
    previous = EmailService.setTransport(outbox);
  });
  afterEach(() => {
    if (previous) EmailService.setTransport(previous);
  });

  it('hands a message to the transport and reports that nothing was delivered', async () => {
    const result = await EmailService.send(message('kim@harbourside.test'));
    expect(result).toEqual({
      delivered: false,
      accepted: true,
      transport: 'memory',
    });
    expect(outbox.outbox).toHaveLength(1);
    expect(EmailService.enabled()).toBe(false);
  });

  it('never sends to sample staff', async () => {
    const result = await EmailService.send(
      message('sara.kaur.abcd1234@sample.minishift.invalid'),
    );
    expect(result.accepted).toBe(false);
    expect(outbox.outbox).toHaveLength(0);
  });

  it('swallows a transport failure instead of throwing', async () => {
    const errorSpy = jest
      .spyOn(logger, 'error')
      .mockImplementation(() => undefined);
    EmailService.setTransport({
      name: 'memory',
      delivers: false,
      send: async () => {
        throw new Error('provider down');
      },
    });
    await expect(
      EmailService.send(message('kim@harbourside.test')),
    ).resolves.toMatchObject({ accepted: false, delivered: false });
    errorSpy.mockRestore();
  });
});

describe('address helpers', () => {
  it('masks all but the first letter of the local part', () => {
    expect(maskAddress('jordan@laneway.test')).toBe('j***@laneway.test');
    expect(maskAddress('nonsense')).toBe('***');
  });

  it('treats .invalid and malformed addresses as undeliverable', () => {
    expect(isDeliverableAddress('a@b.invalid')).toBe(false);
    expect(isDeliverableAddress('no-at-sign')).toBe(false);
    expect(isDeliverableAddress('trailing@')).toBe(false);
    expect(isDeliverableAddress('dana@laneway.test')).toBe(true);
  });
});

describe('templates', () => {
  it('lists each shift in the roster notice', () => {
    const { subject, text } = rosterPublishedEmail({
      firstName: 'Sara',
      venueName: 'Laneway Coffee',
      weekLabel: 'Mon 5 Oct',
      shifts: [
        { day: 'Mon 5 Oct', start: '06:00', end: '11:00' },
        { day: 'Wed 7 Oct', start: '11:00', end: '16:00' },
      ],
      appUrl: 'https://app.example.com',
    });
    expect(subject).toBe(
      'Laneway Coffee: your shifts for the week of Mon 5 Oct',
    );
    expect(text).toContain('You have 2 shifts');
    expect(text).toContain('Wed 7 Oct  11:00 to 16:00');
    expect(text).toContain('https://app.example.com/dashboard');
  });

  it('says a reset link is single-use and when it expires', () => {
    const { text } = passwordResetEmail({
      firstName: 'Pat',
      resetUrl: 'https://app.example.com/reset-password?token=abc',
      expiresInMinutes: 30,
    });
    expect(text).toContain('works once and expires in 30 minutes');
    expect(text).toContain('token=abc');
  });

  it('gives an invitee the link and the code', () => {
    const { subject, text } = staffInviteEmail({
      venueName: 'Laneway Coffee',
      inviterName: 'Dana Reyes',
      code: 'AB12CD34',
      roleLabel: 'employee',
      registerUrl: 'https://app.example.com/register?code=AB12CD34',
      expiresLabel: 'Thu 1 Oct, 21:15',
    });
    expect(subject).toContain('Dana Reyes invited you to Laneway Coffee');
    expect(text).toContain('AB12CD34');
  });

  it('builds links from APP_URL without a doubled slash', () => {
    expect(appUrl({ APP_URL: 'https://app.example.com/' })).toBe(
      'https://app.example.com',
    );
    expect(appUrl({ CORS_ORIGIN: 'http://localhost:5200' })).toBe(
      'http://localhost:5200',
    );
  });
});
