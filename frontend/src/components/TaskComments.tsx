
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import {
    getTaskComments,
    addTaskComment,
    updateTaskComment,
    deleteTaskComment
} from '../api/task';

import type { TaskCommentData } from '../api/task';

// Exported so BoardDetails.tsx can import this type.
export interface RealtimeCommentEvent {
    action: 'COMMENT_CREATED' | 'COMMENT_UPDATED' | 'COMMENT_DELETED';
    task_id: number;
    comment: TaskCommentData;
}

interface TaskCommentsProps {
    taskId: number;
    realtimeEvent?: RealtimeCommentEvent | null;
}

function TaskComments({
    taskId,
    realtimeEvent
}: TaskCommentsProps) {

    const [comments, setComments] = useState<TaskCommentData[]>([]);
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const [editingCommentId, setEditingCommentId] =
        useState<number | null>(null);

    const [editContent, setEditContent] = useState('');

    // FETCH COMMENTS
    const fetchComments = async () => {
        try {
            setError('');

            const data = await getTaskComments(taskId);

            const commentList = Array.isArray(data)
                ? data
                : data.results || [];

            setComments(
                commentList.filter(
                    (comment: TaskCommentData) =>
                        comment.task === taskId
                )
            );

        } catch (err) {
            console.error('Error fetching comments:', err);
            setError('Unable to load comments.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setLoading(true);
        fetchComments();
    }, [taskId]);

    // REAL-TIME COMMENT EVENTS
    useEffect(() => {

        if (!realtimeEvent) return;

        if (realtimeEvent.task_id !== taskId) return;

        const incomingComment = realtimeEvent.comment;

        if (!incomingComment ||
            typeof incomingComment.id !== 'number') {
            return;
        }

        if (realtimeEvent.action === 'COMMENT_DELETED') {

            setComments((previousComments) =>
                previousComments.filter(
                    (comment) => comment.id !== incomingComment.id
                )
            );

            return;
        }

        if (
            realtimeEvent.action === 'COMMENT_CREATED' ||
            realtimeEvent.action === 'COMMENT_UPDATED'
        ) {

            setComments((previousComments) => {

                const commentExists = previousComments.some(
                    (comment) => comment.id === incomingComment.id
                );

                if (commentExists) {
                    return previousComments.map((comment) =>
                        comment.id === incomingComment.id
                            ? incomingComment
                            : comment
                    );
                }

                return [...previousComments, incomingComment];
            });
        }

    }, [realtimeEvent, taskId]);

    // ADD COMMENT
    const handleAddComment = async (
        e: FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        if (!content.trim()) {
            setError('Please enter a comment.');
            return;
        }

        try {
            setSubmitting(true);
            setError('');

            await addTaskComment({
                task: taskId,
                content: content.trim()
            });

            setContent('');
            await fetchComments();

        } catch (err: any) {

            console.error('Error adding comment:', err);

            setError(
                err.response?.data?.detail ||
                'Unable to add comment. Please try again.'
            );

        } finally {
            setSubmitting(false);
        }
    };

    // EDIT COMMENT
    const handleEditComment = async (commentId: number) => {

        if (!editContent.trim()) {
            setError('Comment cannot be empty.');
            return;
        }

        try {
            setError('');

            await updateTaskComment(
                commentId,
                editContent.trim()
            );

            setEditingCommentId(null);
            setEditContent('');

            await fetchComments();

        } catch (err: any) {

            console.error('Error updating comment:', err);

            setError(
                err.response?.data?.detail ||
                'Unable to update comment.'
            );
        }
    };

    // DELETE COMMENT
    const handleDeleteComment = async (commentId: number) => {

        const confirmed = window.confirm(
            'Are you sure you want to delete this comment?'
        );

        if (!confirmed) return;

        try {
            setError('');

            await deleteTaskComment(commentId);
            await fetchComments();

        } catch (err: any) {

            console.error('Error deleting comment:', err);

            setError(
                err.response?.data?.detail ||
                'Unable to delete comment.'
            );
        }
    };

    return (
        <div
            style={{
                backgroundColor: '#FFFCF8',
                border: '1px solid #D9C5B5',
                borderRadius: '10px',
                padding: '18px',
                marginTop: '15px'
            }}
        >
            <h3 style={{ color: '#593528', marginTop: 0 }}>
                Task Comments ({comments.length})
            </h3>

            {error && (
                <p style={{ color: '#B42318' }}>
                    {error}
                </p>
            )}

            <form onSubmit={handleAddComment}>

                <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write a comment..."
                    rows={3}
                    style={{
                        width: '100%',
                        padding: '12px',
                        border: '1px solid #D9C5B5',
                        borderRadius: '7px',
                        boxSizing: 'border-box',
                        resize: 'vertical'
                    }}
                />

                <button
                    type="submit"
                    disabled={submitting}
                    style={{
                        backgroundColor: '#A65A3A',
                        color: 'white',
                        padding: '10px 18px',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        marginTop: '10px'
                    }}
                >
                    {submitting ? 'Posting...' : 'Add Comment'}
                </button>

            </form>

            <div style={{ marginTop: '20px' }}>

                {loading ? (

                    <p>Loading comments...</p>

                ) : comments.length === 0 ? (

                    <p style={{ color: '#806B5F' }}>
                        No comments yet. Start the discussion!
                    </p>

                ) : (

                    comments.map((comment) => (

                        <div
                            key={comment.id}
                            style={{
                                backgroundColor: '#F1E5D7',
                                borderRadius: '8px',
                                padding: '14px',
                                marginBottom: '12px'
                            }}
                        >

                            {editingCommentId === comment.id ? (

                                <>

                                    <textarea
                                        value={editContent}
                                        onChange={(e) =>
                                            setEditContent(e.target.value)
                                        }
                                        rows={3}
                                        style={{
                                            width: '100%',
                                            padding: '10px',
                                            boxSizing: 'border-box',
                                            border: '1px solid #D9C5B5',
                                            borderRadius: '6px'
                                        }}
                                    />

                                    <button
                                        onClick={() =>
                                            handleEditComment(comment.id)
                                        }
                                        style={{
                                            backgroundColor: '#A65A3A',
                                            color: 'white',
                                            padding: '8px 14px',
                                            border: 'none',
                                            borderRadius: '5px',
                                            marginTop: '8px',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        Save
                                    </button>

                                    <button
                                        onClick={() => {
                                            setEditingCommentId(null);
                                            setEditContent('');
                                        }}
                                        style={{
                                            marginLeft: '8px',
                                            padding: '8px 14px',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        Cancel
                                    </button>

                                </>

                            ) : (

                                <>

                                    <p
                                        style={{
                                            color: '#49352D',
                                            whiteSpace: 'pre-wrap'
                                        }}
                                    >
                                        {comment.content}
                                    </p>

                                    <small style={{ color: '#806B5F' }}>
                                        {new Date(
                                            comment.created_at
                                        ).toLocaleString()}
                                    </small>

                                    <div style={{ marginTop: '10px' }}>

                                        <button
                                            onClick={() => {
                                                setEditingCommentId(comment.id);
                                                setEditContent(comment.content);
                                                setError('');
                                            }}
                                            style={{
                                                backgroundColor: '#A65A3A',
                                                color: 'white',
                                                padding: '7px 12px',
                                                border: 'none',
                                                borderRadius: '5px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() =>
                                                handleDeleteComment(comment.id)
                                            }
                                            style={{
                                                backgroundColor: '#593528',
                                                color: 'white',
                                                padding: '7px 12px',
                                                border: 'none',
                                                borderRadius: '5px',
                                                marginLeft: '8px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            Delete
                                        </button>

                                    </div>

                                </>

                            )}

                        </div>

                    ))

                )}

            </div>

        </div>
    );
}

export default TaskComments;
