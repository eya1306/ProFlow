import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectsAPI, tasksAPI } from '../api/endpoints';
import {
    HiOutlinePlus,
    HiOutlineFolderOpen,
    HiOutlineClipboardDocumentList,
    HiOutlineUsers,
    HiOutlineCalendarDays,
    HiOutlineXMark,
} from 'react-icons/hi2';
import { format } from 'date-fns';
import './Dashboard.css';

export default function DashboardPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [newProject, setNewProject] = useState({ name: '', description: '' });
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [projRes, taskRes] = await Promise.all([
                projectsAPI.list(),
                tasksAPI.list({ page_size: 100 }),
            ]);
            setProjects(projRes.data.results || projRes.data);
            setTasks(taskRes.data.results || taskRes.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateProject = async (e) => {
        e.preventDefault();
        setCreating(true);
        try {
            const res = await projectsAPI.create(newProject);
            setProjects((prev) => [res.data, ...prev]);
            setNewProject({ name: '', description: '' });
            setShowModal(false);
            window.dispatchEvent(new Event('project-created'));
            navigate(`/project/${res.data.id}`);
        } catch (err) {
            console.error(err);
        } finally {
            setCreating(false);
        }
    };

    const stats = {
        totalProjects: projects.length,
        totalTasks: tasks.length,
        completedTasks: tasks.filter((t) => t.column_name && t.column_name.toLowerCase().includes('done')).length,
        inProgress: tasks.filter((t) => t.column_name && t.column_name.toLowerCase().includes('progress')).length,
        overdue: tasks.filter((t) => t.due_date && new Date(t.due_date) < new Date() && !(t.column_name && t.column_name.toLowerCase().includes('done'))).length,
    };

    if (loading) {
        return (
            <div className="page-loader">
                <div className="spinner spinner-lg" />
            </div>
        );
    }

    return (
        <div className="dashboard animate-fade">
            {/* Greeting */}
            <div className="dashboard-header">
                <div>
                    <h1 className="dashboard-title">
                        Welcome back, <span className="gradient-text">{user?.first_name || user?.username}</span>
                    </h1>
                    <p className="dashboard-subtitle">Here's what's happening with your projects today.</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                    <HiOutlinePlus /> New Project
                </button>
            </div>

            {/* Stats */}
            <div className="stats-grid">
                <div className="stat-card glass glass-hover">
                    <div className="stat-icon" style={{ background: 'rgba(99, 102, 241, 0.12)', color: '#6366f1' }}>
                        <HiOutlineFolderOpen size={22} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.totalProjects}</span>
                        <span className="stat-label">Projects</span>
                    </div>
                </div>
                <div className="stat-card glass glass-hover">
                    <div className="stat-icon" style={{ background: 'rgba(59, 130, 246, 0.12)', color: '#3b82f6' }}>
                        <HiOutlineClipboardDocumentList size={22} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.totalTasks}</span>
                        <span className="stat-label">Total Tasks</span>
                    </div>
                </div>
                <div className="stat-card glass glass-hover">
                    <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.12)', color: '#10b981' }}>
                        <HiOutlineClipboardDocumentList size={22} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.completedTasks}</span>
                        <span className="stat-label">Completed</span>
                    </div>
                </div>
                <div className="stat-card glass glass-hover">
                    <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b' }}>
                        <HiOutlineCalendarDays size={22} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.overdue}</span>
                        <span className="stat-label">Overdue</span>
                    </div>
                </div>
            </div>

            {/* Projects grid */}
            <div className="section-header">
                <h2>Your Projects</h2>
            </div>
            {projects.length === 0 ? (
                <div className="empty-state glass">
                    <div className="empty-state-icon">📂</div>
                    <h3>No projects yet</h3>
                    <p>Create your first project to get started with task management.</p>
                    <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>
                        <HiOutlinePlus /> Create Project
                    </button>
                </div>
            ) : (
                <div className="projects-grid">
                    {projects.map((project, i) => (
                        <div
                            key={project.id}
                            className="project-card glass glass-hover"
                            onClick={() => navigate(`/project/${project.id}`)}
                            style={{ animationDelay: `${i * 0.05}s` }}
                        >
                            <div className="project-card-header">
                                <h3>{project.name}</h3>
                                <span className="project-date">
                                    {format(new Date(project.updated_at), 'MMM d')}
                                </span>
                            </div>
                            <p className="project-desc">{project.description || 'No description'}</p>
                            <div className="project-card-footer">
                                <div className="project-stat">
                                    <HiOutlineClipboardDocumentList size={14} />
                                    <span>{project.task_count || 0} tasks</span>
                                </div>
                                <div className="project-stat">
                                    <HiOutlineUsers size={14} />
                                    <span>{project.member_count || 0} members</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create Project Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal glass animate-scale" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Create New Project</h2>
                            <button className="btn-icon" onClick={() => setShowModal(false)}>
                                <HiOutlineXMark size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleCreateProject} className="modal-form">
                            <div className="form-group">
                                <label className="label">Project Name</label>
                                <input
                                    className="input"
                                    type="text"
                                    placeholder="e.g. Website Redesign"
                                    value={newProject.name}
                                    onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="form-group">
                                <label className="label">Description</label>
                                <textarea
                                    className="input textarea"
                                    placeholder="What is this project about?"
                                    value={newProject.description}
                                    onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" disabled={creating}>
                                    {creating ? <span className="spinner" /> : 'Create Project'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
