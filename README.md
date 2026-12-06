# Stundennachweis – Zeiterfassung

Mobile Zeiterfassung für Bau- und Montagearbeiter. Die ganze App ist `index.html`, ohne Build-Schritt.

## Speicherung

- **Im Claude-Artifact:** Die App nutzt `window.storage`, es gibt keinen Cloud-Sync.
- **Eigenständig gehostet:** Die App speichert in `localStorage`. Mit einem Konto gleicht sie die Daten mit Supabase ab (Projekt in Frankfurt).

## Supabase einrichten (einmalig)

1. Im Supabase-Dashboard unter **SQL Editor** den Inhalt von `supabase/migrations/001_konten_und_sync.sql` ausführen.
2. Unter **Authentication → URL Configuration** die Adresse, unter der die App gehostet ist, als *Site URL* eintragen. Bestätigungs- und Passwort-Links führen dorthin.
3. In der App unter *Menü → Konto & Cloud* ein Konto anlegen und die E-Mail bestätigen.
4. Das eigene Konto zum Hersteller machen. Dazu im SQL Editor ausführen:
   ```sql
   insert into public.manufacturers (user_id)
     select id from auth.users where email = 'deine@email.at';
   ```
   Die Herstellerrolle lässt sich nur so vergeben. Über die App ist das nicht möglich.

Projekt-URL und öffentlicher Schlüssel (publishable) stehen in `window.CLOUD_CONFIG` in `index.html`. Der geheime `service_role`-Schlüssel gehört nie ins Frontend.

## Datenmodell

| Tabelle | Inhalt | Zugriff |
|---|---|---|
| `profiles` | Registrierung, letzte Aktivität, App-Version | eigenes Profil; Hersteller liest alle |
| `user_kv` | synchronisierte App-Daten (gleiche Schlüssel wie lokal) | nur der eigene Nutzer, auch der Hersteller sieht sie nicht |
| `manufacturers` | Konten mit Herstellerrolle | kein Client-Zugriff |
| `manufacturer_audit_log` | Protokoll von Herstelleraktionen | nur Hersteller |

Die Funktion `is_manufacturer()` prüft die Rolle auf dem Server.

## Fremdcode

`vendor/supabase-js-2.120.0.js`: [supabase-js](https://github.com/supabase/supabase-js), MIT-Lizenz.
