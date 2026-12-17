# Error Journal — Kibah Asesores

## 1. View con columnas inventadas (M1)
- **Error:** El SQL de 001-foundation.sql usó columnas que no existen en base_kibah ("Nombre", "Tipo", "Precio")
- **Causa:** El prompt decía "genera el SQL del Master Doc" pero Claude Code no tiene acceso al Master Doc
- **Fix:** Se creó SQL corregido con columnas reales ("Nombre Desarrollador", "Precio por unidad", etc.)
- **Regla:** SIEMPRE verificar columnas reales leyendo la tabla en Supabase o el archivo SQL existente. NUNCA inventar nombres de columnas.

## 2. Carga de 2,600 propiedades sin paginación (M2)
- **Error:** La página se trabó y tumbó la computadora del usuario
- **Causa:** Se cargaron todas las propiedades de golpe sin respetar el límite de paginación
- **Fix:** Forzar LIMIT 20 por default, máximo 50 por request
- **Regla:** SIEMPRE paginar. NUNCA cargar más de 50 registros en una sola request. Default = 20.

## 3. Zod v4 API differences (M3)
- **Error:** Build failed because `z.enum()` second param uses `{ message: '...' }` not `{ errorMap: () => ({}) }`, and `z.number()` uses `{ error: '...' }` not `{ invalid_type_error: '...' }`. Also `ZodError.errors` doesn't exist — it's `ZodError.issues`.
- **Causa:** Project uses Zod v4 which has a simplified API compared to v3 docs.
- **Fix:** Changed to `z.enum(values, { message })`, `z.number({ error })`, and `err.issues`.
- **Regla:** This project uses Zod v4. Use `{ message }` for enums, `{ error }` for number/string, and `.issues` not `.errors` on ZodError.

## 4. Supabase JS client doesn't need SQL-escaped quotes in column names (M3)
- **Error:** `Could not find '% Comisión' column of 'base_kibah' in the schema cache` — insert/update failed.
- **Causa:** COLUMN_MAP had column names wrapped in escaped double quotes (`'"Nombre Kibah"'`). Supabase JS client handles quoting automatically — the object keys should be plain strings (`'Nombre Kibah'`).
- **Fix:** Removed all escaped double quotes from COLUMN_MAP values.
- **Regla:** When using Supabase JS `.insert()` / `.update()`, column names go as plain strings WITHOUT SQL quotes. The client handles quoting internally.

## 5. Campos numéricos no deben usar .int() si aceptan decimales (M3)
- **Error:** num_banos rechazaba 2.5 (medio baño) porque tenía `.int()` en el schema Zod.
- **Causa:** Se asumió que baños/recámaras/estacionamiento eran siempre enteros.
- **Fix:** Removido `.int()` de num_banos, num_recamaras, estacionamiento en el schema Zod.
- **Regla:** Solo usar `.int()` cuando el campo sea ESTRICTAMENTE entero. Baños/recámaras/estacionamiento pueden ser decimales (2.5 baños = medio baño).

## 6. Selección de PDF persistía después de generar el PDF
- **Error:** Tras generar y descargar el PDF, el banner flotante "X propiedades — Generar PDF" seguía visible en Propiedades y la selección quedaba activa.
- **Causa:** La selección vive en `sessionStorage` (`usePdfSelection`) y `handleGenerate` en `PdfBuilder.tsx` nunca la limpiaba; solo "Nuevo PDF" o "Limpiar selección" lo hacían.
- **Fix:** Llamar `doReset()` (limpia selección, cliente y restaura asesor) después de una generación exitosa en `handleGenerate`. Solo en éxito — si falla la generación, la selección se conserva.
- **Regla:** Cuando un flujo "completa" una acción (generar/enviar/guardar), limpiar su estado transitorio persistido (sessionStorage/localStorage) en el camino de éxito, nunca en el de error.

