
import api from './axios';

export interface AIGeneratedTask {
    title: string;
    description: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH';
    suggested_days: number;
}

interface AITaskResponse {
    message: string;
    tasks: AIGeneratedTask[];
}

export const generateAITasks = async (
    projectDescription: string
): Promise<AIGeneratedTask[]> => {
    const response = await api.post<AITaskResponse>(
        'tasks/generate/',
        {
            project_description: projectDescription
        }
    );

    return response.data.tasks;
};
