# Lía: del universo 3D al avatar físico

Este análisis separa la visión del estado comprobable del repositorio. La meta es que Lía pueda proponer y revisar una estructura para un avatar, aprender de pruebas documentadas y preparar archivos que una persona pueda fabricar. No implica que Lía tenga cuerpo, que pueda certificar un diseño ni que deba controlar una impresora sin supervisión.

## Resumen ejecutivo

El proyecto ya tiene una casa 3D, un taller procedural y exportación glTF/STL. Es una base útil para explorar formas y mostrar el universo de Lía, pero **todavía no es un flujo de diseño de un avatar imprimible**:

- `cloud/lib/studio/scene.ts` construye escenas con cajas y esferas; el plan acepta como máximo 40 objetos. El código señala que no modela personajes orgánicos a partir de texto.
- `cloud/lib/studio/stl.ts` convierte esas primitivas en una malla STL en milímetros. Comprueba cierre topológico básico, triángulos degenerados, una estimación de grosor y solapamientos por cajas envolventes. No hace uniones booleanas ni valida resistencia, tolerancias, soportes, material, laminador o impresora.
- `cloud/app/atlas-studio.tsx` descarga los archivos al navegador. No envía trabajos a una impresora ni genera G-code.
- El taller incluye un **boceto paramétrico experimental**: ajusta cuatro medidas, valida proporciones y permite descargar y abrir un JSON versionado en el dispositivo. También exporta un glTF con seis cajas 3D nombradas en metros, sin suelo, con la profundidad elegida. La vista frontal es redondeada y esquemática; las cajas exportadas son rectas. No hay uniones, articulaciones, CAD ni STL del avatar.
- La casa y sus habitantes son una representación simbólica. No hay un avatar corporal articulado, un gemelo digital validado, sensores, actuadores ni una conexión de fabricación.

La prioridad recomendada es crear primero un avatar digital paramétrico y estático, con límites y pruebas explícitas. Después se pueden fabricar piezas de prueba sin movimiento. La articulación, la electrónica y cualquier acción física deben ser etapas posteriores, independientes y sujetas a revisión humana. La impresora siempre debe requerir una decisión humana explícita por trabajo.

## Qué significa «que Lía diseñe su estructura»

El objetivo verificable no es que un modelo produzca una malla convincente ni que un personaje diga «he diseñado mi cuerpo». Es que, dado un encargo autorizado:

1. Lía recoja requisitos y restricciones que la persona pueda revisar.
2. El taller genere un diseño paramétrico reproducible, con unidades y procedencia.
3. Las revisiones de geometría, ensamblaje, uso, materiales y fabricación devuelvan resultados legibles.
4. El diseño falle de forma explícita si no satisface las restricciones.
5. Una persona revise el informe, el proyecto en el laminador y la impresora antes de iniciar cada fabricación.
6. El resultado físico se documente como una prueba, no como prueba de autonomía, consciencia o seguridad general.

No se deben inferir medidas corporales, escanear personas ni conservar imágenes o datos físicos sin una petición y consentimiento concretos. El primer prototipo debería ser una forma estilizada, desmontable y no antropométrica.

## Brechas por resolver

| Área | Estado actual | Trabajo necesario |
| --- | --- | --- |
| Identidad visual | La casa ofrece espacios simbólicos; el taller tiene un boceto frontal y un prototipo 3D de cajas. | Desarrollar una forma propia de Lía, piezas, variantes y límites de representación. |
| Diseño | El boceto usa medidas tipadas, JSON versionado y exporta cajas 3D nombradas; no es un modelo CAD paramétrico. | Añadir relaciones de ensamblaje, geometría más expresiva y revisiones reproducibles. |
| Geometría | STL de escena y comprobaciones orientativas. | Añadir sólidos CAD o mallas unidas, tolerancias, encajes, orientación, espesor de pared por regiones y tamaño máximo. |
| Fabricación | Exportación descargable, sin laminador ni impresora conectados. | Elegir un formato de intercambio y un laminador compatible; validar el perfil y mostrar soportes, orientación, tiempo y material antes de imprimir. |
| Seguridad física | No hay actuadores ni control de máquina. | Antes de incorporar movimiento, analizar estabilidad, puntos de pellizco, temperatura, electricidad, cables, cargas, accesibilidad y parada física. |
| Evaluación | Las pruebas actuales validan código y propiedades de malla limitadas. | Crear piezas de calibración, pruebas por material y máquina, tolerancias medidas y criterios de aceptación humanos. |
| Privacidad | No hay sensores físicos integrados. | Mantener micrófono/cámara apagados por defecto; hacer visibles activación, envío, almacenamiento y borrado si se añaden. |
| Memoria del diseño | Los proyectos del taller guardan revisiones. | Añadir expediente por versión: requisitos, autoría, fuentes, geometría, revisiones, resultado de laminado, material y decisión humana. |

