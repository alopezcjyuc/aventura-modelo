import type { StoryTheme } from './themes';

export interface ClassicBookPage {
  text: string;
  sceneId: string;
}

export interface ClassicBook {
  id: string;
  title: string;
  theme: StoryTheme;
  pages: ClassicBookPage[];
}

/**
 * Cuentos clásicos de dominio público, adaptados para lectura compartida.
 * No usan marcadores: los personajes son los del relato original.
 */
const RAW_CLASSIC_BOOKS: readonly ClassicBook[] = [
  {
    id: 'caperucita',
    title: 'Caperucita Roja',
    theme: 'selva',
    pages: [
      {
        text: 'Caperucita Roja vive al borde del bosque con su mamá. Una mañana, su mamá le pide llevar una canasta con pan y miel a la casa de la abuela, que vive al otro lado del sendero. «No te salgas del camino», le dice mientras le ajusta la capa roja.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'Caperucita camina entre árboles altos y flores amarillas. Canta una canción y saluda a las mariposas que vuelan a su alrededor. De pronto, un lobo de ojos grandes aparece entre los arbustos y le pregunta, con voz suave, a dónde va.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'El lobo sonríe y le dice: «La abuela vive lejos. ¿Por qué no recoges flores para ella?». Caperucita se entretiene cortando ramilletes de colores, sin darse cuenta de que el lobo corre por el sendero hacia la casa de la abuela.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'El lobo llega primero y toca la puerta. La abuela, al verlo por la ventana, se esconde en el armario y deja la puerta bien cerrada. El lobo entra, se pone el gorro de la abuela y espera acostado en la cama, con una sonrisa enorme.',
        sceneId: 'entrada-selva',
      },
      {
        text: 'Caperucita entra y nota algo raro. «Abuela, qué orejas tan grandes tienes», dice. «Son para oírte mejor», responde el lobo. «Qué ojos tan grandes… y qué dientes tan grandes», añade ella, dando un paso atrás y apretando la canasta contra el pecho.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'Caperucita, muy valiente, corre a la ventana y llama al leñador, que trabaja cerca. El leñador llega con su perro, y el lobo, asustado por el ruido, salta por la ventana y se pierde entre los árboles sin mirar atrás.',
        sceneId: 'atardecer-animales',
      },
      {
        text: 'La abuela sale del armario y abraza a Caperucita. Juntas comen pan con miel y deciden que, la próxima vez, Caperucita irá acompañada y no hablará con desconocidos. El bosque vuelve a estar tranquilo y las flores brillan al sol.',
        sceneId: 'jardin-alegria',
      },
    ],
  },
  {
    id: 'pedro-lobo',
    title: 'Pedro y el lobo',
    theme: 'animales',
    pages: [
      {
        text: 'Pedro es un niño pastor que cuida sus ovejas en la colina. Cada mañana las lleva a pastar y se sienta bajo un árbol con su perro. A veces se aburre, porque el sol sube despacio y las ovejas solo comen hierba y balan de vez en cuando.',
        sceneId: 'colina-conejos',
      },
      {
        text: 'Un día, Pedro grita: «¡Lobo, lobo!». Los aldeanos corren con palos y cubetas, suben la colina y no encuentran ningún lobo. Pedro se ríe y dice: «Qué cara de susto tenían». Su perro lo mira y mueve la cola, sin entender la broma.',
        sceneId: 'patio-escuela',
      },
      {
        text: 'Al día siguiente, Pedro vuelve a gritar. Los aldeanos suben la colina cansados y molestos. «No se juega con la ayuda de los demás», le dicen, y se van sin hablar. Pedro se queda solo con sus ovejas y un nudo en la garganta.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'Por la tarde, un lobo de verdad se asoma entre las rocas. Las ovejas balan y se aprietan unas contra otras. Pedro grita con todas sus fuerzas: «¡Lobo, lobo!», pero nadie sube la colina. El viento se lleva su voz.',
        sceneId: 'atardecer-animales',
      },
      {
        text: 'Pedro se queda con su perro, que ladra y corre alrededor del rebaño para protegerlo. El lobo mira, da una vuelta despacio y se aleja hacia el bosque, sin hacer daño a nadie. Pedro respira hondo y acaricia a su perro.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'Cuando todo pasa, Pedro baja al pueblo y pide perdón. «Entendí que la confianza se cuida», dice. Los aldeanos lo escuchan y prometen ayudarle si vuelve a necesitarlos. Pedro les agradece con una reverencia y una sonrisa.',
        sceneId: 'jardin-alegria',
      },
      {
        text: 'Desde ese día, Pedro cuida a sus ovejas con atención y ya no grita en broma. En la escuela, los niños aprenden que decir la verdad hace que los demás confíen en nosotros, y que pedir ayuda a tiempo es algo valiente.',
        sceneId: 'celebracion-final',
      },
    ],
  },
  {
    id: 'musicos',
    title: 'Los músicos de Bremen',
    theme: 'animales',
    pages: [
      {
        text: 'Un burro viejo carga sacos todo el día. Cuando ya no puede trabajar, decide ir a Bremen para ser músico. En el camino encuentra a un perro que mueve la cola y le cuenta su plan. «Yo también quiero cantar», dice el perro, y los dos siguen juntos.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'El burro y el perro encuentran a un gato y a un gallo. Los cuatro sueñan con cantar en la plaza de Bremen. «Nuestras voces suenan distintas, pero juntas son más fuertes», dice el gallo, y todos ensayan una canción.',
        sceneId: 'colina-conejos',
      },
      {
        text: 'Al caer la noche, ven una luz entre los árboles. Es una casa pequeña donde unos ladrones cuentan monedas y ríen. Los animales se acercan despacio y se suben uno sobre otro, formando una torre muy alta.',
        sceneId: 'atardecer-animales',
      },
      {
        text: 'El burro rebuzna, el perro ladra, el gato maúlla y el gallo canta: ¡oh, oh, guau, miau, kikirikí! El ruido es tan raro y tan grande que los ladrones creen que es un monstruo y huyen por la ventana.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'La casa queda vacía, con la mesa puesta y la puerta abierta. Los cuatro amigos comen, cantan y se acomodan junto al fuego. El burro dice: «Hoy encontramos un hogar», y el gato ronronea sobre una silla.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'Un ladrón regresa a buscar su moneda. El gato le roza la pierna, el perro le mueve la cola, el burro resopla y el gallo canta. El ladrón sale corriendo y no vuelve nunca más. Los amigos se ríen y cantan otra canción.',
        sceneId: 'fuente-patitos',
      },
      {
        text: 'Los músicos se quedan a vivir en la casa y cada mañana saludan al sol con su canción. Nunca llegaron a Bremen, pero encontraron amigos, música y un lugar para descansar. Y colorín colorado, este cuento se ha terminado.',
        sceneId: 'celebracion-final',
      },
    ],
  },
  {
    id: 'ricitos',
    title: 'Ricitos de Oro y los tres osos',
    theme: 'selva',
    pages: [
      {
        text: 'Ricitos de Oro es una niña curiosa con rizos dorados. Un día pasea por el bosque y descubre una casita con la puerta entreabierta. Toca tres veces y, como nadie responde, entra despacio y mira a su alrededor.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'Sobre la mesa hay tres platos de sopa. Prueba el primero: «¡Muy caliente!». Prueba el segundo: «¡Muy fría!». Prueba el tercero: «¡Justa!». Se la come toda, sopla la cuchara y se relame de gusto.',
        sceneId: 'entrada-selva',
      },
      {
        text: 'En la sala hay tres sillas. La primera es demasiado alta; la segunda, demasiado ancha; la tercera es pequeña y perfecta. Ricitos se sienta, se mece despacio y… ¡crac! La silla se rompe y ella cae al suelo con un susto.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'Arriba hay tres camas. Prueba la primera: muy dura; la segunda: muy blanda; la tercera: justa. Se acurruca y se queda dormida con los rizos sobre la almohada, sin escuchar los pasos que se acercan.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'Los tres osos vuelven de pasear. Ven los platos vacíos, la silla rota y las camas desordenadas. «Alguien estuvo aquí», dice el oso grande con voz grave. El osito pequeño mira la silla rota y se pone triste.',
        sceneId: 'colina-conejos',
      },
      {
        text: 'Los osos suben y encuentran a Ricitos dormida. Ella despierta, se asusta y se sienta en la cama. El osito pequeño dice: «No tengas miedo; solo queremos saber quién eres y por qué entraste sin tocar la puerta».',
        sceneId: 'fuente-patitos',
      },
      {
        text: 'Ricitos pide perdón por entrar sin permiso. Los osos la invitan a desayunar pan con miel y le enseñan a tocar la puerta antes de entrar. Desde entonces, son grandes amigos y Ricitos visita la casita cada domingo.',
        sceneId: 'jardin-alegria',
      },
    ],
  },
  {
    id: 'patito-feo',
    title: 'El patito feo',
    theme: 'animales',
    pages: [
      {
        text: 'Mamá pata empolla seis huevos en el jardín. Cuando nacen los patitos, cinco son amarillos y uno es gris y más grande. Los demás se ríen de él y lo llaman «el patito feo». Mamá pata lo abraza, pero el patito se siente distinto.',
        sceneId: 'fuente-patitos',
      },
      {
        text: 'El patito se aleja del estanque. Camina por el sendero, mira su reflejo en el agua y suspira. «Quizá no pertenezco a este lugar», piensa. Las hojas caen a su alrededor y el cielo se pone gris.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'En el claro conoce a una mariposa y a una rana que lo saludan sin burlarse. «Cada uno crece a su tiempo», dice la rana, y le ofrece una hoja para descansar. El patito sonríe por primera vez en muchos días.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'Llega el invierno y el patito busca refugio entre los juncos. Las noches son frías, pero una familia de conejos comparte con él su madriguera calentita. Comen raíces y se cuentan historias hasta que el sueño los vence.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'Cuando vuelve la primavera, el patito ve pasar tres cisnes blancos. Se acerca al estanque y descubre que su plumaje gris se ha vuelto blanco y brillante. ¡Se ha convertido en un cisne! Mueve las alas y el agua se llena de luz.',
        sceneId: 'atardecer-animales',
      },
      {
        text: 'Los cisnes lo reciben con las alas abiertas y lo invitan a nadar con ellos. El patito entiende que nunca fue feo: solo era diferente, y estaba creciendo. Nada en círculos, feliz, junto a su nueva familia.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'El cisne vuelve al jardín de su mamá. Los patitos ya no se ríen; lo miran con admiración. Él les cuenta su aventura y todos aprenden que cada uno tiene su propio tiempo para brillar. Y nadan juntos hasta el atardecer.',
        sceneId: 'celebracion-final',
      },
    ],
  },
  {
    id: 'liebre',
    title: 'La liebre y la tortuga',
    theme: 'animales',
    pages: [
      {
        text: 'La liebre corre tan rápido que siempre presume de sus patas. «Nadie puede ganarme», dice, y salta de un lado a otro. La tortuga, que camina despacio, la mira y responde: «Podemos competir hasta el árbol grande». Todos los animales se sorprenden.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'Todos se reúnen para ver la carrera. La ardilla marca la salida y la liebre sale disparada, levantando polvo. La tortuga avanza paso a paso, sin prisa y sin detenerse, mientras los demás la animan con palmas y silbidos.',
        sceneId: 'colina-conejos',
      },
      {
        text: 'La liebre llega muy lejos y mira atrás. No ve a la tortuga. «Tengo tiempo de sobra», piensa, y se tumba a descansar bajo un árbol. El sol calienta, la hierba huele dulce y sus ojos se cierran sin que pueda evitarlo.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'La tortuga sigue caminando. Pasa junto a las flores, saluda a los conejos y no se detiene ni un momento. Sus patas son cortas, pero su paso es firme y constante. El árbol grande se ve cada vez más cerca.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'La liebre despierta y ve una nube de polvo cerca de la meta. Corre con todas sus fuerzas, pero la tortuga ya está cruzando la línea. Los animales aplauden muy fuerte y la liebre llega jadeando, con las orejas bajas.',
        sceneId: 'fuente-patitos',
      },
      {
        text: '«Ganaste», admite la liebre. «No corriste más rápido, pero no te diste por vencida». La tortuga sonríe y le ofrece compartir una merienda. Las dos se sientan a la sombra y hablan de lo divertido que fue competir.',
        sceneId: 'atardecer-animales',
      },
      {
        text: 'Desde ese día, la liebre corre por gusto y no para presumir. En la escuela, los amigos aprenden que la constancia vale más que la prisa, y que cada uno tiene su propio ritmo para llegar lejos.',
        sceneId: 'celebracion-final',
      },
    ],
  },
  {
    id: 'gato-botas',
    title: 'El gato con botas',
    theme: 'escuela',
    pages: [
      {
        text: 'Un molinero deja a su hijo un gato como herencia. El joven suspira: «¿Qué haré con un gato?». El gato se ajusta unas botas viejas, se pone un sombrero y dice: «Confía en mí. Yo sé cómo ayudar». El joven abre los ojos, sorprendido.',
        sceneId: 'salon-lectura',
      },
      {
        text: 'El gato pide una bolsa y camina hacia el huerto. Recoge frutas maduras y las acomoda en una canasta. Luego las lleva al palacio y dice: «Son un regalo de mi amo, el Marqués». El rey prueba una manzana y sonríe.',
        sceneId: 'patio-escuela',
      },
      {
        text: 'El rey disfruta las frutas y dice: «Invita a tu amo a pasear con nosotros». El gato corre a casa, ayuda al joven a vestirse y le enseña a caminar con la cabeza alta. «Solo di que eres el Marqués y sonríe», le susurra.',
        sceneId: 'huerto-escolar',
      },
      {
        text: 'Mientras el rey y el joven pasean, el gato se adelanta. A los jardineros les pide que digan que los huertos son del Marqués. Todos aceptan porque el gato es amable y divertido, y les cuenta chistes mientras trabajan.',
        sceneId: 'pasillo-amistad',
      },
      {
        text: 'El gato llega a un castillo abandonado y lo limpia con ayuda de los animalitos del bosque. Cuando el rey entra, encuentra salones llenos de flores, una mesa preparada y música suave. El joven no puede creer lo que ven sus ojos.',
        sceneId: 'fiesta-escuela',
      },
      {
        text: 'El joven se hace amigo del rey y de su hija, que ríe con sus historias. El gato, escondido detrás de una cortina, mueve la cola de orgullo y se acomoda las botas. El rey lo saluda con una reverencia muy elegante.',
        sceneId: 'jardin-alegria',
      },
      {
        text: 'El joven agradece al gato su ingenio. Desde entonces viven felices en el castillo, y el gato recibe un plato de leche cada mañana. En la escuela cuentan que la astucia, con bondad, abre muchas puertas.',
        sceneId: 'celebracion-final',
      },
    ],
  },
  {
    id: 'pulgarcito',
    title: 'Pulgarcito',
    theme: 'selva',
    pages: [
      {
        text: 'Pulgarcito es el menor de siete hermanos y cabe en la palma de una mano. Su familia es pobre y un día los niños se adentran en el bosque a buscar frutas para la cena. La mamá les pide que no se alejen, pero el bosque es muy grande.',
        sceneId: 'entrada-selva',
      },
      {
        text: 'Cuando cae la tarde, los hermanos no encuentran el camino de regreso. Pulgarcito saca unas piedritas blancas del bolsillo y las va dejando caer, una por una, como pequeñas migas de luna. Sus hermanos lo siguen sin hacer ruido.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'La luna ilumina las piedritas y los niños vuelven a casa. Su mamá los abraza y les da sopa caliente. Pulgarcito sonríe: «Solo hay que dejar una pista». Esa noche duerme tranquilo, con las piedritas todavía en el bolsillo.',
        sceneId: 'arbol-gigante',
      },
      {
        text: 'Otro día vuelven al bosque, pero esta vez Pulgarcito usa migas de pan. Los pájaros se las comen y los hermanos se pierden otra vez entre los árboles altos. Las sombras crecen y el viento sopla entre las hojas.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'Pulgarcito trepa a un árbol gigante y mira a lo lejos. Ve una lucecita al otro lado del río. Baja con cuidado y guía a sus hermanos siguiendo el sonido del agua, que brilla como una cinta plateada.',
        sceneId: 'cascada-secreta',
      },
      {
        text: 'La luz viene de una casa donde vive un gigante amable que les ofrece pan y leche. Les enseña el camino y les regala una linterna pequeña para la próxima aventura. Los niños le dan las gracias y prometen volver a visitarlo.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'Los hermanos vuelven a casa sanos y salvos. Pulgarcito guarda la linterna junto a su cama y aprende que ser pequeño no impide tener grandes ideas. Y colorín colorado, este cuento se ha terminado.',
        sceneId: 'celebracion-final',
      },
    ],
  },
];

