// Contenido de la app. Alturas aproximadas: cada empresa puede manejar otras.
export const LUGARES = {
  casa:       { n: 'Casa', color: '#3f5b4c' },
  horcones:   { n: 'Horcones', alt: 2950, color: '#8a3d2b' },
  confluencia:{ n: 'Confluencia', alt: 3400, color: '#96472a' },
  francia:    { n: 'Plaza Francia', alt: 4100, color: '#6b4a52' },
  mulas:      { n: 'Plaza de Mulas', alt: 4350, color: '#7a5722' },
  bonete:     { n: 'Cerro Bonete', alt: 5000, color: '#6d4c3a' },
  canada:     { n: 'Plaza Canadá', alt: 5000, color: '#6a5340' },
  nido:       { n: 'Nido de Cóndores', alt: 5550, color: '#5b5060' },
  colera:     { n: 'Plaza Cólera', alt: 5950, color: '#4c4a63' },
  cima:       { n: 'La cima', alt: 6961, color: '#33415f' },
  puntavacas: { n: 'Punta de Vacas', alt: 2400, color: '#54603a' },
  lenas:      { n: 'Pampa de Leñas', alt: 2900, color: '#66602f' },
  casapiedra: { n: 'Casa de Piedra', alt: 3250, color: '#7a5433' },
  argentina:  { n: 'Plaza Argentina', alt: 4200, color: '#8a4630' },
  campo1:     { n: 'Campo 1', alt: 5000, color: '#74504a' },
  guanacos:   { n: 'Campo Guanacos', alt: 5500, color: '#57505f' },
};

// s: dónde se duerme cuando es distinto del lugar visitado.
const d = (l, t, c, s) => ({ l, t, c, s: s || l });
export const RUTAS = {
  normal: {
    n: 'Ruta Normal',
    resumen: 'Entrás por Horcones y pasás por Confluencia y Plaza de Mulas.',
    dias: [
      d('confluencia', 'De Horcones a Confluencia', 'Tu primer día de caminata. Llegá despacio y mirá cómo cambia el valle.'),
      d('francia', 'Caminata a Plaza Francia', 'Ver la pared sur de cerca y volver a dormir a Confluencia.', 'confluencia'),
      d('mulas', 'De Confluencia a Plaza de Mulas', 'Un día largo, paso a paso. Encontrá un ritmo que te deje conversar.'),
      d('mulas', 'Descanso en Plaza de Mulas', 'Descansar bien. Hoy el cuerpo trabaja aunque vos estés quieto.'),
      d('bonete', 'Caminata al cerro Bonete', 'Mirar el Aconcagua de frente y volver a dormir a Plaza de Mulas.', 'mulas'),
      d('mulas', 'Descanso en Plaza de Mulas', 'Compartir una charla con alguien que no conocías.'),
      d('canada', 'De Plaza de Mulas a Plaza Canadá', 'Tu primera noche más arriba. Mirá el atardecer desde la carpa.'),
      d('nido', 'De Plaza Canadá a Nido de Cóndores', 'Un paso, una respiración. Mirá todo lo que ya caminaste.'),
      d('nido', 'Descanso en Nido de Cóndores', 'Tomarte el día con calma y mirar la cordillera desde arriba.'),
      d('colera', 'De Nido de Cóndores a Plaza Cólera', 'Llegar tranquilo, abrigarte y dejar todo listo.'),
      d('cima', 'Día de cima', 'Disfrutar el paso que estás dando, hasta donde el día te lleve.', 'colera'),
      d('mulas', 'De Plaza Cólera a Plaza de Mulas', 'Bajar con cuidado y sentir cómo vuelve el aire.'),
      d('horcones', 'De Plaza de Mulas a Horcones', 'Caminar el último tramo mirando lo que ahora conocés.'),
    ],
  },
  r360: {
    n: 'Ruta 360',
    resumen: 'Entrás por la quebrada de Vacas y salís por Horcones. Son más días y rodeás la montaña.',
    dias: [
      d('lenas', 'De Punta de Vacas a Pampa de Leñas', 'Tu primer día de caminata. La montaña empieza acá, en este valle.'),
      d('casapiedra', 'De Pampa de Leñas a Casa de Piedra', 'Escuchar el río y buscar la primera vista del Aconcagua.'),
      d('argentina', 'De Casa de Piedra a Plaza Argentina', 'Llegar al campamento base paso a paso, sin apuro.'),
      d('argentina', 'Descanso en Plaza Argentina', 'Descansar bien. Hoy el cuerpo trabaja aunque vos estés quieto.'),
      d('campo1', 'Porteo a Campo 1', 'Conocer el camino, dejar carga y volver a dormir más abajo.', 'argentina'),
      d('argentina', 'Descanso en Plaza Argentina', 'Compartir una charla con alguien que no conocías.'),
      d('campo1', 'De Plaza Argentina a Campo 1', 'Reconocer el camino que ya hiciste y mirar algo que no habías visto.'),
      d('guanacos', 'De Campo 1 a Guanacos', 'Un paso, una respiración. Mirá todo lo que ya caminaste.'),
      d('guanacos', 'Descanso en Guanacos', 'Tomarte el día con calma y mirar la cordillera desde arriba.'),
      d('colera', 'De Guanacos a Plaza Cólera', 'Llegar tranquilo, abrigarte y dejar todo listo.'),
      d('cima', 'Día de cima', 'Disfrutar el paso que estás dando, hasta donde el día te lleve.', 'colera'),
      d('mulas', 'De Plaza Cólera a Plaza de Mulas', 'Bajar con cuidado, ahora por el otro lado de la montaña.'),
      d('horcones', 'De Plaza de Mulas a Horcones', 'Cerrar la vuelta completa caminando por un valle nuevo.'),
    ],
  },
};

