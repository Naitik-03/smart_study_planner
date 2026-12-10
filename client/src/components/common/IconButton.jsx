import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const VARIANT_CLASS = {
  ghost: "nb-btn-ghost",
  primary: "nb-btn-primary",
  chalk: "nb-btn-chalk",
  danger: "nb-btn-danger",
};

export function IconButton({
  icon: Icon,
  label,
  variant = "ghost",
  size = "sm",
  onClick,
  disabled = false,
  type = "button",
  className = "",
  ...rest
}) {
  const buttonRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  const updatePosition = useCallback(() => {
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCoords({
      top: rect.top - 8,
      left: rect.left + rect.width / 2,
    });
  }, []);

  const show = useCallback(() => {
    updatePosition();
    setVisible(true);
  }, [updatePosition]);

  const hide = useCallback(() => {
    setVisible(false);
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    const handleKey = (e) => {
      if (e.key === "Escape") setVisible(false);
    };
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("keydown", handleKey);
    };
  }, [visible, updatePosition]);

  const sizeClass = size === "md" ? "nb-btn" : "nb-btn nb-btn-sm nb-btn-icon";
  const variantClass = VARIANT_CLASS[variant] || VARIANT_CLASS.ghost;

  return (
    <>
      <button
        ref={buttonRef}
        type={type}
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className={`${sizeClass} ${variantClass} ${className}`}
        {...rest}
      >
        <Icon size={18} aria-hidden="true" />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <span
            role="tooltip"
            aria-hidden={!visible}
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              transform: "translate(-50%, -100%)",
              backgroundColor: "var(--board)",
              color: "var(--chalk)",
            }}
            className={`pointer-events-none fixed z-[9999] whitespace-nowrap rounded-[6px] px-2.5 py-1 text-[12px] font-medium shadow-md transition-opacity duration-150 ${
              visible ? "opacity-100" : "opacity-0"
            }`}
          >
            {label}
            <span
              style={{
                borderTopColor: "var(--board)",
              }}
              className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent"
            />
          </span>,
          document.body
        )}
    </>
  );
}
