import fs from 'node:fs'
import { checkCatalog } from '../src/check-content.mjs'
const file = process.argv[2]
const status = checkCatalog(file ? JSON.parse(fs.readFileSync(file, 'utf8')) : undefined)
console.log(JSON.stringify(status, null, 2))
