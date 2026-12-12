
import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser } from '../api/auth';

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        setError('');
        setLoading(true);

        try {
            const data = await loginUser({ email, password });

            localStorage.setItem('access_token', data.access);
            localStorage.setItem('refresh_token', data.refresh);

            navigate('/dashboard');
        } catch (err: any) {
            console.error('Login failed:', err.response?.data || err.message);
            setError('Invalid email or password. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#F1E5D7',
            fontFamily: 'Arial, sans-serif'
        }}>
            <div style={{
                width: '350px',
                padding: '35px',
                backgroundColor: '#FFFCF8',
                borderRadius: '12px',
                boxShadow: '0 4px 15px rgba(89,53,40,0.12)'
            }}>
                <h1 style={{ textAlign: 'center', color: '#A65A3A' }}>CollabX</h1>

                <p style={{ textAlign: 'center', color: '#806B5F' }}>
                    Welcome back! Please login.
                </p>

                <form onSubmit={handleLogin}>
                    <label style={{ color: '#593528' }}>Email Address</label>

                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        style={inputStyle}
                    />

                    <label style={{ color: '#593528' }}>Password</label>

                    <input
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        style={inputStyle}
                    />

                    {error && (
                        <p style={{ color: 'red', fontSize: '14px' }}>
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: '12px',
                            backgroundColor: '#A65A3A',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '16px'
                        }}
                    >
                        {loading ? 'Logging in...' : 'Login'}
                    </button>
                </form>

                <p style={{ textAlign: 'center', marginTop: '20px', color: '#806B5F' }}>
                    Don't have an account? <Link to="/register">Register</Link>
                </p>

                <p style={{ textAlign: 'center', color: '#806B5F' }}>
                    Plan together. Work together. Achieve together.
                </p>
            </div>
        </div>
    );
}

const inputStyle = {
    width: '100%',
    padding: '12px',
    marginTop: '8px',
    marginBottom: '18px',
    boxSizing: 'border-box' as const,
    border: '1px solid #D9C5B5',
    borderRadius: '6px',
    backgroundColor: '#FFFFFF',
    color: '#49352D'
};

export default Login;
