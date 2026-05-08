import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiOutlineArrowRight } from 'react-icons/hi2';
import './Auth.css';

export default function RegisterPage() {
    const { register, loading } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        password: '',
        password2: '',
    });
    const [errors, setErrors] = useState({});

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrors({});
        const result = await register(form);
        if (result.success) {
            navigate('/');
        } else {
            if (typeof result.error === 'string') {
                setErrors({ detail: result.error });
            } else {
                setErrors(result.error);
            }
        }
    };

    const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

    return (
        <div className="auth-page">
            <div className="auth-bg-effects">
                <div className="auth-orb auth-orb-1" />
                <div className="auth-orb auth-orb-2" />
                <div className="auth-orb auth-orb-3" />
            </div>

            <div className="auth-card glass animate-scale">
                <div className="auth-header">
                    <div className="auth-logo">
                        <div className="sidebar-logo-icon" style={{ width: 48, height: 48, fontSize: '1.4rem' }}>P</div>
                    </div>
                    <h1>Create your account</h1>
                    <p>Start managing projects with ProFlow</p>
                </div>

                {errors.detail && <div className="auth-error">{errors.detail}</div>}

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-row">
                        <div className="form-group">
                            <label className="label">First Name</label>
                            <input className="input" type="text" placeholder="John" value={form.first_name} onChange={set('first_name')} />
                        </div>
                        <div className="form-group">
                            <label className="label">Last Name</label>
                            <input className="input" type="text" placeholder="Doe" value={form.last_name} onChange={set('last_name')} />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="label">Username</label>
                        <input className="input" type="text" placeholder="johndoe" value={form.username} onChange={set('username')} required />
                        {errors.username && <span className="field-error">{errors.username}</span>}
                    </div>
                    <div className="form-group">
                        <label className="label">Email</label>
                        <input className="input" type="email" placeholder="john@example.com" value={form.email} onChange={set('email')} required />
                        {errors.email && <span className="field-error">{errors.email}</span>}
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label className="label">Password</label>
                            <input className="input" type="password" placeholder="Min 8 characters" value={form.password} onChange={set('password')} required />
                            {errors.password && <span className="field-error">{errors.password}</span>}
                        </div>
                        <div className="form-group">
                            <label className="label">Confirm</label>
                            <input className="input" type="password" placeholder="Repeat password" value={form.password2} onChange={set('password2')} required />
                        </div>
                    </div>
                    <button type="submit" className="btn btn-primary auth-btn" disabled={loading}>
                        {loading ? <span className="spinner" /> : <>Create Account <HiOutlineArrowRight /></>}
                    </button>
                </form>

                <p className="auth-footer">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
            </div>
        </div>
    );
}
