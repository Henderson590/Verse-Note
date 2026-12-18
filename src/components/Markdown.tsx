import React from 'react';
import { Linking, Text, View } from 'react-native';
import { useTheme } from '../theme';

const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : null);

function Inline({ text, color, accent }: { text: string; color: string; accent: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|`[^`]+`|\[[^\]]+\]\([^)]+\))/g);
  return (
    <Text style={{ color, fontSize: 18, lineHeight: 26 }}>
      {parts.map((p, i) => {
        if (/^\*\*[^*]+\*\*$/.test(p)) return <Text key={i} style={{ fontWeight: '700' }}>{p.slice(2, -2)}</Text>;
        if (/^\*[^*]+\*$/.test(p)) return <Text key={i} style={{ fontStyle: 'italic' }}>{p.slice(1, -1)}</Text>;
        if (/^~~[^~]+~~$/.test(p)) return <Text key={i} style={{ textDecorationLine: 'line-through' }}>{p.slice(2, -2)}</Text>;
        if (/^`[^`]+`$/.test(p)) return <Text key={i} style={{ fontFamily: 'monospace' }}>{p.slice(1, -1)}</Text>;
        const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(p);
        if (m) {
          const url = safeUrl(m[2]); // only http(s) links are tappable
          return <Text key={i} style={{ color: accent, textDecorationLine: 'underline' }} onPress={url ? () => Linking.openURL(url) : undefined}>{m[1]}</Text>;
        }
        return p;
      })}
    </Text>
  );
}

export function MarkdownView({ source }: { source: string }) {
  const t = useTheme();
  const out: React.ReactNode[] = [];
  let code = false;
  source.split('\n').forEach((line, i) => {
    if (line.trim().startsWith('```')) { code = !code; return; }
    const base = { fontSize: 18, lineHeight: 26 };
    if (code) return void out.push(<Text key={i} style={{ ...base, color: t.text, fontFamily: 'monospace', backgroundColor: t.card }}>{line || ' '}</Text>);
    let m: RegExpExecArray | null;
    if ((m = /^(#{1,3}) (.*)$/.exec(line))) out.push(<Text key={i} style={{ color: t.text, fontWeight: '700', fontSize: [26, 22, 19][m[1].length - 1], marginTop: 8 }}>{m[2]}</Text>);
    else if (/^---+$/.test(line.trim())) out.push(<View key={i} style={{ height: 1, backgroundColor: t.line, marginVertical: 10 }} />);
    else if ((m = /^> (.*)$/.exec(line))) out.push(<View key={i} style={{ borderLeftWidth: 3, borderLeftColor: t.accent, paddingLeft: 10 }}><Inline text={m[1]} color={t.sub} accent={t.accent} /></View>);
    else if ((m = /^[-*] \[( |x)\] (.*)$/.exec(line))) out.push(<Text key={i} style={{ ...base, color: t.text }}>{m[1] === 'x' ? '☑ ' : '☐ '}{m[2]}</Text>);
    else if ((m = /^[-*] (.*)$/.exec(line))) out.push(<Text key={i} style={{ ...base, color: t.text }}>•  {m[1]}</Text>);
    else if ((m = /^\[(.+)\]\s*$/.exec(line))) out.push(<Text key={i} style={{ color: t.accent, fontWeight: '700', marginTop: 10, textTransform: 'uppercase', fontSize: 13 }}>{m[1]}</Text>);
    else out.push(<Inline key={i} text={line || ' '} color={t.text} accent={t.accent} />);
  });
  return <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>{out}</View>;
}
