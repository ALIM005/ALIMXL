"use client";
// Rulers (mm). Pure drawing from the view; no state of its own.
const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function CreativeRulers({ view, width, height }: { view: any; width: number; height: number }) {
  const step = STEPS.find((s) => s * view.scale >= 56) ?? STEPS[STEPS.length - 1];
  const minor = step / 5;
  const ticks = (len: number, t: number, horizontal: boolean) => {
    const out: any[] = [];
    const startMm = Math.floor((0 - t) / view.scale / minor) * minor;
    const endMm = (len - t) / view.scale;
    for (let mm = startMm; mm <= endMm; mm += minor) {
      const p = mm * view.scale + t;
      const major = Math.abs(mm / step - Math.round(mm / step)) < 1e-6;
      out.push(horizontal
        ? <line key={mm} x1={p} x2={p} y1={major ? 4 : 12} y2={18} stroke="#9aa4b5" strokeWidth={1} />
        : <line key={mm} y1={p} y2={p} x1={major ? 4 : 12} x2={18} stroke="#9aa4b5" strokeWidth={1} />);
      if (major) out.push(horizontal
        ? <text key={`t${mm}`} x={p + 2} y={10} fontSize={9} fill="#cbd5e1">{Math.round(mm)}</text>
        : <text key={`t${mm}`} x={2} y={p - 2} fontSize={9} fill="#cbd5e1" transform={`rotate(-90 2 ${p - 2})`}>{Math.round(mm)}</text>);
    }
    return out;
  };
  return (
    <>
      <div className="cr-corner" />
      <svg className="cr-ruler top" width={Math.max(0, width)} height={18}>{ticks(width, view.tx, true)}</svg>
      <svg className="cr-ruler left" width={18} height={Math.max(0, height)}>{ticks(height, view.ty, false)}</svg>
    </>
  );
}
