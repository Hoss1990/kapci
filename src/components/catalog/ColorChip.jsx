import { paint } from "@/lib/paint";

export default function ColorChip({ color, selected, onSelect }) {
  return (
    <li>
      <button type="button" className="chip" aria-pressed={selected} onClick={() => onSelect(color.id)}>
        <span className="chipColor" style={paint(color, 50)} />
        <span className="chipLabel">
          <strong>{color.name}</strong>
          <span className="chipMaker">{color.maker}</span>
          <span className="chipMeta">
            <span className="mono">{color.code}</span>
            <span className="tag">{color.line}</span>
          </span>
        </span>
      </button>
    </li>
  );
}
