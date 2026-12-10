import { useState } from "react";
import { LuEye, LuEyeOff } from "react-icons/lu";

export function InputField({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
  autoComplete,
  minLength,
  className = "",
  ...rest
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[13px] font-semibold text-[var(--ink)]"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          minLength={minLength}
          {...rest}
          className={`nb-input ${isPassword ? "pr-11" : ""} ${className}`.trim()}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            title={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-md p-1.5 text-[var(--muted)] transition-colors hover:bg-[var(--tan)]/50 hover:text-[var(--ink)]"
          >
            {showPassword ? (
              <LuEyeOff size={18} aria-hidden="true" />
            ) : (
              <LuEye size={18} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
