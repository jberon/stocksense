import { GripVertical } from "lucide-react";

interface DraggableWidgetProps {
  id: string;
  zone: string;
  isDragging: boolean;
  isOver: boolean;
  onDragStart: (id: string, zone: string) => void;
  onDragOver: (id: string, zone: string) => void;
  onDragEnd: () => void;
  children: React.ReactNode;
}

export function DraggableWidget({
  id,
  zone,
  isDragging,
  isOver,
  onDragStart,
  onDragOver,
  onDragEnd,
  children,
}: DraggableWidgetProps) {
  return (
    <div
      draggable
      data-testid={`draggable-widget-${id}`}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", id);
        onDragStart(id, zone);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        onDragOver(id, zone);
      }}
      onDragEnd={onDragEnd}
      className={`relative group transition-all duration-200 ${
        isDragging ? "opacity-40 scale-[0.98]" : ""
      } ${isOver ? "ring-2 ring-primary ring-offset-2 ring-offset-background rounded-lg" : ""}`}
    >
      <div
        className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing bg-background/80 backdrop-blur-sm rounded-md p-1 border border-border shadow-sm"
        data-testid={`drag-handle-${id}`}
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
      {children}
    </div>
  );
}
