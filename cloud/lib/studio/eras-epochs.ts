export const ERAS_EPOCHS=[
 {id:'early-universe',label:'Universo temprano',time:'Hace unos 13.800 millones de años',context:'El universo se expandió desde un estado muy caliente y denso. El fondo cósmico de microondas procede de unos 380.000 años después del Big Bang.',source:'NASA · Universo',url:'https://science.nasa.gov/universe/overview/'},
 {id:'solar-system',label:'Formación del sistema solar',time:'Hace unos 4.600 millones de años',context:'El sistema solar se formó a partir de una nube de gas y polvo que colapsó y originó un disco protoplanetario.',source:'NASA · Formación del sistema solar',url:'https://science.nasa.gov/astrobiology/learning-resources/alp/how-did-our-solar-system-form/'},
 {id:'homo-sapiens',label:'Orígenes de Homo sapiens',time:'Hace unos 300.000 años',context:'Homo sapiens evolucionó en África; la evidencia y sus interpretaciones siguen investigándose.',source:'Smithsonian · Homo sapiens',url:'https://humanorigins.si.edu/evidence/human-fossils/species/homo-sapiens'},
] as const;
export type ErasEpochId=typeof ERAS_EPOCHS[number]['id'];
