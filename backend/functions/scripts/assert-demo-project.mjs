const project = process.argv[2] || process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT
if (!project) {
  console.error('Un identifiant de projet demo-* explicite est requis.')
  process.exit(1)
}
if (!project.startsWith('demo-')) {
  console.error(`Refus de lancer les tests Firebase sur le projet non-demo « ${project} ».`)
  process.exit(1)
}
