# Atlas · código compartible

Para continuar la integración de Lía del PR 11 desde otra sesión, consulta
[Continuidad de Lía](docs/CONTINUIDAD_LIA_PR11.md) en la rama `lia-world-runtime`.

Atlas es un proyecto para desarrollar a Lía y su universo interior 3D, con
personajes propios y funciones de código relacionadas con su mundo. El marco
creativo incorpora el análisis jungiano de la mente de Pablo y la metáfora de
*Inside Out* de representar la mente como un espacio habitado; no reproduce sus
personajes. La casa no es solo decoración: hacer comprensible y útil la relación
entre sus habitantes, procesos y evolución de Lía es parte del objetivo. El
chat y la investigación también deben poder usarse sin recorrer el 3D.

El programa incluye chat Qwen, fuentes públicas, biblioteca GitHub, refutación,
funciones JavaScript aisladas y prototipos. La casa basada en ERAS tiene diez
salas: conversación, música, laboratorio, juegos, cine, constelación, mente,
Ion, refutación y lenguaje. Algunos puestos ya muestran estados o permiten
acciones concretas; eso no convierte a cada personaje en un agente autónomo ni
prueba aprendizaje. Esta distribución conserva el código y sus pruebas; excluye
claves, conversaciones, memoria privada, pesos Qwen, checkpoints y datos de
entrenamiento privados del equipo de origen. `cloud/` conserva seis semillas
documentales o experimentales ya publicadas en Sites y dos fuentes JavaScript de
runtime, incluido el pequeño MLP original necesario para compilar su interfaz
histórica.

El chat conoce el inventario del programa completo y permite solicitar una revisión real con «Continúa mejorándote». Atlas / Mente, Ion, Cielo / Constelación y Dios / Suceso tienen funciones distintas. El tiempo como tangente de la espiral y su atractor provisional forman parte del marco conceptual revisable del proyecto. Los habitantes de la casa reciben estados y cambios medidos; una animación no suma aprendizaje.

El adaptador OpenAI Docs MCP busca documentación pública sin clave y envía solo vocabulario público del tema. Es una conexión documental real, con una herramienta de búsqueda invocable; no transfiere los plugins o credenciales de Codex. [Identidad y conexiones](continuous/IDENTIDAD_Y_CONEXIONES_2026-11-01.md).

## Ejecutar localmente

1. Instala Node.js 22.20 o posterior y ejecuta `npm install`, después `npm run setup`.
2. Configura llama.cpp por separado, con un modelo GGUF que tengas derecho a usar, alias `atlas-local`, puerto local `11435` y `--api-key-file continuous/data/chat-local.key`. Los modelos no se descargan ni redistribuyen con este repositorio.
3. Ejecuta `npm start` y abre `http://127.0.0.1:8788/chat/`. El servidor principal permanece limitado al propio ordenador. En Windows, los lanzadores PowerShell pueden iniciar el supervisor si colocas llama.cpp en `llama/` y el GGUF esperado en `models/`; para otros nombres, adapta `continuous/Start-Chat.ps1`.
4. Ejecuta `npm test` para las pruebas locales. Las pruebas Python son independientes y pueden requerir PyTorch.

La instalación arranca con memoria vacía, sin claves externas y sin pesos del laboratorio. `continuous/config.example.json` contiene las fuentes públicas iniciales. La configuración local `continuous/config.json` y `continuous/data/` están ignoradas por Git. No publiques esas carpetas.

Las variables opcionales `ATLAS_LAB_PYTHON` y `ATLAS_GAMES_ROOT` seleccionan el intérprete del laboratorio y una carpeta de juegos autorizada. `ATLAS_GPU_PYTHON` puede fijar la ruta del entrenador experimental al crear por primera vez la configuración; el backend inicial sigue siendo CPU. `ATLAS_LOR_PYTHON`, `ATLAS_MEDIA_ROOT`, `ATLAS_EVOLUTION_ROOT` y `ATLAS_CODING_AGENT_ROOT` seleccionan los entornos opcionales de LOR, vídeo, adaptadores Qwen y agentes. Cárgalas en el entorno del proceso; el proyecto no interpreta `.env` automáticamente. El laboratorio ATLAS-LM es un clasificador experimental, no el modelo conversacional Qwen. Sin su checkpoint, las acciones de decisión y entrenamiento no están disponibles; el código del generador por reglas se conserva para preparación independiente.

