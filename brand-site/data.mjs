// Lo que el manual no puede leer de los archivos de la marca: nombre y textos,
// perfiles, correos, dominios y datos de contacto. Se cambia aquí y se
// vuelve a generar con `npm run build`.
//
// OJO: este repositorio es público en GitHub. Lo que se escriba aquí se ve en
// el código aunque la página publicada pida contraseña. Aquí solo van datos que
// ya están publicados en las webs.

/** Para qué sirve cada color de la web (las variables de src/styles/global.css). */
export const tokenNotes = {
  void: 'Fondo de la página',
  'void-2': 'Fondo elevado; centro del degradado del fondo',
  panel: 'Paneles y tarjetas sobre el fondo',
  holo: 'Color principal, la luz del holograma: enlaces, títulos, botones',
  'holo-dim': 'Etiquetas en mayúsculas y texto secundario en color',
  'holo-line': 'Bordes y líneas finas',
  flare: 'Acento ámbar: lo seleccionado, el hover, el foco y la raya bajo el nombre',
  ink: 'Texto',
  'ink-soft': 'Texto secundario',
  'ink-strong': 'Negritas y el nombre en la portada',
  glow: 'Brillo detrás de títulos y puntos; en modo claro no hay',
};

/** Las caras de la cinta del isotipo (src/data/mark.js). */
export const markNotes = {
  hi: 'Brillo: la cara de la cinta que mira hacia arriba',
  cyan: 'Palo de la J',
  aqua: 'Centro de la G y de la A',
  teal: 'Sombra media',
  deep: 'Sombra: el revés de la cinta',
  blue: 'Barra de la G y pie de la A',
};

/** Colores que no son variables de la web: firma de correo y logotipos claros. */
export const extraColors = [
  { hex: '#128c9f', name: 'Petróleo de la firma', note: 'Nombre y enlaces en la firma de correo. Se lee sobre blanco y sobre el gris oscuro de Gmail.' },
  { hex: '#a87414', name: 'Ámbar de la firma', note: 'Raya bajo el nombre en la firma de correo.' },
  { hex: '#0f2a3a', name: 'Nombre (logotipo claro)', note: '«Juan García Arteaga» en los logotipos sobre blanco.' },
  { hex: '#4b6573', name: 'Profesión (logotipo claro)', note: '«Otorrinolaringólogo» en los logotipos sobre blanco.' },
  { hex: '#e0a03a', name: 'Raya (logotipo claro)', note: 'La raya ámbar de los logotipos sobre blanco.' },
];

/** Formas del nombre y textos de presentación, listos para copiar. */
export const names = [
  { label: 'Firma, banners, Google', value: 'Dr. Juan García Arteaga' },
  { label: 'Web en español', value: 'Juan García Arteaga, ORL' },
  { label: 'Web en inglés', value: 'Juan Garcia Arteaga, ENT' },
  { label: 'Isotipo', value: 'JGA' },
];

export const titles = [
  { label: 'Profesión', es: 'Otorrinolaringólogo', en: 'Otolaryngologist' },
  { label: 'Especialidad', es: 'Otorrinolaringología', en: 'Ear, Nose and Throat' },
  { label: 'Perfil (CV, LinkedIn)', es: 'Otorrinolaringólogo | Medicina e Inteligencia Artificial', en: 'Otolaryngologist | Medicine and Artificial Intelligence' },
  { label: 'Áreas', es: 'Oído · Nariz · Garganta · Cabeza y cuello', en: 'Ear · Nose · Throat · Head and neck' },
  { label: 'Dónde', es: 'Instituto Otosur · Hospital Quirónsalud Huelva', en: 'Instituto Otosur · Hospital Quirónsalud Huelva' },
];

export const bio = {
  es: 'Soy otorrinolaringólogo y he trabajado como médico en España, Argentina y Ecuador. Además de la consulta y la cirugía, me interesa la Inteligencia Artificial aplicada a la medicina: me he formado en IA generativa y he desarrollado algunas herramientas sencillas para el trabajo diario en la consulta.',
  en: 'I am an ENT specialist and have worked as a doctor in Spain, Argentina, and Ecuador. Alongside clinical work and surgery, I am interested in artificial intelligence applied to medicine: I have trained in generative AI and built a few simple tools for everyday clinical work.',
};

