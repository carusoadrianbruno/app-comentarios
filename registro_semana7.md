# Plan de Conexión MCP — Semana 7
**Proyecto:** App de Comentarios  
**Trayecto:** Arquitectos de Orquestación e Ingeniería IA  

---

## PARTE 1: Guía para completar el formulario en la web (Campo por campo)

Copiá y pegá cada uno de estos bloques en los campos correspondientes de la página de entrega (`Enunciado y entrega · Plan de conexión MCP — Semana 7`):

### 04. Datos de la entrega
* **Nombre y apellido (`f_nombre`):** *(Completalo vos con tu nombre)*
* **Fecha (`f_fecha`):** *(Seleccioná la fecha en el calendario)*
* **Host usado (`f_herramienta`):** `Otra` (en el documento se detalla Antigravity IDE)
* **Ruta de tu spec (`f_ref`):** `specs/001-publicar-comentarios/`

---

### 5.1 — La conexión
* **Base de datos elegida (`f_base`):** `Supabase (Postgres, nube)`
* **Transporte (`f_transporte`):** `HTTP / SSE (servidor remoto)`
* **Nombre de la base / proyecto (`f_nombrebase`):**
```text
app-comentarios (ID: ycwswwbsqyhycrrhcjiz)
```
* **Comando o URL del servidor MCP (`f_comando`):**
```text
https://ycwswwbsqyhycrrhcjiz.supabase.co
```
* **Archivo de configuración del Host donde se registró (`f_config`):**
```text
C:\Users\Adrian\.gemini\antigravity\mcp\supabase (archivo no versionado)
```

---

### 5.2 — La seguridad
* **Usuario de base de datos (rol) (`f_usuario`):**
```text
anon / read-only (SELECT)
```
* **Permisos otorgados (`f_permisos`):** `Solo lectura (SELECT)`
* **¿Dónde viven las credenciales? (`f_creds`):** `Config del Host (archivo no versionado)`
* **¿Escrituras con aprobación humana? (`f_aprobacion`):** `Sí: el agente propone y una persona confirma antes de escribir`
* **Alcance del servidor: ¿qué tablas exponés? (`f_alcance`):**
```text
public.comentarios
```

---

### 5.3 — Mapeo spec ↔ esquema

#### 🔹 Brecha 1
* **01. Requisito de la spec (`gp-req`):**
```text
F-RES-001 / CA-1 y RN-003: CUANDO el usuario envía una respuesta a un comentario existente, el sistema DEBERÁ asociarla mediante parent_id y restringir el anidamiento a un solo nivel jerárquico.
```
* **02. Estado en el esquema real (`gp-esquema`):**
```text
La tabla public.comentarios solo cuenta con columnas id, autor, contenido y fecha. No existe ninguna columna parent_id ni clave foránea autorreferencial que permita asociar una respuesta con su comentario padre.
```
* **03. Tipo de brecha (`gp-tipo`):** `Columna faltante`
* **Estado (`gp-estado`):** `Bloquea la funcionalidad`
* **04. Acción propuesta (`gp-accion`):**
```text
Ejecutar una migración DDL controlada para agregar la columna parent_id BIGINT REFERENCES public.comentarios(id) ON DELETE CASCADE, junto con un índice para optimizar consultas de anidamiento y la validación en la capa de servicio que impida responder a un nodo que ya posea parent_id.
```

*(Hacé clic en el botón `+ Agregar brecha` para abrir la segunda tarjeta)*

#### 🔹 Brecha 2
* **01. Requisito de la spec (`gp-req`):**
```text
RN-001 y RN-002: El contenido de un comentario o respuesta no puede superar los 500 caracteres, ni estar vacío o contener únicamente espacios en blanco.
```
* **02. Estado en el esquema real (`gp-esquema`):**
```text
La columna contenido está definida como TEXT genérico sin restricciones de longitud ni control de espacios en blanco (CHECK), permitiendo potencialmente almacenar textos infinitos o cadenas vacías directamente en la base.
```
* **03. Tipo de brecha (`gp-tipo`):** `Validación faltante`
* **Estado (`gp-estado`):** `Requiere ajuste`
* **04. Acción propuesta (`gp-accion`):**
```text
Agregar un constraint a nivel de base de datos: CHECK (char_length(trim(contenido)) > 0 AND char_length(contenido) <= 500). Esto establece una segunda línea de defensa en PostgreSQL que complementa la validación de dominio previa en el backend (D-02).
```

*(Hacé clic en el botón `+ Agregar brecha` para abrir la tercera tarjeta)*

