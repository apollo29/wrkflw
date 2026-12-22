import { HttpInterceptorFn } from '@angular/common/http';

/** Personen wie in `backend/demo/services.php` (`DemoApprovers::PEOPLE`), nur zum Ausprobieren. */
export const DEMO_PEOPLE = [
  { id: '', name: 'Ohne Anmeldung (alles erlaubt)' },
  { id: 'team', name: 'Alex (Team)' },
  { id: 'leitung', name: 'Kim (Leitung)' },
  { id: 'finanzen', name: 'Robin (Finanzen)' },
] as const;

const KEY = 'wrkflw-demo-person';

export function demoPerson(): string {
  try {
    const id = sessionStorage.getItem(KEY);
    return DEMO_PEOPLE.some((p) => p.id === id) ? id! : '';
  } catch {
    return '';
  }
}

/** Neue Person, neue Sitzung: Die Seite lädt neu. */
export function changeDemoPerson(id: string): void {
  try {
    sessionStorage.setItem(KEY, id);
  } catch {
    // Ohne Speicher bleibt es bei «Ohne Anmeldung».
  }
  location.reload();
}

/** Ersetzt die Anmeldung der Host-App: Der Header nennt die gewählte Person. Nie so nachbauen. */
export const demoPersonHeader: HttpInterceptorFn = (req, next) => {
  const id = demoPerson();
  return next(
    id !== '' && req.url.startsWith('/api/')
      ? req.clone({ setHeaders: { 'X-Demo-Person': id } })
      : req,
  );
};
