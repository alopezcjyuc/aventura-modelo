import type { StoryLength, StoryLesson, StoryTheme } from './themes';

export const STORY_THEME_LABELS: Record<StoryTheme, string> = {
  animales: 'Animales',
  espacio: 'Espacio',
  mar: 'Mar',
  selva: 'Selva',
  escuela: 'Escuela',
  emociones: 'Emociones',
};

export const STORY_LESSON_LABELS: Record<StoryLesson, string> = {
  letras: 'Letras',
  numeros: 'Números',
  colores: 'Colores',
  ingles: 'Inglés',
  ninguna: 'Ninguna',
};

export const STORY_LENGTH_LABELS: Record<StoryLength, string> = {
  corta: 'Corta',
  larga: 'Larga',
};

/** Frases que sustituyen a {{learning}} según la lección elegida. */
export const STORY_LEARNING_PHRASES: Record<StoryLesson, string> = {
  letras: 'la letra A',
  numeros: 'los números del uno al cinco',
  colores: 'los colores del arcoíris',
  ingles: 'las palabras «hello» y «bye»',
  ninguna: 'que imaginar es divertido',
};

export interface StoryTemplatePage {
  text: string;
  sceneId: string;
}

export interface StoryTemplate {
  id: string;
  theme: StoryTheme;
  title: string;
  /** Siete páginas; la versión corta elige cinco con `shortPages`. */
  pages: StoryTemplatePage[];
  shortPages: number[];
}

