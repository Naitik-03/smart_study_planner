export function Alert({ variant = "error", message }) {
  if (!message) return null;

  const style =
    variant === "success"
      ? {
          backgroundColor: "#DDE6BF",
          color: "#3E5420",
          borderColor: "#3E5420",
        }
      : {
          backgroundColor: "#F2CFC8",
          color: "var(--bad)",
          borderColor: "var(--bad)",
        };

  return (
    <div
      role="alert"
      style={style}
      className="rounded-[10px] border-2 px-4 py-3 text-[13px] font-medium"
    >
      {message}
    </div>
  );
}