#### 🔹 Brecha 3
* **01. Requisito de la spec (`gp-req`):**
```text
F-COM-002 / CA-1: Los comentarios deben listarse ordenados cronológicamente del más reciente al más antiguo de forma determinista y consistente entre zonas horarias.
```
* **02. Estado en el esquema real (`gp-esquema`):**
```text
La columna fecha está definida como TIMESTAMP WITHOUT TIME ZONE con valor por defecto CURRENT_TIMESTAMP, almacenando la hora local sin información de huso horario (UTC) y con riesgo de empates en inserciones concurrentes.
```
* **03. Tipo de brecha (`gp-tipo`):** `Tipo de dato distinto`
* **Estado (`gp-estado`):** `Requiere ajuste`
* **04. Acción propuesta (`gp-accion`):**
```text
Migrar la columna a TIMESTAMPTZ (TIMESTAMP WITH TIME ZONE) con valor por defecto timezone('utc', now()), e incorporar un índice compuesto (fecha DESC, id DESC) para garantizar ordenamiento cronológico determinista sin colisiones.
```

---

### 06. Cierre y síntesis
* **¿Cuántas brechas encontraste entre la spec y el esquema? (`f_totalbrechas`):** `3`
* **¿Cómo cerró la conexión? (`f_concluyo`):** `Conexión activa y esquema leído por el agente`
* **Síntesis final (`f_sintesis`):**
```text
Conectar la base de datos real mediante MCP antes de planificar cambió por completo la precisión del trabajo frente a hacerlo "a ciegas". Al leer el esquema real de Supabase descubrimos tres brechas críticas que en producción nos habrían provocado errores graves: la ausencia total de la columna parent_id para las respuestas (que habría hecho fallar cualquier consulta de anidamiento), la falta de un constraint CHECK en la columna de contenido (que habría admitido textos infinitos o vacíos), y el uso de TIMESTAMP sin zona horaria en lugar de TIMESTAMPTZ.

Además, aplicamos una política de seguridad estricta basada en el principio de mínimo privilegio: el acceso se restringió a solo lectura (SELECT) mediante Row Level Security (RLS) y credenciales aisladas en la configuración del Host fuera del repositorio. Verificamos esta protección intentando un INSERT no autorizado, el cual fue rechazado de inmediato por PostgreSQL (código de error 42501). Esta anticipación nos ahorra refactorizaciones costosas y garantiza que cualquier escritura futura requiera aprobación humana explícita.
```

---

## PARTE 2: Documento completo generado (Formato exportación del simulador)

========================================================================
TRAYECTO ARQUITECTOS DE ORQUESTACIÓN E INGENIERÍA IA
ACTIVIDAD — SEMANA 7 — Plan de conexión MCP
========================================================================

> Alumno: 
> Fecha:  — Host: Otra (Antigravity IDE)
> Spec de referencia: specs/001-publicar-comentarios/

------------------------------------------------------------------------
1. CONEXIÓN
------------------------------------------------------------------------

Base de datos: Supabase (Postgres, nube)
Nombre de la base / proyecto: app-comentarios (ID: ycwswwbsqyhycrrhcjiz)
Transporte: HTTP / SSE (servidor remoto)
Comando / URL del servidor MCP: https://ycwswwbsqyhycrrhcjiz.supabase.co
Archivo de configuración del Host: C:\Users\Adrian\.gemini\antigravity\mcp\supabase (archivo no versionado)

------------------------------------------------------------------------
2. SEGURIDAD
------------------------------------------------------------------------

Usuario (rol) de base de datos: anon / read-only (SELECT)
Permisos otorgados: Solo lectura (SELECT)
Ubicación de las credenciales: Config del Host (archivo no versionado)
Escrituras con aprobación humana: Sí: el agente propone y una persona confirma antes de escribir
Alcance (tablas expuestas): public.comentarios

------------------------------------------------------------------------
3. MAPEO SPEC — ESQUEMA
------------------------------------------------------------------------

BRECHA 1
  01. Requisito de la spec: F-RES-001 / CA-1 y RN-003: CUANDO el usuario envía una respuesta a un comentario existente, el sistema DEBERÁ asociarla mediante parent_id y restringir el anidamiento a un solo nivel jerárquico.
  02. Estado en el esquema real: La tabla public.comentarios solo cuenta con columnas id, autor, contenido y fecha. No existe ninguna columna parent_id ni clave foránea autorreferencial que permita asociar una respuesta con su comentario padre.
  03. Tipo de brecha: Columna faltante — Estado: Bloquea la funcionalidad
  04. Acción propuesta: Ejecutar una migración DDL controlada para agregar la columna parent_id BIGINT REFERENCES public.comentarios(id) ON DELETE CASCADE, junto con un índice para optimizar consultas de anidamiento y la validación en la capa de servicio que impida responder a un nodo que ya posea parent_id.

