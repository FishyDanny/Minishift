import {
  applyMarkdownAction,
  isSafeHref,
  parseInline,
  parseMarkdown,
} from './markdown';

describe('parseMarkdown', () => {
  it('reads headings, a numbered clause list and a paragraph', () => {
    const blocks = parseMarkdown(
      '# Leave\n\n## Annual leave\n\n1. Ask two weeks ahead.\n2. Your manager replies within 3 days.\n\nThanks for reading.',
    );
    expect(blocks.map((b) => b.kind)).toEqual([
      'heading',
      'heading',
      'list',
      'paragraph',
    ]);
    const list = blocks[2];
    expect(list.kind === 'list' && list.ordered).toBe(true);
    expect(list.kind === 'list' && list.items).toHaveLength(2);
  });

  it('keeps a numbered list starting where the author started it', () => {
    const [list] = parseMarkdown('4. Fourth\n5. Fifth');
    expect(list).toMatchObject({ kind: 'list', ordered: true, start: 4 });
  });

  it('splits a bullet list from a numbered one', () => {
    const blocks = parseMarkdown('- a\n- b\n1. c');
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toMatchObject({ kind: 'list', ordered: false });
    expect(blocks[1]).toMatchObject({ kind: 'list', ordered: true });
  });

  it('continues a list item on an indented line', () => {
    const [list] = parseMarkdown('1. Start of a clause\n   that wraps');
    expect(list.kind === 'list' && list.items[0]).toEqual([
      { kind: 'text', text: 'Start of a clause that wraps' },
    ]);
  });

  it('caps heading depth at three', () => {
    const [h] = parseMarkdown('##### Deep');
    expect(h).toMatchObject({ kind: 'heading', level: 3 });
  });

  it('treats a plain-text body as paragraphs, line by line', () => {
    const blocks = parseMarkdown('Be kind.\nBe on time.\r\n\r\nSecond para');
    expect(blocks).toHaveLength(2);
    expect(blocks[0].kind === 'paragraph' && blocks[0].lines).toHaveLength(2);
  });
});

describe('parseInline', () => {
  it('reads bold, italic, code and links', () => {
    expect(
      parseInline(
        '**Must** read *this* `now`, see [FWO](https://fairwork.gov.au)',
      ),
    ).toEqual([
      { kind: 'strong', children: [{ kind: 'text', text: 'Must' }] },
      { kind: 'text', text: ' read ' },
      { kind: 'em', children: [{ kind: 'text', text: 'this' }] },
      { kind: 'text', text: ' ' },
      { kind: 'code', text: 'now' },
      { kind: 'text', text: ', see ' },
      {
        kind: 'link',
        href: 'https://fairwork.gov.au',
        children: [{ kind: 'text', text: 'FWO' }],
      },
    ]);
  });

  it('leaves snake_case and arithmetic alone', () => {
    expect(parseInline('policy_ack_count is 3 * 4')).toEqual([
      { kind: 'text', text: 'policy_ack_count is 3 * 4' },
    ]);
  });

  it('never makes a link from a script or data URL', () => {
    expect(parseInline('[click](javascript:alert(1))')).not.toContainEqual(
      expect.objectContaining({ kind: 'link' }),
    );
    expect(parseInline('[x](data:text/html,hi)')).toEqual([
      { kind: 'text', text: 'x' },
    ]);
    expect(isSafeHref('mailto:hr@example.com')).toBe(true);
    expect(isSafeHref('JavaScript:alert(1)')).toBe(false);
  });

  it('keeps raw HTML as literal text', () => {
    expect(parseInline('<img src=x onerror=alert(1)>')).toEqual([
      { kind: 'text', text: '<img src=x onerror=alert(1)>' },
    ]);
  });
});

describe('applyMarkdownAction', () => {
  it('wraps the selection in bold', () => {
    const r = applyMarkdownAction('be on time', 3, 5, 'bold');
    expect(r.text).toBe('be **on** time');
    expect(r.text.slice(r.selectionStart, r.selectionEnd)).toBe('on');
  });

  it('numbers every selected line', () => {
    const text = 'Intro\nAsk early\nGet approval';
    const r = applyMarkdownAction(text, 6, text.length, 'ol');
    expect(r.text).toBe('Intro\n1. Ask early\n2. Get approval');
  });

  it('turns a list line into a heading without keeping the marker', () => {
    expect(applyMarkdownAction('- Leave', 0, 0, 'h2').text).toBe('## Leave');
  });

  it('inserts a link with the URL selected for typing', () => {
    const r = applyMarkdownAction('see FWO', 4, 7, 'link');
    expect(r.text).toBe('see [FWO](https://)');
    expect(r.text.slice(r.selectionStart, r.selectionEnd)).toBe('https://');
  });
});
