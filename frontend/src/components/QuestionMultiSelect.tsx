import { useState, useEffect, useRef, useId } from "react";

type Props = {
  label: string;
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  className?: string;
};

export default function QuestionMultiSelect({
  label,
  options,
  value,
  onChange,
  disabled = false,
  className = "",
}: Props) {
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    function handleOutside(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutside);

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutside
      );
    };
  }, []);

  function toggleOption(option: string) {
    if (disabled) return;

    const nextValues = value.includes(option)
      ? value.filter((item) => item !== option)
      : [...value, option];

    onChange(nextValues);
  }

  return (
    <div
      ref={containerRef}
      className="w-full min-w-0 self-start"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      }}
    >
      {/* Dropdown button */}

      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-expanded={open && !disabled}
        aria-controls={menuId}
        onClick={() => setOpen((previous) => !previous)}
        className={`${className} flex w-full items-center justify-between gap-3 text-left`}
      >
        <span className="truncate">
          {value.length === 0
            ? label
            : value.length === 1
              ? value[0]
              : `${value.length} selected`}
        </span>

        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
          className={`shrink-0 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Multiple-selection dropdown */}

      {open && !disabled && (
        <div
          id={menuId}
          className="mt-2 rounded-xl border border-(--border) bg-(--surface) p-2"
        >
          <div
            role="group"
            aria-label={label}
            className="max-h-64 overflow-y-auto"
          >
            {options.map((option) => {
              const selected = value.includes(option);

              return (
                <button
                  key={option}
                  type="button"
                  role="checkbox"
                  aria-checked={selected}
                  onClick={() => toggleOption(option)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition-colors ${
                    selected
                      ? "bg-(--subtle) font-medium"
                      : "hover:bg-gray-500/10"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      selected
                        ? "border-[#34785a] bg-[#34785a] text-white"
                        : "border-(--border)"
                    }`}
                  >
                    {selected && (
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    )}
                  </span>

                  <span>{option}</span>
                </button>
              );
            })}
          </div>

          {/* Dropdown actions */}

          <div className="mt-2 flex items-center justify-between border-t border-(--border) pt-2">
            <button
              type="button"
              onClick={() => onChange([])}
              className="px-3 py-2 text-xs text-(--muted)"
            >
              Clear all
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-(--ink) px-4 py-2 text-xs font-semibold text-white"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Selected tags */}

      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((item) => (
            <button
              key={item}
              type="button"
              disabled={disabled}
              onClick={() => toggleOption(item)}
              aria-label={`Remove ${item}`}
              className="inline-flex items-center gap-2 rounded-full bg-(--subtle) px-3 py-1.5 text-xs"
            >
              {item}
              <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}