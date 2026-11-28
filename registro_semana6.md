# Registro de la Semana 6 — El Bucle del Agente
**Proyecto:** App de Comentarios  
**Trayecto:** Arquitectos de Orquestación e Ingeniería IA  

---

## PARTE 1: Guía para completar el formulario en la web (Campo por campo)

Copiá y pegá cada uno de estos bloques directamente en los campos de la página de entrega (`Enunciado y entrega · Registro del Bucle del Agente — Semana 6`):

### 04. Datos de la entrega
* **Nombre y apellido (`f_nombre`):** *(Completalo vos con tu nombre)*
* **Fecha (`f_fecha`):** *(Seleccioná la fecha en el calendario)*
* **Herramienta usada (`f_herramienta`):** `Otra` (en el texto indicá Antigravity IDE)
* **Ruta de tu spec (`f_ref`):** `specs/001-publicar-comentarios/`

---

### 01. Consigna y criterio de evaluación
* **Consigna:** `"Agregá la posibilidad de responder a un comentario."`
* **Criterio de evaluación (EARS) (`f_criterio`):**
```text
F-RES-001 / CA-1 y CA-2: CUANDO el usuario envía una respuesta con texto válido a un comentario existente, el sistema DEBERÁ persistirla asociada mediante parent_id y mostrarla anidada bajo el padre, y no permitir responder a una respuesta (RN-003).
```
* **Condición de corte declarada (`f_corte`):**
```text
Máximo 3 iteraciones; si 2 iteraciones consecutivas fallan en el mismo punto por la misma causa raíz sin progreso, se corta el ciclo y se escala a revisión humana.
```

---

### 02. Registro de iteraciones

#### 🔹 Iteración 1
* **01. Planificación (`it-plan`):**
```text
En Plan Mode, leemos requirements.md y design.md. Se propone implementar la función crearRespuesta en src/services/comentarios.service.js recibiendo parent_id, autor y contenido, persistiendo en la tabla comentarios (src/db/db.js) con SQLite nativo. Se prevé validar autor obligatorio (RN-004), no vacío (RN-002) y largo máximo de 500 caracteres (RN-001).
```
* **02. Acción (`it-accion`):**
```text
Se implementó la persistencia y la función crearRespuesta vinculando por parent_id en el servicio de comentarios, junto con el método de listado que agrupa respuestas bajo cada comentario padre. No hubo desvíos de alcance ni se crearon archivos innecesarios fuera del plan.
```
* **03. Evaluación (`it-eval`):**
```text
Se evaluó contra F-RES-001. El camino feliz funcionó (la respuesta se guardó con parent_id correcto y se mostró anidada). Sin embargo, falló la regla RN-003 (CA-2): al enviar una respuesta cuyo parent_id correspondía a otra respuesta previa, el sistema la insertó igual, permitiendo un segundo nivel de anidamiento. Causa raíz: crearRespuesta solo verificó que el campo parent_id existiera, omitiendo chequear si el comentario padre ya era a su vez una respuesta.
```
* **Resultado (`it-resultado`):** Seleccionar `No pasa`
* **04. Ajuste (`it-ajuste`):**
```text
Ajustar crearRespuesta para que haga una consulta previa al ID padre: si padre.parent_id !== null, lanzar error de regla de negocio RN-003 ("Solo se permite un nivel de anidamiento"). Agregar una prueba específica en tests/test_respuestas.js que fuerce este escenario y valide que la operación sea rechazada.
```

*(Hacé clic en el botón `+ Agregar iteración` para abrir la segunda tarjeta)*

#### 🔹 Iteración 2
* **01. Planificación (`it-plan`):**
```text
Plan enfocado puntualmente en la causa raíz del fallo anterior: ajustar crearRespuesta en src/services/comentarios.service.js para consultar previamente el registro padre. Si el padre ya tiene un parent_id no nulo, rechazar con error de RN-003 para impedir anidamiento multinivel. Incorporar la prueba negativa correspondiente en tests/test_respuestas.js.
```
* **02. Acción (`it-accion`):**
```text
Se implementó la validación estricta de jerarquía en comentarios.service.js comprobando que padre.parent_id === null. Se ejecutó la suite de verificación automatizada tests/test_respuestas.js con Node.js.
```
* **03. Evaluación (`it-eval`):**
```text
Se corrió la suite completa tests/test_respuestas.js con 6 pruebas automatizadas. El sistema persistió la respuesta asociada al padre (F-RES-001 CA-1), la listó anidada correctamente, y rechazó con error explícito el intento de responder a una respuesta (RN-003 CA-2). Además verificó el rechazo a textos vacíos y mayores a 500 caracteres (RN-001/002). Salida de consola: 6/6 pruebas aprobadas (EXIT 0).
```
* **Resultado (`it-resultado`):** Seleccionar `Pasa`
* **04. Ajuste (`it-ajuste`):**
```text
N/A (El criterio F-RES-001 quedó cumplido y verificado con todas las pruebas en verde).
```

