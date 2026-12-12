
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import {
    getWorkspaceById,
    getWorkspaceMembers,
    addWorkspaceMember,
    updateWorkspace,
    removeWorkspaceMember
} from '../api/workspace';

import type {
    WorkspaceData,
    WorkspaceMemberData
} from '../api/workspace';

function WorkspaceDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const workspaceId = Number(id);

    const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
    const [members, setMembers] = useState<WorkspaceMemberData[]>([]);

    const [loading, setLoading] = useState(true);
    const [membersLoading, setMembersLoading] = useState(true);

    const [error, setError] = useState('');
    const [membersError, setMembersError] = useState('');

    // Edit workspace states
    const [showEditForm, setShowEditForm] = useState(false);
    const [editName, setEditName] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [updatingWorkspace, setUpdatingWorkspace] = useState(false);
    const [editMessage, setEditMessage] = useState('');

    // Add member states
    const [userId, setUserId] = useState('');
    const [addingMember, setAddingMember] = useState(false);
    const [memberMessage, setMemberMessage] = useState('');

    // Remove member state
    const [removingMemberId, setRemovingMemberId] = useState<number | null>(null);

    // Fetch workspace members
    const fetchMembers = async () => {
        try {
            setMembersError('');

            const data = await getWorkspaceMembers(workspaceId);

            const memberList = Array.isArray(data)
                ? data
                : data.results || [];

            const filteredMembers = memberList.filter(
                (member: WorkspaceMemberData) =>
                    member.workspace === workspaceId
            );

            setMembers(filteredMembers);
        } catch (err) {
            console.error('Error fetching workspace members:', err);
            setMembersError('Unable to load team members.');
        } finally {
            setMembersLoading(false);
        }
    };

    // Fetch workspace details and members
    useEffect(() => {
        const fetchWorkspace = async () => {
            try {
                setLoading(true);
                setError('');

                const data = await getWorkspaceById(workspaceId);

                setWorkspace(data);
                setEditName(data.name);
                setEditDescription(data.description || '');
            } catch (err) {
                console.error('Error fetching workspace:', err);
                setError('Unable to load workspace details.');
            } finally {
                setLoading(false);
            }
        };

        fetchWorkspace();
        fetchMembers();
    }, [workspaceId]);

    // Open edit form
    const handleOpenEdit = () => {
        if (!workspace) return;

        setEditName(workspace.name);
        setEditDescription(workspace.description || '');
        setEditMessage('');
        setShowEditForm(true);
    };

    // Update workspace
    const handleUpdateWorkspace = async () => {
        if (!editName.trim()) {
            setEditMessage('Workspace name cannot be empty.');
            return;
        }

        try {
            setUpdatingWorkspace(true);
            setEditMessage('');

            const updatedWorkspace = await updateWorkspace(workspaceId, {
                name: editName.trim(),
                description: editDescription.trim()
            });

            setWorkspace(updatedWorkspace);
            setShowEditForm(false);
            setEditMessage('Workspace updated successfully!');
        } catch (err: any) {
            console.error('Error updating workspace:', err);

            const responseData = err.response?.data;

            if (responseData?.detail) {
                setEditMessage(responseData.detail);
            } else if (responseData?.name) {
                setEditMessage(responseData.name.join(' '));
            } else {
                setEditMessage(
                    'Unable to update workspace. Check your permissions.'
                );
            }
        } finally {
            setUpdatingWorkspace(false);
        }
    };

    // Add team member
    const handleAddMember = async () => {
        if (!userId.trim() || !/^\d+$/.test(userId.trim())) {
            setMemberMessage('Please enter a valid User ID.');
            return;
        }

        try {
            setAddingMember(true);
            setMemberMessage('');

            await addWorkspaceMember({
                workspace: workspaceId,
                user: Number(userId)
            });

            setUserId('');
            setMemberMessage('Team member added successfully!');

            await fetchMembers();
        } catch (err: any) {
            console.error('Error adding team member:', err);

            const responseData = err.response?.data;

            if (responseData?.detail) {
                setMemberMessage(responseData.detail);
            } else if (responseData?.non_field_errors) {
                setMemberMessage(
                    responseData.non_field_errors.join(' ')
                );
            } else if (responseData?.user) {
                setMemberMessage(
                    'Please enter a valid existing User ID.'
                );
            } else {
                setMemberMessage(
                    'Unable to add member. Check the User ID and your permissions.'
                );
            }
        } finally {
            setAddingMember(false);
        }
    };

    // Remove team member
    const handleRemoveMember = async (member: WorkspaceMemberData) => {
        const memberName =
            `${member.user_first_name} ${member.user_last_name}`.trim() ||
            member.user_email ||
            `User #${member.user}`;

        const confirmed = window.confirm(
            `Are you sure you want to remove ${memberName} from this workspace?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setRemovingMemberId(member.id);
            setMembersError('');

            await removeWorkspaceMember(member.id);

            setMemberMessage(`${memberName} was removed successfully.`);

            await fetchMembers();
        } catch (err: any) {
            console.error('Error removing team member:', err);

            const responseData = err.response?.data;

            if (responseData?.detail) {
                setMembersError(responseData.detail);
            } else {
                setMembersError(
                    'Unable to remove member. Check your permissions.'
                );
            }
        } finally {
            setRemovingMemberId(null);
        }
    };

    // Loading state
    if (loading) {
        return (
            <p style={{ padding: '30px' }}>
                Loading workspace...
            </p>
        );
    }

    // Error state
    if (error || !workspace) {
        return (
            <p style={{ padding: '30px', color: 'red' }}>
                {error || 'Workspace not found.'}
            </p>
        );
    }

    return (
        <div
            style={{
                minHeight: '100vh',
                backgroundColor: '#F1E5D7',
                padding: '30px',
                fontFamily: 'Arial, sans-serif'
            }}
        >
            {/* Back button */}
            <button
                onClick={() => navigate('/workspaces')}
                style={{
                    backgroundColor: '#593528',
                    color: 'white',
                    padding: '10px 18px',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer'
                }}
            >
                ← Back to Workspaces
            </button>

            {/* Workspace information */}
            <div
                style={{
                    backgroundColor: '#FFFCF8',
                    padding: '25px',
                    borderRadius: '12px',
                    marginTop: '25px',
                    marginBottom: '25px'
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px'
                    }}
                >
                    <h1 style={{ color: '#593528' }}>
                        {workspace.name}
                    </h1>

                    <button
                        onClick={handleOpenEdit}
                        style={{
                            backgroundColor: '#A65A3A',
                            color: 'white',
                            padding: '10px 18px',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        Edit Workspace
                    </button>
                </div>

                <p style={{ color: '#806B5F' }}>
                    {workspace.description || 'No description available.'}
                </p>

                <p>
                    <strong>Workspace ID:</strong> {workspace.id}
                </p>

                <p>
                    <strong>Owner ID:</strong> {workspace.owner}
                </p>

                <p>
                    <strong>Created:</strong>{' '}
                    {new Date(workspace.created_at).toLocaleDateString()}
                </p>

                <span
                    style={{
                        color: '#A65A3A',
                        fontWeight: 'bold'
                    }}
                >
                    Active Workspace
                </span>

                <button
    onClick={() => navigate(`/workspaces/${workspaceId}/boards`)}
    style={{
        backgroundColor: '#A65A3A',
        color: '#FFFCF8',
        padding: '12px 22px',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        fontWeight: 'bold',
        marginTop: '20px'
    }}
>
    View Project Boards →
</button>

                {editMessage && !showEditForm && (
                    <p style={{ color: '#A65A3A', marginTop: '12px' }}>
                        {editMessage}
                    </p>
                )}
            </div>

            {/* Edit workspace form */}
            {showEditForm && (
                <div
                    style={{
                        backgroundColor: '#FFFCF8',
                        padding: '25px',
                        borderRadius: '12px',
                        marginBottom: '25px'
                    }}
                >
                    <h2 style={{ color: '#593528' }}>
                        Edit Workspace
                    </h2>

                    <label
                        style={{
                            display: 'block',
                            marginBottom: '8px',
                            color: '#593528',
                            fontWeight: 'bold'
                        }}
                    >
                        Workspace Name
                    </label>

                    <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Enter workspace name"
                        style={{
                            width: '100%',
                            maxWidth: '500px',
                            padding: '12px',
                            marginBottom: '18px',
                            border: '1px solid #D9C5B5',
                            borderRadius: '6px',
                            boxSizing: 'border-box'
                        }}
                    />

                    <label
                        style={{
                            display: 'block',
                            marginBottom: '8px',
                            color: '#593528',
                            fontWeight: 'bold'
                        }}
                    >
                        Description
                    </label>

                    <textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Enter workspace description"
                        rows={4}
                        style={{
                            width: '100%',
                            maxWidth: '500px',
                            padding: '12px',
                            marginBottom: '18px',
                            border: '1px solid #D9C5B5',
                            borderRadius: '6px',
                            boxSizing: 'border-box',
                            resize: 'vertical'
                        }}
                    />

                    <div
                        style={{
                            display: 'flex',
                            gap: '12px',
                            flexWrap: 'wrap'
                        }}
                    >
                        <button
                            onClick={handleUpdateWorkspace}
                            disabled={updatingWorkspace}
                            style={{
                                backgroundColor: '#A65A3A',
                                color: 'white',
                                padding: '12px 22px',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            {updatingWorkspace ? 'Saving...' : 'Save Changes'}
                        </button>

                        <button
                            onClick={() => {
                                setShowEditForm(false);
                                setEditMessage('');
                            }}
                            style={{
                                backgroundColor: '#593528',
                                color: 'white',
                                padding: '12px 22px',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer'
                            }}
                        >
                            Cancel
                        </button>
                    </div>

                    {editMessage && (
                        <p style={{ color: '#A65A3A', marginTop: '12px' }}>
                            {editMessage}
                        </p>
                    )}
                </div>
            )}

            {/* Add team member */}
            <div
                style={{
                    backgroundColor: '#FFFCF8',
                    padding: '25px',
                    borderRadius: '12px',
                    marginBottom: '25px'
                }}
            >
                <h2 style={{ color: '#593528' }}>
                    Add Team Member
                </h2>

                <p style={{ color: '#806B5F' }}>
                    Enter the User ID of an existing registered user.
                </p>

                <div
                    style={{
                        display: 'flex',
                        gap: '12px',
                        flexWrap: 'wrap'
                    }}
                >
                    <input
                        type="number"
                        placeholder="Enter User ID"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        style={{
                            padding: '12px',
                            border: '1px solid #D9C5B5',
                            borderRadius: '6px',
                            width: '240px'
                        }}
                    />

                    <button
                        onClick={handleAddMember}
                        disabled={addingMember}
                        style={{
                            backgroundColor: '#A65A3A',
                            color: 'white',
                            padding: '12px 22px',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        {addingMember ? 'Adding...' : 'Add Member'}
                    </button>
                </div>

                {memberMessage && (
                    <p style={{ color: '#A65A3A', marginTop: '12px' }}>
                        {memberMessage}
                    </p>
                )}
            </div>

            {/* Team members */}
            <div
                style={{
                    backgroundColor: '#FFFCF8',
                    padding: '25px',
                    borderRadius: '12px'
                }}
            >
                <h2 style={{ color: '#593528' }}>
                    Team Members ({members.length})
                </h2>

                {membersLoading ? (
                    <p>Loading team members...</p>
                ) : membersError ? (
                    <p style={{ color: 'red' }}>
                        {membersError}
                    </p>
                ) : members.length === 0 ? (
                    <p>No team members added yet.</p>
                ) : (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns:
                                'repeat(auto-fit, minmax(250px, 1fr))',
                            gap: '18px',
                            marginTop: '20px'
                        }}
                    >
                        {members.map((member) => (
                            <div
                                key={member.id}
                                style={{
                                    border: '1px solid #D9C5B5',
                                    borderRadius: '10px',
                                    padding: '20px',
                                    backgroundColor: '#F1E5D7'
                                }}
                            >
                                <h3 style={{ color: '#593528' }}>
                                    {`${member.user_first_name} ${member.user_last_name}`.trim() ||
                                        `User #${member.user}`}
                                </h3>

                                <p style={{ color: '#806B5F' }}>
                                    {member.user_email}
                                </p>

                                <p>
                                    <strong>Role:</strong> {member.role}
                                </p>

                                <p>
                                    <strong>Member ID:</strong> {member.id}
                                </p>

                                <p>
                                    <strong>Joined:</strong>{' '}
                                    {new Date(
                                        member.joined_at
                                    ).toLocaleDateString()}
                                </p>

                                <button
                                    onClick={() => handleRemoveMember(member)}
                                    disabled={removingMemberId === member.id}
                                    style={{
                                        backgroundColor: '#593528',
                                        color: 'white',
                                        padding: '9px 16px',
                                        border: 'none',
                                        borderRadius: '6px',
                                        cursor: 'pointer',
                                        marginTop: '10px'
                                    }}
                                >
                                    {removingMemberId === member.id
                                        ? 'Removing...'
                                        : 'Remove Member'}
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default WorkspaceDetails;
