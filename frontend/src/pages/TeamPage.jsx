import { useState, useEffect } from 'react';
import { projectsAPI, authAPI, invitationsAPI } from '../api/endpoints';
import {
    HiOutlinePlus,
    HiOutlineTrash,
    HiOutlineUserGroup,
    HiOutlineMagnifyingGlass,
    HiOutlineXMark,
    HiOutlineEnvelope,
} from 'react-icons/hi2';
import { format } from 'date-fns';
import './Team.css';

export default function TeamPage() {
    const [projects, setProjects] = useState([]);
    const [selectedProject, setSelectedProject] = useState(null);
    const [members, setMembers] = useState([]);
    const [invitations, setInvitations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAdd, setShowAdd] = useState(false);

    // Modal states
    const [inviteTab, setInviteTab] = useState('search'); // 'search' or 'email'
    const [users, setUsers] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState('member');

    useEffect(() => {
        fetchProjects();
    }, []);

    const fetchProjects = async () => {
        setLoading(true);
        try {
            const res = await projectsAPI.list();
            const projs = res.data.results || res.data;
            setProjects(projs);
            if (projs.length > 0) {
                setSelectedProject(projs[0]);
                fetchProjectData(projs[0].id);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchProjectData = async (projectId) => {
        try {
            const [membersRes, invitesRes] = await Promise.all([
                projectsAPI.getMembers(projectId),
                invitationsAPI.list(projectId),
            ]);
            setMembers(membersRes.data.results || membersRes.data);
            setInvitations(invitesRes.data.results || invitesRes.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSelectProject = (proj) => {
        setSelectedProject(proj);
        fetchProjectData(proj.id);
    };

    const handleSearchUsers = async () => {
        try {
            const res = await authAPI.getUsers(searchQuery);
            setUsers(res.data.results || res.data);
        } catch { }
    };

    const handleInviteUser = async (email) => {
        try {
            await invitationsAPI.create(selectedProject.id, { email, role: inviteRole });
            fetchProjectData(selectedProject.id);
            setShowAdd(false);
            setInviteEmail('');
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to send invitation');
        }
    };

    const handleRemoveMember = async (memberId) => {
        if (window.confirm('Remove this member?')) {
            try {
                await projectsAPI.removeMember(selectedProject.id, memberId);
                fetchProjectData(selectedProject.id);
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleCancelInvite = async (inviteId) => {
        if (window.confirm('Cancel this invitation?')) {
            try {
                await invitationsAPI.cancel(selectedProject.id, inviteId);
                fetchProjectData(selectedProject.id);
            } catch (err) {
                console.error(err);
            }
        }
    };

    if (loading) {
        return <div className="page-loader"><div className="spinner spinner-lg" /></div>;
    }

    return (
        <div className="team-page animate-fade">
            <div className="team-header">
                <div>
                    <h1>Team Management</h1>
                    <p className="team-subtitle">Manage members across your projects</p>
                </div>
            </div>

            <div className="team-layout">
                {/* Project selector */}
                <div className="team-sidebar glass">
                    <h3 className="team-sidebar-title">Projects</h3>
                    {projects.map((p) => (
                        <button
                            key={p.id}
                            className={`team-project-btn ${selectedProject?.id === p.id ? 'active' : ''}`}
                            onClick={() => handleSelectProject(p)}
                        >
                            <span>{p.name}</span>
                            <span className="team-member-count">{p.member_count}</span>
                        </button>
                    ))}
                </div>

                {/* Members list */}
                <div className="team-content">
                    {selectedProject ? (
                        <>
                            <div className="team-content-header">
                                <h2>
                                    <HiOutlineUserGroup size={20} />
                                    {selectedProject.name} — Members
                                </h2>
                                <button className="btn btn-primary" onClick={() => { setShowAdd(true); handleSearchUsers(); }}>
                                    <HiOutlinePlus /> Invite Member
                                </button>
                            </div>

                            <div className="members-grid">
                                {members.map((m) => (
                                    <div key={m.id} className="member-card glass glass-hover">
                                        <div className="member-card-top">
                                            <div className="avatar avatar-lg">
                                                {(m.user?.first_name?.[0] || m.user?.username?.[0] || '?').toUpperCase()}
                                            </div>
                                            <div className="member-info">
                                                <h4>{m.user?.first_name ? `${m.user.first_name} ${m.user.last_name}` : m.user?.username}</h4>
                                                <span className="member-email">{m.user?.email}</span>
                                            </div>
                                        </div>
                                        <div className="member-card-bottom">
                                            <span className={`member-role role-${m.role}`}>{m.role}</span>
                                            <span className="member-joined">Joined {format(new Date(m.joined_at), 'MMM d, yyyy')}</span>
                                            {m.role !== 'owner' && (
                                                <button className="btn-icon" onClick={() => handleRemoveMember(m.id)} style={{ color: 'var(--danger)', marginLeft: 'auto' }}>
                                                    <HiOutlineTrash size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Pending Invitations */}
                            {invitations.length > 0 && (
                                <div style={{ marginTop: 40 }}>
                                    <h3 style={{ marginBottom: 16, borderBottom: '1px solid var(--border-color)', paddingBottom: 8 }}>
                                        Pending Invitations
                                    </h3>
                                    <div className="members-grid">
                                        {invitations.filter((i) => i.status === 'pending').map((inv) => (
                                            <div key={inv.id} className="member-card glass">
                                                <div className="member-card-top">
                                                    <div className="avatar avatar-lg" style={{ background: 'var(--surface-color)' }}>
                                                        <HiOutlineEnvelope size={20} />
                                                    </div>
                                                    <div className="member-info">
                                                        <h4>{inv.invited_user ? (inv.invited_user.first_name || inv.invited_user.username) : 'External User'}</h4>
                                                        <span className="member-email">{inv.email}</span>
                                                    </div>
                                                </div>
                                                <div className="member-card-bottom">
                                                    <span className={`member-role role-${inv.role}`}>{inv.role}</span>
                                                    <span className="member-joined" style={{ color: 'var(--warning)' }}>Pending</span>
                                                    <button className="btn-icon" onClick={() => handleCancelInvite(inv.id)} style={{ color: 'var(--danger)', marginLeft: 'auto' }} title="Cancel Invite">
                                                        <HiOutlineXMark size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="empty-state">
                            <h3>Select a project</h3>
                            <p>Choose a project from the sidebar to manage its team members.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Add Member Modal */}
            {showAdd && (
                <div className="modal-overlay" onClick={() => setShowAdd(false)}>
                    <div className="modal glass animate-scale" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Invite to Project</h2>
                            <button className="btn-icon" onClick={() => setShowAdd(false)}>
                                <HiOutlineXMark size={20} />
                            </button>
                        </div>

                        <div style={{ padding: '0 20px', marginBottom: 16 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="label">Role</label>
                                <select className="input" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                                    <option value="admin">Admin</option>
                                    <option value="member">Member</option>
                                </select>
                            </div>
                        </div>

                        <div className="tabs" style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', margin: '0 20px 16px' }}>
                            <button
                                className={`tab ${inviteTab === 'search' ? 'active' : ''}`}
                                onClick={() => setInviteTab('search')}
                                style={{ flex: 1, padding: '12px', background: 'transparent', border: 'none', borderBottom: inviteTab === 'search' ? '2px solid var(--accent-primary)' : '2px solid transparent', color: inviteTab === 'search' ? 'var(--text-primary)' : 'var(--text-secondary)', cursor: 'pointer' }}
                            >
                                Existing Users
                            </button>
                            <button
                                className={`tab ${inviteTab === 'email' ? 'active' : ''}`}
                                onClick={() => setInviteTab('email')}
                                style={{ flex: 1, padding: '12px', background: 'transparent', border: 'none', borderBottom: inviteTab === 'email' ? '2px solid var(--accent-primary)' : '2px solid transparent', color: inviteTab === 'email' ? 'var(--text-primary)' : 'var(--text-secondary)', cursor: 'pointer' }}
                            >
                                By Email
                            </button>
                        </div>

                        {inviteTab === 'search' ? (
                            <>
                                <div className="search-input-wrap">
                                    <HiOutlineMagnifyingGlass size={16} />
                                    <input
                                        className="input"
                                        placeholder="Search users..."
                                        value={searchQuery}
                                        onChange={(e) => { setSearchQuery(e.target.value); handleSearchUsers(); }}
                                        autoFocus
                                    />
                                </div>
                                <div className="user-search-results" style={{ maxHeight: 300, overflowY: 'auto' }}>
                                    {users.map((u) => (
                                        <div key={u.id} className="user-search-item">
                                            <div className="avatar">{(u.first_name?.[0] || u.username?.[0] || '?').toUpperCase()}</div>
                                            <div>
                                                <span className="user-search-name">{u.first_name ? `${u.first_name} ${u.last_name}` : u.username}</span>
                                                <span className="user-search-email">{u.email}</span>
                                            </div>
                                            <button className="btn btn-secondary" style={{ marginLeft: 'auto', padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => handleInviteUser(u.email)}>
                                                Invite
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div style={{ padding: 20 }}>
                                <div className="form-group">
                                    <label className="label">Email Address</label>
                                    <input
                                        className="input"
                                        type="email"
                                        placeholder="colleague@example.com"
                                        value={inviteEmail}
                                        onChange={(e) => setInviteEmail(e.target.value)}
                                        autoFocus
                                    />
                                </div>
                                <button
                                    className="btn btn-primary"
                                    style={{ width: '100%' }}
                                    onClick={() => handleInviteUser(inviteEmail)}
                                    disabled={!inviteEmail.includes('@')}
                                >
                                    Send Invitation
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
