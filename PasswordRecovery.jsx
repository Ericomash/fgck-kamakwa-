
import { useState } from 'react'
import { supabase } from './supabaseClient'

export default function PasswordRecovery({ onComplete }) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')

    if (password.length < 8) {
      setMessage('Password must have at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.updateUser({
      password
    })

    setLoading(false)

    if (error) {
      setMessage(error.message)
      return
    }

    setMessage('Password updated successfully. You can now access your member portal.')

    setTimeout(() => {
      onComplete?.()
      window.location.href = '/member'
    }, 2000)
  }

  return (
    <div style={{
      maxWidth: '460px',
      margin: '60px auto',
      padding: '30px',
      background: 'white',
      borderRadius: '14px',
      color: '#29134a',
      boxShadow: '0 10px 35px rgba(0,0,0,0.1)'
    }}>
      <h2>Reset Your Password</h2>
      <p>Enter your new member portal password below.</p>

      <form onSubmit={handleSubmit}>
        <label>New Password</label>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          minLength={8}
          required
          style={{ width: '100%', padding: '12px', margin: '10px 0' }}
        />

        <label>Confirm New Password</label>
        <input
          type="password"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          minLength={8}
          required
          style={{ width: '100%', padding: '12px', margin: '10px 0' }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '14px',
            background: '#29134a',
            color: 'white',
            border: 0,
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      {message && <p role="status">{message}</p>}
    </div>
  )
}
