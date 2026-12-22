import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { scanBaselineFeatures } from './run-browser-baseline.ts'

test('scans only the browser js files of a framework', async (t) => {
  const build = await mkdtemp(join(tmpdir(), 'browser-baseline-test-'))
  t.after(() => rm(build, { recursive: true, force: true }))
  const files = {
    'assets/app.js': 'structuredClone({})',
    'assets/app.css': '.a { display: grid }',
    'index.html': '<style>.b { aspect-ratio: 1 }</style>',
    'server/app.js': 'Object.groupBy([], String)',
  }
  for (const [file, content] of Object.entries(files)) {
    await mkdir(dirname(join(build, file)), { recursive: true })
    await writeFile(join(build, file), content)
  }

  const result = await scanBaselineFeatures('starter-test', build)

  assert.deepEqual(
    result.baselineFeatures.map(({ id }) => id),
    ['structured-clone'],
  )
})

test('leaves out app features that browsers skip safely', async (t) => {
  const build = await mkdtemp(join(tmpdir(), 'browser-baseline-test-'))
  t.after(() => rm(build, { recursive: true, force: true }))
  await writeFile(
    join(build, 'app.css'),
    '.a { cursor: pointer; display: grid }',
  )

  const { baselineFeatures } = await scanBaselineFeatures('app-test', build, '')
  const ids = baselineFeatures.map(({ id }) => id)

  assert.ok(ids.includes('grid'))
  assert.ok(!ids.includes('cursor'))
})

test('scans the served html of an app along with its css', async (t) => {
  const build = await mkdtemp(join(tmpdir(), 'browser-baseline-test-'))
  t.after(() => rm(build, { recursive: true, force: true }))
  await writeFile(join(build, 'app.css'), '.a { display: grid }')

  const { baselineFeatures } = await scanBaselineFeatures(
    'app-test',
    build,
    '<dialog></dialog>',
  )
  const ids = baselineFeatures.map(({ id }) => id)

  assert.ok(ids.includes('grid'))
  assert.ok(ids.includes('dialog'))
})
