
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell';

function Dashboard() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');

        navigate('/login');
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            backgroundColor: '#F1E5D7',
            fontFamily: 'Arial, sans-serif'
        }}>
            <aside style={{
                width: '240px',
                backgroundColor: '#593528',
                color: '#FFFFFF',
                padding: '25px',
                display: 'flex',
                flexDirection: 'column'
            }}>
                <h2 style={{ color: '#E8B99A' }}>CollabX</h2>

                <p style={{ marginTop: '40px' }}>🏠 Dashboard</p>

                <p
                    onClick={() => navigate('/workspaces')}
                    style={{
                        cursor: 'pointer',
                        padding: '8px',
                        borderRadius: '6px'
                    }}
                >
                    📁 Workspaces
                </p>

                <p>📋 My Tasks</p>
                <p>👥 Team Members</p>

                <p
                    onClick={() => navigate('/ai-task-generator')}
                    style={{
                        cursor: 'pointer',
                        padding: '8px',
                        borderRadius: '6px'
                    }}
                >
                    ✨ AI Task Generator
                </p>

                <p>⚙️ Settings</p>

                <button
                    onClick={handleLogout}
                    style={{
                        marginTop: 'auto',
                        padding: '12px',
                        backgroundColor: '#A65A3A',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '15px'
                    }}
                >
                    Logout
                </button>
            </aside>

            <main style={{ flex: 1, padding: '30px' }}>

                {/* Dashboard Header */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '15px',
                    flexWrap: 'wrap'
                }}>
                    <div>
                        <h1 style={{ color: '#593528' }}>
                            Welcome to CollabX! 👋
                        </h1>

                        <p style={{ color: '#806B5F' }}>
                            Manage your projects and collaborate with your team.
                        </p>
                    </div>

                    <NotificationBell />
                </div>

                {/* Dashboard Statistics */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '20px',
                    marginTop: '30px'
                }}>
                    <div style={cardStyle}>
                        <h3>Total Projects</h3>
                        <h1>03</h1>
                    </div>

                    <div style={cardStyle}>
                        <h3>My Tasks</h3>
                        <h1>12</h1>
                    </div>

                    <div style={cardStyle}>
                        <h3>Completed Tasks</h3>
                        <h1>08</h1>
                    </div>

                    <div style={cardStyle}>
                        <h3>Team Members</h3>
                        <h1>05</h1>
                    </div>
                </div>

                {/* AI Task Generator */}
                <div style={{
                    ...sectionStyle,
                    background: 'linear-gradient(135deg, #593528, #A65A3A)',
                    color: '#FFFFFF'
                }}>
                    <h2>✨ Work Smarter with Gemini AI</h2>

                    <p style={{ color: '#F1E5D7' }}>
                        Describe your project and let AI generate
                        actionable tasks with priorities and suggested timelines.
                    </p>

                    <button
                        onClick={() => navigate('/ai-task-generator')}
                        style={{
                            backgroundColor: '#FFFCF8',
                            color: '#593528',
                            padding: '13px 22px',
                            border: 'none',
                            borderRadius: '7px',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                            fontSize: '15px'
                        }}
                    >
                        ✨ Generate Tasks with AI
                    </button>
                </div>

                {/* Recent Activity */}
                <div style={sectionStyle}>
                    <h2>Recent Activity</h2>
                    <p>• A new task was created.</p>
                    <p>• Dashboard development is in progress.</p>
                    <p>• Your team workspace is ready.</p>
                </div>

                {/* Workspace */}
                <div style={sectionStyle}>
                    <h2>My Workspace</h2>
                    <h3>CollabX Development</h3>

                    <p style={{ color: '#806B5F' }}>
                        Main workspace for building the CollabX platform.
                    </p>

                    <button
                        onClick={() => navigate('/workspaces/3')}
                        style={{
                            backgroundColor: '#A65A3A',
                            color: '#FFFFFF',
                            padding: '12px 20px',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        View Workspace
                    </button>
                </div>

            </main>
        </div>
    );
}

const cardStyle = {
    backgroundColor: '#FFFCF8',
    color: '#593528',
    padding: '22px',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(89,53,40,0.08)'
};

const sectionStyle = {
    backgroundColor: '#FFFCF8',
    color: '#593528',
    padding: '25px',
    marginTop: '25px',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(89,53,40,0.08)'
};

export default Dashboard;
