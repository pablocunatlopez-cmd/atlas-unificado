const AU=149597870700;
const SOLAR_MU=1.3271244004127942e20;
const DAY=86400;
export const EARTH_GRAVITY=9.80665;
const H0=67.4*1000/3.085677581491367e22;
const OMEGA_M=0.315,OMEGA_R=0.00009,OMEGA_L=1-OMEGA_M-OMEGA_R;
const GYR=365.25*DAY*1e9;

function bounded(value:number,min:number,max:number,name:string){
 if(!Number.isFinite(value)||value<min||value>max)throw new Error(`${name} fuera de los límites del modelo.`);
}

export function cosmologyAtRedshift(redshift:number){
 bounded(redshift,0,1100,'Desplazamiento al rojo');
 const scale=1/(1+redshift),steps=4096,dx=scale/steps;
 const integrand=(a:number)=>a===0?0:1/Math.sqrt(OMEGA_R/(a*a)+OMEGA_M/a+OMEGA_L*a*a);
 let sum=integrand(0)+integrand(scale);
 for(let i=1;i<steps;i++)sum+=(i%2?4:2)*integrand(i*dx);
 const ageGyr=sum*dx/(3*H0*GYR);
 const hubbleKmPerSecondPerMpc=67.4*Math.sqrt(OMEGA_R/scale**4+OMEGA_M/scale**3+OMEGA_L);
 return {scale,ageGyr,hubbleKmPerSecondPerMpc};
}

export function earthOrbit(days:number){
 bounded(days,0,730,'Tiempo orbital');
 let x=AU,y=0,vx=0,vy=Math.sqrt(SOLAR_MU/AU);
 const total=days*DAY,steps=Math.ceil(total/3600),dt=steps?total/steps:0;
 function acceleration(px:number,py:number){
  const radius=Math.hypot(px,py),factor=-SOLAR_MU/radius**3;
  return [factor*px,factor*py];
 }
 for(let i=0;i<steps;i++){
  const [ax,ay]=acceleration(x,y);
  x+=vx*dt+ax*dt*dt/2;y+=vy*dt+ay*dt*dt/2;
  const [nextAx,nextAy]=acceleration(x,y);
  vx+=(ax+nextAx)*dt/2;vy+=(ay+nextAy)*dt/2;
 }
 return {xAu:x/AU,yAu:y/AU,distanceAu:Math.hypot(x,y)/AU,speedKmS:Math.hypot(vx,vy)/1000};
}

export function terrainFlight(speed:number,slope:number){
 bounded(speed,0,50,'Velocidad horizontal');
 bounded(slope,-0.3,0.3,'Pendiente');
 const height=10,verticalSpeed=5,relativeSpeed=verticalSpeed-slope*speed;
 const impactSeconds=(relativeSpeed+Math.sqrt(relativeSpeed**2+2*EARTH_GRAVITY*height))/EARTH_GRAVITY;
 function sample(seconds:number){
  bounded(seconds,0,impactSeconds,'Tiempo de vuelo');
  const x=speed*seconds;
  return {x,y:height+verticalSpeed*seconds-EARTH_GRAVITY*seconds**2/2,ground:slope*x};
 }
 return {impactSeconds,impact:sample(impactSeconds),sample};
}
