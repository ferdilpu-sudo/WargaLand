import { globSync, readFileSync } from 'node:fs'
import { resolve, dirname, relative as between } from 'node:path'
import ts from 'typescript'
// Layer names use forward slashes on every platform.
const relative = (from, to) => between(from, to).replaceAll('\\', '/')
const done = new Set()
function visit(file, path = []) {
  if (path.includes(file)) throw Error('Cycle ' + [...path, file].join(' -> '))
  if (done.has(file)) return
  const layer = relative('src', file).split('/')[0]
  const code = readFileSync(file, 'utf8')
  if (code.split('\n').length > 300) throw Error(file)
  for (const { fileName } of ts.preProcessFile(code).importedFiles) {
    if (!fileName.startsWith('.') || !fileName.endsWith('.ts')) continue
    const target = resolve(dirname(file), fileName)
    const dest = relative('src', target).split('/')[0]
    const bootstrap =
      layer === 'boot.ts' && ['main.ts', 'client.ts', 'view/models.ts'].includes(relative('src', target))
    if (!bootstrap && layer !== dest && dest !== 'home' && layer !== 'main.ts')
      throw Error(file + ' imports ' + target)
    visit(target, [...path, file])
  }
  done.add(file)
}
for (const f of globSync('src/**/*.ts')) visit(resolve(f))
console.log(done.size, 'source modules checked')
