/**
 * ALIMXL Advanced Formula Module 13 - Batch 5 (external-data compatibility functions)
 *
 * Excel functions: CUBEMEMBER, CUBEMEMBERPROPERTY, CUBERANKEDMEMBER, CUBESET,
 * CUBESETCOUNT, CUBEVALUE, CUBEKPIMEMBER, RTD, CALL, REGISTER.ID
 *
 * ALIMXL has no OLAP cube connection, no COM real-time-data server and never
 * runs native code, so these functions are recognised (correct argument
 * counts, no #NAME? "unknown function" confusion in the formula bar) and
 * return the error Excel gives when the external source is unavailable:
 *   - CUBE* functions: #NAME?  (no valid workbook connection / OLAP server)
 *   - RTD:             #N/A    (no real-time data server installed)
 *   - CALL, REGISTER.ID: #VALUE! (native DLL calls are intentionally blocked)
 */

function fail(code) {
  throw new Error(code);
}

const unavailable = (code) => () => fail(code);

const def = (name, category, description, minArgs, maxArgs, code) => ({
  name, category, description, minArgs, maxArgs, evaluate: unavailable(code),
});

export const ADVANCED_FORMULA_FUNCTIONS_13 = {
  CUBEKPIMEMBER: def("CUBEKPIMEMBER", "Cube", "Returns a key performance indicator property from an OLAP cube.", 3, 4, "#NAME?"),
  CUBEMEMBER: def("CUBEMEMBER", "Cube", "Returns a member or tuple from an OLAP cube.", 2, 3, "#NAME?"),
  CUBEMEMBERPROPERTY: def("CUBEMEMBERPROPERTY", "Cube", "Returns the value of a member property from an OLAP cube.", 3, 3, "#NAME?"),
  CUBERANKEDMEMBER: def("CUBERANKEDMEMBER", "Cube", "Returns the nth, or ranked, member in a set.", 3, 4, "#NAME?"),
  CUBESET: def("CUBESET", "Cube", "Defines a calculated set of members or tuples from an OLAP cube.", 2, 5, "#NAME?"),
  CUBESETCOUNT: def("CUBESETCOUNT", "Cube", "Returns the number of items in a set.", 1, 1, "#NAME?"),
  CUBEVALUE: def("CUBEVALUE", "Cube", "Returns an aggregated value from an OLAP cube.", 1, 255, "#NAME?"),
  RTD: def("RTD", "Lookup", "Retrieves real-time data from a COM automation server.", 3, 253, "#N/A"),
  CALL: def("CALL", "Add-in", "Calls a procedure in a DLL (blocked in ALIMXL).", 1, 255, "#VALUE!"),
  "REGISTER.ID": def("REGISTER.ID", "Add-in", "Returns the register ID of a DLL procedure (blocked in ALIMXL).", 2, 3, "#VALUE!"),
};

export default ADVANCED_FORMULA_FUNCTIONS_13;
