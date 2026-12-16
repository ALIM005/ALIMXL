import { defaultVariant } from "./present-transitions.mjs";

const SPEEDS = new Map([
  ["slow", "slow"],
  ["medium", "med"],
  ["fast", "fast"],
]);

const SIDE_DIR = { left: "l", right: "r", top: "u", bottom: "d" };
const PUSH_DIR = { right: "l", left: "r", bottom: "u", top: "d" };

function variantOf(transition) {
  return transition.variant ?? defaultVariant(transition.type);
}

function effectXml(transition) {
  const v = variantOf(transition);
  switch (transition.type) {
    case "fade":
      return v === "black" ? '<p:fade thruBlk="1"/>' : "<p:fade/>";
    case "cut":
      return v === "black" ? '<p:cut thruBlk="1"/>' : "<p:cut/>";
    case "push":
      return '<p:push dir="' + (PUSH_DIR[v] ?? "l") + '"/>';
    case "wipe":
      return '<p:wipe dir="' + (SIDE_DIR[v] ?? "l") + '"/>';
    case "cover":
      return '<p:cover dir="' + (SIDE_DIR[v] ?? "l") + '"/>';
    case "uncover":
      return '<p:pull dir="' + (SIDE_DIR[v] ?? "l") + '"/>';
    case "split":
      return '<p:split orient="' + (v === "vertical" ? "vert" : "horz") + '" dir="out"/>';
    case "venetian":
    case "venetian3d":
      return '<p:blinds dir="' + (v === "vertical" ? "vert" : "horz") + '"/>';
    case "checkers":
    case "tiles":
      return '<p:checker dir="' + (v === "down" ? "vert" : "horz") + '"/>';
    case "bars":
    case "helix":
      return '<p:randomBar dir="' + (v === "horizontal" ? "horz" : "vert") + '"/>';
    case "comb":
      return '<p:comb dir="' + (v === "vertical" ? "vert" : "horz") + '"/>';
    case "dissolve":
    case "finedissolve":
    case "static":
    case "glitter":
    case "honeycomb":
      return "<p:dissolve/>";
    case "shape":
      return v === "diamond" ? "<p:diamond/>" : "<p:circle/>";
    case "iris":
    case "circles":
    case "ripple":
      return "<p:circle/>";
    case "box":
      return '<p:zoom dir="in"/>';
    case "wedge":
      return "<p:wedge/>";
    case "wheel":
      return '<p:wheel spokes="1"/>';
    case "diagonal":
      return '<p:strips dir="' + ({ tl: "rd", tr: "ld", bl: "ru", br: "lu" }[v] ?? "rd") + '"/>';
    case "newsflash":
      return "<p:newsflash/>";
    case "random":
      return "<p:random/>";
    case "cube":
    case "fall":
    case "turnaround":
    case "turndown":
    case "rochade":
    case "vortex":
      return "<p:fade/>";
    default:
      return "";
  }
}

function speedOf(transition) {
  if (Number.isFinite(transition.duration)) return transition.duration <= 0.6 ? "fast" : transition.duration <= 1.6 ? "med" : "slow";
  return SPEEDS.get(transition.speed) ?? "med";
}

export function transitionXml(transition) {
  if (!transition || typeof transition !== "object") return "";
  const effect = effectXml(transition);
  const auto = transition.advance === "auto" && Number.isFinite(transition.after);
  if (!effect && !auto) return "";
  let attrs = ' spd="' + speedOf(transition) + '"';
  if (auto) attrs += ' advClick="0" advTm="' + Math.round(transition.after * 1000) + '"';
  return effect ? "<p:transition" + attrs + ">" + effect + "</p:transition>" : "<p:transition" + attrs + "/>";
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