## Etapas y puertas de aceptación

### 0. Especificación del avatar

Definir para quién es, qué necesita comunicar, qué tareas tendrá y qué queda fuera. Registrar dimensiones solo como parámetros de diseño aprobados; no recopilar datos del cuerpo del usuario por defecto.

**Puerta:** una persona puede revisar los requisitos, unidades, presupuesto físico y riesgos antes de generar la forma.

### 1. Avatar digital en la casa

Crear una forma original, desmontable por componentes y coherente con la identidad visual de Lía. Acordar cómo se relacionan las funciones internas con señales visibles sin presentar animaciones como estados mentales reales. Asegurar que chat y navegación sigan siendo utilizables sin 3D.

**Puerta:** render determinista, componentes nombrados, controles de accesibilidad y comportamiento comprensible con WebGL desactivado.

### 2. Modelo paramétrico revisable

Separar el formato de diseño del render. Guardar parámetros, restricciones, unidades, versión del generador y semillas de modo que el mismo proyecto reproduzca la misma geometría. Evitar aceptar mallas opacas generadas libremente como diseño editable.

**Puerta:** pruebas de límites, geometría inválida, unidades, piezas vacías, cambios de parámetros y exportación; diferencias entre revisiones visibles.

### 3. Preparación de fabricación sin conexión a la impresora

Importar la pieza en un laminador mantenido y compatible con la máquina elegida. Revisar tamaño, orientación, soportes, paredes, material, tiempo, temperatura y perfil. La aplicación no debe transmitir trabajos ni credenciales de impresora.

**Puerta:** revisión humana del modelo y del laminado, con una pieza de calibración pequeña y un material autorizado por el fabricante de la impresora.

### 4. Prototipo físico estático

Empezar con una pieza no funcional, sin electrónica ni movimiento. Medir dimensiones reales, deformación, encajes y defectos; actualizar el expediente con fotos solo si la persona decide conservarlas.

**Puerta:** criterios de calidad definidos antes de imprimir, inspección de la pieza y registro de diferencias frente al diseño.

### 5. Ensamblaje modular

Añadir uniones desmontables y evitar cargas, bordes peligrosos, piezas pequeñas accesibles o geometrías que puedan atrapar dedos. Toda prueba se realiza con supervisión y materiales especificados.

**Puerta:** revisión de estabilidad, fijaciones, mantenimiento, limpieza y desmontaje; aprobación humana de cada versión.

### 6. Movimiento o sensores (investigación separada)

No habilitar actuadores, movimiento autónomo, micrófonos o cámaras como extensión automática del éxito de impresión. Cada modalidad necesita evaluación de riesgos, límites físicos y de potencia, parada accesible, estado seguro ante fallo y consentimiento separado.

**Puerta:** revisión independiente de hardware y software, prueba de parada y fallo, y autorización humana presente. El software no decide por sí solo que el diseño es seguro.

## Equipo de personajes para el taller

Los personajes actuales deben aportar capacidades existentes sin fingir que cada nombre es una IA independiente. Para el trabajo físico, Lía formula el objetivo; Talo y Zuri ya pueden producir planes procedurales; Vera y Alba pueden aportar fuentes; Nora conserva el expediente; Ada, Nilo y Cota aportan comprobaciones acotadas; Ion y Pico siguen siendo herramientas de software. Ninguno tiene hoy autoridad para accionar una impresora.

Se proponen **seis perfiles ficticios nuevos** para cubrir huecos concretos. Son perspectivas de diseño, no recreaciones de personas históricas ni voces imitadas. Bruna ya participa como función de Qwen en encargos de mundos ERAS, no en el diseño físico; los demás perfiles siguen propuestos. Antes de activarlos como habitantes en la casa, cada uno necesita una entrada de proceso real, contrato de entrada/salida, prueba propia y telemetría veraz.

