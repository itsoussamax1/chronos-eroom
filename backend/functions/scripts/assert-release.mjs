// Garde-fou de publication, exécuté après `tsc` (predeploy `check`) : le paquet doit se charger et n'exposer
// que les 11 fonctions CHRONOS, dans la région et avec le compte de service approuvés.
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const entry = resolve(pkg.main)
if (!existsSync(entry)) { console.error(`package.json#main introuvable après build : ${pkg.main}`); process.exit(1) }

const expected = ['chronosCreateCapsule', 'chronosCreateCommitment', 'chronosDeleteContribution', 'chronosGetCommitments', 'chronosGetCommunityStats', 'chronosGetPublicCapsules', 'chronosGetPublicScenarios', 'chronosHealthCheck', 'chronosModerateContribution', 'chronosReportContribution', 'chronosShareScenario']
const exported = await import(pathToFileURL(entry).href)
const names = Object.keys(exported).sort()
if (JSON.stringify(names) !== JSON.stringify(expected)) { console.error('Exports inattendus :', names); process.exit(1) }
for (const name of names) {
  const endpoint = exported[name].__endpoint
  const problems = []
  if (endpoint?.serviceAccountEmail !== 'chronos-runtime@limam-prod.iam.gserviceaccount.com') problems.push(`compte de service ${endpoint?.serviceAccountEmail}`)
  if (JSON.stringify(endpoint?.region) !== '["europe-west1"]') problems.push(`région ${JSON.stringify(endpoint?.region)}`)
  if (endpoint?.minInstances !== 0 || endpoint?.maxInstances !== 3) problems.push('instances min/max')
  if (problems.length) { console.error(`${name} : ${problems.join(', ')}`); process.exit(1) }
}
console.log(`assert-release : ${names.length} fonctions, entrée ${pkg.main}, compte de service chronos-runtime`)
process.exit(0)
