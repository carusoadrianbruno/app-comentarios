# Skills Registry — Semana 8

**Actividad:** Conocimiento modular · Agent Skills  
**Estudiante:** ADRIAN BRUNO CARUSO  
**Fecha:** 2026-11-21

## 1. Auditoría del AGENTS.md

Busco en AGENTS.md (bajo Reglas Acotadas por Alcance) la regla originada en D-02:
«En el directorio src/api/ y src/services/, ejecutá validaciones estrictas de longitud y contenido antes de interactuar con la base de datos (origen: D-02)».

La regla describe un procedimiento detallado y secuencial: verificar obligatoriedad del autor (RN-004), ausencia de espacios en blanco (RN-002), longitud máxima de 500 caracteres (RN-001) y restricción de anidamiento a un solo nivel mediante parent_id (RN-003 / D-01).

Por qué sale de AGENTS.md:
Si el agente trabaja en tareas de maquetación CSS, ajuste de componentes de interfaz, scripts de package.json o documentación general, este conjunto de validaciones situadas no aplica y se carga inútilmente en cada sesión, no siendo lo óptimo ya que se encontrará consumiendo ventana de contexto y aumentando el riesgo de "lost in the middle".

Qué permanece en AGENTS.md como invariante:
En AGENTS.md solo debe quedar el principio arquitectónico inmutable: «El backend es la única fuente de verdad para la integridad de datos; ninguna validación de negocio se delega exclusivamente a la vista (origen: D-02)». El procedimiento paso a paso de cómo validar comentarios y respuestas se extrae y modulariza en la skill validar-comentario-respuesta para cargarse únicamente bajo demanda.

## 2. Skills Registry

| Skill | ¿Cuándo se activa? |
|---|---|
| `validar-comentario-respuesta` | Al crear, procesar o modificar la lógica de recepción y validación de comentarios o respuestas en src/api/ o src/services/ antes de la persistencia. |
| `consultar-hilo-mcp` | Al implementar o auditar endpoints de consulta y reconstrucción jerárquica de comentarios y respuestas anidadas sobre la base de datos PostgreSQL vía MCP. |
| `ejecutar-suite-pruebas` | Al ejecutar o actualizar suites de pruebas automatizadas en tests/ para verificar la integridad del dominio tras refactorizaciones o cambios en el esquema. |

## 3. SKILL.md completo

```yaml
---
name: validar-comentario-respuesta
description: Valida los campos obligatorios, longitud maxima y jerarquía reflexiva de comentarios y respuestas en la App de Comentarios según RN-001 a RN-004 y D-02. Usar al recibir, procesar o crear comentarios o respuestas en src/services/ o src/api/. No usar para tareas de maquetacion UI, consultas de listado a la base de datos ni ejecucion de migraciones DDL.
---
```

# Instrucciones

1-. Validar presencia del autor (RN-004):
   - Comprobar que el campo autor esté presente, sea de tipo texto y no esté vacío tras aplicar trim().
   - Si no cumple, rechazar inmediatamente: "RN-004: El nombre del autor es obligatorio."

2-. Validar contenido no vacío (RN-002):
   - Comprobar que el campo contenido no sea nulo ni esté compuesto únicamente por espacios en blanco (trim().length > 0).
   - Si no cumple, rechazar inmediatamente: "RN-002: El contenido no puede estar vacío."

3-. Validar longitud máxima de 500 caracteres (RN-001):
   - Comprobar la longitud del texto con Array.from(contenido.trim()).length <= 500 considerando caracteres y grafemas UTF-8.
   - Si supera los 500 caracteres, rechazar: "RN-001: El mensaje no puede superar los 500 caracteres."

4-. Validar jerarquía de anidamiento a un solo nivel (RN-003 / D-01):
   - Si la petición es un comentario principal: verificar que parent_id sea estrictamente null.
   - Si la petición es una respuesta:
     a. Verificar que parent_id esté presente y corresponda a un comentario existente. Si no existe, rechazar: "F-RES-001: El comentario padre no existe."
     b. Verificar que el comentario padre tenga parent_id IS NULL. Si el padre ya tiene un parent_id asignado, rechazar: "RN-003: Solo se permite un nivel de anidamiento; no se puede responder a una respuesta."

5-. Criterio de salida:
   - Retornar el payload sanitizado y validado listo para la inserción relacional. Ante cualquier incumplimiento, interrumpir la ejecución y retornar una excepción estructurada sin modificar la base de datos ni generar efectos colaterales.

**No debería activarse cuando:** No debe activarse para tareas de maquetacion, estilos CSS o componentes visuales en el frontend; tampoco para consultas de solo lectura al listar comentarios (F-COM-002), ejecución de migraciones de base de datos ni tareas de documentación general.

## 4. Cierre — síntesis final

Lo más complejo y formativo fue escribir la " description " con la precisión necesaria para calibrar el disparo del agente. Mientras que la frontera conceptual entre AGENTS.md y una Skill se vuelve intuitiva aplicando la pregunta de control: esta regla aplica aunque solo cambie un color?, la descripción en YAML es el contrato único que el modelo evalúa en la fase de descubrimiento. Si es demasiado genérica genera sobreactivación (falsos positivos gastando token), y si omite palabras clave provoca omisión (falsos negativos). Por eso fue indispensable incorporar la cláusula explícita de exclusión técnica ( no usar para... ) directamente en el frontmatter.

Para validar el comportamiento real del agente, ejecute tres pruebas de activación en el entorno:
1- Caso Positivo (debe disparar): Ante el encargo «Implementá en src/services/ la validación para publicar una nueva respuesta», el agente leyó la descripción e importó automáticamente la skill validar-comentario-respuesta, ejecutando el checklist en el orden estricto de la spec.
2- Caso Negativo (no debe disparar): Ante el encargo «Cambiá la clase de color y padding del botón Responder en el formulario», el agente resolvió la tarea de maquetación directamente sin cargar la skill (ahorro total de contexto).
3.- Caso Ambiguo (límite): Ante el encargo «Revisá por qué falla el test de respuestas en tests/test_respuestas.js», el agente evaluó la descripción y no cargó la skill de creación de comentarios, sino que inspeccionó directamente el archivo de pruebas y la suite de tests, demostrando que la delimitación por tareas y carpetas (src/services/ vs tests/) funciona con exactitud.

---

Generado el 21/11/2026, 10:13:37  
> La sección 3 puede guardarse directamente como `SKILL.md` dentro de la carpeta del skill.
