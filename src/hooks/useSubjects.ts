import { useCallback, useEffect, useMemo, useState } from 'react'
import { nanoid } from 'nanoid'

import { loadSubjects, saveSubjects } from '@/lib/db'
import { type Subject, type SubjectInput, type SubjectStatus } from '@/lib/types'

type StatusChangeResult =
  | { ok: true; message?: string }
  | { ok: false; message: string }

const normalizeSubjectInput = (
  input: SubjectInput,
  existingSubject?: Subject,
): Subject => ({
  id: existingSubject?.id ?? nanoid(),
  name: input.name.trim(),
  code: input.code?.trim() || undefined,
  semester: Number(input.semester),
  status: input.status ?? existingSubject?.status ?? 'pendiente',
  dependencies: [...new Set(input.dependencies ?? existingSubject?.dependencies ?? [])],
})

const getSubjectMap = (subjects: Subject[]) =>
  new Map(subjects.map((subject) => [subject.id, subject]))

const getMissingDependencies = (subject: Subject, subjectMap: Map<string, Subject>) =>
  subject.dependencies.filter(
    (dependencyId) => subjectMap.get(dependencyId)?.status !== 'aprobada',
  )

const isUnlocked = (subject: Subject, subjectMap: Map<string, Subject>) =>
  getMissingDependencies(subject, subjectMap).length === 0

const getDependantIds = (subjectId: string, subjects: Subject[]): string[] =>
  subjects
    .filter((subject) => subject.dependencies.includes(subjectId))
    .map((subject) => subject.id)

const collectDependants = (sourceId: string, subjects: Subject[]): Set<string> => {
  const queue = [sourceId]
  const visited = new Set<string>()

  while (queue.length > 0) {
    const currentId = queue.shift()
    if (!currentId) {
      continue
    }

    for (const dependantId of getDependantIds(currentId, subjects)) {
      if (visited.has(dependantId)) {
        continue
      }

      visited.add(dependantId)
      queue.push(dependantId)
    }
  }

  return visited
}

const sanitizeImportedSubjects = (subjects: Subject[]) =>
  subjects
    .filter((subject) => subject?.id && subject?.name)
    .map((subject) => ({
      ...subject,
      code: subject.code?.trim() || undefined,
      semester: Number(subject.semester) || 1,
      dependencies: Array.isArray(subject.dependencies)
        ? [...new Set(subject.dependencies.filter((id) => typeof id === 'string'))]
        : [],
      status: ['pendiente', 'cursando', 'regular', 'aprobada'].includes(subject.status)
        ? subject.status
        : ('pendiente' as SubjectStatus),
    }))

const enforceDependencyRules = (subjects: Subject[]): Subject[] => {
  const knownIds = new Set(subjects.map((subject) => subject.id))
  const normalizedDependencies = subjects.map((subject) => ({
    ...subject,
    dependencies: subject.dependencies.filter((dependencyId) => knownIds.has(dependencyId)),
  }))

  const byId = getSubjectMap(normalizedDependencies)
  return normalizedDependencies.map((subject) => {
    if (isUnlocked(subject, byId)) {
      return subject
    }

    if (subject.status === 'pendiente') {
      return subject
    }

    return { ...subject, status: 'pendiente' }
  })
}

