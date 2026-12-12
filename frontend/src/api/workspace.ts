
import api from './axios';

export interface WorkspaceData {
    id: number;
    name: string;
    description: string;
    owner: number;
    created_at: string;
    updated_at: string;
}

export interface CreateWorkspaceData {
    name: string;
    description: string;
}

export interface WorkspaceMemberData {
    id: number;
    workspace: number;
    user: number;
    user_first_name: string;
    user_last_name: string;
    user_email: string;
    role: string;
    joined_at: string;
}

export interface AddWorkspaceMemberData {
    workspace: number;
    user: number;
}

export interface UpdateWorkspaceData {
    name: string;
    description: string;
}

// Get all workspaces
export const getWorkspaces = async () => {
    const response = await api.get('workspaces/workspaces/');
    return response.data;
};

// Create a workspace
export const createWorkspace = async (data: CreateWorkspaceData) => {
    const response = await api.post('workspaces/workspaces/', data);
    return response.data;
};

// Get workspace details
export const getWorkspaceById = async (id: number) => {
    const response = await api.get(`workspaces/workspaces/${id}/`);
    return response.data;
};

// Update workspace details
export const updateWorkspace = async (
    id: number,
    data: UpdateWorkspaceData
) => {
    const response = await api.patch(
        `workspaces/workspaces/${id}/`,
        data
    );

    return response.data;
};

// Get workspace team members
export const getWorkspaceMembers = async (workspaceId: number) => {
    const response = await api.get(
        `workspaces/members/?workspace=${workspaceId}`
    );

    return response.data;
};

// Add a team member
export const addWorkspaceMember = async (
    data: AddWorkspaceMemberData
) => {
    const response = await api.post('workspaces/members/', data);
    return response.data;
};

// Remove a team member
export const removeWorkspaceMember = async (memberId: number) => {
    const response = await api.delete(
        `workspaces/members/${memberId}/`
    );

    return response.data;
};
