'use client';

import { ReactNode } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SortableOptions {
  ref: (node: HTMLElement | null) => void;
  style: React.CSSProperties;
  className: string;
}
interface DraggableListProps<T> {
  items: T[];
  onReorder: (items: T[]) => void;
  renderItem: (
    item: T,
    options: {
      button: ReactNode;
      attributes: SortableOptions;
    }
  ) => ReactNode;
  getItemId: (item: T) => string | number;
  className?: string;
  /** How the items are laid out. The caller still writes the markup around them. */
  layout?: 'list' | 'grid';
  /** Names an item to screen readers, for lists where the text beside it does not. */
  getItemLabel?: (item: T) => string;
}

interface SortableItemProps {
  id: string | number;
  label?: string;
  children: (options: {
    button: ReactNode;
    attributes: SortableOptions;
  }) => ReactNode;
}

function SortableItem({ id, label, children }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <>
      {children({
        button: (
          <button
            type="button"
            className="cursor-grab touch-none p-1 text-muted-foreground hover:text-foreground active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
            <span className="sr-only">
              {label ? `Move ${label}` : 'Drag to reorder'}
            </span>
          </button>
        ),
        attributes: {
          ref: setNodeRef,
          style,
          className: isDragging ? 'z-50 opacity-50' : '',
        },
      })}
    </>
  );
}

export function DraggableList<T>({
  items,
  onReorder,
  renderItem,
  getItemId,
  className,
  layout = 'list',
  getItemLabel,
}: DraggableListProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = items.findIndex(
        (item) => String(getItemId(item)) === String(active.id)
      );
      const newIndex = items.findIndex(
        (item) => String(getItemId(item)) === String(over.id)
      );

      const reorderedItems = arrayMove(items, oldIndex, newIndex);
      onReorder(reorderedItems);
    }
  }

  const itemIds = items.map((item) => String(getItemId(item)));

  function place(id: string | number) {
    return `position ${itemIds.indexOf(String(id)) + 1} of ${items.length}`;
  }
  function label(id: string | number) {
    const item = items.find((item) => String(getItemId(item)) === String(id));
    return item && getItemLabel ? getItemLabel(item) : 'the item';
  }
  // Without labels, the announcements of dnd-kit stay as they are.
  const accessibility = getItemLabel && {
    // Keeps the hidden text of dnd-kit out of the list that the caller wraps around.
    container: typeof document === 'undefined' ? undefined : document.body,
    announcements: {
      onDragStart: ({ active }: Pick<DragEndEvent, 'active'>) =>
        `Picked up ${label(active.id)}, at ${place(active.id)}.`,
      onDragOver: ({ active, over }: Pick<DragEndEvent, 'active' | 'over'>) =>
        over ? `${label(active.id)} is over ${place(over.id)}.` : undefined,
      onDragEnd: ({ active, over }: Pick<DragEndEvent, 'active' | 'over'>) =>
        `Dropped ${label(active.id)}${over ? ` at ${place(over.id)}` : ''}.`,
      onDragCancel: ({ active }: Pick<DragEndEvent, 'active'>) =>
        `Cancelled. ${label(active.id)} is back at ${place(active.id)}.`,
    },
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={accessibility}
    >
      <SortableContext
        items={itemIds}
        strategy={
          layout === 'grid' ? rectSortingStrategy : verticalListSortingStrategy
        }
      >
        <>
          {items.map((item) => {
            const id = String(getItemId(item));
            return (
              <SortableItem key={id} id={id} label={getItemLabel?.(item)}>
                {(options) => renderItem(item, options)}
              </SortableItem>
            );
          })}
        </>
      </SortableContext>
    </DndContext>
  );
}