## 7. Todas las API routes daban 500 en producción sin cambios de código (2026-09-22)
- **Error:** `/api/properties`, `/api/column-visibility` y `/api/saved-filters` respondían 500 en crm.kibah.com.mx. El login funcionaba y el usuario entraba al dashboard, pero ninguna lista cargaba. Sin código nuevo desde el 25 de agosto.
- **Causa:** Incidente de Supabase (status.supabase.com, incidente `6q5902p2xd9f`, abierto desde 2026-08-14): PostgREST tenía un caché de reloj atorado y rechazaba los JWT recién emitidos con `PGRST303 JWT issued at future`. Auth (GoTrue) seguía funcionando, la Data API (`/rest/v1`) rechazaba todo. Nuestras rutas convierten ese error de Supabase en 500. El proyecto además es Nano y estaba en el incidente "Unresponsive Projects" (2026-09-10/11).
- **Fix:** Supabase → Project Settings → General → "Restart project". Después, cerrar sesión y volver a entrar para obtener un token nuevo. Pendiente: aplicar el upgrade de versión que Supabase publique en el dashboard para este incidente (fix definitivo; el reinicio puede ser temporal).
- **Regla:** Si TODAS las rutas dan 500 pero el login pasa y no hubo deploy, no es código. Diagnóstico rápido en orden: (1) `curl` sin sesión debe dar 401, eso descarta env vars; (2) en Supabase SQL Editor, `select usename, count(*) from pg_stat_activity group by usename` — si no aparece `authenticator`, PostgREST no está conectado; (3) revisar status.supabase.com antes de tocar claves o config; (4) reiniciar el proyecto. Nunca rotar claves ni redesplegar como primer paso: eso no era la causa y habría roto más.
- **Nota:** Los errores `Cannot read properties of undefined (reading 'M_ID')` en `200.js`/`requests.js` en consola NO son de la app; son de una extensión del navegador que envuelve `fetch`. Ignorarlos.

## 8. Reemplazos de texto multilínea fallaban en silencio por CRLF (2026-11-17)
- **Error:** Al conectar "Subir unidades por PDF" en `DesarrolloDetail.tsx`, un script de reemplazo (`node -e` con `s.replace("...\n...")`) aplicó solo los cambios de una línea; los multilínea no hicieron nada y no marcó error. `tsc` lo detectó después (`pdfOpenRef` no definido).
- **Causa:** Algunos archivos del repo tienen finales de línea CRLF (`file` reporta "with CRLF, LF line terminators"); un patrón con `\n` no coincide con `\r\n`.
- **Fix:** Rehacer esas ediciones con la herramienta Edit, que respeta los finales de línea.
- **Regla:** Para ediciones multilínea usar Edit, no scripts de reemplazo. Si se usa un script, verificar con `grep` que cada cambio quedó aplicado antes de seguir.

## 9. `npm run build` falla con PageNotFoundError en rutas que no se tocaron (2026-11-17)
- **Error:** "✓ Compiled successfully" y luego `PageNotFoundError: Cannot find module for page: /api/asesores/[id]` (u otras rutas API al azar) y "Build error occurred".
- **Causa:** No es de código: corriendo el mismo build otra vez sin cambios pasa. Todo indica que es la caché de `.next` en Windows (archivos bloqueados o un `next dev` abierto al mismo tiempo escribiendo en `.next`). No se confirmó la causa exacta.
- **Fix:** Volver a correr `npm run build`. Si se repite, cerrar `next dev` y borrar `.next` antes de compilar.
- **Regla:** Si el build compila pero falla en "Collecting page data" con rutas que no cambiaron, reintentar antes de buscar un bug.

## 10. ESLint rechaza leer un ref en el render y `setState` dentro de un efecto (2026-12-03)
- **Error:** Al agregar la edición directa de una unidad en `DesarrolloUnidadDetail.tsx`, ESLint marcó `react-hooks/refs` ("Cannot access refs during render") y luego `react-hooks/set-state-in-effect`. `tsc` no lo detecta.
- **Causa:** Se usó `ref.current` para decidir qué pintar y un `useEffect` que solo copiaba un valor a otro estado (`setEditing(property)`).
- **Fix:** Guardar la bandera en `useState` y calcular el valor en el render (`const formProperty = editing ?? (directEdit && canEdit ? property : null)`). El ref quedó solo para leerse dentro de un handler.
- **Regla:** Lo que decide el render va en estado o se deriva en el render; los refs solo se leen en handlers y efectos. Correr `npx eslint` sobre los archivos tocados además de `tsc`, antes del build.