const V = (l, t) => d(l, t, 'Bajar con cuidado y con todo lo que aprendiste.');
export function bajadaDesde(lugar) {
  const aHorcones = V('horcones', 'De vuelta a Horcones');
  const aVacas = [V('casapiedra', 'Bajar a Casa de Piedra'), V('puntavacas', 'De vuelta a Punta de Vacas')];
  if (['bonete', 'canada', 'nido', 'colera', 'cima'].includes(lugar)) return [V('mulas', 'Bajar a Plaza de Mulas'), aHorcones];
  if (['campo1', 'guanacos'].includes(lugar)) return [V('argentina', 'Bajar a Plaza Argentina'), ...aVacas];
  if (lugar === 'argentina') return aVacas;
  if (['lenas', 'casapiedra'].includes(lugar)) return [aVacas[1]];
  return [aHorcones];
}

export const CUMBRES_CASA = [
  'Salí a caminar un rato, aunque sea cerca. Fijate en algo que nunca habías mirado.',
  'Descansá de verdad. El descanso también te prepara.',
  'Ponete las botas que vas a usar y dales una vuelta.',
  'Subí algo hoy: una escalera, una loma, un cerro.',
  'Contale a alguien por qué querés ir a la montaña.',
  'Armá la mochila y revisá una sola cosa del equipo.',
  'Caminá a un paso que te deje conversar. Ese es un buen ritmo.',
  'Cociná algo que te gustaría comer allá arriba.',
  'Mirá el cielo cinco minutos, sin el teléfono.',
  'Leé una clase corta y quedate con una idea.',
];

export const CONSEJOS = [
  'Frená un minuto y mirá para atrás. Todo eso lo caminaste vos.',
  'Si podés conversar mientras caminás, vas a buen paso.',
  'Buscá hoy un color que no hayas visto antes en la montaña.',
  'Preguntale a un compañero qué fue lo mejor de su día.',
  'Escuchá tus pasos durante un rato. No hace falta pensar en lo que falta.',
  'Comé algo que te guste de verdad. También es parte del viaje.',
  'Antes de dormir, asomate a ver las estrellas, bien abrigado.',
];

export const ENTRENOS = ['Caminata', 'Montaña o cerro', 'Escaleras', 'Trote', 'Bici', 'Fuerza', 'Otro'];

const e = (id, n, clave, porque) => ({ id, n, clave, porque });
export const EQUIPO = [
  { n: 'Para caminar', items: [
    e('zapatillas', 'Zapatillas o botas de trekking', 1, 'Vas a pasar muchos días con ellas. Llegá con el calzado ya usado.'),
    e('mochila', 'Mochila grande'), e('mochilita', 'Mochila de día'),
    e('bastones', 'Bastones', 1, 'Alivian las rodillas, sobre todo en la bajada.'),
    e('sombrero', 'Gorro para el sol'), e('protector', 'Protector solar y labial', 1, 'En altura el sol quema mucho más, incluso con nubes.'),
    e('botella', 'Botellas para el agua'), e('primera', 'Primeras capas'), e('rompeviento', 'Campera y pantalón impermeables'),
  ] },
  { n: 'Para los campamentos de altura', items: [
    e('bolsa', 'Bolsa de dormir de alta montaña', 1, 'Dormir abrigado es descansar. Confirmá la temperatura con tu guía.'),
    e('aislante', 'Aislante'), e('pluma', 'Campera de pluma gruesa', 1, 'Es tu abrigo principal cuando estás quieto.'),
    e('polar', 'Abrigo intermedio'), e('termo', 'Termo'), e('linterna', 'Linterna frontal y pilas'), e('medias', 'Medias gruesas'),
  ] },
  { n: 'Para el día de cima', items: [
    e('botas', 'Botas dobles', 1, 'Cuidan los pies del frío. Probalas bien antes de viajar.'),
    e('manoplas', 'Manoplas y guantes finos', 1, 'Las manos necesitan dos capas: una para usar los dedos y otra para abrigar.'),
    e('grampones', 'Grampones', 1, 'Tienen que estar regulados para tus botas antes de salir.'),
    e('casco', 'Casco'), e('antiparras', 'Antiparras y anteojos de sol', 1, 'Protegen los ojos del sol, la nieve y el viento.'),
    e('pasamontanas', 'Pasamontañas'), e('piqueta', 'Piqueta, si tu guía la indica'),
  ] },
  { n: 'Personal', items: [
    e('documento', 'Documento, permiso y seguro'), e('medicacion', 'Tu medicación habitual', 1, 'Conversala con un médico antes del viaje.'),
    e('higiene', 'Higiene personal'), e('bateria', 'Batería para el teléfono'), e('gusto', 'Algo que te guste: un libro, un mate, una foto'),
  ] },
];

