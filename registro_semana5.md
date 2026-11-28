# Registro de configuración y despliegue — App de Comentarios

## 1. Herramienta y modo de trabajo

- Herramienta: Otra (Antigravity IDE)
- Modo para planificar: Plan Mode
- Modo para ejecutar: Agent Mode
- En qué momento cambiaste de modo y por qué: Usé Plan Mode una sola vez al inicio del proyecto para auditar la propuesta arquitectónica (el "walking skeleton") sin que el agente Antigravity toque código. Cambié definitivamente a Agent Mode recién cuando el andamiaje estructural respetaba los límites de nuestro Firewall Ético de `AGENTS.md` y la arquitectura validada en `design.md`.

## 2. AGENTS.md destilado

### Reglas
- Validá siempre que los mensajes no superen los 500 caracteres (origen: RN-001)
- Rechazá peticiones de creación si el contenido está vacío o tiene solo espacios (origen: RN-002)
- Restringí el anidamiento a un solo nivel: toda respuesta se vincula exclusivamente a un comentario padre mediante una clave `parent_id` (origen: RN-003)
- Usá una única tabla relacional con la columna `parent_id` nula para comentarios principales y con el ID del padre para respuestas (origen: D-01)

### Regla que acota alcance

- En el directorio `src/api/` y `src/services/`, ejecutá validaciones estrictas de longitud y contenido antes de interactuar con la base de datos para no delegar validaciones críticas a la vista (origen: D-02).
- En los endpoints de eliminación (`src/api/`), requerí y validá el header `X-Role: Moderador` para simular la autorización (origen: D-03).

### Lo que le pediste al agente que NO haga

- No implementes un sistema de login, registro de usuarios o autenticación con JWT/Sesiones en esta iteración (origen: Alcance v1).
- No implementes endpoints para editar comentarios existentes (origen: F-COM-001 fuera de alcance).
- No uses caché en memoria para el listado de comentarios (origen: Fuera de alcance técnico).

## 3. Prompt de Plan Mode

Actuando bajo las reglas operativas de AGENTS.md, lee specs/001-publicar-comentarios/requirements.md y specs/001-publicar-comentarios/design.md. 
Objetivo: Elabora un plan de implementación paso a paso (`implementation_plan.md`) para proponer el andamiaje (walking skeleton) inicial del backend.
Por ahora NO implementes lógica ni comportamiento: generá solo la estructura de carpetas, archivos y el esquema DDL de la base de datos. Los endpoints y funciones de servicio dejalos vacíos.
Respetá el firewall del AGENTS.md y citá la regla que aplicás en cada paso. Detente y solicita mi aprobación; no escribas código ejecutable todavía.

## 4. Revisión del plan

### Corrección 1
- Pedí cambiar: Eliminar la propuesta de tabla relacional compleja para gestionar a los "Autores".
- Motivo: Trataba al autor como una entidad separada, cuando el alcance de la v1 define que el autor es simplemente un campo de texto asociado al comentario (Spec Drift).
- Resultado: El agente corrigió el esquema DDL y unificó todo en la tabla `comentarios`.

### Corrección 2
- Pedí cambiar: Remover el esquema recursivo de la base de datos que permitía el anidamiento infinito de respuestas.
- Motivo: Invocando la regla RN-003, toda respuesta debe vincularse obligatoriamente a un comentario principal, no a otra respuesta.
- Resultado: Se forzó el esquema a tener un solo nivel con `parent_id` apuntando exclusivamente a comentarios base.

### Corrección 3
- Pedí cambiar: Mover las validaciones estrictas del controlador al módulo de recepción / servicio.
- Motivo: La decisión D-01 obliga a que la validación de campos vacíos no se delegue ni confunda en capas incorrectas.
- Resultado: Se reestructuraron los esqueletos para asignar las validaciones explícitamente en el backend.

## 5. Ejecución del andamiaje

- `src/api/comentarios.controller.js` (vacío, solo recepción)
- `src/services/comentarios.service.js` (vacío, contiene esqueleto de validación RN-001 y RN-004)
- `src/models/comentario.model.js` (esquema DDL relacional)
- `src/api/moderacion.controller.js` (vacío, esqueleto para el header X-Role: Moderador)
- `src/db/schema.sql` (archivo con el esquema DDL reflexivo)

### Desvios entre el plan revisado y lo que se generó

- Sin desvios (Spec Drift = 0). El agente creó los archivos base del andamiaje sin dependencias alucinadas y manteniendo la trazabilidad desde el requisito original EARS hasta la estructura generada.

## 6. Contraste con el sprint de la Semana 1

- Problema que pasó en la Semana 1: El agente creó un sistema de autenticación complejo con JWT, base de datos de usuarios y encriptado de contraseñas. Un claro "Spec Drift" fuera del alcance.
- Regla que lo habría evitado: "No implementes un sistema de login, registro de usuarios o autenticación" (el firewall ético limitando el Blast Radius).
- Evidencia de que hoy funciona: Al auditar el plan en modo Planificación con el `AGENTS.md` cargado, bloqueamos cualquier intento de infraestructuras complejas. El andamiaje resultante se enfocó exclusivamente en el MVP.

## 7. Conclusión

- Orquestar el flujo separando la planificación (Plan Mode) de la ejecución (Agent Mode) e imponiendo un `AGENTS.md` estricto (Firewall) previene la programación por intuición o "vibe coding". Mantener la trazabilidad me permite gobernar a Antigravity como Director del Proceso (HITL) sin tener que revertir código basura.