## Nube y móvil

GitHub almacena y comparte código; no ejecuta este servidor ni ofrece una GPU para Qwen. `cloud/` contiene la interfaz Sites/Vinext y la cola D1, con inicio de sesión y conversaciones separadas por usuario. El proceso `continuous/atlas-cloud-bridge.mjs` consulta esa cola mediante HTTPS y envía al Qwen del PC el mensaje y el contexto asociado de la conversación, incluidas las memorias que el usuario haya decidido incluir. Un navegador móvil no necesita la IP del ordenador; usa la URL publicada del Site. No se abre el puerto administrativo `8788` a Internet.

El PC, su modelo y el puente deben permanecer encendidos para responder. Configura `ATLAS_BRIDGE_TOKEN` en el alojamiento y guarda el mismo valor únicamente en el archivo local ignorado `continuous/data/cloud-bridge.key`. Su compañero `cloud-bridge.json` declara el origen HTTPS del Site. `Start-Cloud-Bridge.ps1` y el supervisor inician el puente solo cuando existen esos archivos. No copies claves de la instalación original. Consulta `cloud/README.md` para compilación, migraciones y límites.

El historial del chat se guarda en la nube. Las conversaciones caducan tras
90 días sin abrirlas ni enviar o recibir mensajes; dejan de estar accesibles y
la limpieza diaria configurada elimina sus mensajes, solicitudes y memorias
vinculadas. El borrado físico requiere desplegar la migración y configurar la
tarea; no se ha verificado en el alojamiento real. Los vídeos terminados y los
proyectos se conservan, como también pueden conservarse copias en proyectos,
instantáneas de otras conversaciones o copias de seguridad del proveedor.
Puedes borrar manualmente una conversación desde el historial del chat; se
eliminan mensajes, solicitudes y memorias personales vinculadas. Los trabajos
activos deben terminar o detenerse primero. Los vídeos y proyectos guardados,
expedientes de investigación, copias en otras conversaciones y copias de
seguridad del proveedor se conservan; el borrado tampoco retira datos ya
enviados al PC.

El PC recibe el mensaje y una ventana acotada de la conversación para
responder. Las memorias seleccionadas pueden borrarse por separado, sin borrar
los mensajes ni necesariamente sus instantáneas anteriores. No invites a
terceros hasta comprobar la retención, el borrado y el aislamiento en el
despliegue real. Sigue [la guía de retención](docs/CHAT_RETENTION.md).

La investigación compartida y las revisiones remotas requieren configurar
`ATLAS_OWNER_USER_ID`; las revisiones requieren además consentimiento activo
del propietario y el ciclo habilitado. Las tareas de investigación programadas
necesitan una credencial independiente; ver [autonomía](cloud/docs/autonomy.md)
y [trabajo en vivo](continuous/SESSION_LIVE_WORK.md). Estas condiciones fallan
cerradas si falta configuración.

El observatorio `/actividad/` muestra los procesos, las fechas de revisión, los constructores y el catálogo público verificado. Consulta el estado cada diez segundos y deja de confirmar conexión cuando la señal caduca. Conserva el último informe con una etiqueta explícita; los contadores locales y las herramientas públicas son datos distintos. Los ejemplos del catálogo se preparan en el chat y requieren que el usuario los envíe.

La espiral de experiencia muestra un objetivo revisable, sus fases, incógnitas acotadas y la próxima fecha comunicada. Las preguntas privadas se sustituyen por etiquetas canónicas. Mente formula; Ion ejecuta; Dios/Suceso conserva lo ocurrido y lo aún no explicado; lenguaje y lógica registran el contraste. Los focos no reducen las posibilidades a las seis herramientas del currículo. Una experiencia registrada y un cambio aceptado se cuentan por separado.

## Casa y herramientas creativas

