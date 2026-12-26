# Web de Eternal Reapers

Web de la hermandad Eternal Reapers (Bennu · UltimoWoW · WotLK 3.3.5). Funciona igual que la web de la Comunidad Wargames.

## Qué tiene
- Logo de la hermandad, mensaje del Guild Master, progreso de bandas y horario semanal.
- Liderazgo y roster completo tomados del addon WG Roster, con filtros por clase, rango, nivel y en línea.
- Reclutamiento por clase y formulario de postulación (solo los oficiales ven las postulaciones).
- Noticias y código de la hermandad.
- Panel para editar todo e importar un roster nuevo (pega lo que copia `/wgroster`).

## Actualizar el roster
1. En el juego escribe `/wgroster` y copia el texto.
2. En la web abre **Panel → Roster**, pégalo y pulsa **Usar este roster**.

## Publicarla en internet
Igual que la web de Wargames (mira el LEEME de esa carpeta):
1. Crea un proyecto **nuevo** en Supabase solo para Eternal Reapers y ejecuta `supabase/schema.sql`.
2. Pon la URL y la clave anon en `js/config.js` (nunca la clave service_role).
3. Sube la carpeta completa a Netlify Drop.
4. Hazte admin con la línea del final de `schema.sql`.

Usa un proyecto de Supabase aparte para que las noticias y ajustes de Eternal Reapers no se mezclen con los de Wargames.
