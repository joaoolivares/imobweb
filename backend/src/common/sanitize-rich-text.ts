import sanitizeHtml from 'sanitize-html';

const cssColor = [
  /^#[0-9a-f]{3,8}$/i,
  /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\)$/i,
  /^[a-z]{3,20}$/i,
];

const options: sanitizeHtml.IOptions = {
  allowedTags: [
    'p', 'br', 'hr', 'div', 'span', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del', 'mark',
    'sub', 'sup', 'small', 'code', 'blockquote', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'a',
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel', 'title'],
    '*': ['style'],
  },
  allowedStyles: {
    '*': {
      color: cssColor,
      'background-color': cssColor,
      'text-align': [/^(left|right|center|justify)$/],
      'font-size': [/^\d{1,3}(?:\.\d+)?(?:px|rem|em|%)$/],
      'font-weight': [/^(normal|bold|[1-9]00)$/],
      'font-style': [/^(normal|italic)$/],
      'text-decoration': [/^(none|underline|line-through)$/],
    },
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        ...(attribs.href ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
      },
    }),
  },
};

export function sanitizeRichText(value: string): string {
  return sanitizeHtml(value, options).trim();
}