export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    loadSubjects()
      .then((stored) => {
        if (!mounted) {
          return
        }
        setSubjects(stored)
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false)
        }
      })

    return () => {
      mounted = false
    }
  }, [])

  const persist = useCallback(async (nextSubjects: Subject[]) => {
    const normalized = enforceDependencyRules(nextSubjects)
    setSubjects(normalized)
    await saveSubjects(normalized)
  }, [])

  const addSubject = useCallback(
    async (input: SubjectInput) => {
      const next = [...subjects, normalizeSubjectInput(input)]
      await persist(next)
    },
    [persist, subjects],
  )

  const updateSubject = useCallback(
    async (subjectId: string, updates: SubjectInput) => {
      const current = subjects.find((subject) => subject.id === subjectId)
      if (!current) {
        return
      }

      const next = subjects.map((subject) =>
        subject.id === subjectId ? normalizeSubjectInput(updates, current) : subject,
      )
      await persist(next)
    },
    [persist, subjects],
  )

  const renameSubject = useCallback(
    async (subjectId: string, name: string) => {
      const nextName = name.trim()
      if (!nextName) {
        return
      }

      const next = subjects.map((subject) =>
        subject.id === subjectId ? { ...subject, name: nextName } : subject,
      )
      await persist(next)
    },
    [persist, subjects],
  )

  const deleteSubject = useCallback(
    async (subjectId: string) => {
      const filtered = subjects
        .filter((subject) => subject.id !== subjectId)
        .map((subject) => ({
          ...subject,
          dependencies: subject.dependencies.filter((dependencyId) => dependencyId !== subjectId),
        }))

      await persist(filtered)
    },
    [persist, subjects],
  )

  const addDependency = useCallback(
    async (subjectId: string, dependencyId: string) => {
      if (subjectId === dependencyId) {
        return
      }

      const next = subjects.map((subject) => {
        if (subject.id !== subjectId) {
          return subject
        }

        if (subject.dependencies.includes(dependencyId)) {
          return subject
        }

        return {
          ...subject,
          dependencies: [...subject.dependencies, dependencyId],
        }
      })

      await persist(next)
    },
    [persist, subjects],
  )

  const removeDependency = useCallback(
    async (subjectId: string, dependencyId: string) => {
      const next = subjects.map((subject) =>
        subject.id === subjectId
          ? {
              ...subject,
              dependencies: subject.dependencies.filter((id) => id !== dependencyId),
            }
          : subject,
      )

      await persist(next)
    },
    [persist, subjects],
  )

  const setSubjectStatus = useCallback(
    async (subjectId: string, status: SubjectStatus): Promise<StatusChangeResult> => {
      const current = subjects.find((subject) => subject.id === subjectId)
      if (!current) {
        return { ok: false, message: 'Materia no encontrada.' }
      }

      const byId = getSubjectMap(subjects)
      if (!isUnlocked(current, byId) && status !== current.status) {
        return {
          ok: false,
          message: 'No puedes cambiar el estado hasta aprobar correlativas.',
        }
      }

      let next = subjects.map((subject) =>
        subject.id === subjectId ? { ...subject, status } : subject,
      )

      if (current.status === 'aprobada' && status !== 'aprobada') {
        const dependantIds = collectDependants(subjectId, next)
        next = next.map((subject) => {
          if (!dependantIds.has(subject.id)) {
            return subject
          }

          if (subject.status === 'cursando' || subject.status === 'regular') {
            return { ...subject, status: 'pendiente' }
          }

          return subject
        })
      }

      await persist(next)
      return { ok: true }
    },
    [persist, subjects],
  )

  const replaceAllSubjects = useCallback(
    async (incoming: Subject[]) => {
      const sanitized = sanitizeImportedSubjects(incoming)
      await persist(sanitized)
    },
    [persist],
  )

  const mergeSubjects = useCallback(
    async (incoming: Subject[]) => {
      const incomingSanitized = sanitizeImportedSubjects(incoming)
      const map = new Map(subjects.map((subject) => [subject.id, subject]))

      for (const subject of incomingSanitized) {
        map.set(subject.id, subject)
      }

      await persist(Array.from(map.values()))
    },
    [persist, subjects],
  )

  const subjectMap = useMemo(() => getSubjectMap(subjects), [subjects])

  const getMissingDependencyNames = useCallback(
    (subject: Subject) =>
      getMissingDependencies(subject, subjectMap)
        .map((dependencyId) => subjectMap.get(dependencyId)?.name)
        .filter((name): name is string => Boolean(name)),
    [subjectMap],
  )

  const isSubjectLocked = useCallback(
    (subject: Subject) => !isUnlocked(subject, subjectMap),
    [subjectMap],
  )

  return {
    subjects,
    isLoading,
    addSubject,
    updateSubject,
    renameSubject,
    deleteSubject,
    addDependency,
    removeDependency,
    setSubjectStatus,
    replaceAllSubjects,
    mergeSubjects,
    getMissingDependencyNames,
    isSubjectLocked,
  }
}
