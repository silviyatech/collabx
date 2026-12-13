
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Workspaces from './pages/Workspaces';
import WorkspaceDetails from './pages/WorkspaceDetails';
import Boards from './pages/Boards';
import BoardDetails from './pages/BoardDetails';
import AITaskGenerator from './pages/AITaskGenerator';
import Analytics from './pages/Analytics';

import ProtectedRoute from './components/ProtectedRoute.tsx';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />

                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<Dashboard />} />

                    <Route path="/workspaces" element={<Workspaces />} />

                    <Route
                        path="/workspaces/:id"
                        element={<WorkspaceDetails />}
                    />

                    <Route
                        path="/workspaces/:id/boards"
                        element={<Boards />}
                    />

                    <Route
                        path="/workspaces/:id/boards/:boardId"
                        element={<BoardDetails />}
                    />

                    <Route
                        path="/ai-task-generator"
                        element={<AITaskGenerator />}
                    />

                    <Route
                        path="/analytics"
                        element={<Analytics />}
                    />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
