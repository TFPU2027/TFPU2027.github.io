import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parse } from 'acorn';
const source = readFileSync('reference/MerlinLight-01.html', 'utf8');
const block = source.split('/* COURSE_DATA_START */')[1]?.split('/* COURSE_DATA_END */')[0];
if (!block) throw new Error('Missing reference data markers');
// Parse literal data only. Never execute the prototype or imported JavaScript.
function literal(n) {
  if (n.type === 'Literal') return n.value;
  if (n.type === 'ArrayExpression') return n.elements.map(literal);
  if (n.type === 'ObjectExpression')
    return Object.fromEntries(
      n.properties.map((p) => {
        if (p.type !== 'Property' || p.computed || p.kind !== 'init')
          throw new Error('Non-literal property');
        return [p.key.name ?? p.key.value, literal(p.value)];
      }),
    );
  throw new Error(`Unsupported data: ${n.type}`);
}
const tree = parse(block, { ecmaVersion: 'latest' });
const data = literal(tree.body[0].declarations[0].init);
const outcomes = [...source.matchAll(/<span class="text-slate-700">([^<]+)<\/span>/g)].map(
  (m) => m[1],
);
if (outcomes.length !== 6) throw new Error('Expected six original learning outcomes');
mkdirSync('data', { recursive: true });
writeFileSync(
  'data/reference-course.json',
  JSON.stringify(
    { sourceSha256: createHash('sha256').update(source).digest('hex'), ...data, outcomes },
    null,
    2,
  ),
);
console.log(
  `Extracted ${data.weeks.length} chapters, ${data.weeks.flatMap((w) => w.materials).length} materials, ${data.events.length} events, ${outcomes.length} outcomes. No student accounts imported.`,
);
