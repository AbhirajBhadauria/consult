import { useState, useEffect, useRef } from "react";
import { ChevronDown, X } from "lucide-react";
import "./MultiSelect.css";

export default function MultiSelect({
  options = [],
  selected = [],
  onChange,
  placeholder = "Select options",
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  function toggleOption(option) {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }
  }

  return (
    <div className="multi-select" ref={dropdownRef}>
      <button
        type="button"
        className={`ms-trigger ${open ? "ms-active" : ""}`}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span>
          {selected.length === 0
            ? placeholder
            : selected.length === 1
            ? selected[0]
            : `${selected.length} selected`}
        </span>

        <ChevronDown
          size={15}
          className={open ? "ms-rotate" : ""}
        />
      </button>

      {open && (
        <div className="ms-dropdown">
          <label className="ms-option ms-select-all">
            <input
              type="checkbox"
              checked={
                options.length > 0 &&
                selected.length === options.length
              }
              onChange={(e) =>
                onChange(e.target.checked ? [...options] : [])
              }
            />
            <span>Select all</span>
          </label>

          <div className="ms-options">
            {options.map((option) => (
              <label className="ms-option" key={option}>
                <input
                  type="checkbox"
                  checked={selected.includes(option)}
                  onChange={() => toggleOption(option)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>

          <div className="ms-footer">
            <button
              type="button"
              className="ms-clear"
              onClick={() => onChange([])}
            >
              Clear all
            </button>

            <button
              type="button"
              className="ms-done"
              onClick={() => setOpen(false)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {selected.length > 0 && (
        <div className="ms-chips">
          {selected.map((option) => (
            <span className="ms-chip" key={option}>
              {option}

              <button
                type="button"
                aria-label={`Remove ${option}`}
                onClick={() => toggleOption(option)}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}