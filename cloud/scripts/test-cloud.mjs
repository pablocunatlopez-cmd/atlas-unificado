import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
async function discoverTests(folder){
 const entries=await fs.readdir(folder,{withFileTypes:true}),files=[];
 for(const entry of entries){
  if(entry.isSymbolicLink()||entry.name.startsWith('.')||entry.name==='node_modules')continue;
  const full=path.join(folder,entry.name);
  if(entry.isDirectory())files.push(...await discoverTests(full));
  else if(entry.isFile()&&/\.test\.(?:mjs|mts)$/.test(entry.name))files.push(full);
 }
 return files;
}
const groups=await Promise.all(['lib','tests'].map(folder=>discoverTests(path.join(root,folder))));
if(groups.some(group=>group.length===0)){
 console.error('Faltan pruebas en lib/ o tests/; no se puede validar la suite cloud.');
 process.exitCode=1;
}else{
 const files=groups.flat().sort();
 console.log(`Running ${files.length} cloud test files`);
 const child=spawn(process.execPath,['--test','--test-timeout=60000',...files],{stdio:'inherit',cwd:root,windowsHide:true});
 child.once('error',error=>{console.error(error.message);process.exitCode=1;});
 child.once('exit',(code,signal)=>{if(signal)console.error(`Test runner terminated by signal ${signal}`);process.exitCode=code===0&&!signal?0:1;});
}
