import { CheckCircle2, Lock, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { type Subject } from "@/lib/types";

const STATUS_LABELS = {
  pendiente: "Pendiente",
  cursando: "Cursando",
  regular: "Regular",
  aprobada: "Aprobada",
} as const;

const STATUS_CONFIG: Record<
  Subject["status"],
  {
    bg: string;
    border: string;
    borderHover: string;
    text: string;
    badgeBg: string;
    badgeText: string;
    glow: string;
    iconColor: string;
  }
> = {
  pendiente: {
    bg: "rgba(30, 36, 51, 0.6)",
    border: "#1e2433",
    borderHover: "#2a3144",
    text: "#8892a8",
    badgeBg: "rgba(74, 85, 104, 0.25)",
    badgeText: "#8892a8",
    glow: "none",
    iconColor: "#5a6478",
  },
  cursando: {
    bg: "rgba(30, 58, 138, 0.2)",
    border: "rgba(96, 165, 250, 0.25)",
    borderHover: "rgba(96, 165, 250, 0.45)",
    text: "#bfdbfe",
    badgeBg: "rgba(96, 165, 250, 0.15)",
    badgeText: "#93bbfd",
    glow: "0 0 24px rgba(96, 165, 250, 0.12)",
    iconColor: "#60a5fa",
  },
  regular: {
    bg: "rgba(120, 53, 15, 0.15)",
    border: "rgba(251, 191, 36, 0.25)",
    borderHover: "rgba(251, 191, 36, 0.45)",
    text: "#fef3c7",
    badgeBg: "rgba(251, 191, 36, 0.15)",
    badgeText: "#fcd34d",
    glow: "0 0 24px rgba(251, 191, 36, 0.1)",
    iconColor: "#fbbf24",
  },
  aprobada: {
    bg: "rgba(6, 78, 59, 0.2)",
    border: "rgba(52, 211, 153, 0.3)",
    borderHover: "rgba(52, 211, 153, 0.5)",
    text: "#a7f3d0",
    badgeBg: "rgba(52, 211, 153, 0.15)",
    badgeText: "#6ee7b7",
    glow: "0 0 24px rgba(52, 211, 153, 0.12)",
    iconColor: "#34d399",
  },
};

interface SubjectCardProps {
  subject: Subject;
  locked: boolean;
  missingDependencies: string[];
  editMode?: boolean;
  isEditing?: boolean;
  isSelected?: boolean;
  isConnectionTarget?: boolean;
  onClick: () => void;
  onCommitName?: (name: string) => void | Promise<void>;
  onCancelName?: () => void;
  onDelete?: () => void;
  onContextMenu?: () => void;
  onHover: (id: string | null) => void;
  registerRef: (element: HTMLDivElement | null) => void;
}

export function SubjectCard({
  subject,
  locked,
  missingDependencies,
  editMode = false,
  isEditing = false,
  isSelected = false,
  isConnectionTarget = false,
  onClick,
  onCommitName,
  onCancelName,
  onDelete,
  onContextMenu,
  onHover,
  registerRef,
}: SubjectCardProps) {
  const lockReason =
    missingDependencies.length > 0
      ? `Faltan correlativas: ${missingDependencies.join(", ")}`
      : "Materia bloqueada";

  const config = STATUS_CONFIG[subject.status];
  const [draftName, setDraftName] = useState(subject.name);
  const hasCommittedRef = useRef(false);

  useEffect(() => {
    setDraftName(subject.name);
  }, [subject.name]);

  useEffect(() => {
    hasCommittedRef.current = false;
  }, [isEditing, subject.id]);

  const handleMouseEnter = useCallback(
    () => onHover(subject.id),
    [onHover, subject.id],
  );
  const handleMouseLeave = useCallback(() => onHover(null), [onHover]);

  const commitName = useCallback(async () => {
    if (hasCommittedRef.current) return;
    hasCommittedRef.current = true;

    const nextName = draftName.trim();
    if (!nextName) {
      onCancelName?.();
      return;
    }

    await onCommitName?.(nextName);
  }, [draftName, onCancelName, onCommitName]);

  return (
    <div
      ref={registerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group w-[220px] shrink-0 rounded-xl border p-4 text-left"
      role="button"
      tabIndex={0}
      style={{
        background: config.bg,
        borderColor: isConnectionTarget
          ? "rgba(108, 138, 255, 0.65)"
          : isSelected
            ? "rgba(110, 231, 183, 0.8)"
            : config.border,
        boxShadow: isSelected ? "0 0 0 2px rgba(52, 211, 153, 0.35)" : config.glow,
        opacity: locked ? 0.55 : 1,
        transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
        outline: "none",
        cursor: editMode ? "pointer" : "default",
        borderStyle: isConnectionTarget ? "dashed" : "solid",
      }}
      onMouseOver={(e) => {
        if (isEditing) return;
        const el = e.currentTarget;
        el.style.borderColor = isConnectionTarget
          ? "rgba(108, 138, 255, 0.8)"
          : isSelected
            ? "rgba(110, 231, 183, 0.9)"
            : config.borderHover;
        el.style.transform = "translateY(0)";
        el.style.boxShadow =
          isSelected
            ? "0 0 0 2px rgba(52, 211, 153, 0.45), 0 0 28px rgba(52, 211, 153, 0.25)"
            : subject.status !== "pendiente"
            ? config.glow.replace("24px", "36px").replace(/0\.\d+\)$/, "0.22)")
            : "0 4px 20px rgba(0,0,0,0.3)";
      }}
      onFocus={(e) => {
        if (isEditing) return;
        const el = e.currentTarget;
        el.style.borderColor = isConnectionTarget
          ? "rgba(108, 138, 255, 0.8)"
          : isSelected
            ? "rgba(110, 231, 183, 0.9)"
            : config.borderHover;
        el.style.transform = "translateY(0)";
        el.style.boxShadow =
          isSelected
            ? "0 0 0 2px rgba(52, 211, 153, 0.45), 0 0 28px rgba(52, 211, 153, 0.25)"
            : subject.status !== "pendiente"
            ? config.glow.replace("24px", "36px").replace(/0\.\d+\)$/, "0.22)")
            : "0 4px 20px rgba(0,0,0,0.3)";
      }}
      onMouseOut={(e) => {
        if (isEditing) return;
        const el = e.currentTarget;
        el.style.borderColor = isConnectionTarget
          ? "rgba(108, 138, 255, 0.65)"
          : isSelected
            ? "rgba(110, 231, 183, 0.8)"
            : config.border;
        el.style.transform = "translateY(0)";
        el.style.boxShadow = isSelected ? "0 0 0 2px rgba(52, 211, 153, 0.35)" : config.glow;
      }}
      onBlur={(e) => {
        if (isEditing) return;
        const el = e.currentTarget;
        el.style.borderColor = isConnectionTarget
          ? "rgba(108, 138, 255, 0.65)"
          : isSelected
            ? "rgba(110, 231, 183, 0.8)"
            : config.border;
        el.style.transform = "translateY(0)";
        el.style.boxShadow = isSelected ? "0 0 0 2px rgba(52, 211, 153, 0.35)" : config.glow;
      }}
      onKeyDown={(event) => {
        if (isEditing) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      onClick={onClick}
      onContextMenu={(event) => {
        if (!editMode || isEditing || !onContextMenu) return;
        event.preventDefault();
        event.stopPropagation();
        onContextMenu();
      }}
      title={locked ? lockReason : "Abrir detalles de la materia"}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {isEditing ? (
            <input
              value={draftName}
              autoFocus
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => setDraftName(event.target.value)}
              onBlur={() => void commitName()}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void commitName();
                }
                if (event.key === "Escape") {
                  event.preventDefault();
                  hasCommittedRef.current = true;
                  onCancelName?.();
                }
              }}
              className="w-full rounded-md border px-2 py-1 text-[13px] font-semibold outline-none"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--color-text-primary)",
                borderColor: "rgba(108, 138, 255, 0.45)",
                background: "rgba(15, 23, 42, 0.7)",
              }}
              placeholder="Nombre de la materia"
            />
          ) : (
            <h3
              className="truncate text-[13px] font-semibold leading-tight"
              style={{
                fontFamily: "var(--font-display)",
                color:
                  subject.status === "pendiente"
                    ? "var(--color-text-primary)"
                    : config.text,
              }}
            >
              {subject.name}
            </h3>
          )}
        </div>
        {editMode && onDelete ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            className="inline-flex size-5 items-center justify-center rounded border transition-colors"
            style={{
              borderColor: "rgba(239, 68, 68, 0.4)",
              color: "rgba(252, 165, 165, 0.9)",
              background: "rgba(127, 29, 29, 0.2)",
            }}
            title="Eliminar materia"
          >
            <X className="size-3.5" />
          </button>
        ) : subject.status === "aprobada" ? (
          <CheckCircle2
            className="size-4 shrink-0"
            style={{ color: config.iconColor }}
          />
        ) : locked ? (
          <Lock
            className="size-4 shrink-0"
            style={{ color: "var(--color-text-muted)" }}
          />
        ) : null}
      </div>

      <div className="flex items-center justify-between">
        <span
          className="rounded-md px-2 py-0.5 text-[11px] font-medium tracking-wide"
          style={{
            background: config.badgeBg,
            color: config.badgeText,
            fontFamily: "var(--font-mono)",
          }}
        >
          {STATUS_LABELS[subject.status]}
        </span>
        <span
          className="text-[11px] font-medium"
          style={{
            color: "var(--color-text-muted)",
            fontFamily: "var(--font-mono)",
          }}
        >
          C{subject.semester}
        </span>
      </div>
    </div>
  );
}
