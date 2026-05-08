import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { invitationsAPI } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { HiOutlineCheck, HiOutlineXMark } from 'react-icons/hi2';

export default function InvitationResponsePage() {
    const { token } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [invitation, setInvitation] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [responding, setResponding] = useState(false);

    useEffect(() => {
        const fetchInvite = async () => {
            try {
                const res = await invitationsAPI.get(token);
                setInvitation(res.data);
            } catch (err) {
                setError(err.response?.data?.detail || 'Invitation not found or invalid.');
            } finally {
                setLoading(false);
            }
        };
        fetchInvite();
    }, [token]);

    const handleAccept = async () => {
        setResponding(true);
        try {
            const res = await invitationsAPI.accept(token);
            navigate(`/project/${res.data.project_id}`);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to accept invitation.');
            setResponding(false);
        }
    };

    const handleReject = async () => {
        setResponding(true);
        try {
            await invitationsAPI.reject(token);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to decline invitation.');
            setResponding(false);
        }
    };

    if (loading) {
        return (
            <div className="page-loader" style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="spinner spinner-lg" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="empty-state glass" style={{ maxWidth: 400, margin: '100px auto' }}>
                <h3 style={{ color: 'var(--danger)' }}>Error</h3>
                <p>{error}</p>
                <button className="btn btn-primary" onClick={() => navigate('/')} style={{ mt: 16 }}>
                    Back to Dashboard
                </button>
            </div>
        );
    }

    if (invitation.status !== 'pending') {
        return (
            <div className="empty-state glass" style={{ maxWidth: 400, margin: '100px auto' }}>
                <h3>Invitation Already Responded</h3>
                <p>This invitation has already been {invitation.status}.</p>
                <button className="btn btn-primary" onClick={() => navigate('/')} style={{ marginTop: 16 }}>
                    Back to Dashboard
                </button>
            </div>
        );
    }

    // Check if the current user email matches the invited email
    if (user && user.email && user.email !== invitation.email) {
        return (
            <div className="empty-state glass" style={{ maxWidth: 400, margin: '100px auto' }}>
                <h3>Account Mismatch</h3>
                <p>This invitation was sent to <strong>{invitation.email}</strong>, but you are logged in as <strong>{user.email}</strong>.</p>
                <button className="btn btn-primary" onClick={() => navigate('/login')} style={{ marginTop: 16 }}>
                    Switch Account
                </button>
            </div>
        );
    }

    const inviterName = invitation.inviter?.first_name
        ? `${invitation.inviter.first_name} ${invitation.inviter.last_name || ''}`
        : invitation.inviter?.username;

    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 20 }}>
            <div className="modal glass animate-scale" style={{ maxWidth: 480, width: '100%' }}>
                <div className="modal-header" style={{ justifyContent: 'center', flexDirection: 'column', textAlign: 'center', borderBottom: 'none' }}>
                    <div className="avatar avatar-lg" style={{ width: 64, height: 64, marginBottom: 16, fontSize: '1.5rem', background: 'var(--accent-primary)', color: 'white' }}>
                        {(invitation.project_name?.[0] || 'P').toUpperCase()}
                    </div>
                    <h2>Project Invitation</h2>
                </div>

                <div style={{ textAlign: 'center', padding: '0 20px 20px' }}>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.5 }}>
                        <strong>{inviterName}</strong> has invited you to join the project<br />
                        <strong style={{ color: 'var(--text-primary)', fontSize: '1.2rem' }}>{invitation.project_name}</strong>
                    </p>
                    <p style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem', marginTop: 8 }}>
                        Invited as: <span style={{ textTransform: 'capitalize' }}>{invitation.role}</span>
                    </p>
                </div>

                <div className="modal-actions" style={{ padding: 20, borderTop: '1px solid var(--border-color)', gap: 12 }}>
                    <button
                        className="btn btn-secondary"
                        onClick={handleReject}
                        disabled={responding}
                        style={{ flex: 1, padding: 12 }}
                    >
                        <HiOutlineXMark /> Decline
                    </button>
                    <button
                        className="btn btn-primary"
                        onClick={handleAccept}
                        disabled={responding}
                        style={{ flex: 1, padding: 12 }}
                    >
                        {responding ? <span className="spinner" /> : <><HiOutlineCheck /> Accept Invite</>}
                    </button>
                </div>
            </div>
        </div>
    );
}
