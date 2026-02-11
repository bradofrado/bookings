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
}

interface SortableItemProps {
  id: string | number;
  children: (options: {
    button: ReactNode;
    attributes: SortableOptions;
  }) => ReactNode;
}

function SortableItem({ id, children }: SortableItemProps) {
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
            <span className="sr-only">Drag to reorder</span>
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

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
        <>
          {items.map((item) => {
            const id = String(getItemId(item));
            return (
              <SortableItem key={id} id={id}>
                {(options) => renderItem(item, options)}
              </SortableItem>
            );
          })}
        </>
      </SortableContext>
    </DndContext>
  );
}