/**
 * Perfiles y plataformas. `status`: 'activo' o 'pendiente' (recomendado en el
 * README de Website para el SEO local y aún sin dirección).
 * `use`: qué imagen de la marca lleva ese perfil.
 */
export const profiles = [
  { name: 'LinkedIn', handle: 'in/jgarciaarteaga', url: 'https://www.linkedin.com/in/jgarciaarteaga', what: 'Perfil profesional', use: 'Portada: linkedin-banner-es.png (1584 × 396)', status: 'activo' },
  { name: 'GitHub', handle: 'jgarciaarteagamd', url: 'https://github.com/jgarciaarteagamd', what: 'Código de las tres webs y de este manual', use: 'Avatar: monogram-dark.png', status: 'activo' },
  { name: 'OpenTrain AI', handle: 'juan-g-15', url: 'https://app.opentrain.ai/labeler-profile/juan-g-15', what: 'Perfil de anotación y evaluación de IA médica', use: '', status: 'activo' },
  { name: 'Reddit', handle: 'u/jga-ent', url: 'https://www.reddit.com/user/jga-ent', what: 'Usuario', use: 'Avatar: monogram-dark.png', status: 'activo' },
  { name: 'WhatsApp', handle: '+34 689 11 60 28', url: 'https://wa.me/34689116028', what: 'Mensajes directos', use: 'Portada: whatsapp-banner-es.png (1920 × 1080). Foto: monogram-dark.png', status: 'activo' },
  { name: 'Google Business Profile', handle: 'Dr. Juan García Arteaga – Otorrinolaringólogo', url: '', what: 'Ficha de Google Maps; lo que más pesa para «otorrino Huelva»', use: 'Logo: monogram-dark.png. Portada: whatsapp-banner-es.png', status: 'pendiente' },
  { name: 'Doctoralia', handle: '', url: '', what: 'Directorio médico, mismo nombre, dirección y web', use: '', status: 'pendiente' },
  { name: 'Top Doctors', handle: '', url: '', what: 'Directorio médico, mismo nombre, dirección y web', use: '', status: 'pendiente' },
];

export const emails = [
  { address: 'jgarciaarteaga.pro@gmail.com', what: 'Correo profesional: webs, CV y perfiles' },
  { address: 'info@otorrinohuelva.es', what: 'Citas en Instituto Otosur (correo del centro)' },
];

/** Dominios y dónde se publica cada uno. */
export const domains = [
  { host: 'jgarciaarteaga.pro', what: 'Página profesional', repo: 'Website', project: 'Proyecto nuevo de Website (antes lo servía atlas-ent)' },
  { host: 'info.jgarciaarteaga.pro', what: 'Información para pacientes', repo: 'atlas-ent', project: 'atlas-ent' },
  { host: 'bio.jgarciaarteaga.pro', what: 'Trayectoria / CV', repo: 'Portfolio', project: 'jgarciaarteaga' },
  { host: 'brand.jgarciaarteaga.pro', what: 'Este manual (privado)', repo: 'atlas-ent · brand-site/', project: 'Proyecto nuevo con directorio base brand-site' },
];

export const repoUrl = (name) => `https://github.com/jgarciaarteagamd/${name.split(' ')[0]}`;

/** Datos de contacto tal como salen en las webs (Website/src/data/site.ts). */
export const contact = [
  { label: 'Teléfono / WhatsApp', value: '+34 689 11 60 28', href: 'tel:+34689116028' },
  { label: 'Instituto Otosur', value: '959 105 447 · 691 765 586', href: 'tel:+34959105447' },
  { label: 'Hospital Quirónsalud Huelva', value: '959 242 100', href: 'tel:+34959242100' },
  { label: 'Dirección', value: 'C/ Punta Umbría, 8, 21002 Huelva', href: 'https://www.google.com/maps/search/?api=1&query=Hospital+Quir%C3%B3nsalud+Huelva%2C+Calle+Punta+Umbr%C3%ADa+8%2C+21002+Huelva' },
  { label: 'Nº de colegiado', value: '21/2105263 · Colegio de Médicos de Huelva', href: '' },
  { label: 'Web del centro', value: 'otorrinohuelva.es', href: 'https://www.otorrinohuelva.es/' },
];