/** Ilustraciones propias por página; sustituyen las escenas genéricas del taller. */
const CLASSIC_SCENES: Record<string, readonly string[]> = {
  caperucita: [
    'clasico-caperucita-1',
    'clasico-caperucita-1',
    'clasico-caperucita-2',
    'clasico-caperucita-2',
    'clasico-caperucita-2',
    'clasico-caperucita-3',
    'clasico-caperucita-3',
  ],
  'pedro-lobo': [
    'clasico-pedro-lobo-1',
    'clasico-pedro-lobo-2',
    'clasico-pedro-lobo-2',
    'clasico-pedro-lobo-3',
    'clasico-pedro-lobo-3',
    'clasico-pedro-lobo-1',
    'clasico-pedro-lobo-1',
  ],
  musicos: [
    'clasico-musicos-1',
    'clasico-musicos-1',
    'clasico-musicos-2',
    'clasico-musicos-2',
    'clasico-musicos-3',
    'clasico-musicos-3',
    'clasico-musicos-3',
  ],
  ricitos: [
    'clasico-ricitos-1',
    'clasico-ricitos-2',
    'clasico-ricitos-2',
    'clasico-ricitos-4',
    'clasico-ricitos-3',
    'clasico-ricitos-3',
    'clasico-ricitos-3',
  ],
  'patito-feo': [
    'clasico-patito-feo-1',
    'clasico-patito-feo-1',
    'clasico-patito-feo-2',
    'clasico-patito-feo-2',
    'clasico-patito-feo-3',
    'clasico-patito-feo-3',
    'clasico-patito-feo-3',
  ],
  liebre: [
    'clasico-liebre-1',
    'clasico-liebre-1',
    'clasico-liebre-2',
    'clasico-liebre-2',
    'clasico-liebre-3',
    'clasico-liebre-3',
    'clasico-liebre-3',
  ],
  'gato-botas': [
    'clasico-gato-botas-1',
    'clasico-gato-botas-2',
    'clasico-gato-botas-2',
    'clasico-gato-botas-2',
    'clasico-gato-botas-3',
    'clasico-gato-botas-3',
    'clasico-gato-botas-3',
  ],
  pulgarcito: [
    'clasico-pulgarcito-1',
    'clasico-pulgarcito-2',
    'clasico-pulgarcito-1',
    'clasico-pulgarcito-2',
    'clasico-pulgarcito-2',
    'clasico-pulgarcito-3',
    'clasico-pulgarcito-3',
  ],
};

