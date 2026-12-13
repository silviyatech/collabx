
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, CSSProperties } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import api from '../api/axios';

import TaskComments, {
    type RealtimeCommentEvent
} from '../components/TaskComments';

import ActivityHistory from '../components/ActivityHistory';

import {
    connectToBoardTasks,
    type TaskWebSocketMessage
} from '../api/websocket';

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

interface WorkspaceMemberData {
    id: number;
    workspace: number;
    user: number;
    role: 'OWNER' | 'ADMIN' | 'MEMBER';
    joined_at: string;
}

interface TaskData {
    id: number;
    title: string;
    description: string;
    board_list: number;
    assigned_to: number | null;
    priority: 'LOW' | 'MEDIUM' | 'HIGH';
    due_date: string | null;
    position: number;
}

type SortOption =
    | 'DEFAULT'
    | 'DUE_ASC'
    | 'DUE_DESC'
    | 'NEWEST'
    | 'OLDEST';

function BoardDetails() {
    const { id, boardId } = useParams();
    const navigate = useNavigate();

    const workspaceId = Number(id);
    const currentBoardId = Number(boardId);

    const [board, setBoard] = useState<BoardData | null>(null);
    const [lists, setLists] = useState<BoardListData[]>([]);
    const [tasks, setTasks] = useState<TaskData[]>([]);
    const [workspaceMembers, setWorkspaceMembers] =
        useState<WorkspaceMemberData[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Keep latest columns available to WebSocket callbacks.
    const listsRef = useRef<BoardListData[]>([]);
    listsRef.current = lists;

    // Real-time comment events.
    const [realtimeCommentEvent, setRealtimeCommentEvent] =
        useState<RealtimeCommentEvent | null>(null);

    const [activityRefreshKey, setActivityRefreshKey] = useState(0);

    // CREATE TASK
    const [showTaskForm, setShowTaskForm] = useState<number | null>(null);
    const [taskTitle, setTaskTitle] = useState('');
    const [taskDescription, setTaskDescription] = useState('');
    const [taskPriority, setTaskPriority] =
        useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
    const [taskDueDate, setTaskDueDate] = useState('');
    const [taskAssignedTo, setTaskAssignedTo] = useState('');
    const [creating, setCreating] = useState(false);

    // CREATE COLUMN
    const [showListForm, setShowListForm] = useState(false);
    const [listName, setListName] = useState('');
    const [creatingList, setCreatingList] = useState(false);

    // EDIT COLUMN
    const [editingListId, setEditingListId] = useState<number | null>(null);
    const [editingListName, setEditingListName] = useState('');
    const [updatingList, setUpdatingList] = useState(false);
    const [deletingListId, setDeletingListId] = useState<number | null>(null);

    // EDIT TASK
    const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
    const [editTaskTitle, setEditTaskTitle] = useState('');
    const [editTaskDescription, setEditTaskDescription] = useState('');
    const [editTaskPriority, setEditTaskPriority] =
        useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
    const [editTaskDueDate, setEditTaskDueDate] = useState('');
    const [editTaskAssignedTo, setEditTaskAssignedTo] = useState('');
    const [updatingTask, setUpdatingTask] = useState(false);

    // DELETE AND MOVE TASK
    const [deletingTaskId, setDeletingTaskId] = useState<number | null>(null);
    const [movingTaskId, setMovingTaskId] = useState<number | null>(null);

    // SEARCH, FILTERS AND SORTING
    const [searchTerm, setSearchTerm] = useState('');
    const [priorityFilter, setPriorityFilter] = useState('ALL');
    const [assignedFilter, setAssignedFilter] = useState('ALL');
    const [columnFilter, setColumnFilter] = useState('ALL');
    const [sortBy, setSortBy] = useState<SortOption>('DEFAULT');

    // ==========================================
    // LOAD BOARD DATA
    // ==========================================

    const fetchBoardData = async () => {
        try {
            setLoading(true);
            setError('');

            const [
                boardResponse,
                listsResponse,
                tasksResponse,
                membersResponse
            ] = await Promise.all([
                api.get(`boards/boards/${currentBoardId}/`),
                api.get('boardlists/lists/'),
                api.get('tasks/tasks/'),
                api.get(`workspaces/members/?workspace=${workspaceId}`)
            ]);

            setBoard(boardResponse.data);

            const allMembers = Array.isArray(membersResponse.data)
                ? membersResponse.data
                : membersResponse.data.results || [];

            setWorkspaceMembers(
                allMembers.filter(
                    (member: WorkspaceMemberData) =>
                        member.workspace === workspaceId
                )
            );

            const allLists = Array.isArray(listsResponse.data)
                ? listsResponse.data
                : listsResponse.data.results || [];

            const boardLists = allLists
                .filter(
                    (list: BoardListData) =>
                        list.board === currentBoardId
                )
                .sort(
                    (a: BoardListData, b: BoardListData) =>
                        a.position - b.position
                );

            setLists(boardLists);

            const allTasks = Array.isArray(tasksResponse.data)
                ? tasksResponse.data
                : tasksResponse.data.results || [];

            const listIds = boardLists.map(
                (list: BoardListData) => list.id
            );

            const boardTasks = allTasks.filter(
                (task: TaskData) => listIds.includes(task.board_list)
            );

            setTasks(boardTasks);
        } catch (err) {
            console.error('Error loading board:', err);
            setError(
                'Unable to load board details. Please check your connection.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (currentBoardId) {
            fetchBoardData();
        }
    }, [currentBoardId]);

    // ==========================================
    // REAL-TIME WEBSOCKET UPDATES
    // ==========================================

    useEffect(() => {
        if (!currentBoardId) return;

        let socket: WebSocket | undefined;

        try {
            socket = connectToBoardTasks(
                currentBoardId,
                (message: TaskWebSocketMessage) => {
                    if (message.board_id !== currentBoardId) {
                        return;
                    }

                    setActivityRefreshKey((previousKey) => previousKey + 1);

                    // COMMENT EVENTS
                    if (
                        message.action === 'COMMENT_CREATED' ||
                        message.action === 'COMMENT_UPDATED' ||
                        message.action === 'COMMENT_DELETED'
                    ) {
                        const commentData = message.task as {
                            id: number;
                            comment: RealtimeCommentEvent['comment'];
                        };

                        if (
                            typeof commentData.id === 'number' &&
                            commentData.comment &&
                            typeof commentData.comment.id === 'number'
                        ) {
                            setRealtimeCommentEvent({
                                action: message.action,
                                task_id: commentData.id,
                                comment: commentData.comment
                            });
                        }

                        return;
                    }

                    // TASK EVENTS
                    const incomingTask =
                        message.task as unknown as TaskData;

                    setTasks((previousTasks) => {
                        if (message.action === 'DELETED') {
                            return previousTasks.filter(
                                (task) => task.id !== incomingTask.id
                            );
                        }

                        if (
                            typeof incomingTask.id !== 'number' ||
                            typeof incomingTask.board_list !== 'number'
                        ) {
                            return previousTasks;
                        }

                        const belongsToCurrentBoard =
                            listsRef.current.some(
                                (list) =>
                                    list.id === incomingTask.board_list
                            );

                        if (!belongsToCurrentBoard) {
                            return previousTasks.filter(
                                (task) => task.id !== incomingTask.id
                            );
                        }

                        const taskExists = previousTasks.some(
                            (task) => task.id === incomingTask.id
                        );

                        if (taskExists) {
                            return previousTasks.map((task) =>
                                task.id === incomingTask.id
                                    ? incomingTask
                                    : task
                            );
                        }

                        return [...previousTasks, incomingTask];
                    });
                },
                (event) => {
                    console.error('Real-time connection error:', event);
                }
            );
        } catch (err) {
            console.error(
                'Unable to establish WebSocket connection:',
                err
            );
        }

        return () => {
            if (
                socket &&
                socket.readyState !== WebSocket.CLOSED
            ) {
                socket.close();
            }
        };
    }, [currentBoardId]);

    // ==========================================
    // CREATE COLUMN
    // ==========================================

    const handleCreateList = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!listName.trim()) {
            setError('Please enter a column name.');
            return;
        }

        try {
            setCreatingList(true);
            setError('');

            const nextPosition =
                lists.length > 0
                    ? Math.max(...lists.map((list) => list.position)) + 1
                    : 1;

            await api.post('boardlists/lists/', {
                name: listName.trim(),
                board: currentBoardId,
                position: nextPosition
            });

            setListName('');
            setShowListForm(false);

            await fetchBoardData();
        } catch (err: any) {
            console.error('Error creating column:', err);
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                'Unable to create column. Please try again.'
            );
        } finally {
            setCreatingList(false);
        }
    };

    // START EDITING COLUMN
    const handleStartEditing = (list: BoardListData) => {
        setEditingListId(list.id);
        setEditingListName(list.name);
        setError('');
    };

    // UPDATE COLUMN
    const handleUpdateList = async (
        e: FormEvent<HTMLFormElement>,
        listId: number
    ) => {
        e.preventDefault();

        if (!editingListName.trim()) {
            setError('Column name cannot be empty.');
            return;
        }

        try {
            setUpdatingList(true);
            setError('');

            await api.patch(`boardlists/lists/${listId}/`, {
                name: editingListName.trim()
            });

            setEditingListId(null);
            setEditingListName('');

            await fetchBoardData();
        } catch (err: any) {
            console.error('Error updating column:', err);
            setError(
                err.response?.data?.detail ||
                'Unable to update column. Please try again.'
            );
        } finally {
            setUpdatingList(false);
        }
    };

    // DELETE COLUMN
    const handleDeleteList = async (list: BoardListData) => {
        const listTasks = tasks.filter(
            (task) => task.board_list === list.id
        );

        if (listTasks.length > 0) {
            setError(
                `Cannot delete "${list.name}" because it contains ${listTasks.length} task(s). Move or remove those tasks first.`
            );
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete the "${list.name}" column?`
        );

        if (!confirmed) return;

        try {
            setDeletingListId(list.id);
            setError('');

            await api.delete(`boardlists/lists/${list.id}/`);

            await fetchBoardData();
        } catch (err: any) {
            console.error('Error deleting column:', err);
            setError(
                err.response?.data?.error ||
                err.response?.data?.detail ||
                'Unable to delete column. Please try again.'
            );
        } finally {
            setDeletingListId(null);
        }
    };

    // ==========================================
    // CREATE TASK
    // ==========================================

    const handleCreateTask = async (
        e: FormEvent<HTMLFormElement>,
        listId: number
    ) => {
        e.preventDefault();

        if (!taskTitle.trim()) {
            setError('Please enter a task title.');
            return;
        }

        try {
            setCreating(true);
            setError('');

            await api.post('tasks/tasks/', {
                title: taskTitle.trim(),
                description: taskDescription.trim(),
                board_list: listId,
                priority: taskPriority,
                due_date: taskDueDate || null,
                assigned_to: taskAssignedTo
                    ? Number(taskAssignedTo)
                    : null
            });

            setTaskTitle('');
            setTaskDescription('');
            setTaskPriority('MEDIUM');
            setTaskDueDate('');
            setTaskAssignedTo('');
            setShowTaskForm(null);

            await fetchBoardData();
        } catch (err: any) {
            console.error('Error creating task:', err);
            setError(
                err.response?.data?.detail ||
                'Unable to create task. Please try again.'
            );
        } finally {
            setCreating(false);
        }
    };

    // ==========================================
    // EDIT TASK
    // ==========================================

    const handleStartTaskEditing = (task: TaskData) => {
        setEditingTaskId(task.id);
        setEditTaskTitle(task.title);
        setEditTaskDescription(task.description || '');
        setEditTaskPriority(task.priority);
        setEditTaskDueDate(task.due_date || '');
        setEditTaskAssignedTo(
            task.assigned_to !== null
                ? String(task.assigned_to)
                : ''
        );
        setError('');
    };

    const handleUpdateTask = async (
        e: FormEvent<HTMLFormElement>,
        taskId: number
    ) => {
        e.preventDefault();

        if (!editTaskTitle.trim()) {
            setError('Task title cannot be empty.');
            return;
        }

        try {
            setUpdatingTask(true);
            setError('');

            await api.patch(`tasks/tasks/${taskId}/`, {
                title: editTaskTitle.trim(),
                description: editTaskDescription.trim(),
                priority: editTaskPriority,
                due_date: editTaskDueDate || null,
                assigned_to: editTaskAssignedTo
                    ? Number(editTaskAssignedTo)
                    : null
            });

            setEditingTaskId(null);
            setEditTaskTitle('');
            setEditTaskDescription('');
            setEditTaskPriority('MEDIUM');
            setEditTaskDueDate('');
            setEditTaskAssignedTo('');

            await fetchBoardData();
        } catch (err: any) {
            console.error('Error updating task:', err);
            setError(
                err.response?.data?.detail ||
                'Unable to update task. Please try again.'
            );
        } finally {
            setUpdatingTask(false);
        }
    };

    // DELETE TASK
    const handleDeleteTask = async (task: TaskData) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${task.title}"?`
        );

        if (!confirmed) return;

        try {
            setDeletingTaskId(task.id);
            setError('');

            await api.delete(`tasks/tasks/${task.id}/`);

            await fetchBoardData();
        } catch (err: any) {
            console.error('Error deleting task:', err);
            setError(
                err.response?.data?.detail ||
                'Unable to delete task. Please try again.'
            );
        } finally {
            setDeletingTaskId(null);
        }
    };

    // MOVE TASK TO ANOTHER COLUMN
    const handleMoveTask = async (
        task: TaskData,
        destinationListId: number
    ) => {
        if (task.board_list === destinationListId) return;

        try {
            setMovingTaskId(task.id);
            setError('');

            await api.patch(`tasks/tasks/${task.id}/`, {
                board_list: destinationListId
            });

            await fetchBoardData();
        } catch (err: any) {
            console.error('Error moving task:', err);
            setError(
                err.response?.data?.detail ||
                'Unable to move task. Please try again.'
            );
        } finally {
            setMovingTaskId(null);
        }
    };

    // ==========================================
    // SEARCH, FILTERS AND SORTING
    // ==========================================

    const filteredTasks = tasks
        .filter((task) => {
            const normalizedSearch = searchTerm.trim().toLowerCase();

            const matchesSearch =
                task.title.toLowerCase().includes(normalizedSearch) ||
                (task.description || '')
                    .toLowerCase()
                    .includes(normalizedSearch);

            const matchesPriority =
                priorityFilter === 'ALL' ||
                task.priority === priorityFilter;

            const matchesAssigned =
                assignedFilter === 'ALL' ||
                (assignedFilter === 'UNASSIGNED'
                    ? task.assigned_to === null
                    : task.assigned_to === Number(assignedFilter));

            const matchesColumn =
                columnFilter === 'ALL' ||
                task.board_list === Number(columnFilter);

            return (
                matchesSearch &&
                matchesPriority &&
                matchesAssigned &&
                matchesColumn
            );
        })
        .sort((a, b) => {
            if (sortBy === 'DUE_ASC') {
                if (!a.due_date) return 1;
                if (!b.due_date) return -1;
                return a.due_date.localeCompare(b.due_date);
            }

            if (sortBy === 'DUE_DESC') {
                if (!a.due_date) return 1;
                if (!b.due_date) return -1;
                return b.due_date.localeCompare(a.due_date);
            }

            if (sortBy === 'NEWEST') {
                return b.id - a.id;
            }

            if (sortBy === 'OLDEST') {
                return a.id - b.id;
            }

            return a.position - b.position;
        });

    const resetFilters = () => {
        setSearchTerm('');
        setPriorityFilter('ALL');
        setAssignedFilter('ALL');
        setColumnFilter('ALL');
        setSortBy('DEFAULT');
    };

    // PRIORITY STYLE
    const getPriorityStyle = (priority: string) => {
        if (priority === 'HIGH') return styles.highPriority;
        if (priority === 'MEDIUM') return styles.mediumPriority;
        return styles.lowPriority;
    };

    // ==========================================
    // LOADING AND ERROR STATES
    // ==========================================

    if (loading) {
        return (
            <div style={styles.message}>
                Loading your Kanban board...
            </div>
        );
    }

    if (!board) {
        return (
            <div style={styles.message}>
                {error || 'Board not found.'}
            </div>
        );
    }

    // ==========================================
    // UI
    // ==========================================

    return (
        <div style={styles.page}>
            {/* HEADER */}
            <div style={styles.header}>
                <div>
                    <h1 style={styles.heading}>{board.name}</h1>

                    <p style={styles.subtitle}>
                        {board.description ||
                            "Manage your team's tasks here."}
                    </p>
                </div>

                <button
                    style={styles.backButton}
                    onClick={() =>
                        navigate(`/workspaces/${workspaceId}/boards`)
                    }
                >
                    ← Back to Boards
                </button>
            </div>

            {error && <p style={styles.error}>{error}</p>}

            {/* BOARD INFORMATION AND FILTERS */}
            <div style={styles.boardInfo}>
                <h2 style={styles.sectionTitle}>Kanban Workspace</h2>

                <p style={styles.subtitle}>
                    Track tasks as your team progresses through each stage.
                </p>

                {/* SEARCH AND FILTER PANEL */}
                <div style={styles.filterPanel}>
                    <h3 style={styles.filterTitle}>
                        Search & Filter Tasks
                    </h3>

                    <div style={styles.filterGrid}>
                        <input
                            style={styles.filterInput}
                            type="text"
                            placeholder="Search task title or description..."
                            value={searchTerm}
                            onChange={(e) =>
                                setSearchTerm(e.target.value)
                            }
                        />

                        <select
                            style={styles.filterInput}
                            value={priorityFilter}
                            onChange={(e) =>
                                setPriorityFilter(e.target.value)
                            }
                        >
                            <option value="ALL">All Priorities</option>
                            <option value="HIGH">High Priority</option>
                            <option value="MEDIUM">Medium Priority</option>
                            <option value="LOW">Low Priority</option>
                        </select>

                        <select
                            style={styles.filterInput}
                            value={assignedFilter}
                            onChange={(e) =>
                                setAssignedFilter(e.target.value)
                            }
                        >
                            <option value="ALL">All Members</option>
                            <option value="UNASSIGNED">Unassigned</option>

                            {workspaceMembers.map((member) => (
                                <option
                                    key={member.id}
                                    value={member.user}
                                >
                                    Team member #{member.user}
                                </option>
                            ))}
                        </select>

                        <select
                            style={styles.filterInput}
                            value={columnFilter}
                            onChange={(e) =>
                                setColumnFilter(e.target.value)
                            }
                        >
                            <option value="ALL">All Columns</option>

                            {lists.map((list) => (
                                <option
                                    key={list.id}
                                    value={list.id}
                                >
                                    {list.name}
                                </option>
                            ))}
                        </select>

                        <select
                            style={styles.filterInput}
                            value={sortBy}
                            onChange={(e) =>
                                setSortBy(e.target.value as SortOption)
                            }
                        >
                            <option value="DEFAULT">Default Order</option>
                            <option value="DUE_ASC">
                                Due Date: Earliest First
                            </option>
                            <option value="DUE_DESC">
                                Due Date: Latest First
                            </option>
                            <option value="NEWEST">Newest First</option>
                            <option value="OLDEST">Oldest First</option>
                        </select>

                        <button
                            style={styles.resetFilterButton}
                            onClick={resetFilters}
                        >
                            Reset Filters
                        </button>
                    </div>

                    <p style={styles.filterResult}>
                        Showing {filteredTasks.length} of {tasks.length} tasks
                    </p>
                </div>
            </div>

            {/* KANBAN BOARD */}
            <div style={styles.kanbanContainer}>
                {lists.length === 0 && (
                    <div style={styles.emptyState}>
                        <h3>No lists available</h3>
                        <p>
                            Create your first Kanban column to organize tasks.
                        </p>
                    </div>
                )}

                {lists.map((list) => {
                    const listTasks = filteredTasks.filter(
    (task) => task.board_list === list.id
);

                    return (
                        <div key={list.id} style={styles.column}>
                            {/* COLUMN HEADER */}
                            <div style={styles.columnHeader}>
                                <h3 style={styles.columnTitle}>
                                    {list.name}
                                </h3>

                                <span style={styles.taskCount}>
                                    {listTasks.length}
                                </span>
                            </div>

                            {/* EDIT COLUMN */}
                            {editingListId === list.id ? (
                                <form
                                    style={styles.listForm}
                                    onSubmit={(e) =>
                                        handleUpdateList(e, list.id)
                                    }
                                >
                                    <label style={styles.label}>
                                        New column name
                                    </label>

                                    <input
                                        style={styles.input}
                                        value={editingListName}
                                        onChange={(e) =>
                                            setEditingListName(
                                                e.target.value
                                            )
                                        }
                                        required
                                        autoFocus
                                    />

                                    <button
                                        type="submit"
                                        style={styles.createButton}
                                        disabled={updatingList}
                                    >
                                        {updatingList
                                            ? 'Saving...'
                                            : 'Save Changes'}
                                    </button>

                                    <button
                                        type="button"
                                        style={styles.cancelButton}
                                        onClick={() => {
                                            setEditingListId(null);
                                            setEditingListName('');
                                        }}
                                    >
                                        Cancel
                                    </button>
                                </form>
                            ) : (
                                <div style={styles.columnActions}>
                                    <button
                                        style={styles.editButton}
                                        onClick={() =>
                                            handleStartEditing(list)
                                        }
                                    >
                                        Edit Name
                                    </button>

                                    <button
                                        style={styles.deleteButton}
                                        onClick={() =>
                                            handleDeleteList(list)
                                        }
                                        disabled={
                                            deletingListId === list.id
                                        }
                                    >
                                        {deletingListId === list.id
                                            ? 'Deleting...'
                                            : 'Delete Column'}
                                    </button>
                                </div>
                            )}

                            {/* ADD TASK BUTTON */}
                            <button
                                style={styles.addTaskButton}
                                onClick={() => {
                                    setShowTaskForm(
                                        showTaskForm === list.id
                                            ? null
                                            : list.id
                                    );
                                    setError('');
                                }}
                            >
                                + Add Task
                            </button>

                            {/* CREATE TASK FORM */}
                            {showTaskForm === list.id && (
                                <form
                                    style={styles.taskForm}
                                    onSubmit={(e) =>
                                        handleCreateTask(e, list.id)
                                    }
                                >
                                    <input
                                        style={styles.input}
                                        placeholder="Task title"
                                        value={taskTitle}
                                        onChange={(e) =>
                                            setTaskTitle(e.target.value)
                                        }
                                        required
                                    />

                                    <textarea
                                        style={styles.textarea}
                                        placeholder="Task description"
                                        value={taskDescription}
                                        onChange={(e) =>
                                            setTaskDescription(e.target.value)
                                        }
                                    />

                                    <label style={styles.label}>
                                        Assign to team member
                                    </label>

                                    <select
                                        style={styles.input}
                                        value={taskAssignedTo}
                                        onChange={(e) =>
                                            setTaskAssignedTo(e.target.value)
                                        }
                                    >
                                        <option value="">Unassigned</option>

                                        {workspaceMembers.map((member) => (
                                            <option
                                                key={member.id}
                                                value={member.user}
                                            >
                                                Team member #{member.user} (
                                                {member.role})
                                            </option>
                                        ))}
                                    </select>

                                    <label style={styles.label}>
                                        Priority
                                    </label>

                                    <select
                                        style={styles.input}
                                        value={taskPriority}
                                        onChange={(e) =>
                                            setTaskPriority(
                                                e.target.value as
                                                    | 'LOW'
                                                    | 'MEDIUM'
                                                    | 'HIGH'
                                            )
                                        }
                                    >
                                        <option value="LOW">Low</option>
                                        <option value="MEDIUM">Medium</option>
                                        <option value="HIGH">High</option>
                                    </select>

                                    <label style={styles.label}>
                                        Due date
                                    </label>

                                    <input
                                        style={styles.input}
                                        type="date"
                                        value={taskDueDate}
                                        onChange={(e) =>
                                            setTaskDueDate(e.target.value)
                                        }
                                    />

                                    <button
                                        type="submit"
                                        style={styles.createButton}
                                        disabled={creating}
                                    >
                                        {creating ? 'Adding...' : 'Save Task'}
                                    </button>
                                </form>
                            )}

                            {/* TASK CARDS */}
                            {listTasks.length === 0 ? (
                                <p style={styles.emptyText}>
                                    {tasks.some(
                                        (task) => task.board_list === list.id
                                    )
                                        ? 'No tasks match these filters.'
                                        : 'No tasks yet.'}
                                </p>
                            ) : (
                                listTasks.map((task) => (
                                    <div
                                        key={task.id}
                                        style={styles.taskCard}
                                    >
                                        {editingTaskId === task.id ? (
                                            <form
                                                style={styles.editTaskForm}
                                                onSubmit={(e) =>
                                                    handleUpdateTask(e, task.id)
                                                }
                                            >
                                                <h4 style={styles.taskTitle}>
                                                    Edit Task
                                                </h4>

                                                <label style={styles.label}>
                                                    Task title
                                                </label>

                                                <input
                                                    style={styles.input}
                                                    value={editTaskTitle}
                                                    onChange={(e) =>
                                                        setEditTaskTitle(
                                                            e.target.value
                                                        )
                                                    }
                                                    required
                                                />

                                                <label style={styles.label}>
                                                    Description
                                                </label>

                                                <textarea
                                                    style={styles.textarea}
                                                    value={editTaskDescription}
                                                    onChange={(e) =>
                                                        setEditTaskDescription(
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                                <label style={styles.label}>
                                                    Assign to team member
                                                </label>

                                                <select
                                                    style={styles.input}
                                                    value={editTaskAssignedTo}
                                                    onChange={(e) =>
                                                        setEditTaskAssignedTo(
                                                            e.target.value
                                                        )
                                                    }
                                                >
                                                    <option value="">
                                                        Unassigned
                                                    </option>

                                                    {workspaceMembers.map(
                                                        (member) => (
                                                            <option
                                                                key={member.id}
                                                                value={member.user}
                                                            >
                                                                Team member #
                                                                {member.user} (
                                                                {member.role})
                                                            </option>
                                                        )
                                                    )}
                                                </select>

                                                <label style={styles.label}>
                                                    Priority
                                                </label>

                                                <select
                                                    style={styles.input}
                                                    value={editTaskPriority}
                                                    onChange={(e) =>
                                                        setEditTaskPriority(
                                                            e.target.value as
                                                                | 'LOW'
                                                                | 'MEDIUM'
                                                                | 'HIGH'
                                                        )
                                                    }
                                                >
                                                    <option value="LOW">
                                                        Low
                                                    </option>
                                                    <option value="MEDIUM">
                                                        Medium
                                                    </option>
                                                    <option value="HIGH">
                                                        High
                                                    </option>
                                                </select>

                                                <label style={styles.label}>
                                                    Due date
                                                </label>

                                                <input
                                                    style={styles.input}
                                                    type="date"
                                                    value={editTaskDueDate}
                                                    onChange={(e) =>
                                                        setEditTaskDueDate(
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                                <button
                                                    type="submit"
                                                    style={styles.createButton}
                                                    disabled={updatingTask}
                                                >
                                                    {updatingTask
                                                        ? 'Updating...'
                                                        : 'Save Changes'}
                                                </button>

                                                <button
                                                    type="button"
                                                    style={styles.cancelButton}
                                                    onClick={() =>
                                                        setEditingTaskId(null)
                                                    }
                                                >
                                                    Cancel
                                                </button>
                                            </form>
                                        ) : (
                                            <>
                                                <h4 style={styles.taskTitle}>
                                                    {task.title}
                                                </h4>

                                                <p style={styles.taskDescription}>
                                                    {task.description ||
                                                        'No description'}
                                                </p>

                                                <span
                                                    style={getPriorityStyle(
                                                        task.priority
                                                    )}
                                                >
                                                    {task.priority}
                                                </span>

                                                {task.due_date && (
                                                    <p style={styles.dueDate}>
                                                        Due: {task.due_date}
                                                    </p>
                                                )}

                                                <p style={styles.taskId}>
                                                    Task #{task.id}
                                                </p>

                                                <p style={styles.taskId}>
                                                    Assigned to:{' '}
                                                    {task.assigned_to
                                                        ? `Team member #${task.assigned_to}`
                                                        : 'Unassigned'}
                                                </p>

                                                {/* TASK ACTIONS */}
                                                <div style={styles.taskActions}>
                                                    <button
                                                        style={styles.editTaskButton}
                                                        onClick={() =>
                                                            handleStartTaskEditing(
                                                                task
                                                            )
                                                        }
                                                    >
                                                        Edit Task
                                                    </button>

                                                    <button
                                                        style={styles.deleteTaskButton}
                                                        onClick={() =>
                                                            handleDeleteTask(
                                                                task
                                                            )
                                                        }
                                                        disabled={
                                                            deletingTaskId ===
                                                            task.id
                                                        }
                                                    >
                                                        {deletingTaskId ===
                                                        task.id
                                                            ? 'Deleting...'
                                                            : 'Delete'}
                                                    </button>
                                                </div>

                                                {/* MOVE TASK */}
                                                <label style={styles.label}>
                                                    Move to column
                                                </label>

                                                <select
                                                    style={styles.moveSelect}
                                                    value={task.board_list}
                                                    disabled={
                                                        movingTaskId === task.id
                                                    }
                                                    onChange={(e) =>
                                                        handleMoveTask(
                                                            task,
                                                            Number(
                                                                e.target.value
                                                            )
                                                        )
                                                    }
                                                >
                                                    {lists.map(
                                                        (destination) => (
                                                            <option
                                                                key={destination.id}
                                                                value={destination.id}
                                                            >
                                                                {destination.name}
                                                            </option>
                                                        )
                                                    )}
                                                </select>

                                                {movingTaskId === task.id && (
                                                    <p style={styles.movingText}>
                                                        Moving task...
                                                    </p>
                                                )}

                                                {/* TASK COMMENTS */}
                                                <TaskComments
                                                    taskId={task.id}
                                                    realtimeEvent={
                                                        realtimeCommentEvent
                                                    }
                                                />
                                            </>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    );
                })}

                {/* ADD NEW COLUMN */}
                <div style={styles.addColumnContainer}>
                    {!showListForm ? (
                        <button
                            style={styles.addColumnButton}
                            onClick={() => {
                                setShowListForm(true);
                                setError('');
                            }}
                        >
                            + Add New Column
                        </button>
                    ) : (
                        <form
                            style={styles.listForm}
                            onSubmit={handleCreateList}
                        >
                            <h3 style={styles.columnTitle}>
                                Create New Column
                            </h3>

                            <input
                                style={styles.input}
                                placeholder="Enter column name"
                                value={listName}
                                onChange={(e) =>
                                    setListName(e.target.value)
                                }
                                required
                                autoFocus
                            />

                            <button
                                type="submit"
                                style={styles.createButton}
                                disabled={creatingList}
                            >
                                {creatingList
                                    ? 'Creating...'
                                    : 'Save Column'}
                            </button>

                            <button
                                type="button"
                                style={styles.cancelButton}
                                onClick={() => {
                                    setShowListForm(false);
                                    setListName('');
                                }}
                            >
                                Cancel
                            </button>
                        </form>
                    )}
                </div>
            </div>

            {/* TASK ACTIVITY HISTORY */}
            <ActivityHistory
                workspaceId={workspaceId}
                refreshKey={activityRefreshKey}
            />
        </div>
    );
}

// ==========================================
// WARM TERRACOTTA STYLES
// ==========================================

const styles: { [key: string]: CSSProperties } = {
    page: {
        minHeight: '100vh',
        backgroundColor: '#F1E5D7',
        padding: '35px',
        fontFamily: 'Arial, sans-serif',
        color: '#49352D'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px',
        marginBottom: '35px'
    },
    heading: {
        color: '#593528',
        fontSize: '30px',
        margin: 0
    },
    subtitle: {
        color: '#806B5F',
        marginTop: '8px'
    },
    backButton: {
        padding: '11px 18px',
        backgroundColor: '#593528',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer'
    },
    boardInfo: {
        marginBottom: '25px'
    },
    sectionTitle: {
        color: '#593528',
        marginBottom: '5px'
    },
    filterPanel: {
        backgroundColor: '#FFFCF8',
        padding: '20px',
        borderRadius: '12px',
        border: '1px solid #D9C5B5',
        marginTop: '20px',
        marginBottom: '20px'
    },
    filterTitle: {
        color: '#593528',
        marginTop: 0,
        marginBottom: '15px',
        fontSize: '17px'
    },
    filterGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '12px'
    },
    filterInput: {
        width: '100%',
        padding: '11px',
        border: '1px solid #D9C5B5',
        borderRadius: '7px',
        backgroundColor: '#FFFCF8',
        color: '#49352D',
        boxSizing: 'border-box'
    },
    resetFilterButton: {
        padding: '11px',
        backgroundColor: '#593528',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '7px',
        cursor: 'pointer'
    },
    filterResult: {
        color: '#806B5F',
        fontSize: '13px',
        marginBottom: 0,
        marginTop: '14px'
    },
    kanbanContainer: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: '20px',
        overflowX: 'auto',
        paddingBottom: '25px'
    },
    column: {
        backgroundColor: '#E8D8C8',
        minWidth: '290px',
        width: '290px',
        padding: '18px',
        borderRadius: '12px',
        minHeight: '350px'
    },
    columnHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '15px'
    },
    columnTitle: {
        color: '#593528',
        margin: 0,
        fontSize: '18px'
    },
    taskCount: {
        backgroundColor: '#D9C5B5',
        padding: '5px 10px',
        borderRadius: '20px',
        fontSize: '12px'
    },
    columnActions: {
        display: 'flex',
        gap: '7px',
        marginBottom: '12px'
    },
    editButton: {
        flex: 1,
        padding: '8px 5px',
        backgroundColor: '#593528',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
        fontSize: '11px'
    },
    deleteButton: {
        flex: 1,
        padding: '8px 5px',
        backgroundColor: '#B94A42',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
        fontSize: '11px'
    },
    addTaskButton: {
        width: '100%',
        padding: '11px',
        backgroundColor: '#A65A3A',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '7px',
        cursor: 'pointer',
        marginBottom: '15px'
    },
    taskCard: {
        backgroundColor: '#FFFCF8',
        padding: '16px',
        borderRadius: '9px',
        marginBottom: '12px',
        border: '1px solid #D9C5B5',
        boxShadow: '0 2px 6px rgba(89,53,40,0.06)'
    },
    taskTitle: {
        color: '#593528',
        margin: '0 0 10px',
        fontSize: '15px'
    },
    taskDescription: {
        color: '#806B5F',
        fontSize: '13px',
        lineHeight: '1.5'
    },
    highPriority: {
        backgroundColor: '#F6D4CC',
        color: '#A33124',
        padding: '5px 9px',
        borderRadius: '5px',
        fontSize: '11px',
        fontWeight: 'bold'
    },
    mediumPriority: {
        backgroundColor: '#F4E2B9',
        color: '#805B19',
        padding: '5px 9px',
        borderRadius: '5px',
        fontSize: '11px',
        fontWeight: 'bold'
    },
    lowPriority: {
        backgroundColor: '#DCE8D5',
        color: '#42633A',
        padding: '5px 9px',
        borderRadius: '5px',
        fontSize: '11px',
        fontWeight: 'bold'
    },
    dueDate: {
        fontSize: '12px',
        color: '#806B5F',
        marginTop: '12px'
    },
    taskId: {
        fontSize: '11px',
        color: '#A18B7D',
        marginBottom: '12px'
    },
    taskActions: {
        display: 'flex',
        gap: '8px',
        marginTop: '12px',
        marginBottom: '15px'
    },
    editTaskButton: {
        flex: 1,
        padding: '9px',
        backgroundColor: '#593528',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
        fontSize: '12px'
    },
    deleteTaskButton: {
        flex: 1,
        padding: '9px',
        backgroundColor: '#B94A42',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
        fontSize: '12px'
    },
    moveSelect: {
        width: '100%',
        padding: '9px',
        marginTop: '5px',
        backgroundColor: '#F1E5D7',
        border: '1px solid #D9C5B5',
        borderRadius: '6px',
        color: '#593528'
    },
    movingText: {
        fontSize: '12px',
        color: '#A65A3A'
    },
    editTaskForm: {
        backgroundColor: '#F1E5D7',
        padding: '12px',
        borderRadius: '8px'
    },
    taskForm: {
        backgroundColor: '#FFFCF8',
        padding: '13px',
        borderRadius: '9px',
        marginBottom: '15px'
    },
    input: {
        width: '100%',
        padding: '10px',
        marginBottom: '12px',
        border: '1px solid #D9C5B5',
        borderRadius: '6px',
        boxSizing: 'border-box'
    },
    textarea: {
        width: '100%',
        minHeight: '65px',
        padding: '10px',
        marginBottom: '12px',
        border: '1px solid #D9C5B5',
        borderRadius: '6px',
        boxSizing: 'border-box',
        fontFamily: 'Arial, sans-serif'
    },
    label: {
        display: 'block',
        color: '#806B5F',
        fontSize: '12px',
        marginBottom: '5px'
    },
    createButton: {
        width: '100%',
        padding: '10px',
        backgroundColor: '#A65A3A',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer'
    },
    cancelButton: {
        width: '100%',
        padding: '10px',
        marginTop: '8px',
        backgroundColor: '#D9C5B5',
        color: '#593528',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer'
    },
    addColumnContainer: {
        minWidth: '250px',
        width: '250px'
    },
    addColumnButton: {
        width: '100%',
        padding: '15px',
        backgroundColor: '#D9C5B5',
        color: '#593528',
        border: '2px dashed #A65A3A',
        borderRadius: '10px',
        cursor: 'pointer',
        fontWeight: 'bold',
        fontSize: '14px'
    },
    listForm: {
        backgroundColor: '#E8D8C8',
        padding: '18px',
        borderRadius: '12px',
        border: '1px solid #D9C5B5'
    },
    emptyText: {
        textAlign: 'center',
        color: '#806B5F',
        fontSize: '13px',
        padding: '20px 0'
    },
    emptyState: {
        backgroundColor: '#FFFCF8',
        padding: '30px',
        borderRadius: '12px',
        textAlign: 'center',
        minWidth: '250px'
    },
    message: {
        padding: '50px',
        textAlign: 'center',
        color: '#806B5F'
    },
    error: {
        color: '#B42318',
        backgroundColor: '#FDE8E5',
        padding: '12px',
        borderRadius: '8px'
    }
};

export default BoardDetails;