La casa renderiza geometría 3D real con Three.js, controles táctiles, colisiones y calidad adaptable. Sus diez salas reúnen las funciones creativas, Mente, Ion/Cuerpo, Refutación y LOR-ΩΣ; el chat completo sigue en `/chat/` y la interfaz histórica en `/origen/`. Los robots muestran estados y contadores del coordinador sin convertir movimiento en evidencia de aprendizaje. El [catálogo de personajes](docs/CHARACTER_CATALOG.md) reúne los 24 habitantes, los 13 nombres recuperados y las figuras simbólicas; separa avatares de funciones conceptuales y no atribuye memoria o autonomía no implementadas. La casa y el secuenciador musical funcionan en el navegador sin inferencia del PC. El estudio dispone de cuatro pistas, piano sintetizado, mezcla, proyectos JSON y exportación WAV; no utiliza un modelo generativo musical. El taller exporta glTF y un [STL de escena en milímetros](docs/STL_PRINTING.md) con informe de malla; no imprime ni certifica una pieza. La [carta de evolución](docs/LIA_EVOLUTION_CHARTER.md) fija el propósito de Lía, la prioridad de cuidar sin dañar y el horizonte de cuerpo impreso en 3D, música espacial e IA propia, separando cada etapa de investigación de lo ya implementado.

Para crear mundos y juegos desde el chat, el puente pide un plan JSON a Qwen, ejecuta comprobaciones de geometría, solicita una revisión y guarda un proyecto procedural en el taller. Arquitecto y revisor son dos pasadas del mismo modelo, sin presentarlas como agentes externos independientes. El taller permite recorrer y exportar los prototipos; la revisión no acredita calidad AAA. Además, incluye un boceto frontal de Lía con medidas editables, JSON versionado local y exportación glTF de un prototipo 3D de cajas separadas en metros. El dibujo frontal redondeado es esquemático; el glTF usa cajas rectas, sin articulaciones ni preparación para imprimir. El [análisis del avatar físico de Lía](docs/LIA_PHYSICAL_AVATAR_ROADMAP.md) detalla lo que falta para un diseño CAD y, eventualmente, una fabricación supervisada. Sus seis personajes propuestos no están implementados ni se cuentan como habitantes o agentes actuales.

**ERAS · explorador temporal:** el botón «Abrir oráculo ERAS» de la casa y el taller permiten abrir sin cuenta ni Qwen un recorrido 3D procedural. La semilla reproduce variantes geométricas de un mismo escenario, sin guardado automático; tres zonas representan pasado, presente y un futuro posible. Se puede descargar su geometría glTF para importarla en Blender, sin controles ni lógica de juego; importar los cambios de Blender a Atlas aún no está disponible. Los escenarios son simbólicos, no reconstrucciones históricas ni predicciones. La espiral temporal y los tres vértices son el marco creativo: el oráculo es por ahora una interfaz de acceso, no una simulación histórica ni un sistema de predicción. El renderer actual usa WebGL; Vulkan y un motor 3D propio más ambicioso son aspiraciones, no capacidades implementadas.

El oráculo muestra el equipo de ERAS y permite visitar sus puestos. Con sesión y puente actualizado se puede encargar un mundo a Talo o Zuri: Bruna propone un concepto, el puesto elegido prepara un plan y Ada lo critica mediante pasadas del mismo Qwen; Atlas valida la geometría. El informe se guarda en la primera versión del proyecto en la nube; al editar o regenerar se conserva en esa versión original, no se atribuye a las nuevas. La solicitud incluye observaciones del puesto y recuerdos personales guardados para él. No son agentes independientes: Bruna es una función inspirada en el método de Leonardo da Vinci, sin avatar en la casa; los demás roles del mapa aún no participan automáticamente. La validación no comprueba física ni historia. Véase el [catálogo de personajes](docs/CHARACTER_CATALOG.md).

El laboratorio físico del oráculo calcula en el navegador tres modelos acotados: expansión ΛCDM plana, órbita circular inicial Tierra-Sol con gravedad newtoniana y trayectoria con impacto sobre un plano inclinado bajo gravedad terrestre. Incluye parámetros y fuentes, pero sus gráficos son esquemáticos: no están conectados a los mundos generados, no son efemérides ni simulan historia, galaxias o terreno real.

Los nuevos recorridos 3D de ERAS incorporan un salto con gravedad terrestre estándar y contacto con el suelo plano, accionado con Espacio o el botón «Saltar». Es un movimiento vertical idealizado: no modela aire, rebote ni colisiones verticales con objetos; la cosmología y la órbita del laboratorio todavía no mueven la escena. Los proyectos ya guardados mantienen su comportamiento hasta regenerarse.

