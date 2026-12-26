import { useState } from "react";

type Props = {
  label: string;
  options: string[];
  value: string[];
  onChange: (values: string[]) => void;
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

  function toggleOption(option: string) {
    if (disabled) return;

    if (value.includes(option)) {
      onChange(value.filter((item) => item !== option));
    } else {
      onChange([...value, option]);
    }
  }

  return (
    <div className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open && !disabled}
        onClick={() => setOpen((previous) => !previous)}
        className={`${className} flex w-full items-center justify-between`}
      >
        <span>
          {value.length === 0
            ? label
            : `${value.length} selected`}
        </span>

        <span>{open ? "⌃" : "⌄"}</span>
      </button>

      {open && !disabled && (
        <div className="absolute left-0 right-0 z-50 mt-2 rounded-xl border border-(--border) bg-(--surface) p-2 shadow-lg">
          <div className="max-h-64 overflow-y-auto">
            {options.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-(--subtle)"
              >
                <input
                  type="checkbox"
                  checked={value.includes(option)}
                  onChange={() => toggleOption(option)}
                  className="h-4 w-4 accent-[#34785a]"
                />

                {option}
              </label>
            ))}
          </div>

          <div className="mt-2 flex justify-between border-t border-(--border) pt-2">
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
              className="rounded-lg bg-(--ink) px-4 py-2 text-xs text-white"
            >
              Done
            </button>
          </div>
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        {value.map((option) => (
          <button
            key={option}
            type="button"
            disabled={disabled}
            onClick={() => toggleOption(option)}
            className="flex items-center gap-2 rounded-full bg-(--subtle) px-3 py-1.5 text-xs"
          >
            {option}
            <span>×</span>
          </button>
        ))}
      </div>
    </div>
  );
}