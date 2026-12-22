import { Location } from '@angular/common';
import { computed, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * Links in Web Components über den Router der Host-App. Die Elemente bekommen echte Adressen,
 * damit «In neuem Tab öffnen» geht; einen gewöhnlichen Klick übernimmt {@link follow}. Links auf eine
 * andere Herkunft bleiben beim Browser, der Router kennt sie nicht.
 */
export interface ElementLinks {
  /** Adressmuster relativ zur Route, mit `{id}` und `{version}` als Platzhaltern. */
  url(...commands: readonly string[]): Signal<string>;
  /** Wie {@link url}, behält aber die Parameter der Adresse (`?status=…`). */
  urlWithQuery(...commands: readonly string[]): Signal<string>;
  /** Für `(click)` am Element. */
  follow(event: MouseEvent): void;
}

/** Aufruf in einem Feld der Komponente. */
export function elementLinks(): ElementLinks {
  const router = inject(Router);
  const route = inject(ActivatedRoute);
  const location = inject(Location);
  // Parameter weiter oben in der Adresse können wechseln, ohne dass die Komponente neu entsteht.
  const navigated = toSignal(router.events.pipe(filter((e) => e instanceof NavigationEnd)));
  const url = (commands: readonly string[], queryParamsHandling: '' | 'preserve') =>
    computed(() => {
      navigated();
      const tree = router.createUrlTree([...commands], { relativeTo: route, queryParamsHandling });
      const [path = '', ...query] = location
        .prepareExternalUrl(router.serializeUrl(tree))
        .split('?');
      // Nur im Pfad: Ein `{id}` in einem Parameter ist kein Platzhalter.
      return [path.replace(/%7B(id|version)%7D/g, '{$1}'), ...query].join('?');
    });
  return {
    url: (...commands) => url(commands, ''),
    urlWithQuery: (...commands) => url(commands, 'preserve'),
    follow: (event) => {
      const root = (event.currentTarget as Element).shadowRoot;
      const link = event
        .composedPath()
        // Nur Links des Elements selbst, nicht solche im Inhalt eines HTML-Editors darin.
        .find((n) => n instanceof HTMLAnchorElement && n.getRootNode() === root) as
        HTMLAnchorElement | undefined;
      const href = link?.origin === window.location.origin ? link.getAttribute('href') : null;
      const plain =
        event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
      if (href && plain && !event.defaultPrevented) {
        event.preventDefault();
        void router.navigateByUrl(location.normalize(href.replace(/^#/, '')));
      }
    },
  };
}