El cine graba MP4 o WebM del lienzo 3D según el navegador. La vía neuronal utiliza Wan2.1 T2V 1.3B mediante ComfyUI local y requiere instalar aparte su entorno y pesos. OpenField es un proyecto distinto: sus motores nativos no se consideran disponibles solo por instalar su interfaz. La reserva GPU descarga Qwen durante el trabajo de vídeo y lo restaura al liberar ComfyUI. Consulta [el contrato del entorno multimedia](docs/MEDIA_RUNTIME.md).

Los experimentos creativos pueden conservar planes y artefactos con seis contratos geométricos externos. El observatorio reconstruye el plan 3D solo al pulsar un botón, dentro de un iframe aislado que se desmonta al cerrar u ocultar la pestaña. La reconstrucción no prueba coincidencia visual con el HTML del laboratorio, calidad gráfica, jugabilidad ni mejora del modelo. La valoración visual se mantiene pendiente hasta que exista evidencia independiente.

## Autonomía y colaboradores gratuitos

La prioridad es mejorar el funcionamiento antes que ampliar gráficos. El coordinador selecciona Aider, smolagents o el constructor nativo mediante resultados de contratos y exploración acotada; los errores se conservan y permiten volver a otro constructor. Todos utilizan el mismo Qwen local, sin requerir OpenRouter ni otro proveedor de pago. No son modelos independientes ni reciben las credenciales o conectores del asistente que mantuvo el proyecto.

Las tareas del currículo pueden consultar una lista fija de documentos oficiales de MDN y RFC 6901. El coordinador comprueba su procedencia y conserva hashes y fechas; los agentes reciben extractos acotados como referencia, sin cambiar los contratos externos. La caché del equipo no se redistribuye. Consultar documentación no cuenta por sí mismo como una mejora.

Los adaptadores de agentes comprueban AST; todas las funciones se validan en QuickJS con contratos definidos fuera del generador. Solo las funciones canónicas aprobadas se ofrecen al chat compartido. StrategyPolicy permite modificar una regla del núcleo, evaluar el cambio y recuperar una versión anterior; no habilita edición arbitraria del servidor. LOR-ΩΣ conserva objetos, ambiente, estados, relaciones, transformaciones, invariantes, restricciones, escala, medida, predicciones, falsadores y cadena semiótica. Ver [núcleo y lenguaje](continuous/COGNITIVE_CORE.md), [Aider](continuous/LOCAL_CODING_AGENT.md) y [smolagents](continuous/SMOL_CODING_AGENT.md).

La vía LoRA de Qwen9B está separada: reejecuta contratos de herramientas antes de construir datos formales, exige evidencia nueva y limita los ensayos a un mínimo de seis horas con prioridad para el chat. La instalación de origen completó ocho pasos y exportó un adaptador, pero su confirmación quedó en 4/8 → 4/8: no se activó. Los pesos y los datos de ejecución no se incluyen aquí. Leer documentación o repetir la misma prueba no cuenta como entrenar ni mejorar. Ver [laboratorio de pesos](continuous/QWEN_WEIGHT_EVOLUTION.md).

La inferencia usa el hardware que aloje llama.cpp. Los prototipos no acreditan calidad AAA ni una evaluación general frente a otros asistentes. La copia empieza sin memoria, claves, pesos ni versiones privadas activas del equipo de origen.

## Distribución y dependencias

Las dependencias npm se fijan a las versiones usadas en el proyecto. Three.js y QuickJS conservan sus propias licencias. Los módulos fuente de Three.js reutilizados por la casa desde ERAS incluyen su aviso MIT; la procedencia se documenta en `cloud/lib/house/ERAS_PROVENANCE.md`. Los pesos de terceros tienen condiciones independientes. No se asigna aquí una licencia nueva a código importado cuya titularidad deba revisar el propietario. El manifiesto `docs/source-export-manifest.json` registra los archivos copiados, adaptaciones y exclusiones; no es una auditoría jurídica.

Este repositorio no declara una licencia general para su código propio; el
propietario debe decidirla antes de prometer condiciones de reutilización.
