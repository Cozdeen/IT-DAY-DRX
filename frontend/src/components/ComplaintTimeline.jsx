import { ArrowRight, UserCheck } from 'lucide-react';

const STATUS_DOT = {
  NEW:         'bg-zinc-400',
  IN_REVIEW:   'bg-amber-400',
  IN_PROGRESS: 'bg-blue-400',
  RESOLVED:    'bg-emerald-400',
  CLOSED:      'bg-zinc-300 dark:bg-zinc-600',
  REJECTED:    'bg-red-400',
};

const STATUS_LABEL = {
  NEW: 'New', IN_REVIEW: 'In Review', IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved', CLOSED: 'Closed', REJECTED: 'Rejected',
};

function fmt(dateStr) {
  return new Date(dateStr).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function ComplaintTimeline({ workflows = [] }) {
  if (!workflows.length) {
    return (
      <p className="text-sm text-zinc-400 dark:text-zinc-500 text-center py-6">
        No history yet.
      </p>
    );
  }

  return (
    <ol className="space-y-0">
      {workflows.map((wf, idx) => {
        const isLast      = idx === workflows.length - 1;
        const isAssignment = wf.oldStatus && wf.oldStatus === wf.newStatus;
        const dot          = STATUS_DOT[wf.newStatus] ?? 'bg-zinc-300';

        return (
          <li key={wf.workflowId} className="relative flex gap-4">
            {/* Connector */}
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10
                ${isAssignment
                  ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
                  : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700'}`}>
                {isAssignment
                  ? <UserCheck size={13} strokeWidth={1.5} className="text-amber-500" />
                  : <span className={`w-2.5 h-2.5 rounded-full ${dot}`} />}
              </div>
              {!isLast && <div className="w-px flex-1 bg-zinc-100 dark:bg-zinc-800 my-1" />}
            </div>

            {/* Content */}
            <div className={`flex-1 min-w-0 ${isLast ? 'pb-0' : 'pb-5'} pt-1`}>
              {/* Status transition or assignment label */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs mb-1">
                {isAssignment ? (
                  <span className="font-semibold text-amber-600 dark:text-amber-400">Assigned</span>
                ) : (
                  <>
                    {wf.oldStatus && (
                      <>
                        <span className="text-zinc-400 dark:text-zinc-500 font-medium">
                          {STATUS_LABEL[wf.oldStatus] ?? wf.oldStatus}
                        </span>
                        <ArrowRight size={10} strokeWidth={1.5} className="text-zinc-400 dark:text-zinc-500" />
                      </>
                    )}
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                      {STATUS_LABEL[wf.newStatus] ?? wf.newStatus}
                    </span>
                  </>
                )}
              </div>

              {/* Who + when */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-zinc-800 dark:text-zinc-200 font-medium leading-snug">
                    {wf.changedByName}
                  </p>
                  {wf.comment && (
                    <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {wf.comment}
                    </p>
                  )}
                </div>
                <time className="flex-shrink-0 text-[11px] text-zinc-400 dark:text-zinc-500 pt-0.5">
                  {fmt(wf.changedAt)}
                </time>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
