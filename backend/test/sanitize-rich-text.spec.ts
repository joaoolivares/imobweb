import { sanitizeRichText } from '../src/common/sanitize-rich-text';

describe('sanitizeRichText', () => {
  it('keeps safe formatting, colors and alignment', () => {
    const html = '<p style="text-align:center"><strong>Olá</strong> <span style="color:#ff0000">mundo</span></p><ul><li>Item</li></ul>';
    expect(sanitizeRichText(html)).toBe(html);
  });

  it('removes scripts, event handlers, unsafe styles and javascript links', () => {
    const result = sanitizeRichText(
      '<p onclick="x()">a<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">l</a><span style="position:fixed;color:red">s</span></p>'
    );
    expect(result).not.toMatch(/script|onclick|onerror|javascript:|<img|position/i);
    expect(result).toContain('color:red');
  });

  it('opens links safely in a new tab', () => {
    expect(sanitizeRichText('<a href="https://exemplo.com">x</a>')).toContain('rel="noopener noreferrer"');
  });
});