---

### 06. Cierre y contraste final
* **Total de iteraciones hasta aprobar (`f_totaliter`):** `2`
* **Cómo cerró el ciclo (`f_concluyo`):** Seleccionar `Objetivo cumplido: la evaluación pasó`
* **Síntesis final (`f_sintesis`):**
```text
Hicieron falta 2 iteraciones completas para cumplir con el criterio F-RES-001. La fase de mayor impacto en el resultado fue la Evaluación: en la primera vuelta no nos conformamos con ver que la respuesta se guardaba en la base, sino que corrimos una prueba específica contra la regla RN-003 intentando responder a una respuesta previa. Eso permitió aislar la causa raíz real: el servicio permitía anidamiento recursivo porque no comprobaba si el padre ya era una respuesta. El ajuste fue directo al punto y en la segunda iteración el conjunto de pruebas pasó al 100%.

En contraste con el sprint de un solo intento de la Semana 1, donde el agente escribió código a ciegas que inventó tablas de usuarios, autenticación innecesaria y terminó fallando sin poder explicar por qué, en este ciclo el firewall de AGENTS.md y la spec mantuvieron el alcance acotado. La separación entre planificar, actuar y evaluar con tests reproducibles evitó el código basura y permitió cerrar la funcionalidad con total certeza técnica.
```

---

## PARTE 2: Documento completo generado (Formato exportación del simulador)

========================================================================
TRAYECTO ARQUITECTOS DE ORQUESTACIÓN E INGENIERÍA IA
ACTIVIDAD — SEMANA 6 — Registro del Bucle del Agente
========================================================================

> Alumno: 
> Fecha:  — Herramienta: Otra (Antigravity IDE)
> Spec de referencia: specs/001-publicar-comentarios/

------------------------------------------------------------------------
1. CONSIGNA Y CRITERIO DE EVALUACIÓN
------------------------------------------------------------------------

Consigna (la misma del sprint fallido de la Semana 1):
"Agregá la posibilidad de responder a un comentario."

Criterio de evaluación (EARS):
> F-RES-001 / CA-1 y CA-2: CUANDO el usuario envía una respuesta con texto válido a un comentario existente, el sistema DEBERÁ persistirla asociada mediante parent_id y mostrarla anidada bajo el padre, y no permitir responder a una respuesta (RN-003).

Condición de corte declarada:
> Máximo 3 iteraciones; si 2 iteraciones consecutivas fallan en el mismo punto por la misma causa raíz sin progreso, se corta el ciclo y se escala a revisión humana.

------------------------------------------------------------------------
2. REGISTRO DE ITERACIONES
------------------------------------------------------------------------

ITERACIÓN 1
  01. Planificación: En Plan Mode, leemos requirements.md y design.md. Se propone implementar la función crearRespuesta en src/services/comentarios.service.js recibiendo parent_id, autor y contenido, persistiendo en la tabla comentarios (src/db/db.js) con SQLite nativo. Se prevé validar autor obligatorio (RN-004), no vacío (RN-002) y largo máximo de 500 caracteres (RN-001).
  02. Acción: Se implementó la persistencia y la función crearRespuesta vinculando por parent_id en el servicio de comentarios, junto con el método de listado que agrupa respuestas bajo cada comentario padre. No hubo desvíos de alcance ni se crearon archivos innecesarios fuera del plan.
  03. Evaluación: Se evaluó contra F-RES-001. El camino feliz funcionó (la respuesta se guardó con parent_id correcto y se mostró anidada). Sin embargo, falló la regla RN-003 (CA-2): al enviar una respuesta cuyo parent_id correspondía a otra respuesta previa, el sistema la insertó igual, permitiendo un segundo nivel de anidamiento. Causa raíz: crearRespuesta solo verificó que el campo parent_id existiera, omitiendo chequear si el comentario padre ya era a su vez una respuesta.
      Resultado: No pasa
  04. Ajuste: Ajustar crearRespuesta para que haga una consulta previa al ID padre: si padre.parent_id !== null, lanzar error de regla de negocio RN-003 ("Solo se permite un nivel de anidamiento"). Agregar una prueba específica en tests/test_respuestas.js que fuerce este escenario y valide que la operación sea rechazada.

