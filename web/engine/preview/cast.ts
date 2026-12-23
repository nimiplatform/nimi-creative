// Build a crosswalk from actual sample characters, never from guessed names.
import { getExploreWorlds } from '../apps/web/src/landing/content/explore-demo-data'
import { readFileSync, writeFileSync } from 'node:fs'
const ids = JSON.parse(readFileSync('../content/addresses.json', 'utf8'))
for (const lang of ['zh', 'en'] as const) {
  const cast: Record<string, unknown> = {}
  const settings: Record<string, unknown> = {}
  for (const w of getExploreWorlds(lang)) {
    for (const c of w.people) {
      const id = ids.characters[c.image]
      if (!id || cast[id]) throw Error(c.image)
      cast[id] = { demo: c.id, greeting: c.greeting }
    }
    if (!ids.worlds[w.image]) {
      const id = ids.worlds[w.people[0]!.image]
      if (!id || !w.story || !w.image) throw Error(w.image)
      settings[id] = {
        name: w.name,
        story: w.story.trim(),
        image: w.image,
        summary: w.description || w.summary,
        topics: w.topics,
      }
    }
  }
  writeFileSync(
    '../content/' + lang + '/connections.json',
    JSON.stringify({ settings, cast }, null, 2) + '\n',
  )
}
