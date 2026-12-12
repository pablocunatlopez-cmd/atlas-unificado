import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('Lía house UI derives identity from canonical model and exposes reversible spiral',()=>{
 const ui=readFileSync(new URL('../cloud/app/atlas-house.tsx',import.meta.url),'utf8');
 const bridge=readFileSync(new URL('../cloud/app/house-scene.tsx',import.meta.url),'utf8');
 assert.match(ui,/LIA_IDENTITY\.vertices\.map/);
 assert.match(ui,/api\?\.atlasMode\(next\?'enter':'leave'\)/);
 assert.match(ui,/aquello que todavía no puede ver o saber/);
 assert.match(bridge,/atlasMode:\(value:'enter'\|'leave'\)=>void/);
 assert.match(bridge,/atlasMode:value=>send\('atlas-mode',\{value\}\)/);
});

test('resident navigation can be opened and linked to an explicit chat draft',()=>{
 const ui=readFileSync(new URL('../cloud/app/atlas-house.tsx',import.meta.url),'utf8');
 assert.match(ui,/ref=\{residentsToggle\}[^>]*onClick=\{\(\)=>setResidentsOpen\(value=>!value\)\}/);
 assert.match(ui,/Preparar pregunta sobre este habitante/);
 assert.match(ui,/En el chat podrás decidir si incluyes observaciones; no se enviará nada automáticamente/);
});

test('new resident memories default to unknown in both the selector and save request',()=>{
 const chat=readFileSync(new URL('../cloud/app/cloud-chat.tsx',import.meta.url),'utf8');
 assert.match(chat,/const DEFAULT_MEMORY_CATEGORY:MemoryCategory='DESCONOCIDO'/);
 assert.match(chat,/const category=memoryCategories\[message\.id\]\|\|DEFAULT_MEMORY_CATEGORY/);
 assert.match(chat,/value=\{memoryCategories\[message\.id!\]\|\|DEFAULT_MEMORY_CATEGORY\}/);
});
