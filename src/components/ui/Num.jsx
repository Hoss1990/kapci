import { fmt } from "@/lib/format";

// Nombre en typographie soignée : partie entière pleine, décimales un peu plus légères.
export default function Num({ value, digits = 1 }) {
  const s = fmt(value, digits);
  const i = s.lastIndexOf(",");
  if (i < 0) return s;
  return (
    <>
      {s.slice(0, i)}
      <span className="dec">{s.slice(i)}</span>
    </>
  );
}
