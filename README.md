# vanor

En liten kalender för dagliga vanor. Appen är en statisk webbplats utan server, konto eller molnlagring. Vanor, träningspass och avbockningar sparas i webbläsarens `localStorage`.

Första gången sidan öppnas finns inga vanor. Använd **Importera vanor** och välj en inställningsfil med formatversion 2. Filen beskriver vanorna (namn, ikon, färg och typ) och träningspasset (instruktion, övningar, repetitioner och antal varv).

## Köra lokalt

```bash
npm install
npm run dev
```

Öppna `http://localhost:5173/vanor/`.

```bash
npm test
npm run build
npm run preview
```

Bygget skrivs till `dist/`. Bassökvägen är `/vanor/` så att sidan fungerar på GitHub Pages under `https://<användare>.github.io/vanor/`. Sökvägen styrs av miljövariabeln `BASE_PATH` (standard `/vanor/`).

## Publicera på GitHub Pages

1. Lägg repot på GitHub. Döp det till `vanor` om adressen ska bli `https://<användare>.github.io/vanor/`.
2. Under **Settings → Pages → Build and deployment** väljer du **Source: GitHub Actions**.
3. Arbetsflödet `.github/workflows/pages.yml` körs vid push till `main`. Det bygger den statiska sajten och publicerar `dist/` med de officiella åtgärderna `actions/upload-pages-artifact` och `actions/deploy-pages`.

Sidans adress är offentlig: vem som helst kan öppna den. Avbockningarna stannar i besökarens egen webbläsare och synkas inte mellan enheter. Om webbläsardata rensas försvinner historiken från den webbläsaren.

## Backup

**Exportera backup** laddar ner `vanor-backup-ÅÅÅÅ-MM-DD.json` med `formatVersion` 2. Filen innehåller både vanedefinitioner och historik.

**Återställ backup** frågar först. En giltig version 2 ersätter vanor och historik. En giltig version 1 ersätter bara historiken, och bara om vanor redan är importerade. En ogiltig fil ändrar ingenting.

En vana av typen `check` bockas av direkt på dagen. En vana av typen `workout` öppnar passet. Passet räknas som klart först när varje övning är avbockad i varje varv. Nästa varv låses upp när det föregående är klart.
