import { useState } from 'preact/hooks';

/**
 * Reordering steps by dragging one onto another. It holds which step is being dragged and which
 * it is over, and hands each step the handlers to spread on its element. The arrows on an open
 * step do the same without a pointer: a touch screen that has no drag still has those.
 */
export function useStepDrag(onPlace: (stepId: string, targetStepId: string) => void) {
  const [draggedStepId, setDraggedStepId] = useState<string | null>(null);
  const [overStepId, setOverStepId] = useState<string | null>(null);

  const end = () => {
    setDraggedStepId(null);
    setOverStepId(null);
  };

  return {
    /** The step another is being dragged over, to mark where it would land. */
    overStepId: overStepId === draggedStepId ? null : overStepId,
    handlers: (stepId: string) => ({
      onDragStart: (event: DragEvent) => {
        event.dataTransfer?.setData('text/plain', stepId);
        setDraggedStepId(stepId);
      },
      onDragOver: (event: DragEvent) => {
        if (draggedStepId) {
          event.preventDefault();
          setOverStepId(stepId);
        }
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();

        if (draggedStepId) {
          onPlace(draggedStepId, stepId);
        }

        end();
      },
      onDragEnd: end,
    }),
  };
}
