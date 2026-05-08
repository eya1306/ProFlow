import { useState, useEffect, useRef } from 'react';
import { notificationsAPI } from '../api/endpoints';
import { HiOutlineBell } from 'react-icons/hi2';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import './NotificationsDropdown.css';

export default function NotificationsDropdown() {
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const ref = useRef(null);

    useEffect(() => {
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        function handleClick(e) {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        }
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const fetchUnreadCount = async () => {
        try {
            const res = await notificationsAPI.unreadCount();
            setUnreadCount(res.data.count);
        } catch { }
    };

    const fetchNotifications = async () => {
        try {
            const res = await notificationsAPI.list();
            setNotifications(res.data.results || res.data);
        } catch { }
    };

    const handleOpen = () => {
        setOpen(!open);
        if (!open) fetchNotifications();
    };

    const handleMarkAllRead = async () => {
        await notificationsAPI.markRead([]);
        setUnreadCount(0);
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    };

    const navigate = useNavigate();

    const handleNotifClick = async (n) => {
        if (!n.is_read) {
            await notificationsAPI.markRead([n.id]);
            setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, is_read: true } : x));
            setUnreadCount(prev => Math.max(0, prev - 1));
        }
        if (n.link) {
            navigate(n.link);
            setOpen(false);
        }
    };

    return (
        <div className="notif-dropdown" ref={ref}>
            <button className="notif-bell btn-icon" onClick={handleOpen}>
                <HiOutlineBell size={20} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>

            {open && (
                <div className="notif-panel glass animate-scale">
                    <div className="notif-header">
                        <h3>Notifications</h3>
                        {unreadCount > 0 && (
                            <button className="btn-ghost" onClick={handleMarkAllRead} style={{ fontSize: '0.75rem' }}>
                                Mark all read
                            </button>
                        )}
                    </div>
                    <div className="notif-list">
                        {notifications.length === 0 ? (
                            <p className="notif-empty">No notifications yet</p>
                        ) : (
                            notifications.map((n) => (
                                <div
                                    key={n.id}
                                    className={`notif-item ${!n.is_read ? 'unread' : ''} ${n.link ? 'clickable' : ''}`}
                                    onClick={() => handleNotifClick(n)}
                                    style={n.link ? { cursor: 'pointer' } : {}}
                                >
                                    <p className="notif-message">{n.message}</p>
                                    <span className="notif-time">
                                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
