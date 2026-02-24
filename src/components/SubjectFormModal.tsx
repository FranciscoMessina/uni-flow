import { Trash2 } from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { useConfirm } from "@/hooks/useConfirm";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/reui/number-field";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  SUBJECT_STATUSES,
  type Subject,
  type SubjectInput,
  type SubjectStatus,
} from "@/lib/types";

interface SubjectFormModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  subject?: Subject;
  subjects: Subject[];
  locked: boolean;
  missingDependencies: string[];
  onClose: () => void;
  onSave: (input: SubjectInput) => Promise<void>;
  onDelete: (subjectId: string) => Promise<void>;
  onChangeStatus: (
    subjectId: string,
    status: SubjectStatus,
  ) => Promise<string | null>;
}

const STATUS_LABELS: Record<SubjectStatus, string> = {
  pendiente: "Pendiente",
  cursando: "Cursando",
  regular: "Regular",
  aprobada: "Aprobada",
};

const STATUS_COLORS: Record<
  SubjectStatus,
  { active: string; activeBg: string; activeBorder: string }
> = {
  pendiente: {
    active: "#8892a8",
    activeBg: "rgba(74, 85, 104, 0.2)",
    activeBorder: "rgba(74, 85, 104, 0.5)",
  },
  cursando: {
    active: "#60a5fa",
    activeBg: "rgba(96, 165, 250, 0.15)",
    activeBorder: "rgba(96, 165, 250, 0.5)",
  },
  regular: {
    active: "#fbbf24",
    activeBg: "rgba(251, 191, 36, 0.15)",
    activeBorder: "rgba(251, 191, 36, 0.5)",
  },
  aprobada: {
    active: "#34d399",
    activeBg: "rgba(52, 211, 153, 0.15)",
    activeBorder: "rgba(52, 211, 153, 0.5)",
  },
};

const EMPTY_FORM: SubjectInput = {
  name: "",
  semester: 1,
  status: "pendiente",
  dependencies: [],
};

