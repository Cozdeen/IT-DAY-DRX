import {
  DndContext, DragOverlay, PointerSensor,
  useSensor, useSensors, useDroppable,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { useState } from 'react';

const COLUMNS = {
  NEW:         { label: 'New',         dot: 'bg-zinc-400' },
  IN_REVIEW:   { label: 'In Review',   dot: 'bg-amber-400' },
  IN_PROGRESS: { label: 'In Progress', dot: 'bg-blue-400' },
  RESOLVED:    { label: 'Resolved',    dot: 'bg-emerald-400' },
  CLOSED:      { label: 'Closed',      dot: 'bg-zinc-300 dark:bg-zinc-600' },
  REJECTED:    { label: 'Rejected',    dot: 'bg-red-400' },
};

const PRIORITY_BORDER = {
  LOW:      'border-l-emerald-300',
  MEDIUM:   'border-l-amber-300',
  HIGH:     'border-l-orange-400',
  CRITICAL: 'border-l-red-500',
};

/* ─── Single complaint card ─── */
function ComplaintCard({ complaint, overlay = false }) {
  return (
    <div className={`group bg-white dark:bg-zinc-900
                     border border-l-4 border-zinc-100 dark:border-zinc-800
                     ${PRIORITY_BORDER[complaint.priority] ?? 'border-l-zinc-200'}
                     rounded-xl shadow-sm
                     ${overlay ? 'rotate-1 shadow-lg' : 'hover:shadow-md'}
                     transition-all duration-150 cursor-grab active:cursor-grabbing`}>
      <div className="p-4">
        <div className="flex items-start gap-2">
          {/* Grip */}
          <GripVertical
            size={14}
            strokeWidth={1.5}
            className="mt-0.5 flex-shrink-0 text-zinc-300 dark:text-zinc-600
                       group-hover:text-zinc-500 dark:group-hover:text-zinc-400 transition-colors"
          />
          <div className="flex-1 min-w-0">
            {/* ID */}
            <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
              #{complaint.complaintId}
            </span>
            {/* Title */}
            <p className="mt-0.5 text-sm font-medium text-zinc-800 dark:text-zinc-200
                          leading-snug line-clamp-2">
              {complaint.title}
            </p>
            {/* Meta */}
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono truncate">
                {complaint.assetTag}
              </span>
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate max-w-[80px] text-right">
                {complaint.departmentName}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Sortable wrapper ─── */
function SortableCard({ complaint }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: complaint.complaintId,
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? 'opacity-0' : ''}
      {...attributes}
      {...listeners}
    >
      <ComplaintCard complaint={complaint} />
    </div>
  );
}

/* ─── Column ─── */
function Column({ status, complaints }) {
  const meta = COLUMNS[status];
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div className={`flex flex-col min-w-[252px] w-64 rounded-2xl
                     bg-zinc-50 dark:bg-zinc-800/30
                     border border-zinc-100 dark:border-zinc-800
                     transition-all duration-150
                     ${isOver
                       ? 'ring-2 ring-zinc-900/20 dark:ring-zinc-100/20 ring-offset-2 dark:ring-offset-zinc-950'
                       : ''}`}>

      {/* Column header */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
          <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
            {meta.label}
          </span>
        </div>
        <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono tabular-nums">
          {complaints.length}
        </span>
      </div>

      {/* Cards */}
      <div ref={setNodeRef} className="flex-1 flex flex-col gap-2 p-3 min-h-[140px]">
        <SortableContext items={complaints.map(c => c.complaintId)} strategy={verticalListSortingStrategy}>
          {complaints.map(c => <SortableCard key={c.complaintId} complaint={c} />)}
        </SortableContext>

        {complaints.length === 0 && (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">Drop here</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Board ─── */
export default function KanbanBoard({ complaints, onStatusChange }) {
  const [activeId, setActiveId] = useState(null);
  const statuses = Object.keys(COLUMNS);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const grouped = statuses.reduce((acc, s) => {
    acc[s] = complaints.filter(c => c.status === s);
    return acc;
  }, {});

  const active = complaints.find(c => c.complaintId === activeId);

  function onDragEnd({ active, over }) {
    setActiveId(null);
    if (!over) return;
    const from = complaints.find(c => c.complaintId === active.id)?.status;
    const to = statuses.includes(over.id)
      ? over.id
      : complaints.find(c => c.complaintId === over.id)?.status;
    if (to && from !== to) onStatusChange(active.id, from, to);
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={e => setActiveId(e.active.id)}
      onDragEnd={onDragEnd}
    >
      <div className="flex gap-3 overflow-x-auto pb-4" style={{ minHeight: 480 }}>
        {statuses.map(s => (
          <Column key={s} status={s} complaints={grouped[s]} />
        ))}
      </div>

      <DragOverlay dropAnimation={null}>
        {active && <ComplaintCard complaint={active} overlay />}
      </DragOverlay>
    </DndContext>
  );
}
