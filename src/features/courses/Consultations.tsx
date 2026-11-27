import { useCourse } from '../../hooks/useCourse';
import { PageHeading } from '../../components/PageHeading';
export default function Consultations() {
  const { course: c } = useCourse();
  return (
    <>
      <PageHeading
        title="Konzultacije"
        subtitle="Prostor za pitanja i razgovor o vašim projektima."
      />
      <div className="consultation">
        <span className="eyebrow">Nositelj kolegija</span>
        <h2>{c.lecturer}</h2>
        <p>{c.lecturerConsult}</p>
        <a href={`mailto:${c.lecturerEmail}`}>{c.lecturerEmail}</a>
      </div>
      <div className="consultation">
        <span className="eyebrow">Asistent</span>
        <h2>{c.assistant}</h2>
        <p>{c.assistantConsult}</p>
        <a href={`mailto:${c.assistantEmail}`}>{c.assistantEmail}</a>
      </div>
      {c.onlineUrl && (
        <p>
          <a className="text-link" href={c.onlineUrl} target="_blank" rel="noreferrer">
            Poveznica na Google Meet ↗
          </a>
        </p>
      )}
      <p className="muted">
        Za dogovor o dolasku javite se nastavniku e-poštom. Ova stranica ne rezervira termin.
      </p>
    </>
  );
}
