
import { useEffect, useState } from 'react';
import { getTaskActivities } from '../api/activity';
import type { TaskActivityData } from '../api/activity';

interface ActivityHistoryProps {
    workspaceId: number;
    refreshKey?: number;
}

function ActivityHistory({
    workspaceId,
    refreshKey = 0
}: ActivityHistoryProps) {

    const [activities, setActivities] = useState<TaskActivityData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let isActive = true;

        const fetchActivities = async () => {
            try {
                setLoading(true);
                setError('');

                const data = await getTaskActivities();

                if (!isActive) return;

                const filteredActivities = data
                    .filter(
                        (activity) => activity.workspace === workspaceId
                    )
                    .sort(
                        (a, b) =>
                            new Date(b.created_at).getTime() -
                            new Date(a.created_at).getTime()
                    );

                setActivities(filteredActivities);

            } catch (err) {
                console.error('Error fetching activities:', err);

                if (isActive) {
                    setError('Unable to load activity history.');
                }

            } finally {
                if (isActive) {
                    setLoading(false);
                }
            }
        };

        fetchActivities();

        return () => {
            isActive = false;
        };

    }, [workspaceId, refreshKey]);

    const getActionLabel = (action: string) => {
        switch (action.toUpperCase()) {
            case 'CREATED':
                return 'created a task';

            case 'UPDATED':
                return 'updated a task';

            case 'MOVED':
                return 'moved a task';

            case 'DELETED':
                return 'deleted a task';

            case 'COMMENTED':
            case 'COMMENT_CREATED':
                return 'added a comment';

            case 'COMMENT_UPDATED':
                return 'updated a comment';

            case 'COMMENT_DELETED':
                return 'deleted a comment';

            default:
                return action;
        }
    };

    const formatDate = (date: string) => {
        return new Date(date).toLocaleString();
    };

    return (
        <section style={styles.container}>

            <h2 style={styles.heading}>Activity History</h2>

            {loading && <p>Loading activities...</p>}

            {error && <p style={styles.error}>{error}</p>}

            {!loading && !error && activities.length === 0 && (
                <p style={styles.empty}>
                    No activity recorded yet.
                </p>
            )}

            {!loading && activities.map((activity) => (
                <div key={activity.id} style={styles.activityCard}>

                    <div style={styles.activityHeader}>
                        <strong style={styles.action}>
                            {getActionLabel(activity.action)}
                        </strong>

                        <span style={styles.date}>
                            {formatDate(activity.created_at)}
                        </span>
                    </div>

                    <p style={styles.taskTitle}>
                        Task: {activity.task_title || 'Untitled task'}
                    </p>

                    {activity.details && (
                        <p style={styles.details}>
                            {activity.details}
                        </p>
                    )}

                    <p style={styles.taskId}>
                        Task ID: {activity.task ?? 'Deleted'}
                    </p>

                </div>
            ))}

        </section>
    );
}

const styles: { [key: string]: React.CSSProperties } = {

    container: {
        marginTop: '30px',
        padding: '24px',
        backgroundColor: '#FFFCF8',
        border: '1px solid #D9C5B5',
        borderRadius: '12px',
    },

    heading: {
        color: '#593528',
        marginBottom: '20px',
    },

    activityCard: {
        padding: '16px',
        marginBottom: '12px',
        border: '1px solid #D9C5B5',
        borderRadius: '8px',
        backgroundColor: '#F1E5D7',
    },

    activityHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px',
    },

    action: {
        color: '#A65A3A',
    },

    date: {
        color: '#806B5F',
        fontSize: '12px',
    },

    taskTitle: {
        color: '#49352D',
        fontWeight: 'bold',
    },

    details: {
        color: '#806B5F',
    },

    taskId: {
        color: '#806B5F',
        fontSize: '12px',
    },

    empty: {
        color: '#806B5F',
    },

    error: {
        color: '#B42318',
    },
};

export default ActivityHistory;
