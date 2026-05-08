import { useState, useEffect, useMemo } from 'react';
import { tasksAPI } from '../api/endpoints';
import {
    format,
    startOfMonth,
    endOfMonth,
    eachDayOfInterval,
    isSameDay,
    isSameMonth,
    addMonths,
    subMonths,
    startOfWeek,
    endOfWeek,
} from 'date-fns';
import {
    HiOutlineChevronLeft,
    HiOutlineChevronRight,
    HiOutlineCalendarDays,
} from 'react-icons/hi2';
import './Calendar.css';

const PRIORITY_COLORS = {
    low: 'var(--priority-low)',
    medium: 'var(--priority-medium)',
    high: 'var(--priority-high)',
    urgent: 'var(--priority-urgent)',
};

export default function CalendarPage() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchTasks();
    }, []);

    const fetchTasks = async () => {
        setLoading(true);
        try {
            const res = await tasksAPI.list({ page_size: 500 });
            setTasks(res.data.results || res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

    const tasksByDate = useMemo(() => {
        const map = {};
        tasks.forEach((t) => {
            if (t.due_date) {
                const key = t.due_date;
                if (!map[key]) map[key] = [];
                map[key].push(t);
            }
        });
        return map;
    }, [tasks]);

    const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    if (loading) {
        return (
            <div className="page-loader">
                <div className="spinner spinner-lg" />
            </div>
        );
    }

    return (
        <div className="calendar-page animate-fade">
            <div className="calendar-header">
                <div className="calendar-nav">
                    <button className="btn-icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
                        <HiOutlineChevronLeft size={20} />
                    </button>
                    <h2 className="calendar-month">{format(currentDate, 'MMMM yyyy')}</h2>
                    <button className="btn-icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
                        <HiOutlineChevronRight size={20} />
                    </button>
                </div>
                <button className="btn btn-secondary" onClick={() => setCurrentDate(new Date())}>
                    Today
                </button>
            </div>

            <div className="calendar-grid glass">
                {/* Weekday headers */}
                {weekDays.map((day) => (
                    <div key={day} className="calendar-weekday">
                        {day}
                    </div>
                ))}

                {/* Days */}
                {calendarDays.map((day) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const dayTasks = tasksByDate[dateStr] || [];
                    const isToday = isSameDay(day, new Date());
                    const inMonth = isSameMonth(day, currentDate);

                    return (
                        <div
                            key={dateStr}
                            className={`calendar-day ${isToday ? 'today' : ''} ${!inMonth ? 'other-month' : ''}`}
                        >
                            <span className={`calendar-day-number ${isToday ? 'today-number' : ''}`}>
                                {format(day, 'd')}
                            </span>
                            <div className="calendar-day-tasks">
                                {dayTasks.slice(0, 3).map((t) => (
                                    <div
                                        key={t.id}
                                        className="calendar-task"
                                        style={{
                                            borderLeftColor: PRIORITY_COLORS[t.priority] || 'var(--accent-primary)',
                                        }}
                                    >
                                        <span className="calendar-task-title">{t.title}</span>
                                    </div>
                                ))}
                                {dayTasks.length > 3 && (
                                    <span className="calendar-more">+{dayTasks.length - 3} more</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