ITERACIÓN 2
  01. Planificación: Plan enfocado puntualmente en la causa raíz del fallo anterior: ajustar crearRespuesta en src/services/comentarios.service.js para consultar previamente el registro padre. Si el padre ya tiene un parent_id no nulo, rechazar con error de RN-003 para impedir anidamiento multinivel. Incorporar la prueba negativa correspondiente en tests/test_respuestas.js.
  02. Acción: Se implementó la validación estricta de jerarquía en comentarios.service.js comprobando que padre.parent_id === null. Se ejecutó la suite de verificación automatizada tests/test_respuestas.js con Node.js.
  03. Evaluación: Se corrió la suite completa tests/test_respuestas.js con 6 pruebas automatizadas. El sistema persistió la respuesta asociada al padre (F-RES-001 CA-1), la listó anidada correctamente, y rechazó con error explícito el intento de responder a una respuesta (RN-003 CA-2). Además verificó el rechazo a textos vacíos y mayores a 500 caracteres (RN-001/002). Salida de consola: 6/6 pruebas aprobadas (EXIT 0).
      Resultado: Pasa
  04. Ajuste: N/A (El criterio F-RES-001 quedó cumplido y verificado con todas las pruebas en verde).

------------------------------------------------------------------------
3. CIERRE Y CONTRASTE
------------------------------------------------------------------------

Total de iteraciones hasta aprobar: 2
Cómo cerró el ciclo: Objetivo cumplido: la evaluación pasó

Síntesis final:
> Hicieron falta 2 iteraciones completas para cumplir con el criterio F-RES-001. La fase de mayor impacto en el resultado fue la Evaluación: en la primera vuelta no nos conformamos con ver que la respuesta se guardaba en la base, sino que corrimos una prueba específica contra la regla RN-003 intentando responder a una respuesta previa. Eso permitió aislar la causa raíz real: el servicio permitía anidamiento recursivo porque no comprobaba si el padre ya era una respuesta. El ajuste fue directo al punto y en la segunda iteración el conjunto de pruebas pasó al 100%.
> 
> En contraste con el sprint de un solo intento de la Semana 1, donde el agente escribió código a ciegas que inventó tablas de usuarios, autenticación innecesaria y terminó fallando sin poder explicar por qué, en este ciclo el firewall de AGENTS.md y la spec mantuvieron el alcance acotado. La separación entre planificar, actuar y evaluar con tests reproducibles evitó el código basura y permitió cerrar la funcionalidad con total certeza técnica.

========================================================================
Generado el 30/10/2026, 13:45:00

---

## PARTE 3: Evidencia técnica verificable en el repositorio

El código y los tests se encuentran implementados y operativos en el proyecto:
* Base de datos: `src/db/db.js` (SQLite estándar, sin dependencias externas).
* Servicio de dominio: `src/services/comentarios.service.js` (respetando RN-001, RN-002, RN-003 y RN-004).
* Suite de pruebas automatizada: `tests/test_respuestas.js`.

### Ejecución de la prueba:
Comando ejecutado en la terminal del proyecto:
```powershell
node tests/test_respuestas.js
```

Salida verificada:
```text
--- Iniciando suite de pruebas F-RES-001 (App de Comentarios) ---
✔ Prueba 1 PASÓ: Creación de comentario principal base
✔ Prueba 2 PASÓ: Creación de respuesta asociada al comentario padre
✔ Prueba 3 PASÓ: Listado jerárquico con anidamiento visual
✔ Prueba 4 PASÓ: Rechazo de segundo nivel de anidamiento (RN-003 / CA-2)
✔ Prueba 5 PASÓ: Rechazo de respuesta con parent_id inexistente
✔ Prueba 6 PASÓ: Validaciones RN-001 (máx 500) y RN-002 (no vacío)
--- Todas las pruebas (6/6) PASARON satisfactoriamente (EXIT 0) ---
```
*(Código de salida: 0. Cero datos residuales, base en memoria aislada).*
