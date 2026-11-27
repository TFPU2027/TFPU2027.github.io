import Papa from 'papaparse';
import { rosterSchema } from '../../functions/src/domain';
export type Mapping = {
  name: number;
  email: number;
  privateEmail: number;
  studentId: number;
  group: number;
};
export function parseTable(text: string): string[][] {
  return Papa.parse<string[]>(text.trim(), { skipEmptyLines: 'greedy' }).data;
}
export function validateRoster(rows: string[][], mapping: Mapping) {
  const seen = new Set<string>();
  const valid: ReturnType<typeof rosterSchema.parse>[] = [];
  const errors: { row: number; error: string }[] = [];
  rows.forEach((row, index) => {
    const input = Object.fromEntries(
      Object.entries(mapping).map(([k, v]) => [k, (row[v] || '').trim()]),
    );
    const result = rosterSchema.safeParse(input);
    if (!result.success) {
      errors.push({
        row: index + 2,
        error: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }
    if (seen.has(result.data.email)) {
      errors.push({ row: index + 2, error: 'Duplikat e-pošte unutar uvoza.' });
      return;
    }
    seen.add(result.data.email);
    valid.push(result.data);
  });
  return { valid, errors };
}
