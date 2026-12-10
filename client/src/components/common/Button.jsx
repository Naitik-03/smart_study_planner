const VARIANT_MAP = {
  primary: "nb-btn-primary",
  secondary: "nb-btn-ghost",
  ghost: "nb-btn-ghost",
  chalk: "nb-btn-chalk",
  danger: "nb-btn-danger",
};

export function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  icon: Icon,
  disabled = false,
  className = "",
  ...rest
}) {
  const variantClass = VARIANT_MAP[variant] || VARIANT_MAP.primary;
  const sizeClass = size === "sm" ? "nb-btn-sm" : "";

  return (
    <button
      type={type}
      disabled={disabled}
      className={`nb-btn ${variantClass} ${sizeClass} ${className}`}
      {...rest}
    >
      {Icon && <Icon size={18} aria-hidden="true" />}
      {children}
    </button>
  );
}
