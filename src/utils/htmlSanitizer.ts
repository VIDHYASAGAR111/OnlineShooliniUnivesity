export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3 | 4;
}

const ALLOWED_TAGS = new Set([
  'h2',
  'h3',
  'h4',
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'blockquote',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'a',
  'img',
  'div',
  'span',
  'hr',
]);

export function slugifyHeadingId(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/<[^>]*>/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 64) || 'section'
  );
}

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function isSafeMediaOrLinkUrl(raw: string): boolean {
  const val = raw.replace(/[\u0000-\u0020\u007F]+/g, '').trim();
  if (!val) return false;
  if (val.startsWith('/') && !val.startsWith('//')) return true;
  if (val.startsWith('#')) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function isSafeImageSrcUrl(raw: string): boolean {
  const val = raw.replace(/[\u0000-\u0020\u007F]+/g, '').trim();
  if (!val) return false;
  if (val.startsWith('/') && !val.startsWith('//')) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isRichHtmlContent(raw: string): boolean {
  return /<\/?(h[1-6]|p|ul|ol|li|blockquote|table|div|strong|em|br|a|img)\b/i.test(raw);
}

export function legacyMarkdownToHtml(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (isRichHtmlContent(trimmed)) {
    return sanitizeBlogHtml(trimmed);
  }
  const blocks = trimmed
    .split(/\n{2,}|\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks
    .map((block) => {
      if (block.startsWith('## ')) {
        const headingText = block.slice(3).trim();
        return `<h2 id="${escapeHtmlAttr(slugifyHeadingId(headingText))}">${escapeHtmlText(headingText)}</h2>`;
      }
      if (block.startsWith('### ')) {
        const headingText = block.slice(4).trim();
        return `<h3 id="${escapeHtmlAttr(slugifyHeadingId(headingText))}">${escapeHtmlText(headingText)}</h3>`;
      }
      if (block.startsWith('#### ')) {
        const headingText = block.slice(5).trim();
        return `<h4 id="${escapeHtmlAttr(slugifyHeadingId(headingText))}">${escapeHtmlText(headingText)}</h4>`;
      }
      if (block === '[CTA_APPLY_NOW]') {
        return '<div data-cms-block="apply-cta">Apply Now CTA Block</div>';
      }
      if (block === '[CTA_LEAD_FORM]') {
        return '<div data-cms-block="lead-form">Admission Enquiry Form Block</div>';
      }
      return `<p>${escapeHtmlText(block)}</p>`;
    })
    .join('\n');
}

export function sanitizeBlogHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  let cleaned = rawHtml.replace(/<!--[\s\S]*?-->/g, '');
  let prev = '';
  let passes = 0;
  // Iteratively strip dangerous blocks so nested constructs (e.g. <scr<script>ipt>) cannot survive
  while (cleaned !== prev && passes < 5) {
    prev = cleaned;
    passes += 1;
    cleaned = cleaned
      .replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|meta|link|base)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<\/?(script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|meta|link|base)\b[^>]*\/?>/gi, '');
  }

  cleaned = cleaned
    // Convert top-level H1 inside article body to H2 so article page retains strictly ONE H1
    .replace(/<h1(\s[^>]*)?>/gi, '<h2$1>')
    .replace(/<\/h1>/gi, '</h2>')
    // Strip inline event handlers (quoted and unquoted)
    .replace(/\son[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Strip javascript: / vbscript: / data: URIs (quoted and unquoted)
    .replace(/\b(href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data):[^"]*"|'\s*(?:javascript|vbscript|data):[^']*'|(?:javascript|vbscript|data):[^\s>]*)/gi, '');

  // Filter tags & attributes via quote-aware tag tokenizer
  cleaned = cleaned.replace(
    /<\/?([a-zA-Z0-9-]+)((?:\s+(?:[^>"']|"[^"]*"|'[^']*')*)?)\s*\/?>/g,
    (full, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        return '';
      }
      if (full.startsWith('</')) {
        return `</${tag}>`;
      }

      const attrs: string[] = [];

      // Safe text-align, color, and background-color style preservation
      const styleMatch = rawAttrs.match(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      if (styleMatch) {
        const styleVal = (styleMatch[1] || styleMatch[2] || '').trim();
        const safeCssProps: string[] = [];
        const alignMatch = styleVal.match(/(?:^|;)\s*text-align\s*:\s*(left|center|right|justify)\s*(?:;|$)/i);
        if (alignMatch) {
          safeCssProps.push(`text-align: ${alignMatch[1].toLowerCase()}`);
        }
        const colorMatch = styleVal.match(/(?:^|;)\s*color\s*:\s*(#[0-9a-fA-F]{3,6}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))\s*(?:;|$)/i);
        if (colorMatch) {
          safeCssProps.push(`color: ${colorMatch[1]}`);
        }
        const bgMatch = styleVal.match(/(?:^|;)\s*background-color\s*:\s*(#[0-9a-fA-F]{3,6}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|transparent)\s*(?:;|$)/i);
        if (bgMatch) {
          safeCssProps.push(`background-color: ${bgMatch[1]}`);
        }
        if (safeCssProps.length > 0) {
          attrs.push(`style="${safeCssProps.join('; ')}"`);
        }
      }

      if (tag === 'a') {
        const hrefMatch = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const href = (hrefMatch?.[1] || hrefMatch?.[2] || '').trim();
        if (isSafeMediaOrLinkUrl(href)) {
          attrs.push(`href="${escapeHtmlAttr(href)}"`);
          if (/^https?:\/\//i.test(href)) {
            attrs.push('target="_blank"', 'rel="noopener noreferrer"');
          }
        }
      }

      if (tag === 'img') {
        const srcMatch = rawAttrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const altMatch = rawAttrs.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const titleMatch = rawAttrs.match(/\btitle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const src = (srcMatch?.[1] || srcMatch?.[2] || '').trim();
        if (!isSafeImageSrcUrl(src)) {
          return '';
        }
        attrs.push(`src="${escapeHtmlAttr(src)}"`);
        if (altMatch) {
          attrs.push(`alt="${escapeHtmlAttr(altMatch[1] ?? altMatch[2] ?? '')}"`);
        }
        if (titleMatch) {
          attrs.push(`title="${escapeHtmlAttr(titleMatch[1] ?? titleMatch[2] ?? '')}"`);
        }
      }

      if (tag === 'div') {
        const blockMatch = rawAttrs.match(/\bdata-cms-block\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const blockType = (blockMatch?.[1] || blockMatch?.[2] || '').trim();
        if (blockType === 'apply-cta' || blockType === 'lead-form') {
          attrs.push(`data-cms-block="${blockType}"`);
          attrs.push('contenteditable="false"');
        }
        const courseMatch = rawAttrs.match(/\bdata-course\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        if (courseMatch?.[1] || courseMatch?.[2]) {
          const cleanCourse = (courseMatch[1] || courseMatch[2]).replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
          if (cleanCourse) attrs.push(`data-course="${cleanCourse}"`);
        }
        const headlineMatch = rawAttrs.match(/\bdata-headline\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        if (headlineMatch?.[1] || headlineMatch?.[2]) {
          attrs.push(`data-headline="${escapeHtmlAttr((headlineMatch[1] || headlineMatch[2]).slice(0, 140))}"`);
        }
        const subtextMatch = rawAttrs.match(/\bdata-subtext\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        if (subtextMatch?.[1] || subtextMatch?.[2]) {
          attrs.push(`data-subtext="${escapeHtmlAttr((subtextMatch[1] || subtextMatch[2]).slice(0, 260))}"`);
        }
        const btnTextMatch = rawAttrs.match(/\bdata-button-text\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        if (btnTextMatch?.[1] || btnTextMatch?.[2]) {
          attrs.push(`data-button-text="${escapeHtmlAttr((btnTextMatch[1] || btnTextMatch[2]).slice(0, 60))}"`);
        }
      }

      if (tag === 'span') {
        const partMatch = rawAttrs.match(/\bdata-lead-part\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const partVal = (partMatch?.[1] || partMatch?.[2] || '').trim();
        if (
          partVal === 'circle' ||
          partVal === 'title' ||
          partVal === 'subtext' ||
          partVal === 'grid' ||
          partVal === 'field' ||
          partVal === 'select' ||
          partVal === 'btn'
        ) {
          attrs.push(`data-lead-part="${partVal}"`);
        }
      }

      if (tag === 'h2' || tag === 'h3' || tag === 'h4') {
        const idMatch = rawAttrs.match(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        if (idMatch?.[1] || idMatch?.[2]) {
          const safeId = slugifyHeadingId(idMatch[1] || idMatch[2]);
          attrs.push(`id="${safeId}"`);
        }
      }

      if (tag === 'br' || tag === 'hr' || tag === 'img') {
        return attrs.length > 0 ? `<${tag} ${attrs.join(' ')} />` : `<${tag} />`;
      }
      return attrs.length > 0 ? `<${tag} ${attrs.join(' ')}>` : `<${tag}>`;
    }
  );

  return cleaned.trim();
}

export function extractHtmlPlainText(htmlOrMarkdown: string): string {
  return (htmlOrMarkdown || '')
    .replace(/<div[^>]*data-cms-block[^>]*>[\s\S]*?<\/div>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/^#{2,4}\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractTocAndInjectIds(rawContent: string): {
  html: string;
  headings: TocHeading[];
} {
  const htmlInput = isRichHtmlContent(rawContent)
    ? sanitizeBlogHtml(rawContent)
    : legacyMarkdownToHtml(rawContent);

  const headings: TocHeading[] = [];
  const usedIds = new Map<string, number>();

  const hydratedHtml = htmlInput.replace(
    /<(h[234])([^>]*)>([\s\S]*?)<\/\1>/gi,
    (_full, tagName: string, attrs: string, innerHtml: string) => {
      const tag = tagName.toLowerCase() as 'h2' | 'h3' | 'h4';
      const level = Number(tag.slice(1)) as 2 | 3 | 4;
      const plainText = extractHtmlPlainText(innerHtml);
      if (!plainText) return '';

      let baseId = slugifyHeadingId(plainText);
      const count = usedIds.get(baseId) || 0;
      usedIds.set(baseId, count + 1);
      if (count > 0) baseId = `${baseId}-${count + 1}`;

      headings.push({ id: baseId, text: plainText, level });
      const cleanedAttrs = attrs.replace(/\s*id\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '').trim();
      return `<${tag} id="${baseId}"${cleanedAttrs ? ` ${cleanedAttrs}` : ''}>${innerHtml}</${tag}>`;
    }
  );

  return { html: hydratedHtml, headings };
}
