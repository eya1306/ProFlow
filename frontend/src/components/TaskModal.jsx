import { useState, useEffect } from 'react';
import { tasksAPI, projectsAPI } from '../api/endpoints';
import {
    HiOutlineXMark,
    HiOutlineTrash,
    HiOutlinePaperAirplane,
    HiOutlineUserCircle,
} from 'react-icons/hi2';
import { formatDistanceToNow } from 'date-fns';
import './TaskModal.css';

export default function TaskModal({ task, projectId, columns, labels, onClose, onUpdate }) {
    const [form, setForm] = useState({
        title: task.title,
        description: task.description || '',
        column_id: task.column,
        priority: task.priority,
        due_date: task.due_date || '',
        assignee_id: task.assignee?.id || '',
    });
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [members, setMembers] = useState([]);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchComments();
        fetchMembers();
    }, []);

    const fetchComments = async () => {
        try {
            const res = await tasksAPI.getComments(task.id);
            setComments(res.data.results || res.data);
        } catch { }
    };

    const fetchMembers = async () => {
        try {
            const res = await projectsAPI.getMembers(projectId);
            setMembers(res.data.results || res.data);
        } catch { }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await tasksAPI.patch(task.id, {
                ...form,
                assignee_id: form.assignee_id || null,
                due_date: form.due_date || null,
            });
            onUpdate();
            onClose();
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (window.confirm('Delete this task?')) {
            await tasksAPI.delete(task.id);
            onUpdate();
            onClose();
        }
    };

    const handleAddComment = async () => {
        if (!newComment.trim()) return;
        try {
            const res = await tasksAPI.addComment(task.id, { content: newComment });
            setComments((prev) => [res.data, ...prev]);
            setNewComment('');
        } catch (err) {
            console.error(err);
        }
    };

    const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="task-modal glass animate-scale" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="modal-header">
                    <h2>Task Details</h2>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn-icon" onClick={handleDelete} title="Delete task" style={{ color: 'var(--danger)' }}>
                            <HiOutlineTrash size={18} />
                        </button>
                        <button className="btn-icon" onClick={onClose}>
                            <HiOutlineXMark size={20} />
                        </button>
                    </div>
                </div>

                <div className="task-modal-body">
                    {/* Main content */}
                    <div className="task-modal-main">
                        <div className="form-group">
                            <label className="label">Title</label>
                            <input className="input" value={form.title} onChange={set('title')} />
                        </div>
                        <div className="form-group">
                            <label className="label">Description</label>
                            <textarea
                                className="input textarea"
                                value={form.description}
                                onChange={set('description')}
                                placeholder="Add a description..."
                                rows={4}
                            />
                        </div>

                        {/* Comments */}
                        <div className="task-comments">
                            <h3 className="label">Comments ({comments.length})</h3>
                            <div className="comment-input">
                                <input
                                    className="input"
                                    placeholder="Write a comment..."
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                                />
                                <button className="btn-icon" onClick={handleAddComment} style={{ color: 'var(--accent-primary)' }}>
                                    <HiOutlinePaperAirplane size={18} />
                                </button>
                            </div>
                            <div className="comment-list">
                                {comments.map((c) => (
                                    <div key={c.id} className="comment-item animate-fade">
                                        <div className="comment-header">
                                            <div className="avatar" style={{ width: 28, height: 28, fontSize: '0.7rem' }}>
                                                {(c.author?.first_name?.[0] || c.author?.username?.[0] || '?').toUpperCase()}
                                            </div>
                                            <span className="comment-author">{c.author?.first_name || c.author?.username}</span>
                                            <span className="comment-time">
                                                {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                                            </span>
                                        </div>
                                        <p className="comment-content">{c.content}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="task-modal-sidebar">
                        <div className="form-group">
                            <label className="label">Column</label>
                            <select className="input" value={form.column_id || ''} onChange={set('column_id')}>
                                {columns?.slice().sort((a, b) => a.position - b.position).map(col => (
                                    <option key={col.id} value={col.id}>{col.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="label">Priority</label>
                            <select className="input" value={form.priority} onChange={set('priority')}>
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="label">Due Date</label>
                            <input className="input" type="date" value={form.due_date} onChange={set('due_date')} />
                        </div>
                        <div className="form-group">
                            <label className="label">Assignee</label>
                            <select className="input" value={form.assignee_id} onChange={set('assignee_id')}>
                                <option value="">Unassigned</option>
                                {members.map((m) => {
                                    const u = m.user;
                                    return (
                                        <option key={u.id} value={u.id}>
                                            {u.first_name ? `${u.first_name} ${u.last_name}` : u.username}
                                        </option>
                                    );
                                })}
                            </select>
                        </div>

                        {/* Labels display */}
                        {task.labels?.length > 0 && (
                            <div className="form-group">
                                <label className="label">Labels</label>
                                <div className="task-modal-labels">
                                    {task.labels.map((l) => (
                                        <span key={l.id} className="kanban-label" style={{ background: l.color + '22', color: l.color }}>
                                            {l.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ width: '100%', marginTop: 'auto' }}>
                            {saving ? <span className="spinner" /> : 'Save Changes'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
