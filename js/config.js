// =====================================================================
//  CONFIGURACIÓN DE LA BODA
//  Este es el único archivo que necesitas editar para cambiar textos,
//  horarios, enlaces y la conexión a Supabase.
// =====================================================================

export const CONFIG = {
  // --- Supabase -------------------------------------------------------
  // Déjalos vacíos para usar el MODO DEMO (los datos viven solo en tu
  // navegador). Cuando crees tu proyecto en supabase.com, copia aquí:
  // Project Settings -> API -> "Project URL" y "anon public key".
  supabase: {
    url: 'https://hiudixmwtoerftiwippj.supabase.co',
    anonKey: 'sb_publishable_bnXsx10bWRGnBqUjr0YerQ_n0a7z4AO',
  },

  // URL pública del sitio (opcional). Se usa para armar los enlaces de
  // cada familia. Si la dejas vacía se calcula sola a partir de la
  // dirección donde abras el panel. Ej: 'https://tuusuario.github.io/boda-pamela-luis/'
  urlSitio: 'https://z3r0ckz.github.io/boda-pamela-luis/',

  // --- Los novios -----------------------------------------------------
  novia: 'Pamela',
  novio: 'Luis',

  // Fecha y hora de la ceremonia (hora de Ciudad de México, UTC-6).
  // Se usa para la cuenta regresiva y el archivo de calendario.
  fechaISO: '2027-04-17T14:00:00-06:00',
  fechaTexto: 'Sábado 17 de abril de 2027',
  ciudad: 'Texcoco, Estado de México',

  frases: {
    apertura: 'Dos vidas, un mismo camino; dos historias, un mismo comienzo.',
    cierre: 'Gracias por ser parte de esta nueva etapa. Nos vemos muy pronto.',
    firma: 'Con todo nuestro cariño',
  },

  // Papás de los novios, debajo de la foto. Cada texto es un renglón.
  // Solo aparecen los que tengan nombres.
  padres: {
    mostrar: true,
    titulo: 'Con la bendición de nuestros padres',
    lista: [
      { de: 'Papás de la novia', nombres: ['María Isabel Candelas Yescas', 'Alberto Pérez Valencia'] },
      { de: 'Papás del novio', nombres: ['Guadalupe Susana Flores Guzmán', 'Rogelio Flores Acevedo'] },
    ],
  },

  ceremonia: {
    titulo: 'Ceremonia religiosa',
    hora: '2:00 PM',
    lugar: 'Parroquia de San Luis Obispo de Huexotla',
    zona: 'San Luis Huexotla, Texcoco',
    mapa: 'https://maps.app.goo.gl/vnVAGAaa6wSZLhT39',
  },

  recepcion: {
    titulo: 'Recepción',
    hora: '7:00 PM',
    lugar: 'Salón Pintoraco',
    zona: 'San Luis Huexotla, Texcoco',
    mapa: 'https://maps.app.goo.gl/YFvU8MfJwEQ6ukKW9',
  },

  // Itinerario. OJO: solo 2:00 PM y 7:00 PM están confirmados; el resto
  // son horarios de ejemplo. Ajusta o borra filas antes de enviar.
  // Pon mostrarItinerario en false para ocultar la sección completa.
  mostrarItinerario: true,
  itinerario: [
    // icono: iglesia, anillos, camara, coctel, cena, copas, disco, corazon
    { hora: '2:00 PM', actividad: 'Ceremonia religiosa', icono: 'iglesia' },
    { hora: '3:30 PM', actividad: 'Sesión de fotos con los novios', icono: 'camara' },
    { hora: '5:00 PM', actividad: 'Cóctel de bienvenida', icono: 'coctel' },
    { hora: '7:00 PM', actividad: 'Recepción y cena', icono: 'cena' },
    { hora: '9:00 PM', actividad: 'Vals y brindis', icono: 'copas' },
    { hora: '10:00 PM', actividad: 'Pista abierta', icono: 'disco' },
  ],

  // Padrinos. Escribe los nombres entre comillas. Cada texto es un renglón:
  // nombres: ['Nombre', 'Nombre']. Solo aparecen los que
  // tengan nombres; si todos están vacíos, la sección no se muestra.
  // icono: cirio, lazo, arras, anillos, corazon
  padrinos: {
    mostrar: true,
    titulo: 'Nuestros padrinos',
    mensaje: 'Gracias por guiarnos y acompañarnos en este paso tan importante.',
    lista: [
      { de: 'Velación y lazo', nombres: ['Margarita Yescas Botello', 'Gerardo Candelas López'], icono: 'cirio' },
      { de: 'Anillos', nombres: ['Sara Emilia Álvarez Méndez', 'José David Flores Guzmán'], icono: 'anillos' },
      { de: 'Arras', nombres: ['Gloria Palma González', 'Ricardo Alberto Pérez Candelas'], icono: 'arras' },
    ],
  },

  // Foto de los novios, debajo del encabezado. Se recorta en cuadrado con
  // forma de arco. OJO: img_demo.png es una imagen de muestra.
  foto: {
    mostrar: true,
    archivo: 'assets/img_demo.png',
    descripcion: 'Dos conejitos vestidos de novios',
  },

  // Imagen pequeña al final, debajo de los nombres. Usa una versión ligera
  // (bby.webp); la original, bby.png, pesa 15 MB y no debe publicarse.
  imagenCierre: {
    mostrar: true,
    archivo: 'assets/bby.webp',
    descripcion: 'Dos conejitos vestidos de novios',
  },

  // Canción. "inicio" es el segundo donde empieza (95 = minuto 1:35) y
  // "volumen" va de 0 a 1. Respeta mayúsculas y minúsculas en el archivo.
  musica: {
    mostrar: true,
    archivo: 'assets/Gepe.mp3',
    inicio: 95,
    volumen: 0.2,
    texto: 'Escuchar nuestra canción',
  },

  // Perrito con copa de vino que se asoma al bajar por la invitación.
  // Pon mostrar en false para quitarlo.
  perrito: {
    mostrar: true,
    frase: '¡Salud!',
  },

  // Regalos. El botón de Amazon aparece solo cuando pegues el enlace de
  // la lista en "enlace"; mientras esté vacío se muestra únicamente el mensaje.
  regalos: {
    titulo: 'Regalos',
    mensaje: 'Tu presencia es nuestro mejor regalo. Si además quieres traernos un presente, lo recibiremos con mucho cariño y agradecimiento.',
    amazon: { texto: 'Ver lista de Amazon', enlace: '' },
  },

  // Código de vestimenta. Cada color de la paleta es un círculo; puedes
  // cambiar, quitar o agregar colores. Pon mostrar en false para ocultarlo.
  vestimenta: {
    mostrar: true,
    titulo: 'Código de vestimenta',
    mensaje: 'Queremos una boda llena de primavera. Acompáñanos con colores primaverales o tonos pastel claros, como los de esta paleta.',
    paleta: [
      { nombre: 'Durazno', color: '#F6C9AE' },
      { nombre: 'Rosa', color: '#F0BEC5' },
      { nombre: 'Mantequilla', color: '#F5E09B' },
      { nombre: 'Salvia', color: '#BFD0A2' },
      { nombre: 'Cielo', color: '#B5D3E2' },
      { nombre: 'Lavanda', color: '#CFC1E3' },
    ],
  },

  // Botón de WhatsApp para dudas, debajo de la confirmación. El número no se
  // muestra en la página, pero este archivo es público: quien lo busque aquí
  // puede verlo. Va con 52 (México) y los 10 dígitos. Vacío oculta el botón.
  // {familia} se reemplaza por el nombre de la invitación.
  contacto: {
    whatsapp: '525583990483',
    pregunta: '¿Tienes alguna duda?',
    texto: 'Escríbenos por WhatsApp',
    mensaje: '¡Hola! Recibí la invitación a nombre de {familia} y tengo una duda sobre la boda.',
    mensajeSinNombre: '¡Hola! Tengo una duda sobre la boda.',
  },

  // Fecha límite para confirmar (formato 'AAAA-MM-DD'). Déjala en null
  // si no quieres mostrar ni aplicar una fecha límite.
  fechaLimiteConfirmacion: '2027-03-15',

  // Segunda ronda: cuando la fecha de arriba ya pasó, el panel propone esta
  // para las invitaciones nuevas. Se puede cambiar en cada invitación.
  fechaLimiteSegundaRonda: '2027-04-05',

  // Personas por mesa al agregar mesas nuevas desde el panel.
  personasPorMesa: 10,

  // Mensaje que se arma al compartir por WhatsApp desde el panel.
  // {familia}, {boletos}, {fecha} (límite de esa familia) y {enlace} se
  // reemplazan automáticamente. {enlace} debe ir siempre.
  mensajeWhatsApp:
    '¡Hola, {familia}!\n\n' +
    '¡Llegó el gran día, nos casamos! ✨\n' +
    'Nada nos hará más felices que celebrar el inicio de esta nueva etapa rodeados de las personas que más queremos, y tú eres parte fundamental de nuestra historia.\n\n' +
    'Como hemos cuidado cada detalle pensando especialmente en nuestros invitados, este pase es personal e intransferible. ' +
    'Te pedimos por favor que no olvides confirmar tu asistencia antes del {fecha} en los enlaces de la invitación para asegurar tu lugar.\n\n' +
    'Tu invitación contiene {boletos}:\n{enlace}\n\n' +
    '¡Será un honor tenerte ahí!\n\n' +
    'Con todo nuestro cariño,\nPamela & Luis',
};
