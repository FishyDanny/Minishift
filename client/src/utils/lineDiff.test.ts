import { lineDiff, summariseDiff } from './lineDiff';

describe('lineDiff', () => {
  it('marks unchanged, removed and added lines in reading order', () => {
    const before = '# Conduct\nBe kind.\nBe on time.';
    const after = '# Conduct\nBe kind.\nArrive 10 minutes early.\nBe on time.';
    expect(lineDiff(before, after)).toEqual([
      { kind: 'same', text: '# Conduct' },
      { kind: 'same', text: 'Be kind.' },
      { kind: 'added', text: 'Arrive 10 minutes early.' },
      { kind: 'same', text: 'Be on time.' },
    ]);
  });

  it('shows a reworded line as removed then added', () => {
    const lines = lineDiff('Breaks: 30 min', 'Breaks: 45 min');
    expect(lines).toEqual([
      { kind: 'removed', text: 'Breaks: 30 min' },
      { kind: 'added', text: 'Breaks: 45 min' },
    ]);
    expect(summariseDiff(lines)).toEqual({ added: 1, removed: 1 });
  });

  it('treats identical text as all unchanged, whatever the line endings', () => {
    expect(summariseDiff(lineDiff('a\r\nb', 'a\nb'))).toEqual({
      added: 0,
      removed: 0,
    });
  });
});
