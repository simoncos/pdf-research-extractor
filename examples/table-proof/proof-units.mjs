/**
 * @typedef {'unit' | 'footnote' | 'value'} ProofField
 */

/**
 * @typedef {string | number | null | undefined} ProofValue
 * @typedef {{ unit?: ProofValue, footnote?: ProofValue, value?: ProofValue }} ProofCell
 */

const FIELDS = ['unit', 'footnote', 'value'];

/**
 * Report proof fields whose raw values differ, in the stated field order.
 * Values are compared without coercion or unit conversion.
 *
 * @param {ProofCell} left
 * @param {ProofCell} right
 * @returns {ProofField[]}
 */
export function proofUnits(left, right) {
  /** @type {ProofField[]} */
  const changed = [];
  for (const field of FIELDS) {
    if (left[field] !== right[field]) {
      changed.push(/** @type {ProofField} */ (field));
    }
  }
  return changed;
}
