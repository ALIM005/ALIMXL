export function copyCells<T extends object>(cells: T): T {
  return { ...cells };
}
