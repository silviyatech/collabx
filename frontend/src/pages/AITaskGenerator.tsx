
import { useEffect, useState } from 'react';

import api from '../api/axios';

import {
    generateAITasks,
    type AIGeneratedTask
} from '../api/ai';

interface BoardData {
    id: number;
    name: string;
    description: string;
    workspace: number;
}

interface BoardListData {
    id: number;
    name: string;
    board: number;
    position: number;
}

const AITaskGenerator = () => {
    const [description, setDescription] = useState('');

    const [tasks, setTasks] = useState<AIGeneratedTask[]>([]);

    const [boards, setBoards] = useState<BoardData[]>([]);
    const [lists, setLists] = useState<BoardListData[]>([]);

    const [selectedBoardId, setSelectedBoardId] = useState<number>(0);
    const [selectedListId, setSelectedListId] = useState<number>(0);

    const [selectedTaskIndexes, setSelectedTaskIndexes] = useState<number[]>([]);
    const [addedTaskIndexes, setAddedTaskIndexes] = useState<number[]>([]);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [loadingBoards, setLoadingBoards] = useState(true);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Fetch boards and Kanban lists when the page opens.
    useEffect(() => {
        const fetchBoardsAndLists = async () => {
            try {
                setLoadingBoards(true);
                setError('');

                const [boardsResponse, listsResponse] = await Promise.all([
                    api.get('boards/boards/'),
                    api.get('boardlists/lists/')
                ]);

                const boardsData = Array.isArray(boardsResponse.data)
                    ? boardsResponse.data
                    : boardsResponse.data.results || [];

                const listsData = Array.isArray(listsResponse.data)
                    ? listsResponse.data
                    : listsResponse.data.results || [];

                setBoards(boardsData);
                setLists(listsData);

                if (boardsData.length > 0) {
                    setSelectedBoardId(boardsData[0].id);
                }
            } catch (err: any) {
                setError(
                    err.response?.data?.detail ||
                    'Unable to load boards and Kanban columns.'
                );
            } finally {
                setLoadingBoards(false);
            }
        };

        fetchBoardsAndLists();
    }, []);

    // Select the first available column whenever the board changes.
    useEffect(() => {
        const boardLists = lists.filter(
            (list) => list.board === selectedBoardId
        );

        setSelectedListId(boardLists[0]?.id || 0);
    }, [selectedBoardId, lists]);

    const availableLists = lists.filter(
        (list) => list.board === selectedBoardId
    );

    // Generate task suggestions using Gemini AI.
    const handleGenerate = async () => {
        if (description.trim().length < 20) {
            setError(
                'Please enter at least 20 characters describing your project.'
            );
            return;
        }

        try {
            setLoading(true);
            setError('');
            setSuccess('');

            setTasks([]);
            setSelectedTaskIndexes([]);
            setAddedTaskIndexes([]);

            const generatedTasks = await generateAITasks(description);

            setTasks(generatedTasks);

            // Select all generated tasks by default.
            setSelectedTaskIndexes(
                generatedTasks.map((_, index) => index)
            );

            setSuccess(
                'AI successfully generated your task suggestions!'
            );
        } catch (err: any) {
            setError(
                err.response?.data?.error ||
                'Unable to generate tasks. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    // Select or deselect an individual generated task.
    const handleTaskSelection = (index: number) => {
        if (addedTaskIndexes.includes(index)) {
            return;
        }

        setSelectedTaskIndexes((previous) =>
            previous.includes(index)
                ? previous.filter((item) => item !== index)
                : [...previous, index]
        );
    };

    // Convert suggested timeline into a local calendar date.
    const getDueDate = (suggestedDays: number) => {
        const dueDate = new Date();

        dueDate.setDate(
            dueDate.getDate() + suggestedDays
        );

        const year = dueDate.getFullYear();
        const month = String(dueDate.getMonth() + 1).padStart(2, '0');
        const day = String(dueDate.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    };

    // Save selected AI-generated tasks to the chosen Kanban column.
    const handleAddSelectedTasks = async () => {
        if (!selectedBoardId) {
            setError('Please select a board.');
            return;
        }

        if (!selectedListId) {
            setError('Please select a Kanban column.');
            return;
        }

        const tasksToAdd = selectedTaskIndexes.filter(
            (index) => !addedTaskIndexes.includes(index)
        );

        if (tasksToAdd.length === 0) {
            setError('Please select at least one task that has not been added.');
            return;
        }

        try {
            setSaving(true);
            setError('');
            setSuccess('');

            let addedCount = 0;
            const failedTasks: string[] = [];
            const successfulIndexes: number[] = [];

            for (const index of tasksToAdd) {
                const task = tasks[index];

                try {
                    await api.post('tasks/tasks/', {
                        title: task.title,
                        description: task.description,
                        board_list: selectedListId,
                        priority: task.priority,
                        due_date: getDueDate(task.suggested_days),
                        assigned_to: null
                    });

                    addedCount++;
                    successfulIndexes.push(index);
                } catch (err: any) {
                    failedTasks.push(
                        `${task.title}: ${
                            err.response?.data?.detail ||
                            err.response?.data?.error ||
                            'Unable to save this task.'
                        }`
                    );
                }
            }

            setAddedTaskIndexes((previous) => [
                ...new Set([...previous, ...successfulIndexes])
            ]);

            if (addedCount > 0 && failedTasks.length === 0) {
                setSuccess(
                    `${addedCount} task(s) successfully added to your Kanban board!`
                );
            } else if (addedCount > 0) {
                setSuccess(
                    `${addedCount} task(s) added successfully.`
                );

                setError(
                    `Some tasks could not be added: ${failedTasks.join(' | ')}`
                );
            } else {
                setError(
                    failedTasks.join(' | ') ||
                    'Unable to add the selected tasks.'
                );
            }

        } catch {
            setError('Something went wrong while adding tasks.');
        } finally {
            setSaving(false);
        }
    };

    const styles = {
        page: {
            minHeight: '100vh',
            background: '#F1E5D7',
            padding: '40px',
            color: '#49352D'
        },
        container: {
            maxWidth: '950px',
            margin: '0 auto'
        },
        heading: {
            fontSize: '30px',
            fontWeight: 'bold' as const,
            marginBottom: '10px'
        },
        subtitle: {
            color: '#806B5F',
            marginBottom: '30px'
        },
        card: {
            background: '#FFFCF8',
            padding: '28px',
            borderRadius: '14px',
            border: '1px solid #D9C5B5',
            marginBottom: '25px'
        },
        textarea: {
            width: '100%',
            minHeight: '150px',
            padding: '15px',
            border: '1px solid #D9C5B5',
            borderRadius: '9px',
            fontSize: '15px',
            resize: 'vertical' as const,
            boxSizing: 'border-box' as const,
            background: '#FFFCF8',
            color: '#49352D'
        },
        button: {
            marginTop: '18px',
            padding: '13px 25px',
            background: '#A65A3A',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '15px',
            fontWeight: 'bold' as const
        },
        taskCard: {
            background: '#FFFCF8',
            border: '1px solid #D9C5B5',
            borderRadius: '12px',
            padding: '22px',
            marginBottom: '15px'
        },
        priority: {
            display: 'inline-block',
            padding: '5px 11px',
            borderRadius: '20px',
            background: '#F1E5D7',
            color: '#593528',
            fontSize: '12px',
            fontWeight: 'bold' as const
        },
        select: {
            width: '100%',
            padding: '12px',
            marginTop: '8px',
            border: '1px solid #D9C5B5',
            borderRadius: '8px',
            background: '#FFFCF8',
            color: '#49352D',
            fontSize: '15px'
        }
    };

    return (
        <div style={styles.page}>
            <div style={styles.container}>

                <h1 style={styles.heading}>
                    ✨ AI Task Generator
                </h1>

                <p style={styles.subtitle}>
                    Turn your project ideas into actionable tasks
                    using Gemini AI.
                </p>

                {/* Project description */}
                <div style={styles.card}>
                    <h2>Describe Your Project</h2>

                    <p style={{ color: '#806B5F' }}>
                        Explain what you want to build. AI will
                        suggest tasks with priorities and timelines.
                    </p>

                    <textarea
                        style={styles.textarea}
                        placeholder="Example: A team collaboration platform where users can create workspaces, manage projects, assign tasks, add comments and track progress..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />

                    <button
                        style={{
                            ...styles.button,
                            opacity: loading ? 0.7 : 1
                        }}
                        onClick={handleGenerate}
                        disabled={loading}
                    >
                        {loading
                            ? 'Generating Tasks...'
                            : '✨ Generate Tasks with AI'}
                    </button>

                    {error && (
                        <p style={{ color: '#B42318', marginTop: '15px' }}>
                            {error}
                        </p>
                    )}

                    {success && (
                        <p style={{ color: '#287A45', marginTop: '15px' }}>
                            {success}
                        </p>
                    )}
                </div>

                {/* Generated task suggestions */}
                {tasks.length > 0 && (
                    <div>
                        <h2>Generated Task Suggestions</h2>

                        <p style={styles.subtitle}>
                            Select the tasks you want to add to your board.
                        </p>

                        {tasks.map((task, index) => {
                            const isAdded = addedTaskIndexes.includes(index);

                            return (
                                <div key={index} style={styles.taskCard}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: '12px'
                                    }}>
                                        <input
                                            type="checkbox"
                                            checked={
                                                selectedTaskIndexes.includes(index) &&
                                                !isAdded
                                            }
                                            disabled={isAdded}
                                            onChange={() => handleTaskSelection(index)}
                                            style={{
                                                width: '18px',
                                                height: '18px',
                                                marginTop: '5px',
                                                cursor: isAdded ? 'not-allowed' : 'pointer'
                                            }}
                                        />

                                        <div style={{ flex: 1 }}>
                                            <h3 style={{ marginTop: 0 }}>
                                                {index + 1}. {task.title}
                                            </h3>

                                            <p style={{ color: '#806B5F' }}>
                                                {task.description}
                                            </p>

                                            <div style={{
                                                display: 'flex',
                                                gap: '12px',
                                                alignItems: 'center',
                                                flexWrap: 'wrap'
                                            }}>
                                                <span style={styles.priority}>
                                                    {task.priority}
                                                </span>

                                                <span style={{
                                                    color: '#806B5F',
                                                    fontSize: '13px'
                                                }}>
                                                    📅 Suggested timeline: {task.suggested_days} days
                                                </span>

                                                {isAdded && (
                                                    <span style={{
                                                        color: '#287A45',
                                                        fontWeight: 'bold',
                                                        fontSize: '13px'
                                                    }}>
                                                        ✓ Added to board
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {/* Board and column selection */}
                        <div style={styles.card}>
                            <h2>Choose Your Destination</h2>

                            {loadingBoards ? (
                                <p>Loading your boards...</p>
                            ) : (
                                <>
                                    <label>
                                        <strong>Select Board</strong>
                                    </label>

                                    <select
                                        style={styles.select}
                                        value={selectedBoardId}
                                        onChange={(e) =>
                                            setSelectedBoardId(Number(e.target.value))
                                        }
                                    >
                                        <option value={0}>
                                            Select a board
                                        </option>

                                        {boards.map((board) => (
                                            <option
                                                key={board.id}
                                                value={board.id}
                                            >
                                                {board.name}
                                            </option>
                                        ))}
                                    </select>

                                    <label style={{
                                        display: 'block',
                                        marginTop: '20px'
                                    }}>
                                        <strong>Select Kanban Column</strong>
                                    </label>

                                    <select
                                        style={styles.select}
                                        value={selectedListId}
                                        onChange={(e) =>
                                            setSelectedListId(Number(e.target.value))
                                        }
                                        disabled={!selectedBoardId || availableLists.length === 0}
                                    >
                                        <option value={0}>
                                            Select a column
                                        </option>

                                        {availableLists.map((list) => (
                                            <option
                                                key={list.id}
                                                value={list.id}
                                            >
                                                {list.name}
                                            </option>
                                        ))}
                                    </select>

                                    {boards.length === 0 && (
                                        <p style={{ color: '#B42318' }}>
                                            No boards found. Please create a board first.
                                        </p>
                                    )}

                                    {selectedBoardId !== 0 &&
                                        availableLists.length === 0 && (
                                            <p style={{ color: '#B42318' }}>
                                                This board has no Kanban columns.
                                                Please create a column first.
                                            </p>
                                        )}
                                </>
                            )}

                            <button
                                style={{
                                    ...styles.button,
                                    opacity: saving || loadingBoards ? 0.7 : 1
                                }}
                                onClick={handleAddSelectedTasks}
                                disabled={
                                    saving ||
                                    loadingBoards ||
                                    selectedTaskIndexes.length === 0 ||
                                    !selectedListId
                                }
                            >
                                {saving
                                    ? 'Adding Tasks...'
                                    : '✓ Approve & Add Selected Tasks'}
                            </button>

                            <p style={{
                                color: '#806B5F',
                                fontSize: '13px',
                                marginTop: '12px'
                            }}>
                                Selected tasks will be saved to your database.
                                Their due dates will be calculated using the
                                AI-suggested timelines.
                            </p>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default AITaskGenerator;
