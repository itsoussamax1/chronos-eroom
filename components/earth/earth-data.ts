/**
 * Données et logique pures de « Terre 2046 » (CHR-08, T09).
 *
 * Règle éditoriale (docs/10) : chaque constat de la lentille est soit un FAIT sourcé
 * (au moins une source réellement consultée), soit un SCÉNARIO FICTIF étiqueté.
 * Aucun chiffre ici n'est une prévision : les scénarios n'en contiennent pas.
 * Les marqueurs d'archives et les totaux sont dérivés de ARCHIVES (aucune coordonnée en dur).
 */
import type { RegionId } from './earth-logic'

export {
  CONTINENT_ORDER,
  DEFAULT_REGION,
  archivesInRegion,
  filterArchives,
  globeDescription,
  groupByContinent,
  lensValueText,
  markersFor,
} from './earth-logic'
export type { ArchiveFilter, ArchiveGroup, Marker, RegionId } from './earth-logic'

export type Verification = 'page-lue' | 'extrait'

export type EarthSource = {
  label: string
  url: string
  /** Date de consultation (AAAA-MM-JJ) : la page a été ouverte et le fait y figure. */
  consultedOn: string
  verification: Verification
}

export type FactConstat = {
  kind: 'fait'
  id: string
  text: string
  /** Au moins une source (vérifié par test). */
  sources: EarthSource[]
  /** Expositions du musée qui détaillent ce fait. */
  archiveIds?: string[]
}

export type ScenarioConstat = {
  kind: 'scenario'
  id: string
  /** Texte sans prétention factuelle ; l'étiquette « Scénario fictif » est ajoutée à l'affichage. */
  text: string
  archiveIds?: string[]
}

export type Constat = FactConstat | ScenarioConstat

export type EarthRegion = {
  id: RegionId
  label: string
  /** Rotation d3 [lambda, phi] pour centrer le globe sur la région. */
  rot: [number, number]
  /** Faits datés jusqu'en 2026, tous sourcés. */
  now: FactConstat[]
  /** Futurs imaginés pour 2046, tous fictifs. */
  future: ScenarioConstat[]
}

const CONSULTED = '2026-12-02'

const src = (label: string, url: string, verification: Verification = 'page-lue'): EarthSource => ({
  label,
  url,
  consultedOn: CONSULTED,
  verification,
})

const SRC = {
  unccdMauritania: src(
    'CNULCD, 23 avril 2024 : visite de la Secrétaire exécutive en Mauritanie',
    'https://www.unccd.int/node/26238',
  ),
  unccdGgwi: src('CNULCD : Initiative Grande Muraille Verte', 'https://www.unccd.int/our-work/ggwi'),
  ieaElectricity: src(
    'AIE, 15 novembre 2024 : l’accès à l’électricité continue de progresser en 2024',
    'https://www.iea.org/commentaries/electricity-access-continues-to-improve-in-2024-after-first-global-setback-in-decades',
  ),
  vodafoneMpesa: src('Vodafone : l’histoire de M-Pesa', 'https://www.vodafone.com/news/newsroom/digital-society/m-pesa-created'),
  cnilRgpd: src('CNIL : texte du RGPD, règlement (UE) 2016/679', 'https://www.cnil.fr/fr/reglement-europeen-protection-donnees'),
  llnlIgnition: src('LLNL : Achieving fusion ignition', 'https://lmf.llnl.gov/science/achieving-fusion-ignition'),
  cbdGbf: src('CDB : Cadre mondial de la biodiversité de Kunming-Montréal', 'https://www.cbd.int/gbf'),
  ieaSolar: src('AIE (2022) : Solar PV Global Supply Chains', 'https://www.iea.org/reports/solar-pv-global-supply-chains/executive-summary'),
  wmoPacific: src('OMM, 27 août 2024 : le changement climatique transforme les îles du Pacifique', 'https://wmo.int/news/media-centre/climate-change-transforms-pacific-islands'),
}

