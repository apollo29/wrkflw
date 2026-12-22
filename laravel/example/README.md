# Beispiel: Spesen in einer frischen Laravel-App

Alles, was eine neue Laravel-13-App für einen ganzen Ablauf braucht: Formular in Blade, internes Formular für
eine andere Person, Wartezeit über den Scheduler, Mail über die Queue. Die Dateien liegen wie in der App.

| Datei | Zeigt |
| --- | --- |
| `config/wrkflw.php` | nur, was von der Vorgabe abweicht |
| `app/Providers/AppServiceProvider.php` | Morph-Map und Rechte, samt verborgenem Schritt |
| `database/seeders/DatabaseSeeder.php` | den Ablauf und zwei Personen |
| `routes/web.php` | Ablauf starten, Seite mit `<x-wrkflw::runner>` |
| `resources/views/` | Layout, Runner und Formular ohne JavaScript |

```bash
tools/laravel-app.sh /tmp/spesen           # neue App, Engine aus diesem Checkout, Beispiel, Migration
cd /tmp/spesen && php artisan serve        # http://127.0.0.1:8000/anmelden
php artisan schedule:work                  # zweites Terminal: Wartezeit
php artisan queue:work                     # drittes: Mail, landet in storage/logs/laravel.log
```

Alex reicht ein und sieht danach nur «Gespeichert». Unter `/anmelden/kim` verbucht Kim denselben Durchlauf
(`/spesen/{id}`); nach der Mail sieht Alex ihn wieder.

Ein zweiter Lauf von `tools/laravel-app.sh` setzt die App samt Datenbank zurück. Ordner, die nicht von diesem Skript
stammen, lehnt es ab. Für die eigene App die Dateien einzeln übernehmen.

`/anmelden` meldet ohne Passwort an und gibt es nur mit `APP_ENV=local`; eine echte App hat ihre eigene Anmeldung.

Die CI führt den Ablauf bei jedem PR aus, der ihn betrifft: `tools/laravel-abnahme.sh` ohne JavaScript und
`frontend/e2e-laravel/` im Browser.
