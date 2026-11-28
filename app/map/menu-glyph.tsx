export function MenuGlyph({ state }: { state: "menu" | "close" }) {
  return (
    <span
      aria-hidden="true"
      data-state={state}
      className="menu-glyph relative block size-5"
    >
      <span className="menu-line menu-line-top" />
      <span className="menu-line menu-line-bottom" />
    </span>
  );
}
