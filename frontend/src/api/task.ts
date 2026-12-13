
import api from './axios';

export interface TaskCommentData {
    id: number;
    task: number;
    user: number;
    content: string;
    created_at: string;
    updated_at: string;
}

export interface CreateTaskCommentData {
    task: number;
    content: string;
}

export interface TaskActivityData {
    id: number;
    task: number | null;
    workspace: number | null;
    task_title: string;
    user: number;
    action: string;
    details: string;
    created_at: string;
}

// Get comments for a task
export const getTaskComments = async (taskId: number) => {
    const response = await api.get(
        `tasks/comments/?task=${taskId}`
    );
    return response.data;
};

// Add a comment
export const addTaskComment = async (
    data: CreateTaskCommentData
) => {
    const response = await api.post(
        'tasks/comments/',
        data
    );
    return response.data;
};

// Update a comment
export const updateTaskComment = async (
    commentId: number,
    content: string
) => {
    const response = await api.patch(
        `tasks/comments/${commentId}/`,
        { content }
    );
    return response.data;
};

// Delete a comment
export const deleteTaskComment = async (
    commentId: number
) => {
    const response = await api.delete(
        `tasks/comments/${commentId}/`
    );
    return response.data;
};

// Get task activities
export const getTaskActivities = async () => {
    const response = await api.get(
        'tasks/activities/'
    );
    return response.data;
};
