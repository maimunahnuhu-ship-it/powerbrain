/** Messages (design-system.md § 8.5) : erreur, succès ou information. */
export function Message({ type, children }: { type: "error" | "success" | "info"; children: React.ReactNode }) {
  const icone = type === "error" ? "!" : type === "info" ? "i" : "✓";
  return (
    <div className={`alert alert-${type}`} role={type === "error" ? "alert" : "status"}>
      <span className="ico" aria-hidden="true">
        {icone}
      </span>
      <span>{children}</span>
    </div>
  );
}