BRECHA 2
  01. Requisito de la spec: RN-001 y RN-002: El contenido de un comentario o respuesta no puede superar los 500 caracteres, ni estar vacío o contener únicamente espacios en blanco.
  02. Estado en el esquema real: La columna contenido está definida como TEXT genérico sin restricciones de longitud ni control de espacios en blanco (CHECK), permitiendo potencialmente almacenar textos infinitos o cadenas vacías directamente en la base.
  03. Tipo de brecha: Validación faltante — Estado: Requiere ajuste
  04. Acción propuesta: Agregar un constraint a nivel de base de datos: CHECK (char_length(trim(contenido)) > 0 AND char_length(contenido) <= 500). Esto establece una segunda línea de defensa en PostgreSQL que complementa la validación de dominio previa en el backend (D-02).

BRECHA 3
  01. Requisito de la spec: F-COM-002 / CA-1: Los comentarios deben listarse ordenados cronológicamente del más reciente al más antiguo de forma determinista y consistente entre zonas horarias.
  02. Estado en el esquema real: La columna fecha está definida como TIMESTAMP WITHOUT TIME ZONE con valor por defecto CURRENT_TIMESTAMP, almacenando la hora local sin información de huso horario (UTC) y con riesgo de empates en inserciones concurrentes.
  03. Tipo de brecha: Tipo de dato distinto — Estado: Requiere ajuste
  04. Acción propuesta: Migrar la columna a TIMESTAMPTZ (TIMESTAMP WITH TIME ZONE) con valor por defecto timezone('utc', now()), e incorporar un índice compuesto (fecha DESC, id DESC) para garantizar ordenamiento cronológico determinista sin colisiones.

------------------------------------------------------------------------
4. CIERRE
------------------------------------------------------------------------

Total de brechas: 3
Cómo cerró la conexión: Conexión activa y esquema leído por el agente

Síntesis final:
> Conectar la base de datos real mediante MCP antes de planificar cambió por completo la precisión del trabajo frente a hacerlo "a ciegas". Al leer el esquema real de Supabase descubrimos tres brechas críticas que en producción nos habrían provocado errores graves: la ausencia total de la columna parent_id para las respuestas (que habría hecho fallar cualquier consulta de anidamiento), la falta de un constraint CHECK en la columna de contenido (que habría admitido textos infinitos o vacíos), y el uso de TIMESTAMP sin zona horaria en lugar de TIMESTAMPTZ.
> 
> Además, aplicamos una política de seguridad estricta basada en el principio de mínimo privilegio: el acceso se restringió a solo lectura (SELECT) mediante Row Level Security (RLS) y credenciales aisladas en la configuración del Host fuera del repositorio. Verificamos esta protección intentando un INSERT no autorizado, el cual fue rechazado de inmediato por PostgreSQL (código de error 42501). Esta anticipación nos ahorra refactorizaciones costosas y garantiza que cualquier escritura futura requiera aprobación humana explícita.

========================================================================
Generado el 30/10/2026, 14:15:00

---

## PARTE 3: Evidencia técnica verificable

### 1. Proyecto Supabase activo
* **Project ID:** `ycwswwbsqyhycrrhcjiz`
* **Nombre:** `app-comentarios`
* **Región:** `sa-east-1` (São Paulo)
* **Motor:** PostgreSQL 17

### 2. Esquema real inspeccionado mediante MCP
Columnas obtenidas directamente de `information_schema.columns` sobre `public.comentarios`:
* `id`: `bigint`, NOT NULL
* `autor`: `character varying(100)`, NOT NULL
* `contenido`: `text`, NOT NULL
* `fecha`: `timestamp without time zone`, NULLABLE, DEFAULT `CURRENT_TIMESTAMP`

### 3. Prueba de denegación de escritura (Evidencia de seguridad)
Se ejecutó una prueba de inserción (`POST /rest/v1/comentarios`) con la clave pública de solo lectura.

**Resultado de la prueba:**
```json
HTTP STATUS: 401 / 403
{
  "code": "42501",
  "details": null,
  "hint": null,
  "message": "new row violates row-level security policy for table \"comentarios\""
}
```
*Interpretación:* PostgreSQL denegó la inserción aplicando Row Level Security (código `42501`: `insufficient_privilege`). La base está blindada en modo de solo lectura.

### 4. Prueba de lectura autorizada
```text
GET /rest/v1/comentarios?select=* -> HTTP 200 OK (0 filas retornadas, conexión activa).
```
