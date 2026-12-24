import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { en } from './en.ts'
import { fill } from './fill.ts'
import { ru } from './ru.ts'

const phrases = (value: unknown, path = ''): [string, string][] => {
  if (typeof value === 'string') return [[path, value]]
  return Object.entries(value as object).flatMap(([key, inner]) => phrases(inner, `${path}.${key}`))
}
const placeholders = (phrase: string) => [...phrase.matchAll(/\{\w+\}/g)].map(String).sort()

describe('dictionaries', () => {
  const russian = phrases(ru)
  const english = new Map(phrases(en))
  it('have the same phrases with the same places for values', () => {
    assert.deepEqual([...english.keys()], russian.map(([path]) => path))
    for (const [path, phrase] of russian) assert.deepEqual(placeholders(english.get(path)!), placeholders(phrase), path)
  })
  it('nothing is empty and no Russian is left in the English one', () => {
    for (const [path, phrase] of [...russian, ...english]) assert.ok(phrase.trim(), path)
    for (const [path, phrase] of english) assert.doesNotMatch(phrase, /[а-яё]/i, path)
  })
  it('values get into a phrase', () => assert.equal(fill('{n} of {all}, {n}', { n: 1, all: 2 }), '1 of 2, 1'))
})
