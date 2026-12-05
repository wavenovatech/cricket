// Minimal Markdown for organiser-written text (tournament rules): # headings, - / 1. lists,
// **bold**, --- dividers and paragraphs. Anything else is shown as plain text.
import { Fragment, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

type Block =
  | { kind: 'h'; level: number; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'hr' };

export function parseMarkdown(src: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { kind: 'ul' | 'ol'; items: string[] } | null = null;
  const flushPara = () => { if (para.length) { blocks.push({ kind: 'p', text: para.join(' ') }); para = []; } };
  const flushList = () => { if (list) { blocks.push(list); list = null; } };
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    let m: RegExpMatchArray | null;
    if (!line) { flushPara(); flushList(); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { flushPara(); flushList(); blocks.push({ kind: 'hr' }); continue; }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) { flushPara(); flushList(); blocks.push({ kind: 'h', level: m[1].length, text: m[2] }); continue; }
    if ((m = line.match(/^[-*•]\s+(.*)$/)) || (m = line.match(/^\d+[.)]\s+(.*)$/))) {
      const kind = /^\d/.test(line) ? 'ol' : 'ul';
      flushPara();
      if (!list || list.kind !== kind) { flushList(); list = { kind, items: [] }; }
      list.items.push(m[1]);
      continue;
    }
    flushList();
    para.push(line);
  }
  flushPara();
  flushList();
  return blocks;
}

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*.+?\*\*)/g).filter(Boolean).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4
      ? <Text key={i} style={styles.bold}>{part.slice(2, -2)}</Text>
      : <Fragment key={i}>{part}</Fragment>);
}

export function Markdown({ children }: { children: string }) {
  const blocks = parseMarkdown(children);
  return (
    <View style={{ gap: 8 }}>
      {blocks.map((b, i) => {
        if (b.kind === 'hr') return <View key={i} style={styles.hr} />;
        if (b.kind === 'h') {
          const style = b.level === 1 ? styles.h1 : b.level === 2 ? styles.h2 : styles.h3;
          return <Text key={i} style={[style, i > 0 && b.level <= 2 && styles.hGap]}>{inline(b.text)}</Text>;
        }
        if (b.kind === 'p') return <Text key={i} style={styles.body}>{inline(b.text)}</Text>;
        return (
          <View key={i} style={{ gap: 6 }}>
            {b.items.map((item, j) => (
              <View key={j} style={styles.li}>
                <Text style={styles.marker}>{b.kind === 'ol' ? `${j + 1}.` : '•'}</Text>
                <Text style={[styles.body, { flex: 1 }]}>{inline(item)}</Text>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.display, fontSize: 24, color: colors.navy900, textTransform: 'uppercase' },
  h2: { fontFamily: fonts.display, fontSize: 19, color: colors.navy900, textTransform: 'uppercase' },
  h3: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.4 },
  hGap: { marginTop: 10, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  body: { fontFamily: fonts.text, fontSize: 14, color: colors.grey700, lineHeight: 22 },
  bold: { fontFamily: fonts.bold, color: colors.text },
  li: { flexDirection: 'row', gap: 8, paddingLeft: 2 },
  marker: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 22, color: colors.green600, minWidth: 14 },
  hr: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 6 },
});