export const REGIONS: EarthRegion[] = [
  {
    id: 'mauritanie',
    label: 'Mauritanie',
    rot: [10.5, -20],
    now: [
      {
        kind: 'fait',
        id: 'mr-degradation',
        text: 'Selon la CNULCD (avril 2024), 1,28 million des 4,3 millions d’habitants de la Mauritanie sont exposés à la dégradation des terres, qui couvre 60 % du territoire.',
        sources: [SRC.unccdMauritania],
      },
      {
        kind: 'fait',
        id: 'mr-muraille',
        text: 'La Mauritanie est l’un des 22 pays qui mettent en œuvre la Grande Muraille Verte, lancée en 2007 par l’Union africaine avec l’objectif de restaurer 100 millions d’hectares de terres dégradées d’ici 2030.',
        sources: [SRC.unccdGgwi, SRC.unccdMauritania],
        archiveIds: ['grande-muraille-verte'],
      },
    ],
    future: [
      {
        kind: 'scenario',
        id: 'mr-corridors',
        text: 'Des corridors verts continus relient des villages du Sahel et sont entretenus par des capteurs citoyens.',
        archiveIds: ['canopee-sahelienne'],
      },
      {
        kind: 'scenario',
        id: 'mr-hydrogene',
        text: 'Le vent et le soleil mauritaniens alimentent un port d’hydrogène vert à Nouakchott.',
        archiveIds: ['hydrogene-nouakchott'],
      },
      {
        kind: 'scenario',
        id: 'mr-oasis',
        text: 'Des tours solaires récoltent l’humidité de l’air pour irriguer des oasis de l’Adrar.',
        archiveIds: ['oasis-atmospheriques'],
      },
    ],
  },
  {
    id: 'afrique',
    label: 'Afrique',
    rot: [-18, -5],
    now: [
      {
        kind: 'fait',
        id: 'af-electricite',
        text: 'En 2023, 600 millions d’Africains subsahariens n’avaient toujours pas accès à l’électricité, soit 80 % de la population mondiale concernée (AIE, novembre 2024).',
        sources: [SRC.ieaElectricity],
      },
      {
        kind: 'fait',
        id: 'af-mpesa',
        text: 'En mars 2007, Safaricom (associé de Vodafone au Kenya) lance M-Pesa : convertir de l’argent en monnaie électronique sur sa carte SIM, l’envoyer par SMS, le retirer chez un agent.',
        sources: [SRC.vodafoneMpesa],
        archiveIds: ['m-pesa'],
      },
    ],
    future: [
      {
        kind: 'scenario',
        id: 'af-diagnostic',
        text: 'Un diagnostic médical de poche, peu coûteux, circule entre Dakar et Lyon.',
        archiveIds: ['diagnostic-universel'],
      },
      {
        kind: 'scenario',
        id: 'af-universite',
        text: 'Une université nomade et numérique renoue avec les grandes bibliothèques du désert.',
        archiveIds: ['universite-sahel'],
      },
    ],
  },
  {
    id: 'europe',
    label: 'Europe',
    rot: [-10, -48],
    now: [
      {
        kind: 'fait',
        id: 'eu-rgpd',
        text: 'Le règlement (UE) 2016/679, dit RGPD, a été pris le 27 avril 2016 par le Parlement européen et le Conseil pour encadrer la protection des données personnelles.',
        sources: [SRC.cnilRgpd],
        archiveIds: ['rgpd'],
      },
    ],
    future: [
      {
        kind: 'scenario',
        id: 'eu-reseaux',
        text: 'Les réseaux électriques européens et nord-africains sont interconnectés et échangent du solaire.',
      },
      {
        kind: 'scenario',
        id: 'eu-villes',
        text: 'Les centres-villes se passent de véhicules thermiques.',
      },
    ],
  },
  {
    id: 'ameriques',
    label: 'Amériques',
    rot: [85, -20],
    now: [
      {
        kind: 'fait',
        id: 'am-fusion',
        text: 'Le 5 décembre 2022, la National Ignition Facility (LLNL, Californie) a produit 3,15 MJ d’énergie de fusion à partir de 2,05 MJ d’énergie laser délivrée à la cible.',
        sources: [SRC.llnlIgnition],
        archiveIds: ['ignition-fusion'],
      },
      {
        kind: 'fait',
        id: 'am-biodiversite',
        text: 'Le Cadre mondial de la biodiversité de Kunming-Montréal a été adopté en décembre 2022 lors de la COP15, avec 4 objectifs pour 2050 et 23 cibles pour 2030.',
        sources: [SRC.cbdGbf],
        archiveIds: ['cadre-kunming-montreal'],
      },
    ],
    future: [
      {
        kind: 'scenario',
        id: 'am-amazonie',
        text: 'L’Amazonie est largement protégée et co-gérée avec les peuples qui y vivent.',
      },
      {
        kind: 'scenario',
        id: 'am-centrales',
        text: 'Des centrales de fusion expérimentales sont raccordées à un réseau électrique.',
      },
    ],
  },
  {
    id: 'asie',
    label: 'Asie',
    rot: [-95, -30],
    now: [
      {
        kind: 'fait',
        id: 'as-solaire',
        text: 'Selon l’AIE (2022), la part de la Chine dépasse 80 % à toutes les étapes de fabrication des panneaux solaires, soit plus de deux fois sa part de la demande mondiale.',
        sources: [SRC.ieaSolar],
      },
    ],
    future: [
      {
        kind: 'scenario',
        id: 'as-eponges',
        text: 'Les villes-éponges absorbent les pluies violentes et rafraîchissent les quartiers.',
      },
      {
        kind: 'scenario',
        id: 'as-rizieres',
        text: 'Les rizières émettent beaucoup moins de méthane grâce à de nouvelles pratiques d’irrigation.',
      },
    ],
  },
  {
    id: 'oceanie',
    label: 'Océanie',
    rot: [-140, 25],
    now: [
      {
        kind: 'fait',
        id: 'oc-niveau-mer',
        text: 'Selon l’OMM (août 2024), le niveau de la mer a monté d’environ 10 à 15 cm depuis 1993 dans l’ouest du Pacifique tropical ; les îles du Pacifique, à 1 ou 2 mètres d’altitude en moyenne, ne représentent que 0,02 % des émissions mondiales.',
        sources: [SRC.wmoPacific],
      },
    ],
    future: [
      {
        kind: 'scenario',
        id: 'oc-recifs',
        text: 'Des récifs coralliens sont restaurés par l’aquaculture corallienne.',
      },
      {
        kind: 'scenario',
        id: 'oc-archipels',
        text: 'Des archipels produisent eux-mêmes leur énergie.',
      },
    ],
  },
]

export const getRegion = (id: RegionId): EarthRegion => REGIONS.find((r) => r.id === id) ?? REGIONS[0]

/** Étiquette lisible d'un constat (texte, jamais la couleur seule). */
export const constatLabel = (c: Constat): string => (c.kind === 'fait' ? 'Fait sourcé' : 'Scénario fictif')