## 11. Edit pegó dos palabras al terminar el texto en espacio (2026-12-03)
- **Error:** Dos ediciones dejaron código roto: `toast &&<Toast` (compiló por suerte) y `<thclassName=...` en `PropertyTable.tsx` (error de sintaxis que detectó `tsc`).
- **Causa:** El texto de reemplazo terminaba en un espacio y ese espacio final se perdió al aplicar la edición.
- **Fix:** Corregir el espacio a mano y volver a correr `tsc`.
- **Regla:** No cortar un reemplazo justo en un espacio: terminarlo en un carácter visible (incluir la palabra siguiente). Correr `npx tsc --noEmit` después de cada tanda de ediciones, no solo al final.

## 12. Zod v4: `.optional().transform()` convierte un campo ausente en `null` (2026-12-10)
- **Error:** En el schema de PATCH de leads, `z.string().nullable().optional().transform(v => v || null)` regresaba `{ zona: null }` aunque el body no trajera `zona`. Un PATCH que solo cambiaba la etapa habría borrado zona, teléfono, comentarios, etc. Se detectó probando el schema con `node -e` antes de usarlo.
- **Causa:** En Zod v4 el `transform` corre también cuando la llave falta (recibe `undefined`) y su resultado se agrega al objeto.
- **Fix:** Poner el transform antes de `.optional()`: `z.string().trim().max(n).transform(v => v || null).nullable().optional()`. Así la llave ausente sigue ausente.
- **Regla:** En schemas de actualización parcial, `.optional()` va al final, después de cualquier `transform`. Probar con `schema.parse({})` que regrese `{}`.

## 13. Chat de WhatsApp tumbaba la página ("Application error: a client-side exception") (2026-12-10)
- **Error:** Al abrir la pestaña WhatsApp de un lead en producción, la página entera mostraba "Application error: a client-side exception has occurred".
- **Causa:** Los mensajes de Whaapy se pasaban tal cual a la UI asumiendo la forma de la documentación. Si un mensaje traía `content` como objeto (plantillas, botones), sin fecha o con otros nombres de campo, React fallaba al pintar un objeto o `Intl.DateTimeFormat` lanzaba `RangeError: Invalid time value`, y sin error boundary eso tumba toda la página.
- **Fix:** `src/lib/whaapy/mensajes.ts` normaliza cada mensaje en el servidor (texto siempre string o null, fecha válida, dirección, id) y acepta `data: []`, `data.messages` o `messages`. `getMessages` regresa en orden cronológico. `formatFechaHora` regresa '' con fecha inválida y la UI valida que `data` sea arreglo.
- **Regla:** Toda respuesta de una API externa se normaliza en el servidor a nuestro tipo antes de llegar a un componente. Nunca pasar un campo externo directo a JSX ni a `Intl` sin validar.

## 14. Las pestañas de Captación se trataron como etapas de un embudo (2026-12-14)
- **Error:** Las pestañas del manual de corretaje (1-2 Info inicial, 3-4 Servicios, 5 Documentación…) se usaron como etapas: kanban con una columna por pestaña, stepper de 11 pasos con "Siguiente paso", barra de avance y campo `paso` que avanzaba solo. Además "Nueva captación" abría un formulario corto aparte y no el modal de pestañas.
- **Causa:** Se interpretó "11 pasos" como un proceso secuencial sin confirmarlo. El usuario quería pestañas dentro del modal que abre "Nueva captación".
- **Fix:** Se quitaron el kanban por pasos, el stepper, la barra de avance y las escrituras de `paso` (la columna sigue en BD sin uso). "Nueva captación" abre el modal de pestañas: la de info inicial está activa y las demás se desbloquean al guardar. El tablero ahora tiene vista de tarjetas y vista de lista con la misma paginación por cursor.
- **Regla:** Si un requisito habla de "pasos" o "pestañas", confirmar si son estados de un embudo o solo secciones de un formulario antes de construir tableros o avances sobre ellos.