export const STORY_TEMPLATES: readonly StoryTemplate[] = [
  {
    id: 'animales-mariposa',
    theme: 'animales',
    title: 'La mariposa de alas blancas',
    pages: [
      {
        text: '{{protagonist}} juega en el jardín cuando una mariposa de alas blancas se posa en su mano. Mueve las antenas despacio y abre las alas como dos hojas de papel. «¡Hola, mariposa!», le dice {{protagonist}} con voz suave para no asustarla.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'La mariposa quiere pintar sus alas con los colores del jardín. {{protagonist}} la sigue por el sendero de los árboles, donde las flores se mecen con el viento. Hay margaritas amarillas, campanillas azules y hojas que brillan con el sol de la mañana.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'En la colina, tres conejos miran con curiosidad. Uno se pone de puntitas y dice: «Las flores del jardín tienen todos los colores del mundo». Los otros dos asienten y mueven las orejas, mientras la mariposa gira en el aire como una bailarina.',
        sceneId: 'colina-conejos',
      },
      {
        text: '{{protagonist}} corre al claro de las mariposas. Allí el aire brilla con pequeñas luces y las flores bailan con el viento. Muchas mariposas vuelan en círculos, y la de alas blancas se une a ellas como si las conociera de siempre.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'Junto a la fuente, {{companion}} llena un vaso con agua fresca. La mariposa se acerca, bebe despacio y agita las alas contenta. {{protagonist}} y {{companion}} se miran y sonríen, porque ayudar a un amigo siempre da alegría.',
        sceneId: 'fuente-patitos',
      },
      {
        text: 'Hoy {{protagonist}} aprende {{learning}} mientras descansa junto a la fuente. La mariposa bebe otra vez y sus alas empiezan a brillar con los colores del jardín. Primero rosa, luego azul, después amarillo, como un arcoíris pequeñito que aletea.',
        sceneId: 'atardecer-animales',
      },
      {
        text: 'Con todos los colores del jardín, la mariposa abre las alas y vuela feliz hacia el cielo. {{protagonist}} la despide con la mano y le promete volver mañana. ¡Qué día tan bonito para jugar, aprender y hacer nuevos amigos!',
        sceneId: 'jardin-alegria',
      },
    ],
    shortPages: [0, 1, 4, 5, 6],
  },
  {
    id: 'animales-patito',
    theme: 'animales',
    title: 'El cuac perdido',
    pages: [
      {
        text: '{{protagonist}} escucha un patito triste junto a la fuente. El patito abre la boca, pero no sale su cuac. Solo un suspiro pequeñito. «No te preocupes», le dice {{protagonist}}, «vamos a buscar tu voz juntos, paso a paso».',
        sceneId: 'fuente-patitos',
      },
      {
        text: '{{protagonist}} y {{companion}} buscan el sonido por la colina. Los conejos mueven las orejas y dicen: «¡No fue aquí!». Revisan entre las flores, debajo de las piedras y detrás de un arbusto, pero el cuac no aparece por ningún lado.',
        sceneId: 'colina-conejos',
      },
      {
        text: 'En el sendero, las hojas susurran con el viento. {{protagonist}} se detiene y escucha con atención: un «cuac» pequeñito se esconde entre las piedras. «¡Shhh!», dice {{companion}}, «creo que la voz está jugando a las escondidillas».',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'El sol baja y el patito se pone triste. {{protagonist}} se sienta a su lado y le dice: «Tu cuac está dentro de ti, solo necesita confianza». El patito mira el cielo anaranjado y respira hondo, como si guardara un tesoro en el pecho.',
        sceneId: 'atardecer-animales',
      },
      {
        text: 'Junto a las flores, {{protagonist}} canta una canción suave. El patito escucha, mueve la cola y lo intenta otra vez. Abre la boca despacio, y esta vez sale un sonido pequeñito, tan suave como una pluma que cae sobre el agua.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'Hoy {{protagonist}} practica {{learning}} mientras espera. {{companion}} cuenta en voz alta y el patito sigue el ritmo con la cabeza. De pronto, el patito abre la boca: ¡cuac, cuac! Todos se quedan quietos y luego aplauden muy felices.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'Todos celebran en el jardín. El patito canta fuerte y {{protagonist}} aplaude junto a sus amigos. La fuente brilla, las flores se mecen y el jardín entero parece sonreír. ¡El cuac volvió, y con él, la alegría de todos!',
        sceneId: 'jardin-alegria',
      },
    ],
    shortPages: [0, 1, 4, 5, 6],
  },
  {
    id: 'espacio-nave',
    theme: 'espacio',
    title: 'La nave de las estrellas',
    pages: [
      {
        text: '{{protagonist}} sube a una nave redonda de color plateado. Con {{companion}} abrocha los cinturones y revisa los botones: uno rojo, uno azul y uno amarillo. Cuentan juntos: tres, dos, uno… ¡despegue! La nave sube entre nubes suaves.',
        sceneId: 'nave-despegue',
      },
      {
        text: 'La nave llega a la luna, que brilla como una lámpara gigante. {{protagonist}} saluda a las estrellas, que titilan como luciérnagas en el cielo. Algunas parecen dibujar animales: un pez, un oso y una mariposa de luz.',
        sceneId: 'luna-estrellas',
      },
      {
        text: 'En el planeta de colores, las piedras flotan y los ríos cantan. {{protagonist}} salta de alegría entre las nubes rosas y recoge una piedra que brilla como un caramelo. {{companion}} ríe y señala una montaña que cambia de color al tocarla.',
        sceneId: 'planeta-colores',
      },
      {
        text: 'Una estación espacial tiene ventanas enormes. Dentro, {{companion}} prepara chocolate caliente para todos los viajeros. El vapor dibuja espirales en el aire y los astronautas cuentan historias de cometas que pasan una vez cada cien años.',
        sceneId: 'estacion-espacial',
      },
      {
        text: 'Después de tanto viaje, {{protagonist}} descansa en un rincón de calma y mira las estrellas por la ventana. Respira despacio, siente el silencio del espacio y piensa en su casa. Las estrellas parecen decirle: «Todo va bien».',
        sceneId: 'rincon-calma',
      },
      {
        text: 'De vuelta a la Tierra, {{protagonist}} aprende {{learning}} con las estrellas que brillan sobre la nave. Cada estrella es un punto de luz, y juntas forman caminos y dibujos en el cielo oscuro. Aprender también es como viajar.',
        sceneId: 'regreso-tierra',
      },
      {
        text: 'La nave aterriza entre aplausos. {{protagonist}} y {{companion}} cuentan su aventura a todos sus amigos: la luna, el planeta de colores y el chocolate caliente. Todos escuchan con la boca abierta y piden que los lleven la próxima vez.',
        sceneId: 'celebracion-final',
      },
    ],
    shortPages: [0, 1, 3, 5, 6],
  },
  {
    id: 'espacio-cometa',
    theme: 'espacio',
    title: 'El cometa que buscaba su camino',
    pages: [
      {
        text: '{{protagonist}} mira por la ventana y ve un cometa pequeño que no encuentra su camino entre las estrellas. Va de un lado a otro, dejando una cola dorada. «Parece perdido», dice {{protagonist}}, y decide ayudarlo con una sonrisa.',
        sceneId: 'estacion-espacial',
      },
      {
        text: '{{protagonist}} y {{companion}} viajan a la luna. Las estrellas les dicen que el cometa busca el planeta de colores, donde las montañas son rosas y los ríos cantan. En el camino, el cometa se esconde detrás de una nube de polvo brillante.',
        sceneId: 'luna-estrellas',
      },
      {
        text: 'La nave vuela rápido entre nubes y estrellas. {{protagonist}} sostiene un mapa brillante y marca el rumbo con el dedo. {{companion}} mira por la ventana y cuenta los planetas: uno, dos, tres… ¡el de colores está cada vez más cerca!',
        sceneId: 'nave-despegue',
      },
      {
        text: 'En el planeta de colores, el cometa gira feliz entre montañas rosas y ríos azules que cantan bajito. Las flores se abren a su paso y las piedras flotan como burbujas. El cometa da tres vueltas y deja un rastro de chispas doradas.',
        sceneId: 'planeta-colores',
      },
      {
        text: 'De regreso, el cometa deja una luz dorada sobre la Tierra. {{protagonist}} sonríe y lo despide con la mano. El cielo se llena de destellos, y por un momento todo parece un dibujo hecho con purpurina y luz de luna.',
        sceneId: 'regreso-tierra',
      },
      {
        text: 'Antes de dormir, {{protagonist}} repasa {{learning}} con {{companion}} bajo la luz de las estrellas. Cuentan despacio, señalando cada punto de luz. El cometa, desde lejos, parece guiñarles un ojo antes de seguir su camino.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'En la escuela, todos miran el cielo. El cometa pasa una vez más y {{protagonist}} lo despide con la mano. Los niños aplauden y piden un deseo. El cometa brilla, da una vuelta y se pierde entre las estrellas, dejando una sonrisa en todos.',
        sceneId: 'celebracion-final',
      },
    ],
    shortPages: [0, 1, 3, 5, 6],
  },
  {
    id: 'mar-concha',
    theme: 'mar',
    title: 'La concha que guardaba el mar',
    pages: [
      {
        text: '{{protagonist}} camina por la playa y encuentra una concha rosada. Cuando la acerca a su oído, escucha el sonido del mar: shhh, shhh, como una canción suave. La guarda en su bolsillo y siente que lleva un pedacito de océano consigo.',
        sceneId: 'playa-conchas',
      },
      {
        text: 'Dentro de la concha hay un mapa dibujado con algas. {{protagonist}} y {{companion}} nadan hasta el arrecife de colores, donde los peces pasan como flechas de luz. Hay corales rosas, verdes y amarillos, y estrellas de mar que saludan con sus brazos.',
        sceneId: 'arrecife-colorido',
      },
      {
        text: 'En la cueva de burbujas, un pulpo amable les presta una linterna de coral. «Úsenla para ver el fondo del mar», dice, moviendo sus brazos con elegancia. Las burbujas suben en fila y la linterna pinta el agua de colores brillantes.',
        sceneId: 'cueva-burbujas',
      },
      {
        text: 'Desde un barco, los peces les muestran el camino dorado que regresa a la playa con las olas. {{protagonist}} y {{companion}} siguen la luz sobre el agua, mientras las gaviotas vuelan en círculos y el viento empuja las velas.',
        sceneId: 'barco-amigos',
      },
      {
        text: 'El sol se despide sobre las olas y pinta el cielo de naranja y rosa. {{protagonist}} guarda la concha en su bolsillo, cerca del corazón, y promete volver al mar. Las olas llegan a la orilla y se llevan sus huellas, pero no su recuerdo.',
        sceneId: 'atardecer-mar',
      },
      {
        text: 'Al volver a la orilla, {{protagonist}} se sienta en un rincón de calma y aprende {{learning}} con el sonido del agua. Cada ola repite el ritmo como un tambor suave. {{companion}} dibuja en la arena y el mar borra el dibujo con cariño.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'En el jardín de la escuela, {{protagonist}} y {{companion}} cuentan su aventura marina a todos sus amigos. Hablan del pulpo, de los peces de colores y de la concha que guarda el sonido del mar. ¡Todos quieren escucharla!',
        sceneId: 'jardin-alegria',
      },
    ],
    shortPages: [0, 1, 3, 5, 6],
  },
  {
    id: 'mar-pez',
    theme: 'mar',
    title: 'El pez que quería volar',
    pages: [
      {
        text: '{{protagonist}} y {{companion}} navegan cuando un pez salta y dice: «Quiero volar como las gaviotas». El pez es pequeño y plateado, y sus aletas parecen abanicos. «Volar es difícil para un pez», dice {{companion}}, «pero podemos ayudarte a saltar más alto».',
        sceneId: 'barco-amigos',
      },
      {
        text: 'En el arrecife, los peces enseñan al pez pequeñito a saltar más alto y a estirar sus aletas. Uno cuenta hasta tres, otro aplaude con las aletas y una tortuga observa desde una roca. El pez salta una y otra vez, cada vez un poquito más.',
        sceneId: 'arrecife-colorido',
      },
      {
        text: 'Con la luz del atardecer, el pez salta y el agua brilla como mil estrellas sobre el mar tranquilo. Su cuerpo plateado se llena de naranja y rosa, y por un instante parece volar de verdad. {{protagonist}} aplaude desde el barco.',
        sceneId: 'atardecer-mar',
      },
      {
        text: 'Una tortuga les dice que hay magia en las burbujas de la cueva y los invita a entrar con ella. Dentro, las burbujas suben en espiral y brillan como pequeñas lunas. El pez nada entre ellas y siente que flota sin esfuerzo.',
        sceneId: 'cueva-burbujas',
      },
      {
        text: 'En la playa, {{protagonist}} encuentra una pluma y la regala al pez para que sople y siga saltando. El pez la sopla con fuerza, y la pluma vuela alto. «¡Mira, como yo!», dice el pez, y todos ríen con las olas.',
        sceneId: 'playa-conchas',
      },
      {
        text: 'Todos celebran en la orilla. {{protagonist}} aprende {{learning}} y el pez aplaude con sus aletas. La tortuga bate palmas despacio y las gaviotas dibujan círculos en el cielo. El mar se llena de risas y de pequeñas olas juguetonas.',
        sceneId: 'celebracion-final',
      },
      {
        text: 'El pez vuela bajito sobre el agua, saltando de ola en ola. {{protagonist}} y {{companion}} lo despiden con una sonrisa muy grande. Quizá no vuele como una gaviota, pero encontró su propia manera de tocar el cielo.',
        sceneId: 'jardin-alegria',
      },
    ],
    shortPages: [0, 1, 4, 5, 6],
  },
  {
    id: 'selva-arbol',
    theme: 'selva',
    title: 'El árbol de los susurros',
    pages: [
      {
        text: '{{protagonist}} entra a la selva y escucha un susurro entre las hojas grandes que se mueven con el viento. «¿Quién habla?», pregunta. El susurro responde con suavidad: «Sígueme, hay un secreto esperando». Las hojas brillan con gotas de rocío.',
        sceneId: 'entrada-selva',
      },
      {
        text: '{{protagonist}} y {{companion}} cruzan el río por un puente de madera. El agua canta bajito bajo sus pies y los peces saltan para saludar. Del otro lado, los árboles son tan altos que casi tapan el cielo, y las lianas cuelgan como cortinas verdes.',
        sceneId: 'rio-lianas',
      },
      {
        text: 'El árbol gigante tiene raíces como brazos y una voz profunda y amable. Dice: «Busquen la cascada escondida y escuchen su secreto». {{protagonist}} y {{companion}} se miran con ojos brillantes y prometen volver para contarle lo que encuentren.',
        sceneId: 'arbol-gigante',
      },
      {
        text: 'En el claro, las mariposas azules les marcan el camino con sus alas brillantes. Vuelan en zigzag, se detienen y vuelven a avanzar, como si jugaran a guiar. El sendero se llena de flores y de pequeños destellos de luz.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'La cascada brilla con un arcoíris pequeño. {{protagonist}} llena una hoja de agua fresca y bebe despacio. El agua sabe a lluvia y a flores, y al caer hace un sonido que parece una canción. {{companion}} moja sus manos y se ríe.',
        sceneId: 'cascada-secreta',
      },
      {
        text: '{{protagonist}} descansa junto al agua y aprende {{learning}} con los sonidos suaves de la selva. Los pájaros cantan, las hojas susurran y el agua corre. Cada sonido es una palabra, y juntos forman el secreto de la cascada.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'Al volver, {{protagonist}} y {{companion}} cuentan a todos el secreto del árbol y de la cascada escondida. Dicen que la selva habla a quien escucha con atención. Y desde ese día, el jardín de la escuela también parece susurrar historias.',
        sceneId: 'jardin-alegria',
      },
    ],
    shortPages: [0, 1, 2, 5, 6],
  },
  {
    id: 'selva-fiesta',
    theme: 'selva',
    title: 'La fiesta de la selva',
    pages: [
      {
        text: '{{protagonist}} llega al claro y ve guirnaldas de flores. Los animales preparan una fiesta entre los árboles: los monos cuelgan hojas, los loros ensayan una canción y las mariposas decoran el aire. «¡Llegaste justo a tiempo!», dice un mono.',
        sceneId: 'claro-mariposas',
      },
      {
        text: '{{companion}} y {{protagonist}} ayudan a decorar la entrada de la selva con hojas de colores y semillas. Hacen collares, banderines y pequeños faroles de frutas. Cada adorno brilla distinto, y la entrada parece una puerta mágica.',
        sceneId: 'entrada-selva',
      },
      {
        text: 'El árbol gigante presta sus frutos para la mesa. Un mono los acomoda con cuidado, uno por uno, formando una torre de colores. Hay frutas dulces, ácidas y jugosas, y todos eligen su favorita antes de que empiece la música.',
        sceneId: 'arbol-gigante',
      },
      {
        text: 'En el río, los loros cantan una canción y los peces bailan en el agua al ritmo de las olas. El puente de madera se llena de animales que mueven los pies. {{protagonist}} y {{companion}} bailan juntos, riendo sin parar.',
        sceneId: 'rio-lianas',
      },
      {
        text: 'La cascada enciende el arcoíris y todos aplauden. {{protagonist}} ríe junto a sus amigos mientras las gotas de agua brillan como estrellas. La música suena más fuerte y hasta el árbol gigante mueve sus ramas al compás.',
        sceneId: 'cascada-secreta',
      },
      {
        text: 'En medio de la fiesta, {{protagonist}} aprende {{learning}} y lo comparte con todos sus amigos de la selva. Los animales escuchan con atención y repiten en voz alta. Aprender juntos, entre risas y música, es la mejor parte de la fiesta.',
        sceneId: 'jardin-alegria',
      },
      {
        text: 'Cuando la fiesta termina, {{protagonist}} y {{companion}} descansan felices bajo las estrellas de la selva. Los faroles de frutas se apagan despacio y los animales se despiden con la mano. Mañana habrá otra aventura, pero esta noche solo hay calma.',
        sceneId: 'rincon-calma',
      },
    ],
    shortPages: [0, 1, 3, 5, 6],
  },
  {
    id: 'escuela-llave',
    theme: 'escuela',
    title: 'La llave del rincón de lectura',
    pages: [
      {
        text: '{{protagonist}} encuentra una llave dorada entre los libros del rincón de lectura de su salón. Brilla como si guardara un secreto. La levanta con cuidado y nota que tiene una forma rara, con tres dientes y una estrella grabada en el centro.',
        sceneId: 'salon-lectura',
      },
      {
        text: 'La llave abre una puerta del pasillo. {{companion}} y {{protagonist}} espían despacio y con mucha curiosidad. Del otro lado se escucha un murmullo de hojas y una luz cálida. «¿Entramos?», pregunta {{companion}}, y {{protagonist}} asiente.',
        sceneId: 'pasillo-amistad',
      },
      {
        text: 'Detrás de la puerta hay un patio lleno de estrellas de papel que giran con el viento de la tarde. Cada estrella tiene un dibujo: un sol, una luna, un barco. {{protagonist}} atrapa una y descubre que huele a tinta y a cuaderno nuevo.',
        sceneId: 'patio-escuela',
      },
      {
        text: 'En el huerto, un girasol dice: «La llave abre el cofre de los cuentos, pero solo con ayuda de un amigo». {{protagonist}} y {{companion}} se toman de la mano y siguen el camino de estrellas de papel hasta el salón de fiestas.',
        sceneId: 'huerto-escolar',
      },
      {
        text: 'Todos celebran la fiesta de la escuela y el cofre se abre con un ¡tin! Lleno de libros de colores. Las páginas brillan y las letras parecen bailar. Los niños se acercan despacio, con los ojos muy abiertos y una sonrisa enorme.',
        sceneId: 'fiesta-escuela',
      },
      {
        text: 'Del cofre sale un libro brillante. {{protagonist}} lo abre y aprende {{learning}} con mucha alegría. Las letras se ordenan solas y forman palabras bonitas. {{companion}} lee por encima de su hombro y aplaude cada vez que aciertan.',
        sceneId: 'jardin-alegria',
      },
      {
        text: '{{protagonist}} y {{companion}} leen juntos en el rincón de calma. La llave ya tiene un lugar especial, colgada junto a la ventana. Cada vez que la miran, recuerdan que los cuentos siempre encuentran la manera de abrir puertas.',
        sceneId: 'rincon-calma',
      },
    ],
    shortPages: [0, 1, 2, 5, 6],
  },
  {
    id: 'escuela-huerto',
    theme: 'escuela',
    title: 'El huerto mágico',
    pages: [
      {
        text: '{{protagonist}} riega el huerto de la escuela y descubre que una semilla brilla como una estrella pequeñita. Está escondida entre la tierra húmeda, y cuando le cae una gota de agua, brilla aún más. «¡Mira esto!», llama a {{companion}}.',
        sceneId: 'huerto-escolar',
      },
      {
        text: '{{companion}} trae una maceta y {{protagonist}} planta la semilla con mucho cuidado. Le pone tierra, la cubre despacio y la riega con un chorrito de agua. «¿Qué crees que salga?», pregunta {{companion}}. «Algo mágico», responde {{protagonist}}.',
        sceneId: 'patio-escuela',
      },
      {
        text: 'En el rincón de lectura, {{protagonist}} y {{companion}} buscan un libro sobre plantas mágicas y jardines. Encuentran uno con dibujos de flores que cantan y árboles que dan frutos de colores. Lo hojean juntos, página por página.',
        sceneId: 'salon-lectura',
      },
      {
        text: 'Las hojas crecen y trepan por el pasillo. Todos miran con la boca abierta y las manos en las mejillas. La planta tiene hojas grandes como abanicos y pequeñas flores que se abren al pasar. La escuela entera huele a jardín.',
        sceneId: 'pasillo-amistad',
      },
      {
        text: 'La planta da flores de papel picado justo para la fiesta de la escuela. ¡Son de todos los colores! Los niños las cuelgan en las paredes y el patio se llena de alegría. Cada flor brilla un poquito, como si guardara luz de sol.',
        sceneId: 'fiesta-escuela',
      },
      {
        text: 'Al final del día, {{protagonist}} aprende {{learning}} mientras riega las flores nuevas del huerto. {{companion}} cuenta las flores en voz alta y anota los colores en un cuaderno. La semilla mágica ya es una planta grande y orgullosa.',
        sceneId: 'jardin-alegria',
      },
      {
        text: '{{protagonist}} y {{companion}} comparten flores con toda la escuela. ¡El huerto está lleno de magia! Cada niño se lleva una flor a casa y promete cuidarla. Y en el patio, la planta sigue creciendo, esperando la próxima aventura.',
        sceneId: 'celebracion-final',
      },
    ],
    shortPages: [0, 1, 3, 5, 6],
  },
  {
    id: 'emociones-nube',
    theme: 'emociones',
    title: 'La nube de las lágrimas suaves',
    pages: [
      {
        text: 'Una nube pequeña llora sobre el jardín. {{protagonist}} la mira y siente un nudo en el pecho. Las gotas de la nube caen despacio, como perlas transparentes. «¿Por qué lloras?», pregunta {{protagonist}} con voz suave y se acerca un poquito.',
        sceneId: 'nube-tristeza',
      },
      {
        text: '{{protagonist}} va al rincón de calma y respira profundo, como una tortuga tranquila bajo el sol. Inhala contando hasta cuatro, y exhala contando hasta cuatro. Poco a poco, el nudo del pecho se hace más pequeño y ligero.',
        sceneId: 'rincon-calma',
      },
      {
        text: '{{companion}} le da un abrazo y le dice: «Está bien sentirse triste a veces; yo te acompaño». {{protagonist}} siente el calor del abrazo y respira otra vez. La nube, al verlos, deja de llorar por un momento y los mira con curiosidad.',
        sceneId: 'abrazo-amigos',
      },
      {
        text: 'Juntos riegan las flores. Poco a poco, el nudo se hace pequeño y suave como una almohada. La nube también ayuda, dejando caer gotitas justas sobre las plantas. Las flores levantan la cabeza y brillan con el agua fresca.',
        sceneId: 'jardin-alegria',
      },
      {
        text: 'La nube deja de llorar y se queda a dormir sobre la colina de los conejos, tranquila y ligera. Los conejos le cantan una canción de buenas noches. La nube se vuelve blanca y esponjosa, como un algodón en el cielo.',
        sceneId: 'colina-conejos',
      },
      {
        text: 'En la celebración, {{protagonist}} aprende {{learning}} y comparte su calma con los demás. Les enseña a respirar despacio y a abrazar cuando alguien lo necesita. Todos lo intentan y el jardín se llena de suspiros tranquilos.',
        sceneId: 'celebracion-final',
      },
      {
        text: 'Antes de irse, {{protagonist}} y {{companion}} leen un cuento sobre nubes y abrazos en el salón. Las páginas hablan de días grises y de amigos que acompañan. Al cerrar el libro, {{protagonist}} sonríe: las lágrimas también pueden ser suaves.',
        sceneId: 'salon-lectura',
      },
    ],
    shortPages: [0, 1, 2, 5, 6],
  },
  {
    id: 'emociones-monstruo',
    theme: 'emociones',
    title: 'El monstruo de las cosquillas',
    pages: [
      {
        text: '{{protagonist}} siente miedo antes de la fiesta. Un monstruo pequeño asoma detrás del cojín del rincón de calma. Tiene los ojos grandes y las orejas peludas, pero no parece enojado: parece tan asustado como {{protagonist}}.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'El monstruo también tiembla. {{protagonist}} le ofrece su mano y respiran juntos, lento y profundo. «Uno, dos, tres…», cuentan en voz baja. El monstruo suelta el aire y sus hombros bajan un poquito. Los dos se miran y sonríen.',
        sceneId: 'nube-tristeza',
      },
      {
        text: '{{companion}} propone hacer cosquillas para espantar el miedo. ¡Funciona! El monstruo ríe sin parar y sus orejas se mueven de un lado a otro. {{protagonist}} también ríe, y el miedo se hace cada vez más pequeño, como una burbuja que se desinfla.',
        sceneId: 'abrazo-amigos',
      },
      {
        text: 'Las risas llenan el jardín y el monstruo se vuelve pequeño y amistoso, con mejillas de color rosa. Ahora cabe en la palma de una mano y saluda a las flores. {{protagonist}} lo lleva en su hombro como un amigo peludo.',
        sceneId: 'jardin-alegria',
      },
      {
        text: 'En la celebración, el monstruo baila con todos y ya nadie tiene miedo de la fiesta. Mueve los pies, da vueltas y hace reír a los demás. {{protagonist}} lo mira y siente que su pecho está lleno de valentía y alegría.',
        sceneId: 'celebracion-final',
      },
      {
        text: 'En el patio de la escuela, {{protagonist}} aprende {{learning}} y se siente cada vez más valiente. El monstruo repite las palabras con él, y {{companion}} aplaude. Aprender con amigos hace que todo sea más fácil y divertido.',
        sceneId: 'patio-escuela',
      },
      {
        text: '{{protagonist}} y {{companion}} guardan el cuento del monstruo en el rincón de lectura de su salón. En la portada, el monstruo sonríe con sus mejillas rosas. Cada vez que alguien siente miedo, abren el libro y recuerdan que las cosquillas ayudan.',
        sceneId: 'salon-lectura',
      },
    ],
    shortPages: [0, 1, 2, 5, 6],
  },
];

const TEMPLATE_BY_ID = new Map(STORY_TEMPLATES.map((template) => [template.id, template]));

export function getStoryTemplate(id: string): StoryTemplate | undefined {
  return TEMPLATE_BY_ID.get(id);
}

export function templatesForTheme(theme: StoryTheme): StoryTemplate[] {
  return STORY_TEMPLATES.filter((template) => template.theme === theme);
}

export function pagesForLength(
  template: StoryTemplate,
  length: StoryLength,
): StoryTemplatePage[] {
  if (length === 'larga') return [...template.pages];
  return template.shortPages.map((index) => template.pages[index]).filter(Boolean);
}

export interface StoryTextContext {
  protagonist: string;
  companion: string | null;
  lesson: StoryLesson;
}

export const COMPANION_PLACEHOLDER_FALLBACK = 'alguien especial';

export function resolveStoryText(text: string, context: StoryTextContext): string {
  return text
    .replaceAll('{{protagonist}}', context.protagonist.trim() || 'la niña')
    .replaceAll(
      '{{companion}}',
      context.companion?.trim() || COMPANION_PLACEHOLDER_FALLBACK,
    )
    .replaceAll('{{learning}}', STORY_LEARNING_PHRASES[context.lesson]);
}
