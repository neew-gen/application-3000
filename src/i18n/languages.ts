import { en } from './en.ts'
import { ru, type TDictionary } from './ru.ts'

export const LANGUAGES = ['ru', 'en'] as const
export type TLanguage = (typeof LANGUAGES)[number]
export const LANGUAGE_NAMES: Record<TLanguage, string> = { ru: 'Русский', en: 'English' }
export const LANGUAGE_KEY = 'language'

const dictionaries: Record<TLanguage, TDictionary> = { ru, en }
export const isLanguage = (value: string): value is TLanguage => (LANGUAGES as readonly string[]).includes(value)
export const dictionaryOf = (language: TLanguage) => dictionaries[language]