## 15. `npm run build` falló con PageNotFoundError en rutas no tocadas (2026-12-14)
- **Error:** "Failed to collect page data for /api/anuncios/[id]" y PageNotFoundError en /api/api-keys, /api/asesores… justo después de agregar /api/captaciones/resumen.
- **Causa:** Fallo transitorio del caché de `.next` (no tenía que ver con el código: `tsc` pasaba y las rutas citadas no se modificaron).
- **Fix:** Volver a correr `npm run build`; pasó sin cambios.
- **Regla:** Si el build falla en "collect page data" de rutas que no se tocaron, re-correr una vez antes de depurar; si se repite, borrar `.next` y revisar que no haya un `next dev` corriendo al mismo tiempo.

## 16. "Nueva captación" bloqueaba las pestañas hasta guardar la info inicial (2026-12-14)
- **Error:** Al crear una captación solo se podía usar la pestaña 1-2; las demás estaban deshabilitadas y el nombre del propietario era obligatorio. "Marcar como publicada" exigía al menos un portal.
- **Causa:** Se diseñó el alta como un flujo con requisitos previos. El usuario no quiere bloqueantes en Captación.
- **Fix:** "Nueva captación" crea un borrador al instante y abre el modal con todas las pestañas libres; el propietario es opcional (se guarda como `CAPTACION_SIN_NOMBRE`). Al cerrar, `DELETE ?si_vacia=1` descarta el borrador solo si sigue intacto. Se quitó el requisito de portal para publicar.
- **Regla:** En Captación nada es obligatorio ni secuencial: no deshabilitar pestañas, botones ni guardar por campos vacíos. Si la BD exige un valor, poner un default en el servidor.

## 17. Borrador "Sin nombre" huérfano en el pipeline de Captación (2026-12-14)
- **Error:** En producción apareció una tarjeta "Sin nombre" en Primer contacto que nadie había capturado.
- **Causa:** "Nueva captación" crea un borrador y solo se borra al cerrar el modal. Si se recarga la página o se cierra la pestaña con el modal abierto, `cerrar()` nunca corre y el id del borrador vivía solo en el estado de React.
- **Fix:** El id del borrador se guarda en sessionStorage (sobrevive a la recarga) y el POST de una nueva captación borra los borradores intactos del mismo usuario (sin nombre, sin Whaapy, sin cambios ni documentos).
- **Regla:** Todo registro "provisional" creado desde el cliente necesita una limpieza del lado del servidor; no confiar solo en que el usuario cierre el modal.

## 18. Conversaciones de WhatsApp mostraba solo "Error 502" (2026-12-14)
- **Error:** La bandeja de conversaciones de Leads mostraba "Error 502" sin más detalle.
- **Causa:** Cuando Whaapy responde con error y `message` vacío o ausente, `whaapyFetch` lanzaba un error con mensaje vacío; el cliente caía al genérico `Error <status>`. Además se pedía `status=active`, lo que dejaba fuera conversaciones que no estaban "activas".
- **Fix:** El error ahora incluye el código real de Whaapy (y se registra en los logs de Vercel con `[whaapy]`). La bandeja pide todas las conversaciones (`status` por defecto `all`) ordenadas por último mensaje, con los campos de la doc (`lastMessagePreview`, `contact.name`, `assignedTo`).
- **Regla:** Nunca propagar un mensaje de error vacío desde una API externa: siempre incluir el status y registrar la respuesta en el servidor.

## 19. El mensaje de error de Whaapy nunca llegaba al navegador (2026-12-14)
- **Error:** Aun después de mejorar el mensaje (entrada 18), la bandeja seguía mostrando "Error 502" a secas.
- **Causa:** crm.kibah.com.mx pasa por Cloudflare antes de Vercel. Las respuestas 502/503 de la API se reemplazaban por una página de Cloudflare sin JSON, así que `apiFetch` no encontraba `error`.
- **Fix:** Los errores de Whaapy responden con 424 (`WHAAPY_ERROR_STATUS`), que Cloudflare deja pasar. Además, la bandeja reintenta una vez con el límite por defecto de Whaapy.
- **Regla:** Para errores de servicios externos no usar 502/503/504 en las API routes: detrás de Cloudflare se pierde el cuerpo. Usar 424 (o 4xx) con `{ error }`.

