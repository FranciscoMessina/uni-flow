import { AlertTriangle, Info, Trash2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive" | "info";
}

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

const VARIANT_ICON = {
  default: AlertTriangle,
  destructive: Trash2,
  info: Info,
} as const;

const VARIANT_ACCENT = {
  default: {
    color: "#fbbf24",
    bg: "rgba(251, 191, 36, 0.12)",
    border: "rgba(251, 191, 36, 0.3)",
  },
  destructive: {
    color: "#f87171",
    bg: "rgba(248, 113, 113, 0.12)",
    border: "rgba(248, 113, 113, 0.3)",
  },
  info: {
    color: "#6c8aff",
    bg: "rgba(108, 138, 255, 0.12)",
    border: "rgba(108, 138, 255, 0.3)",
  },
} as const;

export function useConfirm() {
  const [state, setState] = useState<ConfirmState | null>(null);
  const resolveRef = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions): Promise<boolean> =>
      new Promise<boolean>((resolve) => {
        resolveRef.current = resolve;
        setState({ ...options, resolve });
      }),
    [],
  );

  const alert = useCallback(
    (options: Omit<ConfirmOptions, "cancelLabel">): Promise<void> =>
      new Promise<void>((resolve) => {
        const wrapped = () => {
          resolve();
          return true;
        };
        resolveRef.current = wrapped as unknown as (v: boolean) => void;
        setState({
          ...options,
          cancelLabel: "__none__",
          confirmLabel: options.confirmLabel ?? "Aceptar",
          resolve: () => resolve(),
        });
      }),
    [],
  );

  const close = useCallback(
    (value: boolean) => {
      state?.resolve(value);
      setState(null);
      resolveRef.current = null;
    },
    [state],
  );

  const variant = state?.variant ?? "default";
  const accent = VARIANT_ACCENT[variant];
  const Icon = VARIANT_ICON[variant];
  const showCancel = state?.cancelLabel !== "__none__";

  const ConfirmDialog = state ? (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close(false);
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-95">
        <div className="flex flex-col items-center gap-4 text-center">
          <div
            className="flex size-12 items-center justify-center rounded-xl border"
            style={{
              background: accent.bg,
              borderColor: accent.border,
            }}
          >
            <Icon className="size-5" style={{ color: accent.color }} />
          </div>

          <div className="space-y-1.5">
            <DialogTitle className="text-base">{state.title}</DialogTitle>
            {state.description && (
              <DialogDescription>{state.description}</DialogDescription>
            )}
          </div>
        </div>

        <DialogFooter className="mt-2 flex-row gap-3 sm:justify-center">
          {showCancel && (
            <button
              type="button"
              onClick={() => close(false)}
              className="flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors duration-200 hover:bg-[--color-surface-3]"
              style={{
                borderColor: "var(--color-border)",
                color: "var(--color-text-secondary)",
              }}
            >
              {state.cancelLabel ?? "Cancelar"}
            </button>
          )}
          <button
            type="button"
            onClick={() => close(true)}
            className="flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-200"
            style={{
              background:
                variant === "destructive" ? "#dc2626" : "var(--color-accent)",
              color: "#fff",
              fontFamily: "var(--font-display)",
              boxShadow:
                variant === "destructive"
                  ? "0 0 16px rgba(220, 38, 38, 0.25)"
                  : "0 0 16px rgba(108, 138, 255, 0.25)",
            }}
          >
            {state.confirmLabel ?? "Confirmar"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ) : null;

  return { confirm, alert, ConfirmDialog };
}
