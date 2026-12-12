
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';

interface BoardData {
    id: number;
    name: string;
    description: string;
    workspace: number;
    created_by: number;
    created_at: string;
}

function Boards() {
    const { id } = useParams();
    const navigate = useNavigate();

    const workspaceId = Number(id);

    const [boards, setBoards] = useState<BoardData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [creating, setCreating] = useState(false);

    const fetchBoards = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await api.get('boards/boards/');

            const allBoards = Array.isArray(response.data)
                ? response.data
                : response.data.results || [];

            const workspaceBoards = allBoards.filter(
                (board: BoardData) => board.workspace === workspaceId
            );

            setBoards(workspaceBoards);
        } catch (err) {
            console.error('Error fetching boards:', err);
            setError('Unable to load boards. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (workspaceId) {
            fetchBoards();
        }
    }, [workspaceId]);

    const handleCreateBoard = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            setError('Please enter a board name.');
            return;
        }

        try {
            setCreating(true);
            setError('');

            await api.post('boards/boards/', {
                name: name.trim(),
                description: description.trim(),
                workspace: workspaceId
            });

            setName('');
            setDescription('');
            setShowForm(false);

            await fetchBoards();

        } catch (err: any) {
            console.error('Error creating board:', err);

            setError(
                err.response?.data?.detail ||
                'Unable to create board. Please try again.'
            );
        } finally {
            setCreating(false);
        }
    };

    return (
        <div style={styles.page}>

            <div style={styles.header}>
                <div>
                    <h1 style={styles.heading}>Project Boards</h1>
                    <p style={styles.subtitle}>
                        Organize your team's work in one place.
                    </p>
                </div>

                <button
                    style={styles.backButton}
                    onClick={() => navigate(`/workspaces/${workspaceId}`)}
                >
                    ← Back to Workspace
                </button>
            </div>

            <div style={styles.toolbar}>
                <div>
                    <h2 style={styles.sectionTitle}>Your Boards</h2>
                    <p style={styles.subtitle}>
                        Manage projects inside this workspace.
                    </p>
                </div>

                <button
                    style={styles.createButton}
                    onClick={() => {
                        setShowForm(!showForm);
                        setError('');
                    }}
                >
                    + Create Board
                </button>
            </div>

            {showForm && (
                <form onSubmit={handleCreateBoard} style={styles.form}>
                    <h3 style={styles.formTitle}>Create New Board</h3>

                    <input
                        style={styles.input}
                        type="text"
                        placeholder="Enter board name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />

                    <textarea
                        style={styles.textarea}
                        placeholder="Enter board description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />

                    <div style={styles.formActions}>
                        <button
                            type="submit"
                            style={styles.createButton}
                            disabled={creating}
                        >
                            {creating ? 'Creating...' : 'Create Board'}
                        </button>

                        <button
                            type="button"
                            style={styles.cancelButton}
                            onClick={() => setShowForm(false)}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {error && (
                <p style={styles.error}>{error}</p>
            )}

            {loading ? (
                <p style={styles.message}>Loading boards...</p>
            ) : boards.length === 0 ? (
                <div style={styles.emptyState}>
                    <div style={styles.emptyIcon}>▤</div>
                    <h3 style={styles.emptyTitle}>No boards found</h3>
                    <p style={styles.subtitle}>
                        Create your first board to start organizing tasks.
                    </p>
                    <button
                        style={styles.createButton}
                        onClick={() => setShowForm(true)}
                    >
                        + Create Your First Board
                    </button>
                </div>
            ) : (
                <div style={styles.boardGrid}>
                    {boards.map((board) => (
                        <div
                            key={board.id}
                            style={styles.boardCard}
                            onClick={() =>
                                navigate(
                                    `/workspaces/${workspaceId}/boards/${board.id}`
                                )
                            }
                        >
                            <div style={styles.boardIcon}>▤</div>

                            <h3 style={styles.boardName}>
                                {board.name}
                            </h3>

                            <p style={styles.boardDescription}>
                                {board.description || 'No description provided.'}
                            </p>

                            <div style={styles.boardFooter}>
                                <span>Board #{board.id}</span>
                                <span style={styles.openText}>
                                    Open Board →
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

        </div>
    );
}

const styles: { [key: string]: React.CSSProperties } = {
    page: {
        minHeight: '100vh',
        backgroundColor: '#F1E5D7',
        padding: '40px',
        fontFamily: 'Arial, sans-serif',
        color: '#49352D'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px',
        marginBottom: '40px'
    },
    heading: {
        fontSize: '32px',
        color: '#593528',
        margin: 0
    },
    sectionTitle: {
        fontSize: '22px',
        color: '#593528',
        margin: '0 0 8px'
    },
    subtitle: {
        color: '#806B5F',
        margin: '8px 0'
    },
    toolbar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px',
        marginBottom: '25px'
    },
    backButton: {
        padding: '11px 18px',
        backgroundColor: '#593528',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer'
    },
    createButton: {
        padding: '12px 20px',
        backgroundColor: '#A65A3A',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        fontWeight: 'bold'
    },
    cancelButton: {
        padding: '12px 20px',
        backgroundColor: '#D9C5B5',
        color: '#49352D',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer'
    },
    form: {
        backgroundColor: '#FFFCF8',
        padding: '25px',
        borderRadius: '12px',
        marginBottom: '30px',
        maxWidth: '600px',
        boxShadow: '0 3px 12px rgba(89,53,40,0.08)'
    },
    formTitle: {
        color: '#593528',
        marginTop: 0
    },
    input: {
        width: '100%',
        padding: '13px',
        marginBottom: '15px',
        border: '1px solid #D9C5B5',
        borderRadius: '7px',
        boxSizing: 'border-box',
        fontSize: '14px'
    },
    textarea: {
        width: '100%',
        minHeight: '100px',
        padding: '13px',
        marginBottom: '15px',
        border: '1px solid #D9C5B5',
        borderRadius: '7px',
        boxSizing: 'border-box',
        resize: 'vertical',
        fontFamily: 'Arial, sans-serif'
    },
    formActions: {
        display: 'flex',
        gap: '12px'
    },
    error: {
        color: '#B42318',
        backgroundColor: '#FDE8E5',
        padding: '12px',
        borderRadius: '8px'
    },
    message: {
        textAlign: 'center',
        color: '#806B5F',
        marginTop: '50px'
    },
    emptyState: {
        backgroundColor: '#FFFCF8',
        padding: '60px 20px',
        textAlign: 'center',
        borderRadius: '14px',
        marginTop: '20px'
    },
    emptyIcon: {
        fontSize: '45px',
        color: '#A65A3A'
    },
    emptyTitle: {
        color: '#593528'
    },
    boardGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: '22px'
    },
    boardCard: {
        backgroundColor: '#FFFCF8',
        padding: '24px',
        borderRadius: '12px',
        cursor: 'pointer',
        boxShadow: '0 3px 12px rgba(89,53,40,0.08)',
        border: '1px solid #D9C5B5'
    },
    boardIcon: {
        fontSize: '28px',
        color: '#A65A3A',
        marginBottom: '15px'
    },
    boardName: {
        color: '#593528',
        fontSize: '19px'
    },
    boardDescription: {
        color: '#806B5F',
        minHeight: '40px',
        lineHeight: '1.5'
    },
    boardFooter: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: '20px',
        paddingTop: '15px',
        borderTop: '1px solid #D9C5B5',
        fontSize: '13px',
        color: '#806B5F'
    },
    openText: {
        color: '#A65A3A',
        fontWeight: 'bold'
    }
};

export default Boards;
