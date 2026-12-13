
import api from './axios';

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

export const getTaskActivities = async (): Promise<TaskActivityData[]> => {
    const response = await api.get('tasks/activities/');
    return response.data;
};
