import { LANGUAGES, LANGUAGE_KEY, LANGUAGE_NAMES, dictionaryOf } from '@/i18n/languages'
import { ModalWindow } from '@/components/ModalWindow'

/** The hosting has no server to redirect, so the page itself does: the saved choice, else the language of the browser, else English. */
const redirect = `
  var known = ${JSON.stringify(LANGUAGES)}, saved
  try { saved = localStorage.getItem('${LANGUAGE_KEY}') } catch {}
  var wanted = [saved].concat(navigator.languages || []).map(function (language) { return String(language).slice(0, 2) })
  location.replace('/' + (wanted.find(function (language) { return known.indexOf(language) >= 0 }) || 'en') + '/')
`

export default function RootPage() {
  return <>
    <script dangerouslySetInnerHTML={{ __html: redirect }} />
    <ModalWindow as="main">
      <h1 className="mb-6 text-3xl font-bold">{dictionaryOf('en').page.title}</h1>
      <nav className="flex gap-6 text-lg font-bold text-brand underline">
        {/* Ordinary links: this page works before any script does. */}
        {LANGUAGES.map(language => <a key={language} href={`/${language}/`} hrefLang={language} lang={language}>{LANGUAGE_NAMES[language]}</a>)}
      </nav>
    </ModalWindow>
  </>
}