export const CLASES = [
  { id: 'todos-los-dias', t: 'La montaña son todos los días', min: 1, p: [
    'La cumbre es un rato. La montaña son todos los días.',
    'Si venís solo por la cumbre, te vas a perder casi todo: llega muy tarde y después de mucho esfuerzo. Si disfrutás estar ahí, incluso cuando cuesta, tenés de dónde sacar fuerza.',
    'Por eso acá cada día tiene su cumbre. Una caminata, una charla, un buen descanso. Al volver vas a tener una cordillera entera.',
    'Y algo importante: disfrutar no es aguantar callado. El cansancio es parte del camino. Sentirte mal se conversa.'] },
  { id: 'altura', t: 'Qué le pasa al cuerpo en la altura', min: 2, salud: 1, p: [
    'A medida que subís, cada respiración trae menos oxígeno. El cuerpo lo nota y empieza a adaptarse: respirás más seguido y el corazón late más rápido.',
    'Esa adaptación se llama aclimatación y necesita tiempo. Por eso el programa tiene descansos y días en los que subís y volvés a dormir más abajo.',
    'Cada persona se adapta a su manera. Estar muy entrenado ayuda a caminar, pero no acelera la aclimatación.'] },
  { id: 'mal-de-montana', t: 'El mal de montaña, sin misterio', min: 2, salud: 1, p: [
    'Es frecuente y le puede pasar a cualquiera, también a personas con mucha experiencia. No habla de tu fuerza ni de tu preparación.',
    'Suele empezar con dolor de cabeza. También puede haber náuseas, mareo, poco apetito o un cansancio raro.',
    'Lo que ayuda es simple: contalo temprano al guía o al médico y no sigas subiendo hasta hablarlo. Contarlo a tiempo suele dejar más opciones para seguir disfrutando.'] },
  { id: 'atencion', t: 'Cuándo hay que hablar en el momento', min: 2, salud: 1, p: [
    'Hay situaciones que no esperan al próximo control. Son poco frecuentes, y conocerlas te da tranquilidad.',
    'Avisá enseguida si a vos o a un compañero les falta el aire estando quietos, tienen tos que empeora, caminan como mareados, están confundidos o cuesta despertarlos.',
    'Puede tratarse de un edema pulmonar o cerebral. Necesita ayuda médica y bajar cuanto antes, siempre acompañado. El guía y el médico saben qué hacer.'] },
  { id: 'ritmo', t: 'Tu ritmo', min: 1, p: [
    'El mejor ritmo es el que podés sostener. Si podés conversar, vas bien.',
    'Al principio va a parecer demasiado lento. Está bien: pasos cortos, parejos, con pausas breves.',
    'Practicalo en casa, primero liviano y después con un poco más de peso. Con mochila vas a ir más despacio, y así tiene que ser.'] },
  { id: 'respirar', t: 'Respirar', min: 1, salud: 1, p: [
    'Mientras el paso te lo permita, probá respirar por la nariz. Ayuda a no apurarte y a calentar el aire frío y seco.',
    'Cuando el esfuerzo pida más aire, usá también la boca. No hay que forzar nada.',
    'Un paso, una respiración. A veces eso alcanza para volver a estar donde estás.'] },
  { id: 'agua', t: 'El agua', min: 1, salud: 1, p: [
    'En altura el aire es seco y perdés agua sin darte cuenta. Tomar de a poco durante todo el día es más cómodo que tomar mucho junto.',
    'La cantidad cambia según la persona y el día. Preguntale al médico o al guía cuánto te conviene.',
    'Más no siempre es mejor: tomar en exceso también puede hacer mal.'] },
  { id: 'comer-dormir', t: 'Comer y dormir allá arriba', min: 1, salud: 1, p: [
    'Es común tener menos hambre. Comé poco y seguido, y llevá cosas que te gusten de verdad.',
    'También es frecuente dormir liviano o despertarse varias veces. Una noche así no arruina el viaje.',
    'Contalo en el próximo control, y evitá tomar algo para dormir sin hablarlo con el médico.'] },
  { id: 'bajar', t: 'Bajar también es saber', min: 1, p: [
    'A veces el clima, el cuerpo o el grupo dicen que es momento de bajar. Bajar a tiempo es saber de montaña.',
    'La bajada pide atención: el cuerpo está cansado y todavía queda camino.',
    'Nada de lo que viviste queda arriba. Las cumbres de cada día bajan con vos.'] },
];
