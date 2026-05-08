import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../api/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem('user');
        return saved ? JSON.parse(saved) : null;
    });
    const [tokens, setTokens] = useState(() => {
        const saved = localStorage.getItem('tokens');
        return saved ? JSON.parse(saved) : null;
    });
    const [loading, setLoading] = useState(false);

    const isAuthenticated = !!tokens?.access;

    const login = useCallback(async (username, password) => {
        setLoading(true);
        try {
            const res = await authAPI.login({ username, password });
            const newTokens = { access: res.data.access, refresh: res.data.refresh };
            localStorage.setItem('tokens', JSON.stringify(newTokens));
            setTokens(newTokens);
            // Fetch user profile
            const profileRes = await authAPI.getProfile();
            const userData = profileRes.data;
            localStorage.setItem('user', JSON.stringify(userData));
            setUser(userData);
            return { success: true };
        } catch (err) {
            return { success: false, error: err.response?.data?.detail || 'Login failed' };
        } finally {
            setLoading(false);
        }
    }, []);

    const register = useCallback(async (data) => {
        setLoading(true);
        try {
            await authAPI.register(data);
            // Auto-login after registration
            return await login(data.username, data.password);
        } catch (err) {
            const errors = err.response?.data || { detail: 'Registration failed' };
            return { success: false, error: errors };
        } finally {
            setLoading(false);
        }
    }, [login]);

    const logout = useCallback(() => {
        localStorage.removeItem('tokens');
        localStorage.removeItem('user');
        setTokens(null);
        setUser(null);
    }, []);

    const refreshUser = useCallback(async () => {
        try {
            const res = await authAPI.getProfile();
            localStorage.setItem('user', JSON.stringify(res.data));
            setUser(res.data);
        } catch {
            // ignore
        }
    }, []);

    return (
        <AuthContext.Provider
            value={{ user, tokens, isAuthenticated, loading, login, register, logout, refreshUser }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be inside AuthProvider');
    return ctx;
};
