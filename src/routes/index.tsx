import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Pencil, Plus } from "lucide-react";

import { Canvas } from "@/components/Canvas";
import { ImportExport } from "@/components/ImportExport";
import { SubjectFormModal } from "@/components/SubjectFormModal";
import { useSubjects } from "@/hooks/useSubjects";
import {
  SUBJECT_STATUSES,
  type SubjectInput,
  type SubjectStatus,
} from "@/lib/types";

export const Route = createFileRoute("/")({ component: App });

function App() {
  const {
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
  } = useSubjects();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [connectingFromId, setConnectingFromId] = useState<string | null>(null);

  const selectedSubject = useMemo(
    () => subjects.find((subject) => subject.id === selectedId),
    [selectedId, subjects],
  );

  useEffect(() => {
    if (!selectedId) return;

    const stillExists = subjects.some((subject) => subject.id === selectedId);
    if (!stillExists) {
      setSelectedId(null);
      setModalOpen(false);
    }
  }, [selectedId, subjects]);

  const openCreateModal = () => {
    setModalMode("create");
    setSelectedId(null);
    setModalOpen(true);
  };

  const openEditModal = (subjectId: string) => {
    if (editMode) return;
    setModalMode("edit");
    setSelectedId(subjectId);
    setModalOpen(true);
  };

  const handleToggleEditMode = () => {
    setEditMode((current) => {
      const next = !current;
      if (next) {
        setModalOpen(false);
      } else {
        setConnectingFromId(null);
      }
      return next;
    });
  };

  const handleCardSelect = async (subjectId: string) => {
    const subject = subjects.find((item) => item.id === subjectId);
    if (!subject) return;

    if (!editMode) {
      openEditModal(subjectId);
      return;
    }

    if (!connectingFromId) {
      setConnectingFromId(subjectId);
      return;
    }

    if (connectingFromId === subjectId) {
      setConnectingFromId(null);
      return;
    }

    const hasDependency = subject.dependencies.includes(connectingFromId);
    if (hasDependency) {
      await removeDependency(subject.id, connectingFromId);
    } else {
      await addDependency(subject.id, connectingFromId);
    }

    setConnectingFromId(null);
  };

  const handleCardContextMenu = async (subjectId: string) => {
    if (!editMode) return;

    const subject = subjects.find((item) => item.id === subjectId);
    if (!subject) return;

    const currentIndex = SUBJECT_STATUSES.indexOf(subject.status);
    const nextStatus =
      SUBJECT_STATUSES[(currentIndex + 1) % SUBJECT_STATUSES.length];
    await setSubjectStatus(subjectId, nextStatus);
    setConnectingFromId(null);
  };

  const handleSave = async (input: SubjectInput) => {
    if (modalMode === "create") {
      await addSubject(input);
      return;
    }

    if (!selectedSubject) return;
    await updateSubject(selectedSubject.id, input);
  };

  const handleDelete = async (subjectId: string) => {
    await deleteSubject(subjectId);
  };

  const handleStatusChange = async (
    subjectId: string,
    status: SubjectStatus,
  ) => {
    const result = await setSubjectStatus(subjectId, status);
    return result.ok ? null : result.message;
  };

  const stats = useMemo(() => {
    const total = subjects.length;
    const aprobadas = subjects.filter((s) => s.status === "aprobada").length;
    const cursando = subjects.filter((s) => s.status === "cursando").length;
    const regular = subjects.filter((s) => s.status === "regular").length;
    return { total, aprobadas, cursando, regular };
  }, [subjects]);

  const progressPercent =
    stats.total > 0 ? Math.round((stats.aprobadas / stats.total) * 100) : 0;

  return (
    <div
      className="min-h-screen p-4 md:p-8"
      style={{ background: "var(--color-surface-0)" }}
    >
      <div className="bg-grid-pattern pointer-events-none fixed inset-0" />

      <div className="relative mx-auto space-y-5">
        <header
          className="animate-fade-in-up rounded-2xl border p-5 md:p-6"
          style={{
            borderColor: "var(--color-border)",
            background: "var(--color-surface-1)",
            boxShadow:
              "0 8px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.03)",
          }}
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1
                className="text-gradient text-2xl font-bold tracking-tight md:text-3xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Uni-Flow
              </h1>
              <p
                className="mt-1 text-sm md:text-base"
                style={{ color: "var(--color-text-muted)" }}
              ></p>

              <div className="mt-3 flex flex-wrap items-center gap-5">
                <div className="flex items-center gap-4 text-xs font-medium">
                  {[
                    { label: "Pendiente", color: "#4a5568" },
                    { label: "Cursando", color: "#60a5fa" },
                    { label: "Regular", color: "#fbbf24" },
                    { label: "Aprobada", color: "#34d399" },
                  ].map((item) => (
                    <span
                      key={item.label}
                      className="inline-flex items-center gap-1.5"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          background: item.color,
                          boxShadow: `0 0 6px ${item.color}44`,
                        }}
                      />
                      {item.label}
                    </span>
                  ))}
                </div>

                {stats.total > 0 && (
                  <div className="flex items-center gap-3">
                    <div
                      className="h-1.5 w-32 overflow-hidden rounded-full"
                      style={{ background: "var(--color-surface-3)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${progressPercent}%`,
                          background:
                            "linear-gradient(90deg, #34d399, #6ee7b7)",
                          boxShadow: "0 0 8px rgba(52, 211, 153, 0.4)",
                          transition:
                            "width 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
                        }}
                      />
                    </div>
                    <span
                      className="text-xs font-semibold tabular-nums"
                      style={{
                        color: "#34d399",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {progressPercent}%
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ImportExport
                subjects={subjects}
                onImportMerge={mergeSubjects}
                onImportReplace={replaceAllSubjects}
              />
              <button
                type="button"
                onClick={handleToggleEditMode}
                className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-all duration-200"
                style={{
                  background: editMode
                    ? "rgba(52, 211, 153, 0.14)"
                    : "var(--color-surface-2)",
                  borderColor: editMode
                    ? "rgba(52, 211, 153, 0.45)"
                    : "var(--color-border)",
                  color: editMode ? "#6ee7b7" : "var(--color-text-primary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                {editMode ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Pencil className="h-4 w-4" />
                )}
                {editMode ? "Listo" : "Editar"}
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="glow-accent inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200"
                style={{
                  background: "var(--color-accent)",
                  color: "#fff",
                  fontFamily: "var(--font-display)",
                }}
              >
                <Plus className="h-4 w-4" />
                Nueva materia
              </button>
            </div>
          </div>
        </header>

        {isLoading ? (
          <div
            className="animate-fade-in rounded-2xl border p-12 text-center"
            style={{
              borderColor: "var(--color-border)",
              background: "var(--color-surface-1)",
              color: "var(--color-text-muted)",
            }}
          >
            <div
              className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"
              style={{
                borderColor: "var(--color-accent)",
                borderTopColor: "transparent",
              }}
            />
            Cargando materias...
          </div>
        ) : subjects.length === 0 && !editMode ? (
          <div
            className="animate-fade-in-up rounded-2xl border p-12 text-center"
            style={{
              borderColor: "var(--color-border)",
              background: "var(--color-surface-1)",
            }}
          >
            <div
              className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl"
              style={{
                background: "rgba(108, 138, 255, 0.1)",
                border: "1px solid rgba(108, 138, 255, 0.2)",
              }}
            >
              <Plus
                className="h-7 w-7"
                style={{ color: "var(--color-accent)" }}
              />
            </div>
            <h2
              className="text-xl font-semibold"
              style={{
                color: "var(--color-text-primary)",
                fontFamily: "var(--font-display)",
              }}
            >
              Todavía no cargaste materias
            </h2>
            <p className="mt-2" style={{ color: "var(--color-text-muted)" }}>
              Agregá tu primera materia o importá un archivo JSON para comenzar.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="glow-accent mt-5 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all duration-200"
              style={{
                background: "var(--color-accent)",
                color: "#fff",
                fontFamily: "var(--font-display)",
              }}
            >
              <Plus className="h-4 w-4" />
              Crear primera materia
            </button>
          </div>
        ) : (
          <div
            className="animate-fade-in-up"
            style={{ animationDelay: "80ms" }}
          >
            <Canvas
              subjects={subjects}
              editMode={editMode}
              connectingFromId={connectingFromId}
              onSelectSubject={(subject) => void handleCardSelect(subject.id)}
              onRenameSubject={renameSubject}
              onDeleteSubject={deleteSubject}
              onCreateSubject={addSubject}
              onCycleSubjectStatus={handleCardContextMenu}
              isSubjectLocked={isSubjectLocked}
              getMissingDependencyNames={getMissingDependencyNames}
            />
          </div>
        )}

        <SubjectFormModal
          isOpen={modalOpen}
          mode={modalMode}
          subject={selectedSubject}
          subjects={subjects}
          locked={selectedSubject ? isSubjectLocked(selectedSubject) : false}
          missingDependencies={
            selectedSubject ? getMissingDependencyNames(selectedSubject) : []
          }
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
          onDelete={handleDelete}
          onChangeStatus={handleStatusChange}
        />
      </div>
    </div>
  );
}
