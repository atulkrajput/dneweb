import React, { useState, useRef, useEffect } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Plus, Minus, X, Calendar, User, UserCheck, GripVertical, Timer, Edit3, FolderKanban, ChevronDown, Paperclip } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import RichTextEditor from '@/Components/RichTextEditor';
import AiImproveButton from '@/Components/AiImproveButton';
import { TASK_TYPES, DEFAULT_TASK_TYPE } from '@/lib/taskTypes';

const COLUMN_CONFIG = {
  todo: { label: 'To Do', color: 'border-t-blue-500' },
  in_progress: { label: 'In Progress', color: 'border-t-orange-500' },
  review: { label: 'Review', color: 'border-t-purple-500' },
  done: { label: 'Done', color: 'border-t-green-500' },
};

const PRIORITY_COLORS = {
  low: 'bg-gray-500/10 text-gray-400',
  medium: 'bg-blue-500/10 text-blue-400',
  high: 'bg-orange-500/10 text-orange-400',
  urgent: 'bg-red-500/10 text-red-400',
};

const DEFAULT_ESTIMATED_HOURS = '2';

// Default due date is 2 days from today, formatted as YYYY-MM-DD for the date input.
const defaultDueDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return d.toISOString().split('T')[0];
};

export default function TasksIndex({ columns, projects, goals, currentProject, team, sprints, filters }) {
  const [showCreate, setShowCreate] = useState(false);
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [draggedTask, setDraggedTask] = useState(null);

  const fileInputRef = useRef(null);
  const { data, setData, post, processing, errors, reset } = useForm({
    project_id: filters.project_id || '',
    sprint_id: '',
    goal_id: '',
    title: '',
    type: DEFAULT_TASK_TYPE,
    description: '',
    expected_impact: '',
    impact_level: 'medium',
    maintenance_risk: '',
    assignee_id: '',
    priority: 'medium',
    due_date: defaultDueDate(),
    status: 'todo',
    estimated_hours: DEFAULT_ESTIMATED_HOURS,
    estimated_cost: '',
    attachment_files: [],
  });

  // Inline "New Sprint" creation state.
  const [showSprintForm, setShowSprintForm] = useState(false);
  const {
    data: sprintData,
    setData: setSprintData,
    post: postSprint,
    processing: sprintProcessing,
    errors: sprintErrors,
    reset: resetSprint,
  } = useForm({
    name: '',
    duration: 'two_weeks',
    start_date: new Date().toISOString().split('T')[0],
    goal: '',
  });

  const adjustHours = (delta) => {
    const current = parseFloat(data.estimated_hours) || 0;
    const next = Math.max(0, Math.round((current + delta) * 2) / 2);
    setData('estimated_hours', String(next));
  };

  const handleCreateSprint = (e) => {
    e.preventDefault();
    if (!currentProject) return;
    postSprint(`/dpm/projects/${currentProject.id}/sprints`, {
      preserveScroll: true,
      onSuccess: () => {
        resetSprint('name', 'goal');
        setShowSprintForm(false);
      },
    });
  };

  // Keep the create-form's project in sync with the currently selected project.
  // Inertia preserves component state across project switches, so the form's
  // project_id would otherwise stay stuck on the project selected at mount.
  useEffect(() => {
    if (String(data.project_id) !== String(filters.project_id || '')) {
      setData((prev) => ({
        ...prev,
        project_id: filters.project_id || '',
        // Sprint is project-scoped; clear it when the project changes.
        sprint_id: '',
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.project_id]);

  const addFiles = (fileList) => {
    setData('attachment_files', [...data.attachment_files, ...Array.from(fileList)]);
  };

  const removeFile = (index) => {
    setData('attachment_files', data.attachment_files.filter((_, i) => i !== index));
  };

  const applyFilters = (overrides = {}) => {
    const params = {
      project_id: filters.project_id || undefined,
      sprint_id: filters.sprint_id || undefined,
      assignee_id: filters.assignee_id || undefined,
      due: filters.due || undefined,
      type: filters.type || undefined,
      ...overrides,
    };
    // Drop empty values so the URL stays clean.
    Object.keys(params).forEach((k) => {
      if (!params[k]) delete params[k];
    });
    router.get('/dpm/tasks', params, { preserveState: true });
  };

  const switchProject = (projectId) => {
    // Switching project resets the sprint filter since sprints are project-scoped.
    applyFilters({ project_id: projectId, sprint_id: undefined });
    setShowProjectPicker(false);
  };

  const handleFilterSprint = (sprintId) => {
    applyFilters({ sprint_id: sprintId || undefined });
  };

  const handleCreateTask = (e) => {
    e.preventDefault();
    post('/dpm/tasks', {
      forceFormData: true,
      onSuccess: () => {
        reset('title', 'description', 'expected_impact', 'maintenance_risk', 'goal_id', 'assignee_id', 'sprint_id', 'attachment_files', 'estimated_cost');
        // Restore the prefilled defaults for the next task.
        setData((prev) => ({
          ...prev,
          due_date: defaultDueDate(),
          estimated_hours: DEFAULT_ESTIMATED_HOURS,
          impact_level: 'medium',
          type: DEFAULT_TASK_TYPE,
        }));
        if (fileInputRef.current) fileInputRef.current.value = '';
        setShowCreate(false);
      },
    });
  };

  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, newStatus) => {
    e.preventDefault();
    if (draggedTask && draggedTask.status !== newStatus) {
      router.patch(`/dpm/tasks/${draggedTask.id}/status`, { status: newStatus }, { preserveState: true });
    }
    setDraggedTask(null);
  };

  return (
    <AdminLayout title="Tasks">
      <Head title="Tasks" />

      {/* Project Header Bar */}
      {currentProject && (
        <div className="bg-card border border-border rounded-xl p-4 mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            {/* Project Name + Switch */}
            <div className="flex items-center gap-3 relative">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FolderKanban className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-foreground">{currentProject.name}</h2>
                  <button
                    onClick={() => setShowProjectPicker(!showProjectPicker)}
                    className="px-2 py-1 text-xs text-muted-foreground hover:text-primary hover:bg-primary/5 border border-border rounded-md transition-colors"
                  >
                    Switch <ChevronDown className="h-3 w-3 inline" />
                  </button>
                </div>
                {currentProject.client && (
                  <p className="text-xs text-muted-foreground">{currentProject.client.company}</p>
                )}
              </div>

              {/* Project Picker Dropdown */}
              {showProjectPicker && (
                <div className="absolute top-full left-0 mt-2 w-72 bg-card border border-border rounded-xl shadow-lg z-50 max-h-64 overflow-y-auto">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => switchProject(p.id)}
                      className={`w-full text-left px-4 py-3 text-sm hover:bg-muted transition-colors first:rounded-t-xl last:rounded-b-xl ${String(p.id) === String(filters.project_id) ? 'bg-primary/5 text-primary font-medium' : 'text-foreground'}`}
                    >
                      {p.name}
                      {p.client && <span className="text-xs text-muted-foreground ml-2">({p.client.company})</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Filters + Actions */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Sprint Filter */}
              {sprints && sprints.length > 0 && (
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Sprint</label>
                  <select
                    value={filters.sprint_id || ''}
                    onChange={(e) => handleFilterSprint(e.target.value)}
                    className="form-input text-sm min-w-[140px]"
                  >
                    <option value="">All</option>
                    <option value="backlog">Backlog</option>
                    {sprints.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.status === 'active' ? '●' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Assignee Filter */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Assignee</label>
                <select
                  value={filters.assignee_id || ''}
                  onChange={(e) => applyFilters({ assignee_id: e.target.value || undefined })}
                  className="form-input text-sm min-w-[150px]"
                >
                  <option value="">Everyone</option>
                  <option value="unassigned">Unassigned</option>
                  {Object.entries(team).map(([id, name]) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </select>
              </div>

              {/* Type Filter */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Type</label>
                <select
                  value={filters.type || ''}
                  onChange={(e) => applyFilters({ type: e.target.value || undefined })}
                  className="form-input text-sm min-w-[140px]"
                >
                  <option value="">All types</option>
                  {Object.entries(TASK_TYPES).map(([value, t]) => (
                    <option key={value} value={value}>{t.label}</option>
                  ))}
                </select>
              </div>

              {/* Due Date Filter */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Due</label>
                <select
                  value={filters.due || ''}
                  onChange={(e) => applyFilters({ due: e.target.value || undefined })}
                  className="form-input text-sm min-w-[140px]"
                >
                  <option value="">Any time</option>
                  <option value="overdue">Overdue</option>
                  <option value="today">Due today</option>
                  <option value="week">Due in 7 days</option>
                  <option value="no_date">No due date</option>
                </select>
              </div>

              <button
                onClick={() => setShowCreate(!showCreate)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                <Plus className="h-4 w-4" /> New Task
              </button>
            </div>
          </div>
        </div>
      )}

      {/* No project state */}
      {!currentProject && (
        <div className="bg-card border border-border rounded-xl p-12 text-center">
          <FolderKanban className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-muted-foreground">Select a project to view its tasks.</p>
        </div>
      )}

      {/* Create Task Form */}
      {showCreate && currentProject && (
        <div className="bg-card border border-border rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground">
              New Task <span className="text-muted-foreground font-normal">in {currentProject.name}</span>
            </h3>
            <button onClick={() => setShowCreate(false)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
          </div>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Title <span className="text-primary">*</span></label>
                <div className="relative">
                  <input type="text" value={data.title} onChange={(e) => setData('title', e.target.value)} className={`form-input pr-10 ${errors.title ? 'border-destructive' : ''}`} placeholder="Task title" />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-2">
                    <AiImproveButton
                      kind="task_title"
                      getText={() => data.title}
                      onImproved={(result) => setData('title', result)}
                      title="Rewrite title with AI"
                    />
                  </div>
                </div>
                {errors.title && <p className="mt-1 text-xs text-destructive">{errors.title}</p>}
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="form-label">Sprint</label>
                  <button
                    type="button"
                    onClick={() => setShowSprintForm(!showSprintForm)}
                    className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" /> New Sprint
                  </button>
                </div>
                <select value={data.sprint_id} onChange={(e) => setData('sprint_id', e.target.value)} className="form-input">
                  <option value="">Backlog</option>
                  {sprints.filter(s => s.status !== 'completed').map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Inline New Sprint creation */}
            {showSprintForm && (
              <div className="border border-dashed border-primary/40 rounded-lg p-4 bg-primary/5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-foreground">Create Sprint</h4>
                  <button type="button" onClick={() => setShowSprintForm(false)} className="text-muted-foreground hover:text-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="form-label">Name <span className="text-primary">*</span></label>
                    <input
                      type="text"
                      value={sprintData.name}
                      onChange={(e) => setSprintData('name', e.target.value)}
                      className={`form-input ${sprintErrors.name ? 'border-destructive' : ''}`}
                      placeholder="Sprint name"
                    />
                    {sprintErrors.name && <p className="mt-1 text-xs text-destructive">{sprintErrors.name}</p>}
                  </div>
                  <div>
                    <label className="form-label">Duration</label>
                    <select value={sprintData.duration} onChange={(e) => setSprintData('duration', e.target.value)} className="form-input">
                      <option value="week">1 Week</option>
                      <option value="two_weeks">2 Weeks</option>
                      <option value="month">1 Month</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Start Date</label>
                    <input
                      type="date"
                      value={sprintData.start_date}
                      onChange={(e) => setSprintData('start_date', e.target.value)}
                      className="form-input"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label className="form-label">Goal</label>
                    <AiImproveButton
                      kind="sprint_goal"
                      getText={() => sprintData.goal}
                      context={sprintData.name}
                      onImproved={(result) => setSprintData('goal', result)}
                      label="Improve with AI"
                    />
                  </div>
                  <input
                    type="text"
                    value={sprintData.goal}
                    onChange={(e) => setSprintData('goal', e.target.value)}
                    className="form-input"
                    placeholder="Optional sprint goal"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCreateSprint}
                    disabled={sprintProcessing}
                    className="px-3 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                  >
                    {sprintProcessing ? 'Creating...' : 'Create Sprint'}
                  </button>
                </div>
              </div>
            )}
            {/* Goal-first alignment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Company Goal</label>
                <select value={data.goal_id} onChange={(e) => setData('goal_id', e.target.value)} className="form-input">
                  <option value="">No goal (unaligned)</option>
                  {(goals || []).map((g) => (
                    <option key={g.id} value={g.id}>{g.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Business Impact</label>
                <select value={data.impact_level} onChange={(e) => setData('impact_level', e.target.value)} className="form-input">
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="none">None</option>
                </select>
              </div>
            </div>

            {!data.goal_id ? (
              <div>
                <label className="form-label">Maintenance / why (no goal selected)</label>
                <input type="text" value={data.maintenance_risk} onChange={(e) => setData('maintenance_risk', e.target.value)} className="form-input" placeholder="State the risk this prevents, or leave blank — it will be flagged as low/no impact" />
              </div>
            ) : (
              <div>
                <label className="form-label">Expected impact (what measurable result?)</label>
                <input type="text" value={data.expected_impact} onChange={(e) => setData('expected_impact', e.target.value)} className="form-input" placeholder="e.g. 2 qualified inquiries, +10% signups" />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="form-label">Type</label>
                <select value={data.type} onChange={(e) => setData('type', e.target.value)} className="form-input">
                  {Object.entries(TASK_TYPES).map(([value, t]) => (
                    <option key={value} value={value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Assignee</label>
                <select value={data.assignee_id} onChange={(e) => setData('assignee_id', e.target.value)} className="form-input">
                  <option value="">Unassigned</option>
                  {Object.entries(team).map(([id, name]) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Priority</label>
                <select value={data.priority} onChange={(e) => setData('priority', e.target.value)} className="form-input">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="form-label">Due Date</label>
                <input type="date" value={data.due_date} onChange={(e) => setData('due_date', e.target.value)} className="form-input" />
              </div>
              <div>
                <label className="form-label">Est. Hours</label>
                <div className="flex items-stretch">
                  <button
                    type="button"
                    onClick={() => adjustHours(-0.5)}
                    className="px-3 flex items-center justify-center border border-border rounded-l-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    aria-label="Decrease hours"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={data.estimated_hours}
                    onChange={(e) => setData('estimated_hours', e.target.value)}
                    className="form-input rounded-none text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    placeholder="0"
                  />
                  <button
                    type="button"
                    onClick={() => adjustHours(0.5)}
                    className="px-3 flex items-center justify-center border border-border rounded-r-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    aria-label="Increase hours"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="form-label">Description</label>
                <AiImproveButton
                  kind="task_description"
                  getText={() => data.description}
                  context={data.title}
                  onImproved={(result) => setData('description', result)}
                  label="Improve with AI"
                  allowEmpty
                />
              </div>
              <RichTextEditor content={data.description} onChange={(html) => setData('description', html)} />
            </div>
            <div>
              <label className="form-label">Attachments</label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={(e) => addFiles(e.target.files)}
                className="hidden"
                id="task-attachments"
              />
              <label
                htmlFor="task-attachments"
                className="inline-flex items-center gap-2 px-3 py-2 border border-dashed border-border rounded-lg text-sm text-muted-foreground hover:text-foreground hover:border-primary/50 cursor-pointer transition-colors"
              >
                <Paperclip className="h-4 w-4" /> Add files
              </label>
              {data.attachment_files.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {data.attachment_files.map((file, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 text-sm bg-muted/50 rounded-md px-3 py-1.5">
                      <span className="truncate flex items-center gap-2">
                        <Paperclip className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        {file.name}
                      </span>
                      <button type="button" onClick={() => removeFile(i)} className="text-muted-foreground hover:text-destructive flex-shrink-0">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {errors['attachment_files.0'] && <p className="mt-1 text-xs text-destructive">Each file must be 10MB or less.</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 border border-border text-muted-foreground rounded-lg text-sm font-medium hover:text-foreground hover:bg-muted transition-colors">
                Cancel
              </button>
              <button type="submit" disabled={processing} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50">
                {processing ? 'Saving...' : 'Save Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Kanban Board */}
      {currentProject && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(COLUMN_CONFIG).map(([status, config]) => (
            <div
              key={status}
              className={`bg-card border border-border rounded-xl border-t-4 ${config.color} min-h-[300px]`}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, status)}
            >
              <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">{config.label}</h3>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {columns[status]?.length || 0}
                  </span>
                </div>
              </div>
              <div className="p-3 space-y-3">
                {columns[status]?.map((task) => {
                  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';
                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task)}
                      className="bg-background border border-border rounded-lg p-3 cursor-grab active:cursor-grabbing hover:border-primary/40 transition-colors group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/dpm/tasks/${task.id}`} className="text-sm font-medium text-foreground hover:text-primary leading-tight flex-1">
                          {task.title}
                        </Link>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                          <Link href={`/dpm/tasks/${task.id}`} className="p-1 text-muted-foreground hover:text-primary rounded transition-colors" title="Edit task">
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>
                          <GripVertical className="h-4 w-4 text-muted-foreground" />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {TASK_TYPES[task.type] && (
                          <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${TASK_TYPES[task.type].badge}`}>
                            {TASK_TYPES[task.type].label}
                          </span>
                        )}
                        <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${PRIORITY_COLORS[task.priority]}`}>
                          {task.priority}
                        </span>
                        {(task.impact_level === 'none' || task.impact_level === 'low' || !task.goal_id) && (
                          <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-amber-500/10 text-amber-500" title={!task.goal_id ? 'Not linked to a company goal' : 'Low/no business impact'}>
                            {!task.goal_id ? 'unaligned' : 'low impact'}
                          </span>
                        )}
                        {task.sprint && (
                          <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-xs bg-primary/10 text-primary">
                            <Timer className="h-3 w-3" />
                            {task.sprint.name}
                          </span>
                        )}
                        {task.due_date && (
                          <span className={`flex items-center gap-1 text-xs ${isOverdue ? 'text-red-400' : 'text-muted-foreground'}`}>
                            <Calendar className="h-3 w-3" />
                            {new Date(task.due_date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                        {task.assignee && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <User className="h-3 w-3" />
                            {task.assignee.name?.split(' ')[0]}
                          </span>
                        )}
                        {task.reviewer && (
                          <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium bg-violet-500/10 text-violet-400" title={`Reviewer: ${task.reviewer.name}`}>
                            <UserCheck className="h-3 w-3" />
                            {task.reviewer.name?.split(' ')[0]}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {(!columns[status] || columns[status].length === 0) && (
                  <p className="text-xs text-muted-foreground text-center py-4">No tasks</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Click outside to close project picker */}
      {showProjectPicker && (
        <div className="fixed inset-0 z-40" onClick={() => setShowProjectPicker(false)} />
      )}
    </AdminLayout>
  );
}
