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
        text: '{{protagonist}} juega en el jardín cuando una mariposa de alas blancas se posa en su mano y mueve las antenas.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'La mariposa quiere pintar sus alas. {{protagonist}} la sigue por el sendero de árboles y flores de muchos colores.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'En la colina, tres conejos miran curiosos. Uno dice: «Las flores del jardín tienen todos los colores del mundo».',
        sceneId: 'colina-conejos',
      },
      {
        text: '{{protagonist}} corre al claro de las mariposas. Allí el aire brilla y las flores bailan con el viento.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'Junto a la fuente, {{companion}} llena un vaso con agua fresca para la mariposa. Ella bebe y agita las alas.',
        sceneId: 'fuente-patitos',
      },
      {
        text: 'Hoy {{protagonist}} aprende {{learning}}. La mariposa bebe otra vez y sus alas empiezan a brillar.',
        sceneId: 'atardecer-animales',
      },
      {
        text: 'Con todos los colores del jardín, la mariposa abre las alas y vuela feliz. ¡Qué día tan bonito!',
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
        text: '{{protagonist}} escucha un patito triste junto a la fuente. El patito abre la boca, pero no sale su cuac.',
        sceneId: 'fuente-patitos',
      },
      {
        text: '{{protagonist}} y {{companion}} buscan el sonido por la colina. Los conejos mueven las orejas y dicen: «¡No fue aquí!».',
        sceneId: 'colina-conejos',
      },
      {
        text: 'En el sendero, las hojas susurran. {{protagonist}} escucha un «cuac» pequeñito escondido entre las piedras.',
        sceneId: 'sendero-arboles',
      },
      {
        text: 'El sol baja y el patito se pone triste. {{protagonist}} le dice: «Tu cuac está dentro de ti, solo necesita confianza».',
        sceneId: 'atardecer-animales',
      },
      {
        text: 'Junto a las flores, {{protagonist}} canta una canción suave. El patito respira hondo y lo intenta otra vez.',
        sceneId: 'jardin-flores',
      },
      {
        text: 'Hoy {{protagonist}} practica {{learning}} mientras espera. De pronto, el patito abre la boca: ¡cuac, cuac!',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'Todos celebran en el jardín. El patito canta fuerte y {{protagonist}} aplaude muy feliz junto a sus amigos.',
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
        text: '{{protagonist}} sube a una nave redonda. Con {{companion}} abrocha los cinturones y cuenta: tres, dos, uno… ¡despegue!',
        sceneId: 'nave-despegue',
      },
      {
        text: 'La nave llega a la luna. {{protagonist}} saluda a las estrellas, que titilan como luciérnagas en el cielo.',
        sceneId: 'luna-estrellas',
      },
      {
        text: 'En el planeta de colores, las piedras flotan y los ríos cantan. {{protagonist}} salta de alegría entre las nubes rosas.',
        sceneId: 'planeta-colores',
      },
      {
        text: 'Una estación espacial tiene ventanas enormes. Dentro, {{companion}} prepara chocolate caliente para todos los viajeros.',
        sceneId: 'estacion-espacial',
      },
      {
        text: 'Después de tanto viaje, {{protagonist}} descansa en un rincón de calma y mira las estrellas por la ventana.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'De vuelta a la Tierra, {{protagonist}} aprende {{learning}} con las estrellas que brillan sobre la nave.',
        sceneId: 'regreso-tierra',
      },
      {
        text: 'La nave aterriza entre aplausos. {{protagonist}} y {{companion}} cuentan su aventura a todos sus amigos.',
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
        text: '{{protagonist}} mira por la ventana y ve un cometa pequeño que no encuentra su camino entre las estrellas.',
        sceneId: 'estacion-espacial',
      },
      {
        text: '{{protagonist}} y {{companion}} viajan a la luna. Las estrellas les dicen que el cometa busca el planeta de colores.',
        sceneId: 'luna-estrellas',
      },
      {
        text: 'La nave vuela rápido entre nubes y estrellas. {{protagonist}} sostiene un mapa brillante y marca el rumbo.',
        sceneId: 'nave-despegue',
      },
      {
        text: 'En el planeta de colores, el cometa gira feliz entre montañas rosas y ríos azules que cantan bajito.',
        sceneId: 'planeta-colores',
      },
      {
        text: 'De regreso, el cometa deja una luz dorada sobre la Tierra. {{protagonist}} sonríe y lo despide con la mano.',
        sceneId: 'regreso-tierra',
      },
      {
        text: 'Antes de dormir, {{protagonist}} repasa {{learning}} con {{companion}} bajo la luz de las estrellas.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'En la escuela, todos miran el cielo. El cometa pasa una vez más y {{protagonist}} lo despide con la mano.',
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
        text: '{{protagonist}} camina por la playa y encuentra una concha rosada que suena al mar cuando la acerca a su oído.',
        sceneId: 'playa-conchas',
      },
      {
        text: 'Dentro de la concha hay un mapa. {{protagonist}} y {{companion}} nadan hasta el arrecife de colores.',
        sceneId: 'arrecife-colorido',
      },
      {
        text: 'En la cueva de burbujas, un pulpo amable les presta una linterna de coral para ver el fondo del mar.',
        sceneId: 'cueva-burbujas',
      },
      {
        text: 'Desde un barco, los peces les muestran el camino dorado que regresa a la playa con las olas.',
        sceneId: 'barco-amigos',
      },
      {
        text: 'El sol se despide sobre las olas. {{protagonist}} guarda la concha en su bolsillo, cerca del corazón.',
        sceneId: 'atardecer-mar',
      },
      {
        text: 'Al volver a la orilla, {{protagonist}} se sienta en un rincón de calma y aprende {{learning}} con el sonido del agua.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'En el jardín de la escuela, {{protagonist}} y {{companion}} cuentan su aventura marina a todos sus amigos.',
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
        text: '{{protagonist}} y {{companion}} navegan cuando un pez salta y dice: «Quiero volar como las gaviotas».',
        sceneId: 'barco-amigos',
      },
      {
        text: 'En el arrecife, los peces enseñan al pez pequeñito a saltar más alto y a estirar sus aletas.',
        sceneId: 'arrecife-colorido',
      },
      {
        text: 'Con la luz del atardecer, el pez salta y el agua brilla como mil estrellas sobre el mar tranquilo.',
        sceneId: 'atardecer-mar',
      },
      {
        text: 'Una tortuga les dice que hay magia en las burbujas de la cueva y los invita a entrar con ella.',
        sceneId: 'cueva-burbujas',
      },
      {
        text: 'En la playa, {{protagonist}} encuentra una pluma y la regala al pez para que sople y siga saltando.',
        sceneId: 'playa-conchas',
      },
      {
        text: 'Todos celebran en la orilla. {{protagonist}} aprende {{learning}} y el pez aplaude con sus aletas.',
        sceneId: 'celebracion-final',
      },
      {
        text: 'El pez vuela bajito sobre el agua. {{protagonist}} y {{companion}} lo despiden con una sonrisa muy grande.',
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
        text: '{{protagonist}} entra a la selva y escucha un susurro entre las hojas grandes que se mueven con el viento.',
        sceneId: 'entrada-selva',
      },
      {
        text: '{{protagonist}} y {{companion}} cruzan el río por un puente de madera. El agua canta bajito bajo sus pies.',
        sceneId: 'rio-lianas',
      },
      {
        text: 'El árbol gigante tiene raíces como brazos. Dice: «Busquen la cascada escondida y escuchen su secreto».',
        sceneId: 'arbol-gigante',
      },
      {
        text: 'En el claro, las mariposas azules les marcan el camino con sus alas brillantes y sus vueltas en el aire.',
        sceneId: 'claro-mariposas',
      },
      {
        text: 'La cascada brilla con un arcoíris pequeño. {{protagonist}} llena una hoja de agua fresca y bebe despacio.',
        sceneId: 'cascada-secreta',
      },
      {
        text: '{{protagonist}} descansa junto al agua y aprende {{learning}} con los sonidos suaves de la selva.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'Al volver, {{protagonist}} y {{companion}} cuentan a todos el secreto del árbol y de la cascada escondida.',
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
        text: '{{protagonist}} llega al claro y ve guirnaldas de flores. Los animales preparan una fiesta entre los árboles.',
        sceneId: 'claro-mariposas',
      },
      {
        text: '{{companion}} y {{protagonist}} ayudan a decorar la entrada de la selva con hojas de colores y semillas.',
        sceneId: 'entrada-selva',
      },
      {
        text: 'El árbol gigante presta sus frutos para la mesa. Un mono los acomoda con cuidado, uno por uno.',
        sceneId: 'arbol-gigante',
      },
      {
        text: 'En el río, los loros cantan una canción y los peces bailan en el agua al ritmo de las olas.',
        sceneId: 'rio-lianas',
      },
      {
        text: 'La cascada enciende el arcoíris y todos aplauden. {{protagonist}} ríe sin parar junto a sus amigos.',
        sceneId: 'cascada-secreta',
      },
      {
        text: 'En medio de la fiesta, {{protagonist}} aprende {{learning}} y lo comparte con todos sus amigos de la selva.',
        sceneId: 'jardin-alegria',
      },
      {
        text: 'Cuando la fiesta termina, {{protagonist}} y {{companion}} descansan felices bajo las estrellas de la selva.',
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
        text: '{{protagonist}} encuentra una llave dorada entre los libros del rincón de lectura de su salón.',
        sceneId: 'salon-lectura',
      },
      {
        text: 'La llave abre una puerta del pasillo. {{companion}} y {{protagonist}} espían despacio y con mucha curiosidad.',
        sceneId: 'pasillo-amistad',
      },
      {
        text: 'Detrás de la puerta hay un patio lleno de estrellas de papel que giran con el viento de la tarde.',
        sceneId: 'patio-escuela',
      },
      {
        text: 'En el huerto, un girasol dice: «La llave abre el cofre de los cuentos, pero solo con ayuda de un amigo».',
        sceneId: 'huerto-escolar',
      },
      {
        text: 'Todos celebran la fiesta de la escuela y el cofre se abre con un ¡tin! Lleno de libros de colores.',
        sceneId: 'fiesta-escuela',
      },
      {
        text: 'Del cofre sale un libro brillante. {{protagonist}} lo abre y aprende {{learning}} con mucha alegría.',
        sceneId: 'jardin-alegria',
      },
      {
        text: '{{protagonist}} y {{companion}} leen juntos en el rincón de calma. La llave ya tiene un lugar especial.',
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
        text: '{{protagonist}} riega el huerto de la escuela y descubre que una semilla brilla como una estrella pequeñita.',
        sceneId: 'huerto-escolar',
      },
      {
        text: '{{companion}} trae una maceta y {{protagonist}} planta la semilla con mucho cuidado y un poco de agua.',
        sceneId: 'patio-escuela',
      },
      {
        text: 'En el rincón de lectura, {{protagonist}} y {{companion}} buscan un libro sobre plantas mágicas y jardines.',
        sceneId: 'salon-lectura',
      },
      {
        text: 'Las hojas crecen y trepan por el pasillo. Todos miran con la boca abierta y las manos en las mejillas.',
        sceneId: 'pasillo-amistad',
      },
      {
        text: 'La planta da flores de papel picado justo para la fiesta de la escuela. ¡Son de todos los colores!',
        sceneId: 'fiesta-escuela',
      },
      {
        text: 'Al final del día, {{protagonist}} aprende {{learning}} mientras riega las flores nuevas del huerto.',
        sceneId: 'jardin-alegria',
      },
      {
        text: '{{protagonist}} y {{companion}} comparten flores con toda la escuela. ¡El huerto está lleno de magia!',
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
        text: 'Una nube pequeña llora sobre el jardín. {{protagonist}} la mira y siente un nudo en el pecho.',
        sceneId: 'nube-tristeza',
      },
      {
        text: '{{protagonist}} va al rincón de calma y respira profundo, como una tortuga tranquila bajo el sol.',
        sceneId: 'rincon-calma',
      },
      {
        text: '{{companion}} le da un abrazo y le dice: «Está bien sentirse triste a veces; yo te acompaño».',
        sceneId: 'abrazo-amigos',
      },
      {
        text: 'Juntos riegan las flores. Poco a poco, el nudo se hace pequeño y suave como una almohada.',
        sceneId: 'jardin-alegria',
      },
      {
        text: 'La nube deja de llorar y se queda a dormir sobre la colina de los conejos, tranquila y ligera.',
        sceneId: 'colina-conejos',
      },
      {
        text: 'En la celebración, {{protagonist}} aprende {{learning}} y comparte su calma con los demás.',
        sceneId: 'celebracion-final',
      },
      {
        text: 'Antes de irse, {{protagonist}} y {{companion}} leen un cuento sobre nubes y abrazos en el salón.',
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
        text: '{{protagonist}} siente miedo antes de la fiesta. Un monstruo pequeño asoma detrás del cojín del rincón de calma.',
        sceneId: 'rincon-calma',
      },
      {
        text: 'El monstruo también tiembla. {{protagonist}} le ofrece su mano y respiran juntos, lento y profundo.',
        sceneId: 'nube-tristeza',
      },
      {
        text: '{{companion}} propone hacer cosquillas para espantar el miedo. ¡Funciona! El monstruo ríe sin parar.',
        sceneId: 'abrazo-amigos',
      },
      {
        text: 'Las risas llenan el jardín y el monstruo se vuelve pequeño y amistoso, con mejillas de color rosa.',
        sceneId: 'jardin-alegria',
      },
      {
        text: 'En la celebración, el monstruo baila con todos y ya nadie tiene miedo de la fiesta de la escuela.',
        sceneId: 'celebracion-final',
      },
      {
        text: 'En el patio de la escuela, {{protagonist}} aprende {{learning}} y se siente cada vez más valiente.',
        sceneId: 'patio-escuela',
      },
      {
        text: '{{protagonist}} y {{companion}} guardan el cuento del monstruo en el rincón de lectura de su salón.',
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
