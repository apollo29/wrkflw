/** Adressmuster des Hosts wie `/workflows/{id}/v/{version}`; die Werte werden kodiert. */
export function fillUrl(url: string, id: string, version?: number): string {
  return url
    .replaceAll('{id}', () => encodeURIComponent(id))
    .replaceAll('{version}', String(version ?? ''));
}
