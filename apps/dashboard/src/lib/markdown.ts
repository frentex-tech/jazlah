// A small markdown reader for the static pages' preview (CMS-DSH-1): headings, paragraphs, bullet and numbered lists,
// **bold** and [links](https://…). It returns blocks of text runs, never HTML, so nothing written can run as markup.
// shortcut: covers what the terms/FAQ pages use; the app renders the full markdown, so the preview may differ on rarer syntax.

export type Run = { text: string; bold?: boolean; href?: string };
export type Block = { kind: 'h1' | 'h2' | 'h3' | 'p'; runs: Run[] } | { kind: 'ul' | 'ol'; items: Run[][] };

/** `**bold**` and `[text](https://…)` inside one line; other links stay plain text. */
export function runsOf(line: string): Run[] {
  const out: Run[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (let m = re.exec(line); m; m = re.exec(line)) {
    if (m.index > last) out.push({ text: line.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ text: m[1], bold: true });
    else out.push(/^https:\/\//.test(m[3]!) ? { text: m[2]!, href: m[3]! } : { text: m[2]! });
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last) });
  return out;
}

export function blocksOf(md: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: 'p', runs: runsOf(para.join(' ')) });
    para = [];
  };
  for (const raw of md.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    const ul = /^[-*]\s+(.*)$/.exec(line);
    const ol = /^\d+[.)]\s+(.*)$/.exec(line);
    if (!line) flush();
    else if (h) {
      flush();
      blocks.push({ kind: `h${h[1]!.length}` as 'h1' | 'h2' | 'h3', runs: runsOf(h[2]!) });
    }
    else if (ul || ol) {
      flush();
      const kind = ul ? 'ul' : 'ol';
      const prev = blocks[blocks.length - 1];
      const item = runsOf((ul ?? ol)![1]!);
      if (prev && prev.kind === kind) prev.items.push(item);
      else blocks.push({ kind, items: [item] });
    } else para.push(line);
  }
  flush();
  return blocks;
}
