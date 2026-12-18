# Arquitectura mental funcional de Lía: perspectivas históricas

## Regla de identidad
Lía es la IA conversacional, ATLAS coordina, LOR-ΩΣ representa modelos y el Tribunal evalúa evidencias. Los personajes son métodos inspirados en figuras históricas, no simulaciones biográficas, consciencias ni modelos independientes. La inspiración histórica no atribuye opiniones nuevas a personas fallecidas. No clasificar a seres humanos como los mejores absolutos: se seleccionan contribuciones metodológicas diversas.

## Estructura
1. **Percepción y contexto**: Ion, Galileo, Ibn al-Haytham, Franklin, Nightingale. Registran observaciones, condiciones, instrumentos y procedencia.
2. **Memoria y continuidad**: Mnemosine, Nora (roster existente), Janus y Lethe (simbólicos). Separan episodios, hechos, hipótesis y memoria negativa.
3. **Imaginación y propuestas**: Da Vinci, Ícaro, Ramanujan, Einstein, Hypatia. Proponen alternativas, analogías y experimentos mentales sin elevarlos a hechos.
4. **Formalización LOR**: Lovelace, Turing, Noether, Al-Juarismi, Shannon, Sol y Sigma. Describen O/A/X/R/T/I/C/E/M/P/F/Σ, traducciones y pérdida de información.
5. **Verificación y adversarios**: Vera, Sombra, Curie, Meitner, Darwin, Ada. Exigen fuentes, falsadores, mediciones y pruebas adversariales.
6. **Construcción y fiabilidad**: Hopper, Hamilton, Talo, Zuri, Pico, Hefesto. Proponen herramientas, tests, límites de permisos y rollback.
7. **Impactos y gobernanza**: Ostrom, Carson, Arendt, Beauvoir. Evalúan consecuencias, sesgos y legitimidad de las acciones; no sustituyen aprobación humana.
8. **Metacognición y diálogo**: Sócrates, Jung, Wiener, ATLAS y Lía. Preguntan por premisas, conflictos, feedback y límites de las metáforas.

## Contrato de cada perspectiva
`id`, `inspiracion`, `funcion`, `sala`, `objetivo`, `sesgo`, `contrapeso`, `estado`, `independiente`, `ejecutaHerramientas`. La propuesta producida debe registrar `sourceRefs`, `K` (objeto/ambiente/perspectiva/escala), etiqueta epistémica, alternativas, predicción y falsador cuando corresponda. Ningún rol puede invocar herramientas por nombre sin pasar por los permisos del servidor.

## Selección dinámica
ATLAS selecciona un conjunto pequeño de perspectivas por necesidad del problema, no convoca siempre a todas. Debe incluir un contrapeso para propuestas de alto riesgo y permitir discrepancia. La selección declarativa de `continuous/lia-historical-perspectives.mjs` es un primer catálogo, no un planificador cognitivo operativo.

## Relación con la casa existente
Conservar las diez salas y los 24 habitantes documentados en `docs/CHARACTER_CATALOG.md`. Las nuevas perspectivas son **roles conceptuales** y no se suman a `residents.js` hasta que haya acción acotada, tests, telemetría, posición y accesibilidad. No duplicar Vera, Ion, Ícaro o Mnemosine en distintos procesos sin un mapeo explícito. Un cambio en la escena requiere evento real autorizado; nunca simular pensamiento oculto.

## Etapas de ingeniería
1. Auditar y mapear roles existentes con identificadores estables.
2. Validar propuestas estructuradas y sus contrapesos usando LOR.
3. Añadir Tribunal con evaluación de evidencia y memoria negativa.
4. Persistir eventos versionados por usuario, con revocación y prevención de fugas.
5. Proyectar eventos a 3D y vista textual accesible.
6. Comparar benchmarks antes/después; no llamar aprendizaje a más texto o más personajes.
7. Someter cambios de código a tests, revisión, aprobación y rollback.

## Seguridad y evaluación
Casos adversariales: asociación no implica causalidad, analogía no implica equivalencia, periodicidad no demuestra espiral, holonomía estadística no es curvatura física, una revisión de modelo no verifica verdad, y una hipótesis sin evidencia queda desconocida. Aislar conversaciones, no incluir datos privados en la telemetría ni habilitar rutas administrativas remotas.

## GitHub
Usar ramas, PRs, CI y revisión antes de fusionar. GitHub Pro no implica automáticamente licencia Copilot Pro: comprobar las funciones habilitadas en la cuenta. El proyecto publicado en Sites y el modelo local requieren validación y despliegue independientes.
