import {
  CircleHelp,
  GraduationCap,
  ThumbsUp,
  Music2,
  Newspaper,
  PlayCircle,
  Presentation,
  Search,
  Camera,
  Telescope,
  Users,
  type LucideIcon,
} from 'lucide-react'

export type Choice = { value: string; label: string; hint?: string; icon?: LucideIcon }

export const roles: Choice[] = [
  { value: 'elev', label: 'Elev', hint: 'Over 21 millioner elever er med', icon: GraduationCap },
  { value: 'forelder', label: 'Forelder', hint: '238 000 er med', icon: Users },
  { value: 'laerer', label: 'Lærer', hint: '316 000 er med', icon: Presentation },
  { value: 'annet', label: 'Annet', icon: Telescope },
]

export const sources: Choice[] = [
  { value: 'venner', label: 'Venner/familie', icon: Users },
  { value: 'youtube', label: 'YouTube', icon: PlayCircle },
  { value: 'instagram', label: 'Instagram', icon: Camera },
  { value: 'google', label: 'Google', icon: Search },
  { value: 'nett', label: 'Nettinnhold (podkast, nyheter, artikkel)', icon: Newspaper },
  { value: 'tiktok', label: 'TikTok', icon: Music2 },
  { value: 'facebook', label: 'Facebook', icon: ThumbsUp },
  { value: 'annet', label: 'Annet', icon: CircleHelp },
]

export const levels: Choice[] = [
  { value: 'grunnskole', label: 'Grunnskole (trinn 1–10)' },
  { value: 'vgs-allmenn', label: 'Videregående allmennfag (Vg1–Vg3)' },
  { value: 'vgs-yrkesfag', label: 'Videregående yrkesfag (Vg1–Vg3)' },
  { value: 'hoyere', label: 'Universitet / høyere utdanning' },
  { value: 'internasjonal', label: 'Internasjonal skole', hint: 'IB, Cambridge, utenlandske læreplaner' },
  { value: 'annet', label: 'Annet' },
]

export const worries: Choice[] = [
  { value: 'ukjent', label: 'Jeg vet ikke hva som kommer' },
  { value: 'for-mye', label: 'Det er for mye å gå gjennom' },
  { value: 'bruke', label: 'Jeg skjønner det, men klarer ikke å bruke det' },
  { value: 'glemmer', label: 'Jeg glemmer fort' },
  { value: 'panikk', label: 'Jeg får panikk på eksamen' },
]

export const stressLabels = ['Helt rolig', 'Litt spent', 'Middels', 'Ganske stresset', 'Veldig stresset']

export const schools = [
  { name: 'Røyneberg skole', address: 'Myklaberglia 21, 4052 Røyneberg' },
  { name: 'Sola videregående skole', address: 'Sola, Rogaland' },
  { name: 'St. Svithun videregående skole', address: 'Stavanger, Rogaland' },
  { name: 'Hundvåg skole', address: 'Stavanger, Rogaland' },
  { name: 'Oslo katedralskole', address: 'Oslo' },
  { name: 'Bergen katedralskole', address: 'Bergen, Vestland' },
  { name: 'Trondheim katedralskole', address: 'Trondheim, Trøndelag' },
  { name: 'Kristiansand katedralskole Gimle', address: 'Kristiansand, Agder' },
  { name: 'Tromsdalen videregående skole', address: 'Tromsø, Troms' },
  { name: 'Universitetet i Stavanger', address: 'Stavanger, Rogaland' },
  { name: 'Universitetet i Oslo', address: 'Oslo' },
  { name: 'NTNU', address: 'Trondheim, Trøndelag' },
]
