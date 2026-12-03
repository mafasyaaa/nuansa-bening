"use client";

import { useEffect, useState } from "react";

function sanitizeDigits(val: string | number | undefined | null): string {
  if (val === undefined || val === null) return "";
  return String(val).replace(/\D/g, "");
}

function formatThousandDots(digits: string): string {
  if (!digits) return "";
  const num = Number(digits);
  if (!Number.isFinite(num)) return "";
  return num.toLocaleString("id-ID");
}

export function RupiahInput({
  name,
  value,
  defaultValue,
  onValueChange,
  required = false,
  min = 0,
  placeholder = "Contoh: 100.000",
  accent = "teal",
}: {
  name: string;
  value?: number | string;
  defaultValue?: number | string;
  onValueChange?: (numValue: number, rawDigits: string) => void;
  required?: boolean;
  min?: number;
  placeholder?: string;
  accent?: "teal" | "emerald" | "rose";
}) {
  const isControlled = value !== undefined;
  const [internalDigits, setInternalDigits] = useState<string>(() =>
    sanitizeDigits(defaultValue)
  );

  useEffect(() => {
    if (isControlled) {
      setInternalDigits(sanitizeDigits(value));
    }
  }, [isControlled, value]);

  const activeDigits = isControlled ? sanitizeDigits(value) : internalDigits;
  const displayValue = formatThousandDots(activeDigits);

  const focusClass =
    accent === "emerald"
      ? "focus-within:border-emerald-600"
      : accent === "rose"
        ? "focus-within:border-rose-600"
        : "focus-within:border-teal-600";

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const digits = sanitizeDigits(e.target.value);
    if (!isControlled) {
      setInternalDigits(digits);
    }
    onValueChange?.(digits ? Number(digits) : 0, digits);
  }

  return (
    <div
      className={`mt-1 flex w-full items-center overflow-hidden rounded-xl border border-slate-300 bg-white ${focusClass}`}
    >
      <span className="select-none border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-500">
        Rp
      </span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        required={required}
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={name}
        pattern={min > 0 ? ".*[1-9].*" : undefined}
        title={min > 0 ? "Nominal harus lebih dari 0" : undefined}
        className="w-full px-3 py-2.5 text-base font-medium text-slate-900 focus:outline-none sm:text-sm"
      />
      <input type="hidden" name={name} value={activeDigits} />
    </div>
  );
}
