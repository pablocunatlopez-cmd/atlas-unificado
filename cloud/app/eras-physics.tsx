'use client';

import {useId,useState} from 'react';
import {cosmologyAtRedshift,earthOrbit,terrainFlight} from '@/lib/studio/eras-physics';
import styles from './eras-demo.module.css';

export default function ErasPhysics(){
 const [redshift,setRedshift]=useState(0),[days,setDays]=useState(0),[speed,setSpeed]=useState(12),[slope,setSlope]=useState(0.1);
 const redshiftId=useId(),daysId=useId(),speedId=useId(),slopeId=useId();
 const cosmos=cosmologyAtRedshift(redshift),orbit=earthOrbit(days),flight=terrainFlight(speed,slope);
 const samples=Array.from({length:41},(_,i)=>flight.sample(flight.impactSeconds*i/40));
 const maxX=Math.max(1,flight.impact.x),minY=Math.min(0,flight.impact.ground),maxY=Math.max(12,...samples.map(point=>point.y),flight.impact.ground);
 const px=(x:number)=>20+x/maxX*260,py=(y:number)=>170-(y-minY)/(maxY-minY)*150;
 const trajectory=samples.map((point,i)=>`${i?'L':'M'} ${px(point.x)} ${py(point.y)}`).join(' ');
 return <section className={styles.physics} aria-labelledby="eras-physics-title">
  <h3 id="eras-physics-title">Laboratorio físico de ERAS</h3>
  <p>Tres modelos calculados en tu dispositivo. Los dibujos son esquemas, no una reconstrucción 3D ni una simulación del mundo generado por Qwen.</p>
  <h4>Expansión del universo</h4>
  <p>Modelo cosmológico plano ΛCDM con materia, radiación y energía oscura; no simula galaxias ni describe el origen anterior al modelo.</p>
  <label htmlFor={redshiftId}>Desplazamiento al rojo z: {redshift}</label>
  <input id={redshiftId} type="range" min="0" max="1100" step="1" value={redshift} onChange={event=>setRedshift(Number(event.target.value))}/>
  <p>Factor de escala: {cosmos.scale.toPrecision(4)} · Edad aproximada: {cosmos.ageGyr<0.01?`${(cosmos.ageGyr*1e9).toLocaleString('es-ES',{maximumFractionDigits:0})} años`:`${cosmos.ageGyr.toFixed(2)} mil millones de años`} · H: {cosmos.hubbleKmPerSecondPerMpc.toLocaleString('es-ES',{maximumFractionDigits:1})} km/s/Mpc.</p>
  <p>Parámetros aproximados de <a href="https://authors.library.caltech.edu/records/74pef-jas67" target="_blank" rel="noopener noreferrer">Planck 2018</a>; el resultado depende del modelo.</p>
  <h4>Órbita Tierra-Sol</h4>
  <p>Gravedad newtoniana de dos cuerpos, Sol fijo y órbita inicial circular a 1 UA. No es una efeméride ni incluye otros planetas.</p>
  <label htmlFor={daysId}>Tiempo transcurrido: {days} días</label>
  <input id={daysId} type="range" min="0" max="730" step="1" value={days} onChange={event=>setDays(Number(event.target.value))}/>
  <svg className={styles.physicsPlot} viewBox="0 0 300 200" role="img" aria-label="Esquema de la órbita calculada, visto desde arriba">
   <circle cx="150" cy="100" r="75" fill="none" stroke="#71908a" strokeDasharray="3 4"/>
   <circle cx="150" cy="100" r="7" fill="#efb74b"/>
   <circle cx={150+orbit.xAu*75} cy={100-orbit.yAu*75} r="5" fill="#79caf5"/>
  </svg>
  <p>Distancia: {orbit.distanceAu.toFixed(5)} UA · Velocidad: {orbit.speedKmS.toFixed(2)} km/s. Constantes: <a href="https://ssd.jpl.nasa.gov/astro_par.html" target="_blank" rel="noopener noreferrer">NASA/JPL</a>.</p>
  <h4>Movimiento y contacto con el terreno</h4>
  <p>Proyectil lanzado desde 10 m de altura con velocidad vertical inicial de 5 m/s, gravedad terrestre constante y terreno plano inclinado; sin aire ni rebote.</p>
  <label htmlFor={speedId}>Velocidad horizontal: {speed} m/s</label>
  <input id={speedId} type="range" min="0" max="50" step="1" value={speed} onChange={event=>setSpeed(Number(event.target.value))}/>
  <label htmlFor={slopeId}>Pendiente: {Math.round(slope*100)} %</label>
  <input id={slopeId} type="range" min="-30" max="30" step="1" value={Math.round(slope*100)} onChange={event=>setSlope(Number(event.target.value)/100)}/>
  <svg className={styles.physicsPlot} viewBox="0 0 300 190" role="img" aria-label="Perfil lateral de la trayectoria calculada y del terreno">
   <path d={`M ${px(0)} ${py(0)} L ${px(maxX)} ${py(slope*maxX)}`} stroke="#6b985e" strokeWidth="3" fill="none"/>
   <path d={trajectory} stroke="#71c7ed" strokeWidth="2" fill="none"/>
   <circle cx={px(flight.impact.x)} cy={py(flight.impact.y)} r="4" fill="#f3bd61"/>
  </svg>
  <p>Contacto tras {flight.impactSeconds.toFixed(2)} s, a {flight.impact.x.toFixed(2)} m horizontalmente. Gravedad estándar: <a href="https://physics.nist.gov/cgi-bin/cuu/Value?gn" target="_blank" rel="noopener noreferrer">NIST</a>.</p>
 </section>;
}
