import { describe, expect, it } from 'vitest';
import { renderMarkdown } from '../src/ui/markdown';

describe('renderMarkdown', () => {
  it('renders headings, paragraphs, bold, code and lists', () => {
    const html = renderMarkdown('# Title\n\nSome **bold** and `code`.\n\n- one\n- two\n\n1. first\n2. second\n\n    x = 1\n    y = 2\n');
    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<code>code</code>');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>one</li>');
    expect(html).toContain('<ol>');
    expect(html).toContain('<li>first</li>');
    expect(html).toContain('<pre><code>x = 1\ny = 2</code></pre>');
  });

  it('escapes HTML from content', () => {
    const html = renderMarkdown('# <img src=x onerror=alert(1)>\n\n<script>alert(1)</script>');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('renders the built-in theory text without raw HTML injection', () => {
    const html = renderMarkdown('Equation:\n\n    m x\'\' + k x = 0\n\nText with * asterisk and `a < b`.');
    expect(html).toContain('<pre><code>m x&#39;&#39; + k x = 0</code></pre>');
    expect(html).toContain('a &lt; b');
  });
});