## 20. Whaapy truena al listar conversaciones (GET /conversations/v1) (2026-12-14)
- **Error:** La bandeja mostraba "Whaapy: Failed query: select … where conversations.id = $7 … params: …,v1,… (500)" con el SQL completo de Whaapy.
- **Causa:** Bug del lado de Whaapy. Su servidor enruta `GET /conversations/v1` (la ruta documentada para listar) como "obtener la conversación con id `v1`", y su base de datos falla. Además, `whaapyFetch` pasaba el mensaje crudo, SQL incluido, a la pantalla.
- **Fix:** `listConversaciones` prueba variantes de la ruta (`/conversations/v1/`, `/conversations`, `/conversations/v1`) y recuerda la que responde con una lista. Los mensajes "Failed query…" se cambian por "error interno de Whaapy" y el detalle (truncado) queda solo en los logs.
- **Regla:** No mostrar el texto crudo de errores de APIs externas: truncarlo y filtrar SQL o trazas. Si un endpoint documentado falla por un bug del proveedor, reportarlo al proveedor y tener una ruta alterna.

## 21. Lint: `setState` síncrono dentro de un `useEffect` (2026-12-15)
- **Error:** `react-hooks/set-state-in-effect` en `useLeadWhaapyRefresh`: el efecto llamaba `setActualizando(true)` antes de lanzar la petición.
- **Causa:** Se usó una bandera de "cargando" que se prende al inicio del efecto.
- **Fix:** Guardar en estado el id del lead cuyo refresco ya terminó (`listo`) y derivar en el render `activo && listo !== leadId`; el `setState` solo ocurre en el callback de la promesa.
- **Regla:** Los estados de "cargando" de un efecto se derivan (comparando con el último id terminado), no se prenden con `setState` al inicio del efecto.

## 22. Director sin Desarrollos/Asesores/Propiedades en el menú (2026-12-16)
- **Error:** Roberto (rol admin) no veía Desarrollos, Asesores, Propiedades, Calendario… en el menú; sí Finanzas y Roles.
- **Causa:** El Sidebar mostraba los items con `permission` solo si `/api/roles/my-permissions` respondía. Si esa consulta fallaba una vez (red, sesión refrescándose), `usePermissions` guardaba `{}` en caché de módulo hasta recargar, y la ruta además respondía 200 con `{}` ante errores. Los items `adminOnly` sí salían porque usan el rol que viene del servidor.
- **Fix:** El Sidebar muestra todo si `hasFullAccess(role)` sin esperar permisos; `fetchPermissions` regresa `null` en fallo y no se cachea; la ruta responde 500 en error.
- **Regla:** Nunca cachear un resultado de error como si fuera "sin permisos". Para Dirección/Gerencia, decidir visibilidad con el rol del servidor, no con una consulta del cliente.

## 23. Abandonados de menos: el tag se perdía al cortar `campana` y el conteo leía solo 1,000 filas (2026-12-17)
- **Error:** Al agregar el filtro de abandonados se reportaron 989 `abandoned` y 2,568 abandonados en total. En Whaapy hay 3,272 contactos con el tag (3,264 `abandoned`); 682 leads abandonados seguían saliendo como activos en el CRM.
- **Causa:** (1) `origenDesdeTags` guarda los tags en `campana` cortados a 120 caracteres; en contactos con muchos tags, `abandoned` quedaba al final y se cortaba. (2) El conteo por tag se hizo con una sola consulta REST, que Supabase limita a 1,000 filas aunque se pida más (`content-range 0-999/2568`).
- **Fix:** `campana` guarda todos los tags de Whaapy sin cortar (el de abandono primero). Se igualaron con Whaapy los 4,384 leads cuyo `campana` difería, con respaldo previo de la columna; quedaron 3,250 abandonados, igual que en el embudo de Whaapy.
- **Regla:** Para contar en Supabase, paginar con `.range()` o usar `count: 'exact'`; nunca confiar en una sola consulta de más de 1,000 filas. Si un dato depende de un texto que se trunca, poner primero lo que se filtra. Para validar un dato que viene de Whaapy, comparar contra Whaapy, no solo contra el CRM.