| Perfil propuesto | Inspiración de método | Encargo acotado | Evidencia que debe producir |
| --- | --- | --- | --- |
| **Bruna · forma y ergonomía** | Leonardo da Vinci; diseño que relaciona forma y función. | Proponer siluetas y componentes para un uso descrito; señalar comodidad, acceso y mantenimiento como preguntas, no como hechos. | Boceto/parametrización, requisitos cubiertos y aspectos que requieren medidas o revisión humana. |
| **Jaz · mecanismos** | Al-Jazarí; estudio de mecanismos. | Analizar articulaciones, uniones y movimiento en simulación; no ordenar movimientos físicos. | Esquema cinemático, límites de recorrido, interferencias y casos de fallo. |
| **Haytham · percepción y medida** | Ibn al-Haytham; observación y óptica. | Definir cómo verificar dimensiones y cómo distinguir observación de inferencia; cualquier sensor necesita consentimiento específico. | Protocolo de medida, incertidumbre, calibración y datos que no deben recopilarse. |
| **Kira · geometría y coordenadas** | Katherine Johnson; matemáticas aplicadas a trayectorias y coordenadas. | Comprobar unidades, transformaciones, cotas y consistencia entre componentes. | Invariantes dimensionales, cálculos reproducibles y contraejemplos. |
| **Mica · materiales** | Stephanie Kwolek; investigación de materiales. | Comparar fichas técnicas y límites del material elegido; no certificar resistencia ni inventar propiedades. | Fuente/versionado de especificaciones, condiciones de uso e incógnitas que requieren ensayo. |
| **Grace · cadena de herramientas** | Grace Hopper y Ada Lovelace; instrucciones formales y software verificable. | Convertir un diseño autorizado mediante pasos deterministas y registrar versiones de exportador y herramientas. | Artefacto reproducible, validaciones, errores visibles y trazabilidad de cada transformación. |

La crítica experimental y la refutación deben reutilizar las funciones actuales de Ada y Nilo donde sus contratos sean adecuados; no se añade otro personaje solo para aparentar consenso. La revisión de seguridad física final corresponde a una persona competente y no se sustituye por votación de personajes. Las inspiraciones sirven para guiar preguntas y métodos; las atribuciones históricas concretas deben contrastarse con fuentes fiables antes de convertirse en material de personaje.

### Contrato común de los perfiles

- Reciben un objetivo, una versión del diseño y límites explícitos; no se asignan permisos mediante texto generado.
- Devuelven resultados estructurados con estado `aprobado`, `observación`, `bloqueado` o `no evaluado`, además de evidencia y versión.
- Una salida desconocida, caducada o incompleta bloquea la siguiente etapa; no se transforma en aprobación.
- Los perfiles no imprimen, no generan ni transmiten G-code, no cambian perfiles de máquina y no activan hardware.
- Solo una aprobación humana puede pasar un archivo a una acción física; se mantiene un paro físico independiente del software.

## Trabajo recomendado en el repositorio

1. Partir del formato versionado de medidas y sus pruebas; ampliar el diseño a geometría 3D editable y relaciones entre piezas. El glTF es un resultado visual, no un archivo CAD.
2. Separar explícitamente «escena 3D», «avatar digital» y «pieza preparada para fabricación» en la interfaz y los tipos.
3. Extender el informe del taller para listar límites no comprobados; no mostrar un sello de “imprimible” basado solo en cierre de malla.
4. Añadir fixtures de geometría y pruebas de regresión para cotas, transformaciones, unidades y piezas múltiples.
5. Documentar la importación manual al laminador y mantener la impresión desconectada hasta que haya una decisión explícita de producto, máquina y evaluación de riesgos.
6. Incorporar cada perfil propuesto al roster solo cuando su función tenga código, permiso mínimo, contrato y pruebas. Hasta entonces permanece como propuesta documental.

No hace falta añadir más habitantes para empezar. El siguiente avance de mayor valor es que una idea para el avatar se convierta en un expediente paramétrico revisable y reproducible, sin confundir el mundo 3D con un cuerpo ni la exportación STL con una validación de fabricación.

## Herramientas e interoperabilidad

Se deben elegir por la capacidad que aportan y verificar licencias, formatos, soporte y requisitos reales de cada integración. El taller y la casa usan actualmente gráficos web; mencionar OpenGL o Vulkan no los convierte en motores instalados ni habilita una impresora. El prototipo se exporta como glTF estándar para abrirlo en herramientas compatibles, como Blender; no se ha verificado su importación en Blender. El JSON contiene medidas, no geometría 3D. Una futura integración CAD o de laminado necesita una interfaz definida, pruebas y revisión de seguridad; no requiere conceder acceso automático a la máquina.

El glTF del avatar incluye en `extras.identity` la identidad canónica de Lía y los tres vértices de Atlas, Ion y Constelación, junto con la espiral temporal como marco conceptual. Estos metadatos son descriptivos: no contienen experiencias privadas ni implementan una simulación temporal, memoria o agentes, y un importador puede ignorarlos. La casa de Atlas reutiliza tecnología de ERAS y ya accede al mismo taller. El proyecto original ERAS es independiente: importar el glTF y conectar sus datos a su propia espiral o a los vértices requiere integración y pruebas en ese proyecto; no se ha realizado ni verificado.
