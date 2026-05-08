import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import NotificationsDropdown from './NotificationsDropdown';
import './AppLayout.css';

export default function AppLayout() {
    return (
        <div className="app-layout">
            <Sidebar />
            <div className="app-main">
                <header className="app-topbar">
                    <div className="topbar-right">
                        <NotificationsDropdown />
                    </div>
                </header>
                <main className="app-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
