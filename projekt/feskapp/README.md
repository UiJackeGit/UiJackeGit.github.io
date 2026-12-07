# FeskApp

Sjökort över Stockholms skärgård som visar din exakta position. Du kan markera grynnor och fiskeplatser och tagga fångstbilder till platsen där fisken togs.

**Testa:** https://uijackegit.github.io/projekt/feskapp/

**Konton** (Supabase): Skapa konto med användarnamn, e-post och lösenord och logga in med e-post och lösenord. Det finns "Glömt lösenordet?" via mejl. I profilen kan du byta namn och lösenord och ta bort kontot.

**Admin** ([admin.html](admin.html)): Lista och sök användare, spärra och häv spärr, ändra roll, sätt tillfälligt lösenord och ta bort användare.

Platser och bilder sparas än så länge lokalt i webbläsaren.

## Teknik
- Statisk PWA på GitHub Pages, med Leaflet för kartan och supabase-js för konton.
- Supabase-projekt `FeskApp` (region eu-north-1, Stockholm). Inställningarna finns i `config.js`. Nyckeln där är den publika nyckeln och får synas.
- Tabellen `public.profiles` skyddas med radsäkerhet (RLS): man läser bara sin egen profil, och admin läser alla. Ändringar sker bara via funktioner (`set_username`, `admin_*`) som själva kontrollerar behörigheten. Ingen kan göra sig själv till admin.
- Admin-funktionerna låter dig inte spärra eller ta bort dig själv, och det finns alltid minst en admin kvar.

Kartdata: © OpenStreetMap-bidragsgivare, sjömärken © OpenSeaMap. Ej för navigation.
