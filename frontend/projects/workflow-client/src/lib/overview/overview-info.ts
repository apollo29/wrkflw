/**
 * Angabe des Editors an die Übersicht, wenn er nach dem Löschen hierher führt (`info` der Navigation).
 * Anders als `state` steht sie nicht im Verlauf: Nach «Zurück» oder Neuladen kommt die Meldung nicht wieder.
 */
export interface WfOverviewInfo {
  readonly wfDeleted: string;
}
