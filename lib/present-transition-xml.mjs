const SPEEDS = new Map([
  ["slow", "slow"],
  ["medium", "med"],
  ["fast", "fast"],
]);
const EFFECTS = new Map([
  ["fade", "<p:fade/>"],
  ["push", '<p:push dir="l"/>'],
  ["wipe", '<p:wipe dir="l"/>'],
]);

export function transitionXml(transition) {
  const effect = transition ? EFFECTS.get(transition.type) : undefined;
  if (!effect) return "";
  const spd = SPEEDS.get(transition.speed) ?? "med";
  return '<p:transition spd="' + spd + '">' + effect + "</p:transition>";
}

export function injectTransition(xml, transition) {
  const tag = transitionXml(transition);
  if (!tag || xml.includes("<p:transition")) return xml;
  const marker = "</p:clrMapOvr>";
  const at = xml.indexOf(marker);
  if (at >= 0) {
    const end = at + marker.length;
    return xml.slice(0, end) + tag + xml.slice(end);
  }
  const close = xml.lastIndexOf("</p:sld>");
  if (close < 0) return xml;
  return xml.slice(0, close) + tag + xml.slice(close);
}
