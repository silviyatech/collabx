
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

interface AnalyticsData {
    total_tasks: number;
    completed_tasks: number;
    in_progress_tasks: number;
    pending_tasks: number;
    overdue_tasks: number;
    completion_percentage: number;
    priority_breakdown: {
        HIGH: number;
        MEDIUM: number;
        LOW: number;
    };
}

function Analytics() {
    const navigate = useNavigate();

    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                setLoading(true);
                const response = await api.get('tasks/tasks/analytics/');
                setAnalytics(response.data);
                setError('');
            } catch (err) {
                console.error('Analytics fetch error:', err);
                setError('Unable to load analytics. Please try again.');
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();
    }, []);

    const metricCards = analytics
        ? [
              {
                  title: 'Total Tasks',
                  value: analytics.total_tasks,
                  icon: '📋',
              },
              {
                  title: 'Completed',
                  value: analytics.completed_tasks,
                  icon: '✅',
              },
              {
                  title: 'In Progress',
                  value: analytics.in_progress_tasks,
                  icon: '⏳',
              },
              {
                  title: 'Pending',
                  value: analytics.pending_tasks,
                  icon: '📝',
              },
              {
                  title: 'Overdue',
                  value: analytics.overdue_tasks,
                  icon: '⚠️',
              },
          ]
        : [];

    const priorityItems = analytics
        ? [
              {
                  name: 'High',
                  value: analytics.priority_breakdown.HIGH,
              },
              {
                  name: 'Medium',
                  value: analytics.priority_breakdown.MEDIUM,
              },
              {
                  name: 'Low',
                  value: analytics.priority_breakdown.LOW,
              },
          ]
        : [];

    return (
        <div style={styles.page}>
            <header style={styles.header}>
                <div>
                    <h1 style={styles.heading}>Project Analytics</h1>
                    <p style={styles.subtitle}>
                        Track your team's productivity and task progress.
                    </p>
                </div>

                <button
                    style={styles.backButton}
                    onClick={() => navigate('/dashboard')}
                >
                    ← Dashboard
                </button>
            </header>

            {loading && (
                <div style={styles.message}>Loading analytics...</div>
            )}

            {error && (
                <div style={styles.error}>
                    {error}
                    <button
                        style={styles.retryButton}
                        onClick={() => window.location.reload()}
                    >
                        Retry
                    </button>
                </div>
            )}

            {!loading && !error && analytics && (
                <>
                    <section style={styles.metricsGrid}>
                        {metricCards.map((card) => (
                            <div key={card.title} style={styles.metricCard}>
                                <div style={styles.metricTop}>
                                    <span style={styles.metricIcon}>
                                        {card.icon}
                                    </span>
                                </div>

                                <h2 style={styles.metricValue}>
                                    {card.value}
                                </h2>

                                <p style={styles.metricTitle}>
                                    {card.title}
                                </p>
                            </div>
                        ))}
                    </section>

                    <section style={styles.contentGrid}>
                        <div style={styles.panel}>
                            <h2 style={styles.panelTitle}>
                                Task Completion
                            </h2>

                            <div style={styles.progressHeader}>
                                <span>Overall progress</span>
                                <strong>
                                    {analytics.completion_percentage}%
                                </strong>
                            </div>

                            <div style={styles.progressTrack}>
                                <div
                                    style={{
                                        ...styles.progressFill,
                                        width: `${Math.min(
                                            analytics.completion_percentage,
                                            100
                                        )}%`,
                                    }}
                                />
                            </div>

                            <p style={styles.helperText}>
                                {analytics.completed_tasks} out of{' '}
                                {analytics.total_tasks} tasks completed.
                            </p>
                        </div>

                        <div style={styles.panel}>
                            <h2 style={styles.panelTitle}>
                                Priority Breakdown
                            </h2>

                            {priorityItems.map((item) => {
                                const percentage =
                                    analytics.total_tasks > 0
                                        ? (item.value /
                                              analytics.total_tasks) *
                                          100
                                        : 0;

                                return (
                                    <div
                                        key={item.name}
                                        style={styles.priorityItem}
                                    >
                                        <div style={styles.priorityHeader}>
                                            <span>{item.name} Priority</span>
                                            <strong>{item.value}</strong>
                                        </div>

                                        <div style={styles.priorityTrack}>
                                            <div
                                                style={{
                                                    ...styles.priorityFill,
                                                    width: `${percentage}%`,
                                                    background:
                                                        item.name === 'High'
                                                            ? '#A65A3A'
                                                            : item.name ===
                                                                'Medium'
                                                              ? '#D49A55'
                                                              : '#7D9B78',
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    page: {
        minHeight: '100vh',
        background: '#F1E5D7',
        padding: '40px',
        fontFamily: 'Arial, sans-serif',
        color: '#49352D',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        marginBottom: '35px',
    },
    heading: {
        fontSize: '30px',
        fontWeight: 700,
        margin: 0,
        color: '#593528',
    },
    subtitle: {
        color: '#806B5F',
        marginTop: '8px',
    },
    backButton: {
        background: '#593528',
        color: '#FFFCF8',
        border: 'none',
        borderRadius: '8px',
        padding: '12px 20px',
        cursor: 'pointer',
        fontWeight: 600,
    },
    metricsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '18px',
        marginBottom: '25px',
    },
    metricCard: {
        background: '#FFFCF8',
        border: '1px solid #D9C5B5',
        borderRadius: '14px',
        padding: '22px',
        boxShadow: '0 3px 10px rgba(89, 53, 40, 0.05)',
    },
    metricTop: {
        display: 'flex',
        justifyContent: 'space-between',
    },
    metricIcon: {
        fontSize: '25px',
    },
    metricValue: {
        fontSize: '32px',
        margin: '15px 0 5px',
        color: '#593528',
    },
    metricTitle: {
        color: '#806B5F',
        margin: 0,
        fontSize: '14px',
    },
    contentGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '20px',
    },
    panel: {
        background: '#FFFCF8',
        border: '1px solid #D9C5B5',
        borderRadius: '14px',
        padding: '25px',
        boxShadow: '0 3px 10px rgba(89, 53, 40, 0.05)',
    },
    panelTitle: {
        margin: '0 0 25px',
        fontSize: '19px',
        color: '#593528',
    },
    progressHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '12px',
        color: '#806B5F',
    },
    progressTrack: {
        height: '13px',
        background: '#E9DCD0',
        borderRadius: '20px',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        background: '#A65A3A',
        borderRadius: '20px',
        transition: 'width 0.4s ease',
    },
    helperText: {
        color: '#806B5F',
        fontSize: '13px',
        marginTop: '14px',
    },
    priorityItem: {
        marginBottom: '22px',
    },
    priorityHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '9px',
        fontSize: '14px',
    },
    priorityTrack: {
        height: '9px',
        background: '#E9DCD0',
        borderRadius: '20px',
        overflow: 'hidden',
    },
    priorityFill: {
        height: '100%',
        borderRadius: '20px',
        transition: 'width 0.4s ease',
    },
    message: {
        background: '#FFFCF8',
        padding: '25px',
        borderRadius: '10px',
    },
    error: {
        background: '#FCE8E4',
        color: '#9B3025',
        padding: '20px',
        borderRadius: '10px',
    },
    retryButton: {
        marginLeft: '15px',
        padding: '8px 15px',
        cursor: 'pointer',
    },
};

export default Analytics;
