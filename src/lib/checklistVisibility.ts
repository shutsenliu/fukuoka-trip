import type { TripItem } from '../types';

// Keep archived categories readable when this browser already marked an item done.
// Never prune or rewrite completion records when the available goals change.
export function visibleChecklistItems(source: TripItem[], isCompleted: (id: string) => boolean): TripItem[] {
  return source.filter(item => !item.completedOnly || isCompleted(item.id));
}
