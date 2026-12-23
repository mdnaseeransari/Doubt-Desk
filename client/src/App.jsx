import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import './App.css'

function Dashboard() {
  const { user } = useAuth()

  return (
    <main className="dashboard">
      <section className="welcome-card">
        <span className="eyebrow">DOUBT DESK</span>
        <h1>Welcome, {user.name}</h1>
        <p>Your account is ready. Doubt management is coming up next.</p>
        <div className="welcome-note">
          <span className="status-dot" />
          Signed in as {user.role}
        </div>
      </section>
    </main>
  )
}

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
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default App
