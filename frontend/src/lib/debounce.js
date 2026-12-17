/**
 * Creates a debounced function that delays invoking func until after wait milliseconds.
 */
export function debounce(func, wait = 250) {
  let timeout;
  const executedFunction = function (...args) {
    const later = () => {
      timeout = undefined;
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
  executedFunction.cancel = () => {
    clearTimeout(timeout);
    timeout = undefined;
  };
  return executedFunction;
}
