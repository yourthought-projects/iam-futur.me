# AGENTS.md — Reglas de Arquitectura y Seguridad para iam-futur.me

Este repositorio contiene **iam-futur.me**, una PWA **Offline-First** de entrenamiento y nutrición construida con Vanilla JS modular, Cloudflare Pages Functions y Cloudflare D1 (SQLite). Todo agente de IA que trabaje en este proyecto debe cumplir estrictamente estas reglas.

---

## 1. Identidad Visual y Principios de Producto
- **Paleta obligatoria:** Azul noche (`#101828`), verde lima (`#B8F05A`), crema (`#F4F1EA`) y acento coral (`#FF7A59`) para Partner Mode, con soporte de tema claro/oscuro (`data-theme`).
- **Offline-First real:** La app debe seguir funcionando al 100% en local (`localStorage` clave `ifm` + Service Worker `sw.js`) sin conexión ni cuenta en nube.
- **No romper flujos existentes:** Conserva el consentimiento único inicial, la guía de primer inicio en `Personal` y el inicio posterior directo en `Hoy`, los anillos radiales, heatmaps, mapa muscular, asistentes IA y *bottom sheets*.
- **Catálogo RepDB:** Mantén intacta la carga de `repdb_catalog.js` (`window.REPDB_EXL`) y los assets en `media_repdb/`.

---

## 2. Seguridad en Base de Datos (Cloudflare D1 / SQLite)
- **Consultas preparadas obligatorias (anti-SQLi):** Usa SIEMPRE `.prepare(...).bind(...)` para cualquier dato proveniente del usuario o del payload. Nunca concatenes ni interpoles valores de usuario en strings SQL.
- **Nombres dinámicos solo por lista blanca:** Si una consulta selecciona una tabla dinámicamente (como `ENTITY_TABLE` en `functions/api/sync.js`), el valor debe salir estrictamente de un mapa estático predefinido, nunca de texto libre del cliente.
- **Identidad en servidor:** En `/api/sync` y cualquier endpoint privado, deriva siempre `userId` desde la sesión autenticada en servidor (`getAuthenticatedSession`), nunca confíes en un `user_id` enviado en el body.
- **Sincronización LWW + Tombstones:** Respeta siempre `updated_at` (Last-Write-Wins) y la tabla `tombstones` / `deleted_at` para evitar que registros borrados resuciten.

---

## 3. Secretos, Privacidad y Seguridad en Frontend/Backend
- **Cero secretos en código o Git:** Nunca escribas API keys, contraseñas, tokens privados ni `database_id` sensibles dentro de `index.html`, `js/*`, `styles/*` ni archivos commiteados. Usa `env.<SECRET>` únicamente en `functions/api/*`.
- **Fotos Base64 estrictamente locales:** `S.photos` (y cualquier blob Base64 de imágenes) NUNCA debe enviarse a `/api/sync` ni guardarse en D1. `buildD1Payload()` debe excluir `photos` explícitamente.
- **Validación de entradas y respuestas:**
  - Valida tipos, estructuras y límites de tamaño (`MAX_BODY_BYTES` en `/api/sync`, 16 KB en `/api/auth/session`).
  - Envuelve todos los handlers de `functions/api/*` en `try/catch` y devuelve siempre JSON limpio (`Content-Type: application/json`), sin exponer *stack traces* en producción.
- **Prevención de XSS y SSRF:**
  - Escapa siempre cualquier texto de usuario renderizado en HTML usando `esc()`. No introduzcas `eval()`, `new Function()` ni scripts dinámicos no confiables.
  - Si un endpoint hace `fetch()` saliente, restringe las URLs a dominios de confianza predefinidos; nunca hagas peticiones a URLs arbitrarias enviadas por el cliente ni a IPs privadas/locales.
- **Autenticación y sesiones:**
  - Mantén `PBKDF2` + `SHA-256` con `salt` único por usuario y comparación en tiempo constante (`verifyPassword`).
  - Guarda solo el hash `SHA-256` del token de sesión en D1 y entrega cookies con `HttpOnly; SameSite=Lax` (y `Secure` en HTTPS).

---

## 4. Flujo de Trabajo con Wrangler, Git y Comandos Peligrosos
- **Servidor local D1:** Ejecuta siempre `npx wrangler pages dev .` (sin la bandera `--d1`, ya que `wrangler.toml` define `[[d1_databases]]` y pasar `--d1` crea una segunda base SQLite vacía).
- **Comandos restringidos:** NO ejecutes sin confirmación explícita del usuario:
  - Comandos destructivos de Git o sistema (`git reset --hard`, `git push --force`, `rm -rf`).
  - Comandos contra Cloudflare D1 en producción (`npx wrangler d1 execute ... --remote`).
- **Archivos ignorados:** Asegúrate de que `.gitignore` excluya `.wrangler/`, `.env*`, `repomix-output.md` y archivos temporales antes de hacer commit.