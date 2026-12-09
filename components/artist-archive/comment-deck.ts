import type { CastId } from '@/components/title/cast'
import { COMMENT_BANKS, type CommentKind } from './live-comments-data'

type Entry = { text: string; kind: CommentKind }
const kinds: CommentKind[] = ['positive', 'general', 'question', 'hostile']
const normalize = (text: string) => text.trim().replace(/\s+/g, ' ')

function shuffle<T>(values: T[]) {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function createCommentDeck() {
  const remaining = new Map<CastId, Entry[]>()
  function refill(id: CastId) {
    const unique = new Map<string, Entry>()
    for (const kind of kinds) {
      for (const text of COMMENT_BANKS[id][kind]) {
        const key = normalize(text)
        if (!unique.has(key)) unique.set(key, { text: key, kind })
      }
    }
    const entries = shuffle([...unique.values()])
    remaining.set(id, entries)
    return entries
  }
  return {
    take(id: CastId, preferred: CommentKind, excluded?: Set<string>): Entry | undefined {
      let entries = remaining.get(id) ?? refill(id)
      if (!entries.length) entries = refill(id)
      let index = entries.findIndex((entry) => entry.kind === preferred && !excluded?.has(entry.text))
      if (index < 0) index = entries.findIndex((entry) => !excluded?.has(entry.text))
      if (index < 0) return undefined
      const [entry] = entries.splice(index, 1)
      excluded?.add(entry.text)
      return entry
    },
  }
}
