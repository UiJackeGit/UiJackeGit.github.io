# FeskApp

Sjökort över Stockholms skärgård som visar din exakta position. Du kan markera grynnor och fiskeplatser och tagga fångstbilder till platsen där fisken togs.

**Testa:** https://uijackegit.github.io/projekt/feskapp/

**Konton** (Supabase): Skapa konto med användarnamn, e-post och lösenord och logga in med e-post och lösenord. Det finns "Glömt lösenordet?" via mejl. I profilen kan du byta namn och lösenord och ta bort kontot.

**Admin** ([admin.html](admin.html)): Lista och sök användare, spärra och häv spärr, ändra roll, sätt tillfälligt lösenord och ta bort användare.

**Bilder och video:** Till varje plats kan du lägga bilder och videor (högst 50 MB per video). Bilder förminskas till 1600 px, videor sparas som de är.

**Backup:** Under *Platser* finns *Ladda ner backup (zip)*. Zip-filen innehåller `feskapp-data.json` (platser, rutter, inställningar), mappen `media/` med alla bilder och videor och mappen `app/` med en kopia av appen. *Återställ backup* läser in zip-filen igen (och äldre .json-exporter); det som redan finns i samma eller nyare version skrivs inte över.

**Synkning:** Platser, rutter och bilder sparas först på enheten, så appen fungerar utan täckning. När du är inloggad synkas de med ditt konto och följer med till andra enheter. Ändringar skickas inom några sekunder, och under ruttinspelning en gång i minuten. Vid krock vinner den senast ändrade versionen.

## Teknik
- Statisk PWA på GitHub Pages, med Leaflet för kartan och supabase-js för konton.
- Supabase-projekt `FeskApp` (region eu-north-1, Stockholm). Inställningarna finns i `config.js`. Nyckeln där är den publika nyckeln och får synas.
- Tabellen `public.profiles` skyddas med radsäkerhet (RLS): man läser bara sin egen profil, och admin läser alla. Ändringar sker bara via funktioner (`set_username`, `admin_*`) som själva kontrollerar behörigheten. Ingen kan göra sig själv till admin.
- Tabellen `public.items` (kind = place/track/photo) har en rad per post med klientens id, ändringstid och data. Borttagna poster ligger kvar som `deleted` så att borttagningen når andra enheter. RLS: man ser och ändrar bara sina egna poster.
- Bilder och videor ligger i den privata bucketen `photos` under `<användar-id>/<id>` (max 50 MB per fil, bild- och videotyper).
- Admin-funktionerna låter dig inte spärra eller ta bort dig själv, och det finns alltid minst en admin kvar.

Kartdata: © OpenStreetMap-bidragsgivare, sjömärken © OpenSeaMap. Ej för navigation.
