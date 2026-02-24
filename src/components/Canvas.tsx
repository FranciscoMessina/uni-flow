import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";

import {
  ArrowOverlay,
  type CardPosition,
  type DependencyConnection,
} from "@/components/ArrowOverlay";
import { SubjectCard } from "@/components/SubjectCard";
import type { Subject, SubjectInput } from "@/lib/types";

interface CanvasProps {
  subjects: Subject[];
  editMode: boolean;
  connectingFromId: string | null;
  onSelectSubject: (subject: Subject) => void;
  onRenameSubject: (subjectId: string, name: string) => Promise<void>;
  onDeleteSubject: (subjectId: string) => Promise<void>;
  onCreateSubject: (input: SubjectInput) => Promise<void>;
  onCycleSubjectStatus: (subjectId: string) => Promise<void>;
  isSubjectLocked: (subject: Subject) => boolean;
  getMissingDependencyNames: (subject: Subject) => string[];
}

const statusColor = (status: Subject["status"]) => {
  if (status === "aprobada") return "#34d399";
  if (status === "cursando") return "#60a5fa";
  if (status === "regular") return "#fbbf24";
  return "#94a3b8";
};

export function Canvas({
  subjects,
  editMode,
  connectingFromId,
  onSelectSubject,
  onRenameSubject,
  onDeleteSubject,
  onCreateSubject,
  onCycleSubjectStatus,
  isSubjectLocked,
  getMissingDependencyNames,
}: CanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [positions, setPositions] = useState<Record<string, CardPosition>>({});
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [draftSemester, setDraftSemester] = useState<number | null>(null);
  const [maxSemester, setMaxSemester] = useState(1);

  const semesterRows = useMemo(() => {
    const grouped = new Map<number, Subject[]>();
    for (const subject of subjects) {
      const current = grouped.get(subject.semester) ?? [];
      current.push(subject);
      grouped.set(subject.semester, current);
    }

    const existingMax = Math.max(0, ...subjects.map((subject) => subject.semester));
    const rowCount = editMode ? Math.max(1, existingMax, maxSemester) : existingMax;

    return Array.from({ length: rowCount }, (_, index) => index + 1).map((semester) => ({
        semester,
        subjects: (grouped.get(semester) ?? []).sort((a, b) => a.name.localeCompare(b.name)),
      }));
  }, [editMode, maxSemester, subjects]);

  useEffect(() => {
    const existingMax = Math.max(1, ...subjects.map((subject) => subject.semester));
    setMaxSemester((current) => Math.max(current, existingMax));
  }, [subjects]);

  const connections = useMemo<DependencyConnection[]>(
    () =>
      subjects.flatMap((subject) =>
        subject.dependencies.map((dependencyId) => {
          const dependency = subjects.find(
            (candidate) => candidate.id === dependencyId,
          );
          return {
            fromId: dependencyId,
            toId: subject.id,
            color: statusColor(dependency?.status ?? "pendiente"),
          };
        }),
      ),
    [subjects],
  );

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const nextPositions: Record<string, CardPosition> = {};

    for (const subject of subjects) {
      const element = cardRefs.current[subject.id];
      if (!element) continue;
      const rect = element.getBoundingClientRect();
      nextPositions[subject.id] = {
        x: rect.left - containerRect.left + container.scrollLeft,
        y: rect.top - containerRect.top + container.scrollTop,
        width: rect.width,
        height: rect.height,
      };
    }

    setPositions(nextPositions);
    setSize({
      width: container.scrollWidth,
      height: container.scrollHeight,
    });
  }, [subjects]);

  useEffect(() => {
    measure();
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => measure());
    observer.observe(container);
    window.addEventListener("resize", measure);
    container.addEventListener("scroll", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      container.removeEventListener("scroll", measure);
    };
  }, [measure]);

  return (
    <div
      ref={containerRef}
      className="relative overflow-auto rounded-2xl border p-6"
      style={{
        borderColor: "var(--color-border)",
        background: "var(--color-surface-1)",
        boxShadow:
          "0 8px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.03)",
      }}
    >
      <div
        className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-30"
        style={{ zIndex: 0 }}
      />

      <ArrowOverlay
        width={size.width}
        height={size.height}
        positions={positions}
        connections={connections}
        hoveredId={hoveredId}
      />

      <div className="relative z-10 space-y-8">
        {semesterRows.map((row, index) => (
          <section
            key={row.semester}
            className="animate-fade-in-up flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <header
              className="glass sticky left-0 z-20 min-w-[150px]  border-r p-3"
              style={{ borderColor: "var(--color-border)" }}
            >
              <h2
                className="text-xs font-bold uppercase tracking-[0.16em]"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--color-accent)",
                }}
              >
                {row.semester}°
                <br />
                Cuatrimestre
              </h2>
              <p
                className="mt-1 text-[11px] uppercase tracking-[0.13em]"
                style={{ color: "var(--color-text-muted)" }}
              >
                Año {Math.ceil(row.semester / 2)}
              </p>
            </header>
            <div className="flex min-h-30 flex-1 flex-nowrap gap-4 pb-2">
              {row.subjects.map((subject) => {
                const locked = isSubjectLocked(subject);
                const missingDependencies = getMissingDependencyNames(subject);
                return (
                  <SubjectCard
                    key={subject.id}
                    subject={subject}
                    locked={locked}
                    missingDependencies={missingDependencies}
                    editMode={editMode}
                    isSelected={connectingFromId === subject.id}
                    isConnectionTarget={
                      editMode &&
                      Boolean(connectingFromId) &&
                      connectingFromId !== subject.id
                    }
                    onClick={() => onSelectSubject(subject)}
                    onCommitName={(name) => onRenameSubject(subject.id, name)}
                    onDelete={
                      editMode ? () => void onDeleteSubject(subject.id) : undefined
                    }
                    onContextMenu={
                      editMode ? () => void onCycleSubjectStatus(subject.id) : undefined
                    }
                    onHover={setHoveredId}
                    registerRef={(element) => {
                      cardRefs.current[subject.id] = element;
                    }}
                  />
                );
              })}
              {editMode && draftSemester === row.semester ? (
                <SubjectCard
                  key={`draft-${row.semester}`}
                  subject={{
                    id: `draft-${row.semester}`,
                    name: "",
                    semester: row.semester,
                    status: "pendiente",
                    dependencies: [],
                  }}
                  locked={false}
                  missingDependencies={[]}
                  editMode
                  isEditing
                  isSelected={false}
                  isConnectionTarget={false}
                  onClick={() => {}}
                  onCommitName={async (name) => {
                    await onCreateSubject({
                      name,
                      semester: row.semester,
                      status: "pendiente",
                      dependencies: [],
                    });
                    setDraftSemester(null);
                  }}
                  onCancelName={() => setDraftSemester(null)}
                  onHover={setHoveredId}
                  registerRef={() => {}}
                />
              ) : null}
              {editMode && draftSemester !== row.semester ? (
                <button
                  type="button"
                  onClick={() => setDraftSemester(row.semester)}
                  className="group w-[220px] shrink-0 rounded-xl border border-dashed p-4 text-left transition-all duration-200"
                  style={{
                    borderColor: "rgba(108, 138, 255, 0.4)",
                    background: "rgba(108, 138, 255, 0.08)",
                    color: "var(--color-accent)",
                  }}
                >
                  <div className="mb-3 inline-flex size-8 items-center justify-center rounded-lg border"
                    style={{
                      borderColor: "rgba(108, 138, 255, 0.35)",
                      background: "rgba(108, 138, 255, 0.1)",
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </div>
                  <h3
                    className="text-[13px] font-semibold leading-tight"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Agregar materia
                  </h3>
                  <p
                    className="mt-1 text-[11px]"
                    style={{ color: "var(--color-text-muted)", fontFamily: "var(--font-mono)" }}
                  >
                    Nueva tarjeta en C{row.semester}
                  </p>
                </button>
              ) : null}
            </div>
          </section>
        ))}
        {editMode ? (
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-dashed px-4 py-2 text-sm font-semibold transition-all duration-200"
            style={{
              borderColor: "rgba(108, 138, 255, 0.4)",
              color: "var(--color-accent)",
              background: "rgba(108, 138, 255, 0.08)",
              fontFamily: "var(--font-display)",
            }}
            onClick={() => setMaxSemester((current) => current + 1)}
          >
            <Plus className="h-4 w-4" /> Agregar cuatrimestre
          </button>
        ) : null}
      </div>
    </div>
  );
}
