// Task types used in Project Management. Keep in sync with App\Models\Task::TYPES.
export const TASK_TYPES = {
  bug: { label: 'Bug', badge: 'bg-red-500/10 text-red-500' },
  enhancement: { label: 'Enhancement', badge: 'bg-sky-500/10 text-sky-500' },
  feature: { label: 'New feature', badge: 'bg-emerald-500/10 text-emerald-500' },
};

export const DEFAULT_TASK_TYPE = 'feature';
