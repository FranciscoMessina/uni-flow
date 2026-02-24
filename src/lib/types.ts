export const SUBJECT_STATUSES = [
  'pendiente',
  'cursando',
  'regular',
  'aprobada',
] as const

export type SubjectStatus = (typeof SUBJECT_STATUSES)[number]

export interface Subject {
  id: string
  name: string
  code?: string
  semester: number
  status: SubjectStatus
  dependencies: string[]
}

export interface SubjectInput {
  name: string
  code?: string
  semester: number
  status?: SubjectStatus
  dependencies?: string[]
}

export interface AppData {
  subjects: Subject[]
}

export const DEFAULT_APP_DATA: AppData = {
  subjects: [],
}
