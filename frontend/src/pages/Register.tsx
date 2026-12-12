
import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerUser } from '../api/auth';

function Register() {
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        setError('');
        setSuccess('');
        setLoading(true);

        try {
            await registerUser({
                first_name: firstName,
                last_name: lastName,
                email,
                password
            });

            setSuccess('Account created successfully! Redirecting to login...');

            setTimeout(() => {
                navigate('/login');
            }, 1500);

        } catch (err: any) {
            console.error('Registration failed:', err.response?.data || err.message);

            const errors = err.response?.data;

            if (errors?.email) {
                setError('This email address is already registered.');
            } else if (errors?.password) {
                setError(Array.isArray(errors.password) ? errors.password.join(' ') : errors.password);
            } else {
                setError('Registration failed. Please check your details and try again.');
            }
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
            fontFamily: 'Arial, sans-serif',
            padding: '20px'
        }}>
            <div style={{
                width: '380px',
                padding: '35px',
                backgroundColor: '#FFFCF8',
                borderRadius: '12px',
                boxShadow: '0 4px 15px rgba(89,53,40,0.12)'
            }}>
                <h1 style={{ textAlign: 'center', color: '#A65A3A' }}>
                    Join CollabX
                </h1>

                <p style={{ textAlign: 'center', color: '#806B5F' }}>
                    Create your account and start collaborating.
                </p>

                <form onSubmit={handleRegister}>
                    <label style={{ color: '#593528' }}>First Name</label>
                    <input
                        type="text"
                        placeholder="Enter first name"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                        style={inputStyle}
                    />

                    <label style={{ color: '#593528' }}>Last Name</label>
                    <input
                        type="text"
                        placeholder="Enter last name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                        style={inputStyle}
                    />

                    <label style={{ color: '#593528' }}>Email Address</label>
                    <input
                        type="email"
                        placeholder="Enter email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        style={inputStyle}
                    />

                    <label style={{ color: '#593528' }}>Password</label>
                    <input
                        type="password"
                        placeholder="Create password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={8}
                        style={inputStyle}
                    />

                    {error && (
                        <p style={{ color: 'red', fontSize: '14px' }}>
                            {error}
                        </p>
                    )}

                    {success && (
                        <p style={{ color: 'green', fontSize: '14px' }}>
                            {success}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: '12px',
                            marginTop: '15px',
                            backgroundColor: '#A65A3A',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '16px'
                        }}
                    >
                        {loading ? 'Creating Account...' : 'Create Account'}
                    </button>
                </form>

                <p style={{ textAlign: 'center', marginTop: '20px', color: '#806B5F' }}>
                    Already have an account? <Link to="/login">Login</Link>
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
    marginBottom: '15px',
    boxSizing: 'border-box' as const,
    border: '1px solid #D9C5B5',
    borderRadius: '6px',
    backgroundColor: '#FFFFFF',
    color: '#49352D'
};

export default Register;
