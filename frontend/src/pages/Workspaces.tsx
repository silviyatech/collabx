
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getWorkspaces, createWorkspace } from '../api/workspace';
import type { WorkspaceData } from '../api/workspace';

function Workspaces() {
    const navigate = useNavigate();

    const [workspaces, setWorkspaces] = useState<WorkspaceData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [creating, setCreating] = useState(false);

    const fetchWorkspaces = async () => {
        try {
            const data = await getWorkspaces();

            setWorkspaces(
                Array.isArray(data) ? data : data.results || []
            );

            setError('');
        } catch (err) {
            console.error('Error fetching workspaces:', err);
            setError('Unable to load workspaces. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWorkspaces();
    }, []);

    const handleCreateWorkspace = async () => {
        if (!name.trim()) {
            setError('Workspace name is required.');
            return;
        }

        try {
            setCreating(true);
            setError('');

            await createWorkspace({
                name: name.trim(),
                description: description.trim()
            });

            setName('');
            setDescription('');
            setShowForm(false);

            await fetchWorkspaces();

        } catch (err) {
            console.error('Error creating workspace:', err);
            setError('Unable to create workspace. Please try again.');
        } finally {
            setCreating(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: '#F1E5D7',
            fontFamily: 'Arial, sans-serif',
            padding: '30px'
        }}>

            <button
                onClick={() => navigate('/dashboard')}
                style={{
                    backgroundColor: '#593528',
                    color: '#FFFFFF',
                    padding: '10px 18px',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    marginBottom: '20px'
                }}
            >
                ← Back to Dashboard
            </button>

            <h1 style={{ color: '#593528' }}>
                My Workspaces 📁
            </h1>

            <p style={{ color: '#806B5F' }}>
                Manage your projects and collaborate with your team.
            </p>

            <button
                onClick={() => {
                    setShowForm(!showForm);
                    setError('');
                }}
                style={{
                    backgroundColor: '#A65A3A',
                    color: '#FFFFFF',
                    padding: '12px 20px',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    marginTop: '20px'
                }}
            >
                + Create Workspace
            </button>

            {showForm && (
                <div style={{
                    backgroundColor: '#FFFCF8',
                    padding: '25px',
                    borderRadius: '12px',
                    marginTop: '25px',
                    maxWidth: '500px'
                }}>

                    <h2 style={{ color: '#593528' }}>
                        Create New Workspace
                    </h2>

                    <input
                        type="text"
                        placeholder="Workspace Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '12px',
                            marginBottom: '15px',
                            boxSizing: 'border-box',
                            border: '1px solid #D9C5B5',
                            borderRadius: '6px'
                        }}
                    />

                    <textarea
                        placeholder="Workspace Description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                        style={{
                            width: '100%',
                            padding: '12px',
                            marginBottom: '15px',
                            boxSizing: 'border-box',
                            border: '1px solid #D9C5B5',
                            borderRadius: '6px'
                        }}
                    />

                    <button
                        onClick={handleCreateWorkspace}
                        disabled={creating}
                        style={{
                            backgroundColor: '#A65A3A',
                            color: '#FFFFFF',
                            padding: '12px 20px',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        {creating ? 'Creating...' : 'Create'}
                    </button>

                    <button
                        onClick={() => setShowForm(false)}
                        style={{
                            backgroundColor: '#D9C5B5',
                            color: '#49352D',
                            padding: '12px 20px',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            marginLeft: '10px'
                        }}
                    >
                        Cancel
                    </button>

                </div>
            )}

            {error && (
                <p style={{ color: 'red', marginTop: '15px' }}>
                    {error}
                </p>
            )}

            {loading && <p>Loading workspaces...</p>}

            {!loading && !error && workspaces.length === 0 && (
                <p>No workspaces found. Create your first workspace!</p>
            )}

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '20px',
                marginTop: '30px'
            }}>

                {workspaces.map((workspace) => (
                    <div
                        key={workspace.id}
                        onClick={() => navigate(`/workspaces/${workspace.id}`)}
                        style={{
                            backgroundColor: '#FFFCF8',
                            padding: '25px',
                            borderRadius: '12px',
                            boxShadow: '0 2px 8px rgba(89,53,40,0.08)',
                            cursor: 'pointer',
                            transition: 'transform 0.2s ease'
                        }}
                    >

                        <h2 style={{ color: '#593528' }}>
                            {workspace.name}
                        </h2>

                        <p style={{ color: '#806B5F' }}>
                            {workspace.description}
                        </p>

                        <span style={{
                            color: '#A65A3A',
                            fontWeight: 'bold'
                        }}>
                            Active Workspace
                        </span>

                        <p style={{
                            color: '#A65A3A',
                            marginTop: '15px',
                            fontSize: '14px'
                        }}>
                            Click to view details →
                        </p>

                    </div>
                ))}

            </div>

        </div>
    );
}

export default Workspaces;
