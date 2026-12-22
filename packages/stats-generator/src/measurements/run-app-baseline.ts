import { AppBaselineBenchmark } from '@framework-performance/results/benchmark-schemas'
import { measurementsConfig } from '@framework-performance/results/measurements-config'
import { startBenchmarkServer } from '../app-servers/benchmark-server.ts'
import { getHost } from '../app-servers/common.ts'
import { scanBaselineFeatures } from '../benchmarks/browser-baseline/run-browser-baseline.ts'
import { browserBuildPath } from '../benchmarks/shared/browser-build-files.ts'
import type { TestConfig } from '../types.ts'
import {
  getBenchmarkContext,
  requireMeasurements,
} from '../utils/benchmark-context.ts'
import { writeJsonFile } from '../utils/files.ts'
import { benchmarkOutputPath } from '../utils/paths.ts'

const HOST = getHost()
const PORT = 3004
const PAGE_PATH = measurementsConfig.ssrInitialLoad.path

async function fetchServedHtml({
  package: packageName,
  serveScript,
}: TestConfig) {
  if (!serveScript) {
    throw new Error(`Serve script is not configured for ${packageName}`)
  }

  const killServer = await startBenchmarkServer(
    { package: packageName, serveScript },
    { host: HOST, port: PORT, readinessPath: PAGE_PATH },
  )
  try {
    const response = await fetch(`http://${HOST}:${PORT}${PAGE_PATH}`)
    if (!response.ok) {
      throw new Error(`${PAGE_PATH} responded with ${response.status}`)
    }
    return await response.text()
  } finally {
    await killServer()
  }
}

async function main() {
  const { packageName, framework, projectConfig, frameworkVersion } =
    getBenchmarkContext({ project: 'app' })
  requireMeasurements(framework, ['appBaseline'])

  const appBaseline = AppBaselineBenchmark.parse({
    project: 'app',
    name: 'appBaseline',
    ...(await scanBaselineFeatures(
      packageName,
      browserBuildPath(packageName, projectConfig),
      await fetchServedHtml(projectConfig),
    )),
  })

  const outputPath = benchmarkOutputPath(packageName, 'appBaseline-stats.json')
  writeJsonFile(outputPath, { frameworkVersion, appBaseline })
  console.info(`\n✓ Saved app baseline stats to ${outputPath}`)
}

main().catch((error) => {
  console.error('App baseline scan failed:', error)
  process.exitCode = 1
})
