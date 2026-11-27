import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Papa from 'papaparse';
import { pageRows, call, download } from '../../services/api';
import { parseTable, validateRoster, type Mapping } from '../../lib/roster';
import { PageHeading } from '../../components/PageHeading';
import { Button } from '../../components/ui/button';
import { useAction } from '../../hooks/useAction';
import { ActionStatus } from '../../components/ActionStatus';
export default function Import() {
  const [raw, setRaw] = useState(''),
    [table, setTable] = useState<string[][]>([]),
    [mapping, setMapping] = useState<Mapping>({
      name: 0,
      email: 1,
      privateEmail: -1,
      studentId: -1,
      group: -1,
    }),
    [courseId, setCourse] = useState(''),
    [confirmed, setConfirmed] = useState(false);
  const action = useAction();
  const courses = useQuery({ queryKey: ['admin-courses'], queryFn: () => pageRows('courses') });
  const result = useMemo(() => validateRoster(table.slice(1), mapping), [table, mapping]);
  const labels: Record<keyof Mapping, string> = {
    name: 'Ime i prezime',
    email: 'E-pošta',
    privateEmail: 'Privatna e-pošta',
    studentId: 'JMBAG',
    group: 'Grupa / šifra kolegija',
  };
  return (
    <>
      <PageHeading
        title="Uvoz studenata"
        subtitle="Uvoz stvara popis za provjeru upisa. Ne izrađuje račune niti automatski odobrava pristup."
      />
      <ActionStatus {...action} />
      <div className="stack">
        <label>
          Kolegij
          <select value={courseId} onChange={(e) => setCourse(e.target.value)}>
            <option value="">Odaberite kolegij</option>
            {courses.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          CSV ili XLSX (do 2 MB)
          <input
            type="file"
            accept=".csv,.xlsx"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              void action.run(async () => {
                if (file.size > 2 * 1024 * 1024) throw new Error('file-too-large');
                if (file.name.endsWith('.csv')) setTable(parseTable(await file.text()));
                else {
                  const { readSheet: readXlsxFile } = await import('read-excel-file/browser');
                  const rows = await readXlsxFile(file);
                  setTable(rows.map((row) => row.map((cell) => String(cell ?? ''))));
                }
                setConfirmed(false);
              }, 'Datoteka je pročitana. Provjerite stupce i retke.');
            }}
          />
        </label>
        <p className="muted">
          Stari XLS format najprije spremite kao XLSX ili CSV. Prvi redak mora sadržavati nazive
          stupaca; učitava se prvi radni list.
        </p>
        <label>
          Ili zalijepite tablicu s naslovnim retkom
          <textarea
            rows={5}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={'Ime i prezime\tE-pošta\n'}
          />
        </label>
        <Button
          variant="outline"
          onClick={() => {
            setTable(parseTable(raw));
            setConfirmed(false);
          }}
        >
          Pročitaj zalijepljene podatke
        </Button>
        {table.length > 1 && (
          <>
            <h2>Mapiranje stupaca</h2>
            <div className="form-grid">
              {Object.entries(labels).map(([k, label]) => (
                <label key={k}>
                  {label}
                  <select
                    value={mapping[k as keyof Mapping]}
                    onChange={(e) => {
                      setMapping({ ...mapping, [k]: Number(e.target.value) });
                      setConfirmed(false);
                    }}
                  >
                    <option value={-1}>Nije navedeno</option>
                    {table[0].map((h, i) => (
                      <option key={i} value={i}>
                        {h || `Stupac ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <h2>Pregled uvoza</h2>
            <p>
              {result.valid.length} valjanih · {result.errors.length} neispravnih / ponovljenih
              redaka
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ime</th>
                    <th>E-pošta</th>
                    <th>Grupa</th>
                  </tr>
                </thead>
                <tbody>
                  {result.valid.slice(0, 200).map((r) => (
                    <tr key={r.email}>
                      <td>{r.name}</td>
                      <td>{r.email}</td>
                      <td>{r.group}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.errors.length > 0 && (
              <>
                <ul>
                  {result.errors.slice(0, 10).map((e) => (
                    <li key={e.row}>
                      Redak {e.row}: {e.error}
                    </li>
                  ))}
                </ul>
                <Button
                  variant="outline"
                  onClick={() =>
                    download(
                      new Blob([Papa.unparse(result.errors, { escapeFormulae: true })], {
                        type: 'text/csv;charset=utf-8',
                      }),
                      'greske-uvoza.csv',
                    )
                  }
                >
                  Preuzmi izvještaj o pogreškama
                </Button>
              </>
            )}
            <label className="checkbox">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              Potvrđujem uvoz valjanih redaka. Postojeći zapis iste e-pošte u kolegiju bit će
              ažuriran.
            </label>
            <Button
              disabled={
                !confirmed ||
                !courseId ||
                !result.valid.length ||
                action.busy ||
                result.valid.length > 200
              }
              onClick={() =>
                void action.run(async () => {
                  await call('importRoster', { courseId, rows: result.valid });
                  setConfirmed(false);
                  setTable([]);
                }, 'Uvoz je potvrđen i evidentiran.')
              }
            >
              Uvezi {result.valid.length} zapisa
            </Button>
            {result.valid.length > 200 && <p>Podijelite uvoz na najviše 200 redaka.</p>}
          </>
        )}
      </div>
    </>
  );
}
