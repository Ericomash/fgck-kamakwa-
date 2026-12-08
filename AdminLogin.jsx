
import { useState } from 'react'
import { supabase } from './supabaseClient'
import AdminDashboard from './AdminDashboard'

function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [authorized, setAuthorized] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) throw error

      if (data.user?.app_metadata?.role === 'admin') {
        setAuthorized(true)
      } else {
        await supabase.auth.signOut()
        setMessage('Access denied. Admin only.')
      }
    } catch (error) {
      setMessage(error.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (authorized) return <AdminDashboard />

  return (
    <div className="auth-section">
      <div className="auth-card">
        <h2>Church Administrator</h2>
        <p>FGCK Kamakwa Administration</p>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Administrator email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Checking...' : 'Admin Login'}
          </button>
        </form>

        <p>{message}</p>
      </div>
    </div>
  )
}

export default AdminLogin
