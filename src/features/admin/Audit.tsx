import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { pageRows } from '../../services/api';
import { PageHeading } from '../../components/PageHeading';
import { Loading, ErrorNotice } from '../../components/Feedback';
import { Button } from '../../components/ui/button';
import { errorMessage } from '../../lib/errors';
export default function Audit() {
  const [after, setAfter] = useState('');
  const data = useQuery({
    queryKey: ['audit', after],
    queryFn: () => pageRows('auditLogs', after),
  });
  return (
    <>
      <PageHeading
        title="Dnevnik aktivnosti"
        subtitle="Poslužiteljska evidencija promjena. Zapise nije moguće uređivati."
      />
      {data.isLoading ? (
        <Loading />
      ) : data.error ? (
        <ErrorNotice message={errorMessage(data.error)} />
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Radnja</th>
                  <th>Izvršitelj</th>
                  <th>Zapis</th>
                  <th>Vrijeme</th>
                </tr>
              </thead>
              <tbody>
                {data.data?.map((r) => (
                  <tr key={r.id}>
                    <td>{r.action}</td>
                    <td className="mono">{r.actorId}</td>
                    <td className="mono">{r.entity}</td>
                    <td>{r.createdAt?.toDate?.().toLocaleString('hr-HR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <Button variant="outline" disabled={!after} onClick={() => setAfter('')}>
              Prva stranica
            </Button>
            <Button
              variant="outline"
              disabled={(data.data?.length || 0) < 50}
              onClick={() => setAfter(data.data!.at(-1)!.id)}
            >
              Sljedeća stranica
            </Button>
          </div>
        </>
      )}
    </>
  );
}
