import { Check, ClipboardCopy, Download, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { useConfirm } from "@/hooks/useConfirm";
import type { Subject } from "@/lib/types";

interface ImportExportProps {
  subjects: Subject[];
  onImportMerge: (subjects: Subject[]) => Promise<void>;
  onImportReplace: (subjects: Subject[]) => Promise<void>;
}

type ModalMode = null | "export" | "import";

export function ImportExport({
  subjects,
  onImportMerge,
  onImportReplace,
}: ImportExportProps) {
  const [mode, setMode] = useState<ModalMode>(null);
  const [importText, setImportText] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const { confirm, alert, ConfirmDialog } = useConfirm();

  const exportJson = subjects.length
    ? JSON.stringify(subjects, null, 2)
    : "";

  useEffect(() => {
    if (mode === "export" && textareaRef.current) {
      textareaRef.current.select();
    }
  }, [mode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      textareaRef.current?.select();
      document.execCommand("copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleImport = async () => {
    setError(null);
    const trimmed = importText.trim();
    if (!trimmed) {
      setError("Pega un JSON válido antes de importar.");
      return;
    }

    try {
      const parsed = JSON.parse(trimmed) as Subject[];
      if (!Array.isArray(parsed)) {
        setError("El JSON debe contener un arreglo de materias.");
        return;
      }

      const merge = await confirm({
        title: "¿Cómo importar?",
        description: "Elegí fusionar para agregar las materias nuevas sin perder las actuales, o reemplazar para sobrescribir todo.",
        confirmLabel: "Fusionar",
        cancelLabel: "Reemplazar",
        variant: "info",
      });
      if (merge) {
        await onImportMerge(parsed);
      } else {
        const confirmReplace = await confirm({
          title: "¿Reemplazar toda la data?",
          description: "Esto eliminará todas tus materias actuales y las reemplazará con las importadas.",
          confirmLabel: "Sí, reemplazar",
          variant: "destructive",
        });
        if (!confirmReplace) return;
        await onImportReplace(parsed);
      }

      setImportText("");
      setMode(null);
    } catch {
      setError("JSON inválido. Verifica el formato e intenta nuevamente.");
    }
  };

  const close = () => {
    setMode(null);
    setImportText("");
    setError(null);
    setCopied(false);
  };

  const btnClass =
    "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200";

  const btnStyle = {
    borderColor: "var(--color-border)",
    background: "var(--color-surface-3)",
    color: "var(--color-text-secondary)",
    fontFamily: "var(--font-body)",
  };

  return (
    <>
      {ConfirmDialog}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={async () => {
            if (!subjects.length) {
              await alert({
                title: "Sin materias",
                description: "No hay materias para exportar todavía.",
                variant: "info",
              });
              return;
            }
            setMode("export");
          }}
          className={btnClass}
          style={btnStyle}
        >
          <Download className="h-4 w-4" />
          Exportar
        </button>

        <button
          type="button"
          onClick={() => setMode("import")}
          className={btnClass}
          style={btnStyle}
        >
          <Upload className="h-4 w-4" />
          Importar
        </button>
      </div>

      <Dialog
        open={mode === "export"}
        onOpenChange={(open) => { if (!open) close(); }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogTitle>Exportar materias</DialogTitle>
          <textarea
            ref={mode === "export" ? textareaRef : undefined}
            readOnly
            value={exportJson}
            className="w-full rounded-lg border p-3 text-xs leading-relaxed outline-none"
            style={{
              background: "var(--color-surface-3)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-primary)",
              fontFamily: "monospace",
              minHeight: "200px",
              maxHeight: "400px",
              resize: "vertical",
            }}
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200"
            style={{
              background: copied ? "#34d399" : "var(--color-accent)",
              color: "#fff",
              fontFamily: "var(--font-body)",
            }}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copiado
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4" />
                Copiar JSON
              </>
            )}
          </button>
        </DialogContent>
      </Dialog>

      <Dialog
        open={mode === "import"}
        onOpenChange={(open) => { if (!open) close(); }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogTitle>Importar materias</DialogTitle>
          <textarea
            ref={mode === "import" ? textareaRef : undefined}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setError(null);
            }}
            placeholder="Pega aquí el JSON exportado..."
            className="w-full rounded-lg border p-3 text-xs leading-relaxed outline-none"
            style={{
              background: "var(--color-surface-3)",
              borderColor: error ? "#f87171" : "var(--color-border)",
              color: "var(--color-text-primary)",
              fontFamily: "monospace",
              minHeight: "200px",
              maxHeight: "400px",
              resize: "vertical",
            }}
          />
          {error && (
            <p className="text-xs" style={{ color: "#f87171" }}>
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={handleImport}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200"
            style={{
              background: "var(--color-accent)",
              color: "#fff",
              fontFamily: "var(--font-body)",
            }}
          >
            <Upload className="h-4 w-4" />
            Importar
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
