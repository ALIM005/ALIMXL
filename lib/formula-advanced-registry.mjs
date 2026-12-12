/**
 * ALIMXL Advanced Formula Registry (v2)
 *
 * Connects formula-advanced-2.mjs ... formula-advanced-5.mjs (scalar functions)
 * to lib/formula-core.mjs. Array functions (FREQUENCY, LINEST, LOGEST, TREND,
 * GROWTH) live in formula-advanced-1.mjs and are wired via spill-functions.mjs.
 */

import ADVANCED_FORMULA_FUNCTIONS_2 from "./formula-advanced-2.mjs";
import ADVANCED_FORMULA_FUNCTIONS_3 from "./formula-advanced-3.mjs";
import ADVANCED_FORMULA_FUNCTIONS_4 from "./formula-advanced-4.mjs";
import ADVANCED_FORMULA_FUNCTIONS_5 from "./formula-advanced-5.mjs";
import ENGINEERING_FORMULA_FUNCTIONS from "./formula-advanced-6.mjs";
import ADVANCED_FORMULA_FUNCTIONS_7 from "./formula-advanced-7.mjs";
import ADVANCED_FORMULA_FUNCTIONS_8 from "./formula-advanced-8.mjs";
import ADVANCED_FORMULA_FUNCTIONS_9 from "./formula-advanced-9.mjs";
import ADVANCED_FORMULA_FUNCTIONS_10 from "./formula-advanced-10.mjs";
import ADVANCED_FORMULA_FUNCTIONS_11 from "./formula-advanced-11.mjs";
import ADVANCED_FORMULA_FUNCTIONS_12 from "./formula-advanced-12.mjs";
import ADVANCED_FORMULA_FUNCTIONS_13 from "./formula-advanced-13.mjs";
import ADVANCED_FORMULA_FUNCTIONS_14 from "./formula-advanced-14.mjs";

const ADVANCED_FUNCTIONS = {
  ...ADVANCED_FORMULA_FUNCTIONS_2,
  ...ADVANCED_FORMULA_FUNCTIONS_3,
  ...ADVANCED_FORMULA_FUNCTIONS_4,
  ...ADVANCED_FORMULA_FUNCTIONS_5,
};

// Functions added after the statistical registry (formula-advanced-6/7/8.mjs).
// Kept outside ADVANCED_FUNCTIONS so the statistical registry and its tests
// (exactly 27 scalar functions) stay unchanged.
const ENGINEERING_FUNCTIONS = {
  ...ENGINEERING_FORMULA_FUNCTIONS,
  ...ADVANCED_FORMULA_FUNCTIONS_7,
  ...ADVANCED_FORMULA_FUNCTIONS_8,
  ...ADVANCED_FORMULA_FUNCTIONS_9,
  ...ADVANCED_FORMULA_FUNCTIONS_10,
  ...ADVANCED_FORMULA_FUNCTIONS_11,
  ...ADVANCED_FORMULA_FUNCTIONS_12,
  ...ADVANCED_FORMULA_FUNCTIONS_13,
  ...ADVANCED_FORMULA_FUNCTIONS_14,
};

const FORMULA_ERRORS = ["#VALUE!", "#N/A", "#NUM!", "#DIV/0!", "#REF!", "#NAME?", "#CALC!", "#NULL!", "#SPILL!"];

function isFormulaError(value) {
  return typeof value === "string" && FORMULA_ERRORS.includes(value);
}

function errorFrom(error) {
  const message = String(error?.message ?? error);
  for (const code of FORMULA_ERRORS) {
    if (message.includes(code)) return code;
  }
  return "#VALUE!";
}

export function evalAdvancedFunction(node, helpers) {
  const definition = Object.prototype.hasOwnProperty.call(ADVANCED_FUNCTIONS, node.name)
    ? ADVANCED_FUNCTIONS[node.name]
    : Object.prototype.hasOwnProperty.call(ENGINEERING_FUNCTIONS, node.name)
      ? ENGINEERING_FUNCTIONS[node.name]
      : undefined;
  if (!definition) return undefined;

  const { args, ev } = helpers;
  if (args.length < definition.minArgs || args.length > definition.maxArgs) return "#VALUE!";

  // Reference-aware functions (AREAS, SHEET, CELL, ...) work on the parsed nodes.
  if (typeof definition.evalNode === "function") {
    try {
      const result = definition.evalNode(node, helpers);
      if (typeof result === "number" && !Number.isFinite(result)) return "#NUM!";
      return result;
    } catch (error) {
      return errorFrom(error);
    }
  }

  const values = [];
  for (let index = 0; index < args.length; index += 1) {
    const value = ev(index);
    if (isFormulaError(value)) return value;
    values.push(value);
  }

  try {
    const result = definition.evaluate(values);
    if (typeof result === "number" && !Number.isFinite(result)) return "#NUM!";
    return result;
  } catch (error) {
    return errorFrom(error);
  }
}

export const ADVANCED_FUNCTION_NAMES = Object.keys(ADVANCED_FUNCTIONS);
export const ENGINEERING_FUNCTION_NAMES = Object.keys(ENGINEERING_FUNCTIONS);

export default ADVANCED_FUNCTIONS;
