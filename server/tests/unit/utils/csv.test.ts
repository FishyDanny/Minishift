import { UTF8_BOM, csvCell, csvLine, toCsv } from '../../../src/utils/csv';

describe('csvCell', () => {
  it('leaves plain text and numbers alone', () => {
    expect(csvCell('Sara Kaur')).toBe('Sara Kaur');
    expect(csvCell(7.5)).toBe('7.5');
    expect(csvCell(0)).toBe('0');
  });

  it('writes null and a number that is not finite as an empty cell', () => {
    expect(csvCell(null)).toBe('');
    expect(csvCell(Number.NaN)).toBe('');
    expect(csvCell(Number.POSITIVE_INFINITY)).toBe('');
  });

  it('quotes a cell with a comma, quote or line break, doubling quotes', () => {
    expect(csvCell('Kaur, Sara')).toBe('"Kaur, Sara"');
    expect(csvCell('said "hi"')).toBe('"said ""hi"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
  });

  it('writes text that starts like a formula as text', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('+61 400 000 000')).toBe("'+61 400 000 000");
    expect(csvCell('-cmd')).toBe("'-cmd");
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(csvCell('\tpadded')).toBe("'\tpadded");
    // Quoted as well when it needs it.
    expect(csvCell('=HYPERLINK("x"),y')).toBe(`"'=HYPERLINK(""x""),y"`);
  });

  it('does not touch a negative number, which is a number and not a formula', () => {
    expect(csvCell(-3)).toBe('-3');
    expect(csvCell('-3')).toBe("'-3");
  });
});

describe('csvLine and toCsv', () => {
  it('joins cells with commas', () => {
    expect(csvLine(['a', 1, null, 'b,c'])).toBe('a,1,,"b,c"');
  });

  it('ends every line with CRLF, header first', () => {
    expect(
      toCsv(
        ['Name', 'Hours'],
        [
          ['Sara', 7.5],
          ['Jo', 4],
        ],
      ),
    ).toBe('Name,Hours\r\nSara,7.5\r\nJo,4\r\n');
  });

  it('writes just the header when there are no rows', () => {
    expect(toCsv(['Name'], [])).toBe('Name\r\n');
  });
});

describe('UTF8_BOM', () => {
  it('is the single byte-order-mark character', () => {
    expect(UTF8_BOM).toHaveLength(1);
    expect(UTF8_BOM.charCodeAt(0)).toBe(0xfeff);
  });
});
