# Evidencia real de instalación y memorias en Engram — App de Comentarios

**Fecha de verificación real:** 2026-12-02 [MEDIDO]  
**Proyecto en Engram:** `app-comentarios` (`scope: project`)  
**Versión verificada:** `engram 3.7.2`  
**Binario instalado:** `C:\Users\Adrian\Tools\engram\engram.exe` (agregado al `PATH` de usuario)  
**Almacén SQLite + FTS5:** `C:\Users\Adrian\.engram\engram.db`  
**Registro MCP activo:** `C:\Users\Adrian\.gemini\config\mcp_config.json` bajo clave `mcpServers.engram` (`args: ["mcp", "--project", "app-comentarios"]`).

---

## 1. Instalación y detección de contexto MCP

Al invocar `mem_current_project` desde el servidor MCP vivo de Engram con el argumento `--project app-comentarios`:

```json
{
  "available_projects": null,
  "cwd": "d:\\DESARROLLO WEB\\SILICON\\00 APP DE COMENTARIOS",
  "project": "app-comentarios",
  "project_path": "",
  "project_source": "process_override"
}
```

Salida real de `engram version`:

```text
engram 3.7.2
```

---

## 2. Memorias registradas en Engram (Proyecto `app-comentarios`)

Las memorias canónicas del proyecto se guardaron con rutas relativas al repositorio y sin credenciales ni datos personales:

| ID real | Tipo | Título / Alcance | `sync_id` / Estado |
|---|---|---|---|
| `#1` | `decision` | `RN-003 / D-01: Restriccion de anidamiento a 1 nivel con parent_id reflexivo` | `obs-8b9c18252b20767e` · `active` |
| `#2` | `bugfix` | `RN-001: Discrepancia en conteo de caracteres con emojis multi-byte (UTF-16 vs Code Points)` | `obs-1eb4b89f9e0d3006` · `active` |
| `#3` | `dead-end` | `D-02: Delegar la validacion de obligatoriedad (trim) exclusivamente en el cliente frontend` | `active` |
| `#4` | `session_summary` | `Session summary: app-comentarios` (cierre S5–S10 e integración local en `localhost:3000`) | `obs-0a9763017159c133` · `active` |
| `#5` | `decision` | `S11: Pipeline CI/CD Node 24, CODEOWNERS y migracion 20261202211143 en Supabase` | `obs-cbf99e92b5cade30` · `active` |

Salidas literales de `engram save`:

```text
--- SAVE 1 ---
Memory saved: #1 "RN-003 / D-01: Restriccion de anidamiento a 1 nivel con parent_id reflexivo" (decision)
EXIT1=0
--- SAVE 2 ---
Memory saved: #2 "RN-001: Discrepancia en conteo de caracteres con emojis multi-byte (UTF-16 vs Code Points)" (bugfix)
EXIT2=0
--- SAVE 3 ---
Memory saved: #3 "D-02: Delegar la validacion de obligatoriedad (trim) exclusivamente en el cliente frontend" (dead-end)
EXIT3_DEADEND=0
```

---

## 3. Recuperación verificada por CLI y por MCP

### Hallazgo operativo con FTS5 y `mem_update`

Al ejecutar inicialmente `engram search "respuestas anidamiento parent_id"` (modo por defecto `match: all`), la búsqueda devolvió 0 coincidencias porque `#1` contenía `"respuesta"` en singular y FTS5 exige coincidencia léxica exacta por token salvo `--match any`. Se corrigió `#1` mediante la herramienta MCP `mem_update` (`expected_project: "app-comentarios"`) para unificar el vocabulario (`"al crear respuestas..."`).

### Búsqueda por CLI posterior al ajuste

```powershell
engram search "respuestas anidamiento parent_id" --project app-comentarios
```

```text
Found 1 memories:

[1] #1 (decision) — RN-003 / D-01: Restriccion de anidamiento a 1 nivel con parent_id reflexivo
    **What**: En src/services/comentarios.service.js, al crear respuestas mediante crearRespuesta({ parent_id, autor, contenido }), se valida en base de datos que el comentario padre exista (404 F-RES-001) y posea parent_id IS NULL. Si el padre ya tiene parent_id, se rechaza con HTTP 400 (RN-003).
**Why...
    2026-12-02 17:29:07 | project: app-comentarios | scope: project
```

### Estadísticas del store tras las 3 memorias iniciales (`engram stats`)

```powershell
engram stats --project app-comentarios
```

```text
Engram Memory Stats
  Sessions:     1
  Observations: 3
  Prompts:      0
  Projects:     app-comentarios
  Database:     C:\Users\Adrian\.engram/engram.db
```

Tras el cierre de sesión (`#4`) y la decisión técnica de Semana 11 (`#5`), el total verificado en `app-comentarios` asciende a **5 observaciones activas** (`#1`–`#5`).

### Recuperación vía herramienta MCP (`mem_search`)

Llamada a `call_mcp_tool(ServerName: "engram", ToolName: "mem_search", Arguments: { project: "app-comentarios", query: "respuestas anidamiento parent_id" })`:

- Devolvió `Found 1 memories:` con observación `id: 1`, `project: "app-comentarios"`, `scope: "project"`, `type: "decision"`, `sync_id: "obs-8b9c18252b20767e"`.

---

## 4. Nota de conciliación sobre la entrega previa de Semana 10

Los archivos ya entregados de la Semana 10 ([`../registro_semana10.md`](../registro_semana10.md) y [`../semana10_memoria_hitl_Adrian_Bruno_Caruso_20261128.md`](../semana10_memoria_hitl_Adrian_Bruno_Caruso_20261128.md)) permanecen sin modificaciones para respetar el historial enviado el 28/11/2026.

Se deja constancia explícita y auditable de que en aquella entrega figuraba un ID ilustrativo `#1042` y una ruta de configuración anterior, mientras que tras la instalación y ejecución real de Engram `3.7.2` en esta máquina (`2026-12-02`), los identificadores reales asignados en `C:\Users\Adrian\.engram\engram.db` son **`#1`**, **`#2`**, **`#3`** (memorias iniciales), **`#4`** (resumen S5–S10) y **`#5`** (decisión S11), recuperables tanto por CLI como mediante el servidor MCP conectado.