export function SubjectFormModal({
  isOpen,
  mode,
  subject,
  subjects,
  locked,
  missingDependencies,
  onClose,
  onSave,
  onDelete,
  onChangeStatus,
}: SubjectFormModalProps) {
  const [form, setForm] = useState<SubjectInput>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dependencyAnchor = useComboboxAnchor();
  const { confirm, ConfirmDialog } = useConfirm();

  useEffect(() => {
    if (!isOpen) return;

    if (subject) {
      setForm({
        name: subject.name,
        semester: subject.semester,
        status: subject.status,
        dependencies: subject.dependencies,
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError(null);
    setBusy(false);
  }, [isOpen, subject]);

  const selectableDependencies = useMemo(
    () =>
      subjects
        .filter((item) => item.id !== subject?.id)
        .sort((a, b) => {
          if (a.semester !== b.semester) return a.semester - b.semester;
          return a.name.localeCompare(b.name);
        }),
    [subject?.id, subjects],
  );

  const subjectNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of selectableDependencies) map.set(s.id, s.name);
    return map;
  }, [selectableDependencies]);

  const subjectIdByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of selectableDependencies) map.set(s.name, s.id);
    return map;
  }, [selectableDependencies]);

  const selectedDependencyNames = useMemo(
    () => (form.dependencies ?? []).map((id) => subjectNameById.get(id) ?? id),
    [form.dependencies, subjectNameById],
  );

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name?.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }
    if (!form.semester || Number(form.semester) < 1) {
      setError("El cuatrimestre debe ser mayor a 0.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await onSave(form);
      onClose();
    } catch {
      setError("No se pudo guardar la materia.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!subject) return;
    const confirmed = await confirm({
      title: "¿Eliminar esta materia?",
      description: `Se eliminará "${subject.name}" de forma permanente.`,
      confirmLabel: "Eliminar",
      variant: "destructive",
    });
    if (!confirmed) return;

    setBusy(true);
    try {
      await onDelete(subject.id);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (status: SubjectStatus) => {
    if (!subject) {
      setForm((previous) => ({ ...previous, status }));
      return;
    }

    if (locked && status !== subject.status) {
      setError(
        `No puedes cambiar el estado. Faltan: ${missingDependencies.join(", ") || "correlativas"}.`,
      );
      return;
    }

    const message = await onChangeStatus(subject.id, status);
    if (message) {
      setError(message);
      return;
    }

    setForm((previous) => ({ ...previous, status }));
    setError(null);
  };

  return (
    <>
      {ConfirmDialog}
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogTitle>
            {mode === "create" ? "Nueva materia" : "Editar materia"}
          </DialogTitle>

          <form onSubmit={onSubmit} className="space-y-5">
            <label
              className="block text-sm"
              style={{ color: "var(--color-text-secondary)" }}
            >
              <span
                style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
              >
                Nombre
              </span>
              <input
                value={form.name ?? ""}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }
                className={
                  "w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors duration-200 mt-1.5 bg-(--color-surface-1) border-(--color-border) text-(--color-text-primary) focus-within:border-(--color-accent)"
                }
                placeholder="Análisis Matemático I"
              />
            </label>

            <div className="flex flex-col gap-4">
              <div
                className="text-sm"
                style={{ color: "var(--color-text-secondary)" }}
              >
                <span
                  style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
                >
                  Cuatrimestre
                </span>
                <div className="mt-1.5">
                  <NumberField
                    value={form.semester}
                    onValueChange={(value) =>
                      setForm((previous) => ({
                        ...previous,
                        semester: value ?? 1,
                      }))
                    }
                    min={1}
                  >
                    <NumberFieldGroup>
                      <NumberFieldDecrement />
                      <NumberFieldInput />
                      <NumberFieldIncrement />
                    </NumberFieldGroup>
                  </NumberField>
                </div>
              </div>

              <div
                className="text-sm"
                style={{ color: "var(--color-text-secondary)" }}
              >
                <span
                  style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}
                >
                  Estado
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {SUBJECT_STATUSES.map((status) => {
                    const isActive = form.status === status;
                    const colors = STATUS_COLORS[status];
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => handleStatusChange(status)}
                        className="rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-200"
                        style={{
                          borderColor: isActive
                            ? colors.activeBorder
                            : "var(--color-border)",
                          background: isActive
                            ? colors.activeBg
                            : "transparent",
                          color: isActive
                            ? colors.active
                            : "var(--color-text-muted)",
                          fontFamily: "var(--font-mono)",
                        }}
                      >
                        {STATUS_LABELS[status]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <p
                className="mb-2 text-sm"
                style={{
                  color: "var(--color-text-secondary)",
                  fontFamily: "var(--font-display)",
                  fontWeight: 500,
                }}
              >
                Correlativas
              </p>
              <Combobox
                multiple
                autoHighlight
                items={selectableDependencies.map((s) => s.name)}
                value={selectedDependencyNames}
                onValueChange={(names) => {
                  const ids = (names as string[]).map(
                    (name) => subjectIdByName.get(name) ?? name,
                  );
                  setForm((previous) => ({ ...previous, dependencies: ids }));
                }}
              >
                <ComboboxChips ref={dependencyAnchor}>
                  <ComboboxValue>
                    {(values) => (
                      <Fragment>
                        {(values as string[]).map((name) => (
                          <ComboboxChip key={name}>{name}</ComboboxChip>
                        ))}
                        <ComboboxChipsInput placeholder="Buscar correlativa..." />
                      </Fragment>
                    )}
                  </ComboboxValue>
                </ComboboxChips>
                <ComboboxContent anchor={dependencyAnchor}>
                  <ComboboxEmpty>No se encontraron correlativas.</ComboboxEmpty>
                  <ComboboxList>
                    {(name) => (
                      <ComboboxItem key={name} value={name}>
                        {name}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>

            {locked && subject && (
              <p
                className="rounded-lg border px-3 py-2.5 text-sm"
                style={{
                  borderColor: "rgba(251, 191, 36, 0.3)",
                  background: "rgba(251, 191, 36, 0.08)",
                  color: "#fcd34d",
                }}
              >
                Bloqueada por correlativas pendientes:{" "}
                {missingDependencies.join(", ")}
              </p>
            )}

            {error && (
              <p
                className="rounded-lg border px-3 py-2.5 text-sm"
                style={{
                  borderColor: "rgba(248, 113, 113, 0.3)",
                  background: "rgba(248, 113, 113, 0.08)",
                  color: "#fca5a5",
                }}
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-between pt-1">
              {mode === "edit" && subject ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors duration-200 disabled:opacity-50 hover:bg-[rgba(248,113,113,0.1)]"
                  style={{
                    borderColor: "rgba(248, 113, 113, 0.3)",
                    color: "#fca5a5",
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  Eliminar
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border px-4 py-2 text-sm transition-colors duration-200 hover:bg-[--color-surface-3]"
                  style={{
                    borderColor: "var(--color-border)",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200 disabled:opacity-50 shadow-[0_0_16px_rgba(108,138,255,0.25)] hover:shadow-[0_0_24px_rgba(108,138,255,0.4)]"
                  style={{
                    background: "var(--color-accent)",
                    color: "#fff",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  {busy ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
