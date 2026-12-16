/**
 * The privacy notice, kept here rather than in the dictionaries because it is
 * prose that has to be read end to end in one language, not a handful of
 * labels. Anyone changing it should bump PRIVACY_VERSION in data/family.ts,
 * which is what gets written next to each person's acceptance.
 */
import { useI18n } from '@/i18n'
import { PRIVACY_VERSION } from '@/data/family'

/** Put a real address here before giving the app to anybody outside the house. */
export const PRIVACY_CONTACT = 'CAMBIA-ESTO@ejemplo.com'

type Section = { title: string; body: string[] }

const es: Section[] = [
  {
    title: 'Qué es Buenas Migas',
    body: [
      'Una aplicación personal para apuntar lo que come un bebé y compartirlo con quien lo cuida. No es un producto sanitario: no diagnostica alergias, no establece causas y no sustituye a vuestro pediatra.',
    ],
  },
  {
    title: 'Quién responde de los datos',
    body: [
      `La persona que mantiene esta aplicación. Para cualquier cosa relacionada con tus datos, escribe a ${PRIVACY_CONTACT}.`,
    ],
  },
  {
    title: 'Qué se guarda',
    body: [
      'De ti: tu correo, el nombre que elijas y el idioma de la app.',
      'De tu familia: el nombre que le pongáis y quién pertenece a ella.',
      'Del bebé: su nombre y su fecha de nacimiento, que sirve para calcular la edad que tenía en cada comida.',
      'Del día a día: comidas, alimentos probados, recetas, notas, valoraciones, reacciones que apuntéis y las fotos que subáis.',
    ],
  },
  {
    title: 'Quién puede verlo',
    body: [
      'Solo las personas de tu familia, las que estén en la lista de miembros de tu perfil. Ninguna otra familia que use la aplicación puede ver nada de lo vuestro: cada familia está separada en la base de datos y las fotos se guardan en una carpeta propia a la que solo se accede con un enlace temporal.',
      'No se venden, ceden ni comparten datos con nadie. No hay publicidad ni análisis de comportamiento.',
    ],
  },
  {
    title: 'Dónde se guardan',
    body: [
      'En Supabase, el proveedor que da servicio de base de datos y almacenamiento a la aplicación. La conexión viaja cifrada.',
    ],
  },
  {
    title: 'Cuánto tiempo',
    body: [
      'Mientras uses la aplicación. Cuando borras tu cuenta, tus datos se borran en ese momento: no hay copia a la espera ni periodo de gracia. Si eras la única persona de tu familia, se borra también todo el diario y sus fotos.',
    ],
  },
  {
    title: 'Qué puedes hacer',
    body: [
      'Descargar todo lo que habéis escrito en un archivo, corregir cualquier dato desde la propia app, salir de tu familia, borrar tu cuenta y, si la creaste tú, borrar la familia entera. Todo está en Perfil, sin pedir permiso a nadie.',
    ],
  },
  {
    title: 'Cookies',
    body: [
      'No se usan cookies de seguimiento. El navegador guarda tu sesión y el idioma elegido, nada más.',
    ],
  },
]

const en: Section[] = [
  {
    title: 'What Buenas Migas is',
    body: [
      'A personal app for writing down what a baby eats and sharing it with whoever looks after them. It is not a medical device: it does not diagnose allergies, does not establish causes and does not replace your paediatrician.',
    ],
  },
  {
    title: 'Who answers for the data',
    body: [
      `The person who maintains this app. For anything about your data, write to ${PRIVACY_CONTACT}.`,
    ],
  },
  {
    title: 'What is stored',
    body: [
      'About you: your email, the name you choose and the language of the app.',
      'About your family: the name you give it and who belongs to it.',
      'About the baby: their name and date of birth, which is what turns a meal into an age.',
      'Day to day: meals, foods tried, recipes, notes, ratings, any reactions you record and the photos you upload.',
    ],
  },
  {
    title: 'Who can see it',
    body: [
      'Only the people in your family, the ones listed as members in your profile. No other family using the app can see anything of yours: families are separated in the database, and photos live in a folder of their own that is only reachable through a temporary link.',
      'Nothing is sold, handed over or shared. There is no advertising and no behavioural analytics.',
    ],
  },
  {
    title: 'Where it is kept',
    body: [
      'With Supabase, the provider behind the app’s database and file storage. The connection is encrypted.',
    ],
  },
  {
    title: 'For how long',
    body: [
      'For as long as you use the app. When you delete your account the data goes at that moment: no copy waiting, no grace period. If you were the only person in your family, the whole diary and its photos go too.',
    ],
  },
  {
    title: 'What you can do',
    body: [
      'Download everything you have written as a file, correct any of it inside the app, leave your family, delete your account and, if you created it, delete the whole family. It is all in Profile, without asking anyone.',
    ],
  },
  {
    title: 'Cookies',
    body: [
      'No tracking cookies. The browser keeps your session and your chosen language, and nothing else.',
    ],
  },
]

export function PrivacyNotice() {
  const { lang } = useI18n()
  const sections = lang === 'en' ? en : es
  return (
    <div className="space-y-5">
      {sections.map((s) => (
        <section key={s.title}>
          <h4 className="font-display text-base font-semibold text-on-surface">{s.title}</h4>
          {s.body.map((p, i) => (
            <p key={i} className="mt-1.5 text-sm leading-relaxed text-on-surface-variant">{p}</p>
          ))}
        </section>
      ))}
      <p className="pt-1 text-xs text-muted">
        {lang === 'en' ? 'Version' : 'Versión'} {PRIVACY_VERSION}
      </p>
    </div>
  )
}
