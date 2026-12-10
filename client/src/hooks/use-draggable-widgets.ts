import { useState, useCallback, useRef, useEffect } from "react";

const STORAGE_KEY = "dashboard_widget_order";

interface DragState {
  draggedId: string | null;
  overId: string | null;
}

interface WidgetOrder {
  rightColumn: string[];
  bottomRow: string[];
}

const DEFAULT_ORDER: WidgetOrder = {
  rightColumn: ["performance", "allocation", "quickActions"],
  bottomRow: ["marketMovers", "rebalancing", "marketOverview"],
};

const VALID_IDS = new Set([
  ...DEFAULT_ORDER.rightColumn,
  ...DEFAULT_ORDER.bottomRow,
]);

function loadOrder(): WidgetOrder {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_ORDER;
    const parsed = JSON.parse(stored);
    if (
      Array.isArray(parsed.rightColumn) &&
      Array.isArray(parsed.bottomRow) &&
      parsed.rightColumn.length === DEFAULT_ORDER.rightColumn.length &&
      parsed.bottomRow.length === DEFAULT_ORDER.bottomRow.length &&
      parsed.rightColumn.every((id: string) => VALID_IDS.has(id)) &&
      parsed.bottomRow.every((id: string) => VALID_IDS.has(id))
    ) {
      return parsed;
    }
    return DEFAULT_ORDER;
  } catch {
    return DEFAULT_ORDER;
  }
}

function saveOrder(order: WidgetOrder) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
}

export function useDraggableWidgets() {
  const [order, setOrder] = useState<WidgetOrder>(loadOrder);
  const [dragState, setDragState] = useState<DragState>({ draggedId: null, overId: null });
  const dragZoneRef = useRef<string | null>(null);
  const didReorderRef = useRef(false);

  useEffect(() => {
    saveOrder(order);
  }, [order]);

  const handleDragStart = useCallback((id: string, zone: string) => {
    dragZoneRef.current = zone;
    didReorderRef.current = false;
    setDragState({ draggedId: id, overId: null });
  }, []);

  const handleDragOver = useCallback((id: string, zone: string) => {
    if (zone !== dragZoneRef.current) return;
    setDragState((prev) => {
      if (prev.overId === id) return prev;
      return { ...prev, overId: id };
    });
  }, []);

  const handleDragEnd = useCallback(() => {
    if (didReorderRef.current) {
      setDragState({ draggedId: null, overId: null });
      dragZoneRef.current = null;
      return;
    }
    didReorderRef.current = true;

    setDragState((prev) => {
      if (!prev.draggedId || !prev.overId || prev.draggedId === prev.overId) {
        return { draggedId: null, overId: null };
      }

      const zone = dragZoneRef.current as keyof WidgetOrder;
      if (!zone) return { draggedId: null, overId: null };

      setOrder((currentOrder) => {
        const items = [...currentOrder[zone]];
        const fromIndex = items.indexOf(prev.draggedId!);
        const toIndex = items.indexOf(prev.overId!);
        if (fromIndex === -1 || toIndex === -1) return currentOrder;
        items.splice(fromIndex, 1);
        items.splice(toIndex, 0, prev.draggedId!);
        return { ...currentOrder, [zone]: items };
      });

      return { draggedId: null, overId: null };
    });
    dragZoneRef.current = null;
  }, []);

  const resetOrder = useCallback(() => {
    setOrder(DEFAULT_ORDER);
  }, []);

  return {
    order,
    dragState,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    resetOrder,
  };
}
