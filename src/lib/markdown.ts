/**
 * 외부 라이브러리 없이 쓰는 가벼운 Markdown 렌더러.
 * 명세서 초안·분석 결과를 화면에 보여 주는 용도이며,
 * 렌더링 전에 모든 HTML 을 이스케이프해 안전합니다.
 */

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : '#'
}

function inline(raw: string): string {
  let out = escapeHtml(raw)
  // inline code
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>')
  // links [text](url)
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, text: string, url: string) => {
    return `<a class="text-brand-600 underline underline-offset-2 dark:text-brand-400" href="${safeUrl(
      url,
    )}" target="_blank" rel="noreferrer noopener">${text}</a>`
  })
  // bold
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>')
  // italic (avoiding ** leftovers)
  out = out.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,·]|$)/g, '$1<em>$2</em>')
  return out
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim())
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?[\s:-]*-[\s|:-]*\|?\s*$/.test(line) && line.includes('-')
}

export function renderMarkdown(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const html: string[] = []
  let i = 0

  const flushParagraph = (buffer: string[]) => {
    if (buffer.length === 0) return
    html.push(`<p>${buffer.map(inline).join('<br />')}</p>`)
    buffer.length = 0
  }

  const paragraph: string[] = []

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    // 빈 줄
    if (!trimmed) {
      flushParagraph(paragraph)
      i += 1
      continue
    }

    // 수평선
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushParagraph(paragraph)
      html.push('<hr />')
      i += 1
      continue
    }

    // 제목
    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed)
    if (heading) {
      flushParagraph(paragraph)
      const level = Math.min(heading[1].length, 3)
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`)
      i += 1
      continue
    }

    // 【…】 한국 특허 명세서 항목 제목
    if (/^【.+】$/.test(trimmed)) {
      flushParagraph(paragraph)
      html.push(`<h2>${inline(trimmed)}</h2>`)
      i += 1
      continue
    }

    // 표
    if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      flushParagraph(paragraph)
      const header = splitRow(trimmed)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitRow(lines[i]))
        i += 1
      }
      const thead = `<thead><tr>${header
        .map((h) => `<th>${inline(h)}</th>`)
        .join('')}</tr></thead>`
      const tbody = `<tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody>`
      html.push(`<table>${thead}${tbody}</table>`)
      continue
    }

    // 인용
    if (/^>\s?/.test(trimmed)) {
      flushParagraph(paragraph)
      const buf: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        buf.push(lines[i].trim().replace(/^>\s?/, ''))
        i += 1
      }
      html.push(`<blockquote>${buf.map(inline).join('<br />')}</blockquote>`)
      continue
    }

    // 목록
    const ulMatch = /^[-*+]\s+(.*)$/.exec(trimmed)
    const olMatch = /^(\d+)[.)]\s+(.*)$/.exec(trimmed)
    if (ulMatch || olMatch) {
      flushParagraph(paragraph)
      const ordered = Boolean(olMatch)
      const items: string[] = []
      while (i < lines.length) {
        const t = lines[i].trim()
        const m = ordered ? /^(\d+)[.)]\s+(.*)$/.exec(t) : /^[-*+]\s+(.*)$/.exec(t)
        if (m) {
          items.push(ordered ? m[2] : m[1])
          i += 1
          continue
        }
        // 목록 항목의 이어지는 줄 (들여쓰기)
        if (items.length > 0 && /^\s{2,}\S/.test(lines[i]) && lines[i].trim()) {
          items[items.length - 1] += ` ${lines[i].trim()}`
          i += 1
          continue
        }
        break
      }
      const tag = ordered ? 'ol' : 'ul'
      html.push(`<${tag}>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</${tag}>`)
      continue
    }

    paragraph.push(trimmed)
    i += 1
  }

  flushParagraph(paragraph)
  return html.join('\n')
}

/** Word(.doc) 저장용: 최소한의 인라인 스타일을 입힌 HTML 문서로 감쌉니다. */
export function markdownToWordHtml(markdown: string, title: string): string {
  const body = renderMarkdown(markdown)
  const style = `
    body { font-family: 'Malgun Gothic', '맑은 고딕', sans-serif; font-size: 10.5pt; line-height: 1.75; margin: 2cm 2.2cm; color: #111; }
    h1 { font-size: 15pt; margin: 18pt 0 8pt; }
    h2 { font-size: 12.5pt; margin: 16pt 0 6pt; }
    h3 { font-size: 11pt; margin: 12pt 0 4pt; }
    p { margin: 4pt 0; }
    table { border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 9.5pt; }
    th, td { border: 1px solid #999; padding: 4pt 6pt; vertical-align: top; }
    th { background: #f1f5f9; text-align: left; }
    code { font-family: Consolas, monospace; background: #f1f5f9; }
    blockquote { margin: 6pt 0; padding: 4pt 10pt; border-left: 3pt solid #bbb; color: #444; }
    ul, ol { margin: 4pt 0 4pt 18pt; }
    li { margin: 2pt 0; }
  `
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<meta name="ProgId" content="Word.Document" />
<title>${escapeHtml(title)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>${style}</style>
</head>
<body>
${body}
</body>
</html>`
}
