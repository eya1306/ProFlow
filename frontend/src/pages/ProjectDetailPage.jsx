import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { projectsAPI, tasksAPI, labelsAPI, columnsAPI } from '../api/endpoints';
import TaskModal from '../components/TaskModal';
import {
    HiOutlinePlus,
    HiOutlineEllipsisHorizontal,
    HiOutlineCalendarDays,
    HiOutlineChatBubbleLeftEllipsis,
    HiOutlineUserCircle,
    HiOutlineTrash,
    HiOutlinePencilSquare,
    HiOutlineXMark,
} from 'react-icons/hi2';
import { format } from 'date-fns';
import './ProjectDetail.css';

const PRIORITY_COLORS = {
    low: 'var(--priority-low)',
    medium: 'var(--priority-medium)',
    high: 'var(--priority-high)',
    urgent: 'var(--priority-urgent)',
};

export default function ProjectDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [project, setProject] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [labels, setLabels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTask, setSelectedTask] = useState(null);
    const [showAddTask, setShowAddTask] = useState(null); // column id
    const [showAddColumn, setShowAddColumn] = useState(false);
    const [newColumnName, setNewColumnName] = useState('');
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [showSettings, setShowSettings] = useState(false);
    const [settingsTab, setSettingsTab] = useState('general');
    const [imageFile, setImageFile] = useState(null);
    const [editProject, setEditProject] = useState({ name: '', description: '', background_type: 'color', background_color: '#f4f5f7', background_image: null });
    const [editingColumnId, setEditingColumnId] = useState(null);
    const [editingColumnName, setEditingColumnName] = useState('');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [projRes, taskRes, labelRes] = await Promise.all([
                projectsAPI.get(id),
                tasksAPI.list({ project: id, page_size: 200 }),
                labelsAPI.list({ project: id }),
            ]);
            setProject(projRes.data);
            setTasks(taskRes.data.results || taskRes.data);
            setLabels(labelRes.data.results || labelRes.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const getColumnTasks = (columnId) =>
        tasks.filter((t) => t.column === columnId).sort((a, b) => a.position - b.position);

    const handleDragEnd = async (result) => {
        const { destination, source, draggableId } = result;
        if (!destination) return;
        if (destination.droppableId === source.droppableId && destination.index === source.index) return;

        const taskId = parseInt(draggableId);
        const newColumnId = parseInt(destination.droppableId);
        const newPosition = destination.index;

        // Optimistic update
        setTasks((prev) => {
            const updated = prev.map((t) => {
                if (t.id === taskId) {
                    return { ...t, column: newColumnId, position: newPosition };
                }
                return t;
            });
            return updated;
        });

        try {
            await tasksAPI.reorder(taskId, { column_id: newColumnId, position: newPosition });
        } catch (err) {
            console.error(err);
            fetchData(); // revert
        }
    };

    const handleAddTask = async (columnId) => {
        if (!newTaskTitle.trim()) return;
        try {
            const columnTasks = getColumnTasks(columnId);
            const res = await tasksAPI.create({
                title: newTaskTitle.trim(),
                project: parseInt(id),
                column_id: columnId,
                position: columnTasks.length,
            });
            setTasks((prev) => [...prev, res.data]);
            setNewTaskTitle('');
            setShowAddTask(null);
        } catch (err) {
            console.error(err);
        }
    };

    const handleAddColumn = async () => {
        if (!newColumnName.trim()) return;
        try {
            await columnsAPI.create({
                project: parseInt(id),
                name: newColumnName.trim(),
                color: '#6366f1',
                position: project.columns ? project.columns.length : 0,
            });
            setNewColumnName('');
            setShowAddColumn(false);
            fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    const handleUpdateColumn = async (colId) => {
        if (!editingColumnName.trim()) {
            setEditingColumnId(null);
            return;
        }
        try {
            await columnsAPI.update(colId, { name: editingColumnName.trim() });
            setEditingColumnId(null);
            fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteColumn = async (colId) => {
        if (window.confirm('Delete this column and all its tasks? This cannot be undone.')) {
            try {
                await columnsAPI.delete(colId);
                fetchData();
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleDeleteProject = async () => {
        if (window.confirm('Are you sure you want to delete this project? This cannot be undone.')) {
            try {
                await projectsAPI.delete(id);
                navigate('/');
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleUpdateProject = async (e) => {
        e.preventDefault();
        try {
            let res;
            if (imageFile) {
                const formData = new FormData();
                formData.append('name', editProject.name);
                formData.append('description', editProject.description || '');
                formData.append('background_type', 'image');
                formData.append('background_color', editProject.background_color || '#f4f5f7');
                formData.append('background_image', imageFile);
                res = await projectsAPI.patchMultipart(id, formData);
            } else {
                const data = { ...editProject };
                delete data.background_image; // don't send existing URL string
                res = await projectsAPI.patch(id, data);
            }
            setProject(res.data);
            setShowSettings(false);
            setImageFile(null);
        } catch (err) {
            console.error(err);
        }
    };

    if (loading) {
        return (
            <div className="page-loader">
                <div className="spinner spinner-lg" />
            </div>
        );
    }

    if (!project) {
        return (
            <div className="empty-state">
                <h3>Project not found</h3>
                <button className="btn btn-primary" onClick={() => navigate('/')}>Back to Dashboard</button>
            </div>
        );
    }

    const wrapperStyle = {};
    if (project) {
        if (project.background_type === 'image' && project.background_image) {
            wrapperStyle.backgroundImage = `url(${project.background_image})`;
            wrapperStyle.backgroundSize = 'cover';
            wrapperStyle.backgroundPosition = 'center';
            wrapperStyle.backgroundAttachment = 'fixed';
        } else if (project.background_color) {
            wrapperStyle.backgroundColor = project.background_color;
        }
    }

    return (
        <div className="project-detail animate-fade" style={wrapperStyle}>
            {/* Header */}
            <div className="project-detail-header">
                <div>
                    <h1>{project.name}</h1>
                    {project.description && <p className="project-detail-desc">{project.description}</p>}
                </div>
                <div className="project-detail-actions">
                    <button
                        className="btn btn-secondary"
                        onClick={() => {
                            setEditProject({
                                name: project.name,
                                description: project.description,
                                background_type: project.background_type || 'color',
                                background_color: project.background_color || '#f4f5f7',
                                background_image: project.background_image
                            });
                            setImageFile(null);
                            setSettingsTab('general');
                            setShowSettings(true);
                        }}
                    >
                        <HiOutlinePencilSquare /> Edit
                    </button>
                    <button className="btn btn-danger" onClick={handleDeleteProject}>
                        <HiOutlineTrash /> Delete
                    </button>
                </div>
            </div>

            {/* Kanban Board */}
            <div className="kanban-board-wrapper">
                <DragDropContext onDragEnd={handleDragEnd}>
                    <div className="kanban-board">
                        {project.columns?.slice().sort((a, b) => a.position - b.position).map((col) => {
                            const columnTasks = getColumnTasks(col.id);
                            return (
                                <div key={col.id} className="kanban-column">
                                    <div className="kanban-column-header">
                                        <div className="kanban-column-title" style={{ flex: 1, minWidth: 0 }}>
                                            <span className="kanban-dot" style={{ background: col.color }} />
                                            {editingColumnId === col.id ? (
                                                <input
                                                    className="input"
                                                    style={{ padding: '4px 8px', height: '30px', flex: 1, minWidth: 0 }}
                                                    value={editingColumnName}
                                                    onChange={(e) => setEditingColumnName(e.target.value)}
                                                    onBlur={() => handleUpdateColumn(col.id)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') handleUpdateColumn(col.id);
                                                        if (e.key === 'Escape') setEditingColumnId(null);
                                                    }}
                                                    autoFocus
                                                />
                                            ) : (
                                                <span
                                                    style={{ cursor: 'pointer', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                                    onDoubleClick={() => {
                                                        setEditingColumnId(col.id);
                                                        setEditingColumnName(col.name);
                                                    }}
                                                >
                                                    {col.name}
                                                </span>
                                            )}
                                            <span className="kanban-count">{columnTasks.length}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', opacity: 0.6 }}>
                                            <button
                                                className="btn-icon"
                                                onClick={() => {
                                                    setEditingColumnId(col.id);
                                                    setEditingColumnName(col.name);
                                                }}
                                                title="Edit Column"
                                                style={{ width: 28, height: 28 }}
                                            >
                                                <HiOutlinePencilSquare size={14} />
                                            </button>
                                            <button
                                                className="btn-icon"
                                                onClick={() => handleDeleteColumn(col.id)}
                                                title="Delete Column"
                                                style={{ color: 'var(--danger)', width: 28, height: 28 }}
                                            >
                                                <HiOutlineTrash size={14} />
                                            </button>
                                            <button
                                                className="btn-icon"
                                                onClick={() => setShowAddTask(showAddTask === col.id ? null : col.id)}
                                                title="Add Task"
                                                style={{ width: 28, height: 28 }}
                                            >
                                                <HiOutlinePlus size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Quick add task */}
                                    {showAddTask === col.id && (
                                        <div className="kanban-add-task animate-fade">
                                            <input
                                                className="input"
                                                placeholder="Task title..."
                                                value={newTaskTitle}
                                                onChange={(e) => setNewTaskTitle(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleAddTask(col.id);
                                                    if (e.key === 'Escape') setShowAddTask(null);
                                                }}
                                                autoFocus
                                            />
                                            <div className="kanban-add-actions">
                                                <button className="btn btn-primary" onClick={() => handleAddTask(col.id)} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                                                    Add
                                                </button>
                                                <button className="btn-icon" onClick={() => setShowAddTask(null)}>
                                                    <HiOutlineXMark size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <Droppable droppableId={String(col.id)}>
                                        {(provided, snapshot) => (
                                            <div
                                                ref={provided.innerRef}
                                                {...provided.droppableProps}
                                                className={`kanban-cards ${snapshot.isDraggingOver ? 'dragging-over' : ''}`}
                                            >
                                                {columnTasks.map((task, index) => (
                                                    <Draggable key={task.id} draggableId={String(task.id)} index={index}>
                                                        {(provided, snapshot) => (
                                                            <div
                                                                ref={provided.innerRef}
                                                                {...provided.draggableProps}
                                                                {...provided.dragHandleProps}
                                                                className={`kanban-card ${snapshot.isDragging ? 'dragging' : ''}`}
                                                                onClick={() => setSelectedTask(task)}
                                                            >
                                                                {/* Labels */}
                                                                {task.labels?.length > 0 && (
                                                                    <div className="kanban-card-labels">
                                                                        {task.labels.map((l) => (
                                                                            <span
                                                                                key={l.id}
                                                                                className="kanban-label"
                                                                                style={{ background: l.color + '22', color: l.color }}
                                                                            >
                                                                                {l.name}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                                <h4 className="kanban-card-title">{task.title}</h4>
                                                                <div className="kanban-card-meta">
                                                                    {task.priority && (
                                                                        <span
                                                                            className="kanban-priority"
                                                                            style={{
                                                                                background: PRIORITY_COLORS[task.priority] + '18',
                                                                                color: PRIORITY_COLORS[task.priority],
                                                                            }}
                                                                        >
                                                                            {task.priority}
                                                                        </span>
                                                                    )}
                                                                    {task.due_date && (
                                                                        <span className="kanban-due">
                                                                            <HiOutlineCalendarDays size={12} />
                                                                            {format(new Date(task.due_date), 'MMM d')}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="kanban-card-footer">
                                                                    {task.assignee && (
                                                                        <div className="avatar" style={{ width: 24, height: 24, fontSize: '0.65rem' }}>
                                                                            {(task.assignee.first_name?.[0] || task.assignee.username?.[0] || '?').toUpperCase()}
                                                                        </div>
                                                                    )}
                                                                    {task.comment_count > 0 && (
                                                                        <span className="kanban-comments">
                                                                            <HiOutlineChatBubbleLeftEllipsis size={13} />
                                                                            {task.comment_count}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </Draggable>
                                                ))}
                                                {provided.placeholder}
                                            </div>
                                        )}
                                    </Droppable>
                                </div>
                            );
                        })}
                        {/* Add Column Button */}
                        <div className="kanban-column" style={{ background: 'transparent', minWidth: 280, boxShadow: 'none' }}>
                            {!showAddColumn ? (
                                <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setShowAddColumn(true)}>
                                    <HiOutlinePlus /> Add Column
                                </button>
                            ) : (
                                <div className="kanban-add-task glass animate-fade">
                                    <input
                                        className="input"
                                        placeholder="Column name..."
                                        value={newColumnName}
                                        onChange={(e) => setNewColumnName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleAddColumn();
                                            if (e.key === 'Escape') setShowAddColumn(false);
                                        }}
                                        autoFocus
                                    />
                                    <div className="kanban-add-actions" style={{ marginTop: 8 }}>
                                        <button className="btn btn-primary" onClick={handleAddColumn} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                                            Save
                                        </button>
                                        <button className="btn-icon" onClick={() => setShowAddColumn(false)}>
                                            <HiOutlineXMark size={16} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </DragDropContext>
            </div>

            {/* Task Modal */}
            {selectedTask && (
                <TaskModal
                    task={selectedTask}
                    projectId={parseInt(id)}
                    columns={project.columns}
                    labels={labels}
                    onClose={() => setSelectedTask(null)}
                    onUpdate={fetchData}
                />
            )}

            {/* Edit Project Modal */}
            {showSettings && (
                <div className="modal-overlay" onClick={() => setShowSettings(false)}>
                    <div className="modal glass animate-scale" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Edit Project</h2>
                            <button className="btn-icon" onClick={() => setShowSettings(false)}>
                                <HiOutlineXMark size={20} />
                            </button>
                        </div>
                        <div className="modal-tabs" style={{ display: 'flex', gap: 16, padding: '0 24px', borderBottom: '1px solid var(--border)' }}>
                            <button className={`tab ${settingsTab === 'general' ? 'active' : ''}`} onClick={() => setSettingsTab('general')} style={{ background: 'transparent', border: 'none', padding: '12px 0', cursor: 'pointer', borderBottom: settingsTab === 'general' ? '2px solid var(--accent-primary)' : '2px solid transparent', color: settingsTab === 'general' ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>General</button>
                            <button className={`tab ${settingsTab === 'background' ? 'active' : ''}`} onClick={() => setSettingsTab('background')} style={{ background: 'transparent', border: 'none', padding: '12px 0', cursor: 'pointer', borderBottom: settingsTab === 'background' ? '2px solid var(--accent-primary)' : '2px solid transparent', color: settingsTab === 'background' ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>Background</button>
                        </div>
                        <form onSubmit={handleUpdateProject} className="modal-form" style={{ paddingTop: 16 }}>
                            {settingsTab === 'general' ? (
                                <>
                                    <div className="form-group">
                                        <label className="label">Name</label>
                                        <input
                                            className="input"
                                            value={editProject.name}
                                            onChange={(e) => setEditProject({ ...editProject, name: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="label">Description</label>
                                        <textarea
                                            className="input textarea"
                                            value={editProject.description}
                                            onChange={(e) => setEditProject({ ...editProject, description: e.target.value })}
                                        />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="form-group">
                                        <label className="label">Background Type</label>
                                        <select className="input" value={editProject.background_type} onChange={e => setEditProject({ ...editProject, background_type: e.target.value })}>
                                            <option value="color">Solid Color</option>
                                            <option value="image">Image</option>
                                        </select>
                                    </div>
                                    {editProject.background_type === 'color' ? (
                                        <div className="form-group">
                                            <label className="label">Color</label>
                                            <input type="color" className="input" value={editProject.background_color} onChange={e => setEditProject({ ...editProject, background_color: e.target.value })} style={{ height: 40, padding: 4 }} />
                                        </div>
                                    ) : (
                                        <div className="form-group">
                                            <label className="label">Image</label>
                                            <input type="file" className="input" accept="image/*" onChange={e => setImageFile(e.target.files[0])} />
                                            {project.background_image && !imageFile && <p style={{ fontSize: '0.8rem', marginTop: 8, color: 'var(--text-secondary)' }}>Current: {project.background_image.split('/').pop()}</p>}
                                        </div>
                                    )}
                                </>
                            )}
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowSettings(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
