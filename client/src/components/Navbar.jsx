import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function Navbar() {
  const { user, logout, loading } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="navbar">
      <Link className="brand" to={user ? '/' : '/login'} aria-label="Doubt Desk home">
        <span className="brand-mark" aria-hidden="true">D</span>
        <span>Doubt Desk</span>
      </Link>
      {!loading && (
        <nav className="nav-links" aria-label="Main navigation">
          {user ? (
            <>
              <NavLink to="/" end>Dashboard</NavLink>
              {user.role === 'student' && <NavLink to="/doubts/new">Ask a doubt</NavLink>}
              <span className="nav-user">{user.name}</span>
              <button className="nav-logout" type="button" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink className="nav-cta" to="/register">Create account</NavLink>
            </>
          )}
        </nav>
      )}
    </header>
  )
}

export default Navbar
