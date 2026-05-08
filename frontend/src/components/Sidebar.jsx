import { NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { projectsAPI } from '../api/endpoints';
import {
    HiOutlineViewColumns,
    HiOutlineCalendarDays,
    HiOutlinePlus,
    HiOutlineUsers,
    HiOutlineSun,
    HiOutlineMoon,
    HiOutlineArrowRightOnRectangle,
    HiOutlineFolderOpen,
    HiOutlineChevronDown,
    HiOutlineChevronRight,
} from 'react-icons/hi2';
import './Sidebar.css';

export default function Sidebar() {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [expanded, setExpanded] = useState(true);

    const fetchProjects = () => {
        if (!user) return;
        projectsAPI.list().then((res) => {
            setProjects(res.data.results || res.data);
        }).catch((err) => { console.error('Failed to load projects:', err); });
    };

    useEffect(() => {
        fetchProjects();
    }, [user]);

    // Re-fetch when a project is created elsewhere (e.g. Dashboard)
    useEffect(() => {
        const handler = () => fetchProjects();
        window.addEventListener('project-created', handler);
        return () => window.removeEventListener('project-created', handler);
    }, [user]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const initials = user
        ? (user.first_name?.[0] || '') + (user.last_name?.[0] || user.username?.[0] || '')
        : '?';

    return (
        <aside className="sidebar">
            {/* Logo */}
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon">P</div>
                <span className="sidebar-logo-text">ProFlow</span>
            </div>

            {/* Navigation */}
            <nav className="sidebar-nav">
                <NavLink to="/" end className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                    <HiOutlineViewColumns />
                    <span>Dashboard</span>
                </NavLink>
                <NavLink to="/calendar" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                    <HiOutlineCalendarDays />
                    <span>Calendar</span>
                </NavLink>
                <NavLink to="/team" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                    <HiOutlineUsers />
                    <span>Team</span>
                </NavLink>
            </nav>

            {/* Projects section */}
            <div className="sidebar-section">
                <div className="sidebar-section-header" onClick={() => setExpanded(!expanded)} role="button" tabIndex={0}>
                    <span className="sidebar-section-title">
                        {expanded ? <HiOutlineChevronDown size={14} /> : <HiOutlineChevronRight size={14} />}
                        Projects
                    </span>
                    <button
                        className="btn-icon sidebar-add-btn"
                        onClick={(e) => { e.stopPropagation(); navigate('/'); }}
                        title="New Project"
                    >
                        <HiOutlinePlus size={16} />
                    </button>
                </div>

                {expanded && (
                    <div className="sidebar-projects animate-fade">
                        {projects.length === 0 ? (
                            <p className="sidebar-empty">No projects yet</p>
                        ) : (
                            projects.map((p) => (
                                <NavLink
                                    key={p.id}
                                    to={`/project/${p.id}`}
                                    className={({ isActive }) => `sidebar-project-link ${isActive ? 'active' : ''}`}
                                >
                                    <HiOutlineFolderOpen size={16} />
                                    <span>{p.name}</span>
                                </NavLink>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Bottom */}
            <div className="sidebar-bottom">
                <button className="sidebar-link" onClick={toggleTheme}>
                    {theme === 'dark' ? <HiOutlineSun /> : <HiOutlineMoon />}
                    <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                </button>

                <div className="sidebar-user">
                    <div className="avatar">{initials.toUpperCase()}</div>
                    <div className="sidebar-user-info">
                        <span className="sidebar-user-name">{user?.first_name || user?.username}</span>
                        <span className="sidebar-user-email">{user?.email || user?.username}</span>
                    </div>
                    <button className="btn-icon" onClick={handleLogout} title="Logout">
                        <HiOutlineArrowRightOnRectangle size={18} />
                    </button>
                </div>
            </div>
        </aside>
    );
}
