import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import DoubtDetail from './pages/DoubtDetail'
import DoubtFormPage from './pages/DoubtFormPage'
import './App.css'

function App() {
  const { loading } = useAuth()

  if (loading) {
    return (
      <div className="page-loading" role="status">
        <span className="spinner" />
        <span>Restoring your session…</span>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/doubts/new" element={<ProtectedRoute roles={['student']}><DoubtFormPage mode="create" /></ProtectedRoute>} />
        <Route path="/doubts/:id/edit" element={<ProtectedRoute roles={['student']}><DoubtFormPage mode="edit" /></ProtectedRoute>} />
        <Route path="/doubts/:id" element={<ProtectedRoute><DoubtDetail /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default App
