// Source-backed candidate registry. No downloads, model calls, execution or promotion.
const b=(branch,model,url,test)=>({branch,model,url,test});
const embedding=b('Recuperación semántica y procedencia','Qwen3-Embedding-0.6B','https://huggingface.co/Qwen/Qwen3-Embedding-0.6B','Recall@5, MRR, precisión de fuentes y RAM frente a búsqueda léxica.');
const rerank=b('Reordenar evidencias','Qwen3-Reranker-0.6B','https://huggingface.co/Qwen/Qwen3-Reranker-0.6B','Ranking en un conjunto reservado, latencia y preservación de permisos.');
const thinker=b('Conversación y razonamiento','Qwen3.5-9B cuantizado','https://huggingface.co/Qwen/Qwen3.5-9B','Calidad en español, pruebas de lógica, pico VRAM y latencia; comparar con versión local actual.');
const coder=b('Programación verificable','Qwen2.5-Coder-7B-Instruct GGUF','https://huggingface.co/Qwen/Qwen2.5-Coder-7B-Instruct-GGUF','Misma suite reservada, cambios mínimos, 0 regresiones y consumo medido.');
const shape=b('Reconstruir mallas','TripoSR','https://github.com/VAST-AI-Research/TripoSR','Malla válida y proporciones frente a referencia; medir tiempo y VRAM (la fuente reporta ~6 GB).');
const shape2=b('Mejorar geometría de objetos','TripoSG','https://github.com/VAST-AI-Research/TripoSG','Comparación de mallas y renders con TripoSR; verificar licencia de pesos y memoria.');
const visual=b('Conceptos visuales','FLUX.1-schnell','https://huggingface.co/black-forest-labs/FLUX.1-schnell','Fidelidad de prompt, referencia visual y derechos; medir memoria con cuantización/offload.');
const music=b('Composición musical por IA','ACE-Step 1.5','https://github.com/ACE-Music/ACE-Step-1.5','Estructura, tempo, prueba de escucha ciega, picos y VRAM; validar licencia del checkpoint.');
const demucs=b('Separar y mezclar pistas','Demucs','https://github.com/adefossez/demucs','SDR en pistas reservadas, clipping y tiempo; confirmar derechos de pesos.');
const safety=b('Contraste de seguridad','Qwen3Guard-Gen-0.6B','https://huggingface.co/Qwen/Qwen3Guard-Gen-0.6B','Precisión/recall, errores adversarios; nunca sustituye pruebas ni autorización.');
const speech=b('Transcripción local','faster-whisper INT8','https://github.com/SYSTRAN/faster-whisper','WER en español, latencia y RAM en CPU.');
const voice=b('Voz de Lía','Qwen3-TTS 0.6B','https://github.com/QwenLM/Qwen3-TTS','Pronunciación española, latencia; no clonar voces sin autorización.');
const forecasts=b('Predicción de series temporales reales','Chronos-Bolt-Tiny','https://huggingface.co/amazon/chronos-bolt-tiny','MAE frente a naïve, intervalos y datos reservados; no extrapola historia o sucesos sociales.');
export const modelBranches=Object.freeze({
 'salon-centre':[thinker,b('Contraste conversación multimodal','Gemma 4 E4B','https://huggingface.co/google/gemma-4-E4B-it','Comparar capacidad, español, latencia y VRAM; no promover por nombre.'),voice],
 'music-console':[music, b('Integración musical DAW','ACE-Step VST3','https://github.com/ACE-Music/acestep.vst3','Probar Ableton, exportación y tiempo; preservar pistas y licencias.')], 'music-mixer':[demucs,music],
 'lab-desk':[embedding,rerank], 'lab-bench':[forecasts,coder],
 'games-desk':[shape,shape2,visual], 'games-maquette':[shape,shape2,visual],
 'cinema-projector':[b('Generación de vídeo','Wan2.1-T2V-1.3B','https://github.com/Wan-Video/Wan2.1','Coherencia temporal, calidad de escena y duración; medir pico VRAM; upstream reporta 8,19 GB, no garantiza esta GPU.')],
 'sky-sources':[embedding,rerank], 'sky-agents':[coder,b('Orquestación de agentes','Qwen-Agent','https://github.com/QwenLM/Qwen-Agent','Comparar Aider, smolagents y Qwen-Agent con el mismo modelo, restricciones y suite.')],
 'mind-desk':[embedding,rerank], 'body-console':[coder], 'body-arm':[coder],
 'refutation-candidate':[safety,thinker], 'refutation-control':[safety,b('Ensayo de adaptadores','LoRA de Qwen (experimento)','https://github.com/huggingface/peft','Conjunto reservado, comparar antes/después, preservar rollback; no activar sin mejora.')],
 'language-object':[speech,thinker], 'language-symbol':[coder,safety], 'language-meaning':[speech,thinker]
});
export const modelNotes={hardware:'RTX 3060 12 GB: ejecutar modelos secuencialmente; 12 GB no garantizan compatibilidad. En CPU sin GPU, empezar por embeddings y STT. No hay inferencia cloud gratis garantizada.',rights:'Los candidatos son repositorios abiertos o modelos de pesos publicados; confirmar licencias exactas y uso comercial de cada checkpoint antes de descargar o distribuir.'};
