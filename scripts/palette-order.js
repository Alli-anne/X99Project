// Insert a color among the movable slots, leaving locked slots in place.
export function reorderUnlocked(order, role, targetIndex, locks = {}) {
  if (!order.includes(role) || locks[role] || targetIndex < 0 || targetIndex >= order.length || locks[order[targetIndex]]) return [...order];
  const movable = order.filter(key => !locks[key]);
  const target = movable.indexOf(order[targetIndex]);
  movable.splice(movable.indexOf(role), 1);
  movable.splice(target, 0, role);
  let index = 0;
  return order.map(key => locks[key] ? key : movable[index++]);
}