export const CLASSIC_BOOKS: readonly ClassicBook[] = RAW_CLASSIC_BOOKS.map((book) => {
  const scenes = CLASSIC_SCENES[book.id];
  if (!scenes) return book;
  return {
    ...book,
    pages: book.pages.map((page, index) => ({
      ...page,
      sceneId: scenes[index] ?? page.sceneId,
    })),
  };
});

const BOOK_BY_ID = new Map(CLASSIC_BOOKS.map((book) => [book.id, book]));

export function getClassicBook(id: string): ClassicBook | undefined {
  return BOOK_BY_ID.get(id);
}

export type ClassicShelfId = 'salon-primero' | 'salon1' | 'salon2' | 'salon3';

/** Cuatro cuentos compartidos y uno exclusivo por salón. */
export const CLASSIC_SHELF_BOOKS: Record<ClassicShelfId, readonly string[]> = {
  'salon-primero': ['caperucita', 'pedro-lobo', 'musicos', 'ricitos', 'patito-feo'],
  salon1: ['caperucita', 'pedro-lobo', 'musicos', 'ricitos', 'liebre'],
  salon2: ['caperucita', 'pedro-lobo', 'musicos', 'ricitos', 'gato-botas'],
  salon3: ['caperucita', 'pedro-lobo', 'musicos', 'ricitos', 'pulgarcito'],
};

export function classicBooksForShelf(shelfId: string): ClassicBook[] {
  const ids =
    CLASSIC_SHELF_BOOKS[shelfId as ClassicShelfId] ?? CLASSIC_SHELF_BOOKS['salon-primero'];
  return ids
    .map((id) => BOOK_BY_ID.get(id))
    .filter((book): book is ClassicBook => Boolean(book));
}
