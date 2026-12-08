
import { useState } from 'react'
import { supabase } from './supabaseClient'

export default function Auth({ onAuthSuccess }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (mode === 'login') {
        const { data, error } =
          await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        onAuthSuccess?.(data.session)
      }

      if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } }
        })
        if (error) throw error

        if (data.session) {
          onAuthSuccess?.(data.session)
        } else {
          setMessage('Check your email to confirm your account before logging in.')
        }
      }

      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/member`
        })
        if (error) throw error
        setMessage('If this email is registered, password reset instructions have been sent.')
      }
    } catch (error) {
      setMessage(error.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const styles = {
    page: {
      width: '100%',
      maxWidth: '460px',
      background: '#ffffff',
      padding: '36px',
      borderRadius: '16px',
      boxShadow: '0 12px 40px rgba(0,0,0,0.12)',
      color: '#29134a'
    },
    input: {
      width: '100%',
      padding: '14px',
      margin: '9px 0',
      border: '1px solid #ddd',
      borderRadius: '8px',
      boxSizing: 'border-box',
      fontSize: '15px'
    },
    button: {
      width: '100%',
      padding: '14px',
      marginTop: '12px',
      background: '#29134a',
      color: 'white',
      border: 0,
      borderRadius: '8px',
      cursor: 'pointer',
      fontWeight: 'bold'
    },
    link: {
      display: 'block',
      width: '100%',
      padding: '9px',
      background: 'transparent',
      border: 0,
      color: '#6741a5',
      cursor: 'pointer',
      textDecoration: 'underline',
      fontSize: '14px'
    }
  }

  return (
    <div style={styles.page}>
      <div style={{ textAlign: 'center', marginBottom: '25px' }}>
        <h1 style={{ marginBottom: '8px' }}>FGCK KAMAKWA</h1>
        <p>Member Portal</p>
        <h2>
          {mode === 'login' ? 'Member Login' :
           mode === 'register' ? 'Create Member Account' :
           'Forgot Password'}
        </h2>
      </div>

      <form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <input
            style={styles.input}
            placeholder="Full name"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
        )}

        <input
          style={styles.input}
          type="email"
          placeholder="Email address"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />

        {mode !== 'reset' && (
          <input
            style={styles.input}
            type="password"
            placeholder="Password (minimum 8 characters)"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={8}
            required
          />
        )}

        <button style={styles.button} disabled={loading}>
          {loading ? 'Please wait...' :
           mode === 'login' ? 'LOGIN' :
           mode === 'register' ? 'CREATE ACCOUNT' :
           'SEND RESET LINK'}
        </button>
      </form>

      {message && (
        <p role="status" style={{
          background: '#f2eff8',
          padding: '12px',
          borderRadius: '8px',
          marginTop: '15px'
        }}>
          {message}
        </p>
      )}

      {mode === 'login' && (
        <>
          <button style={styles.link} onClick={() => {
            setMode('reset')
            setMessage('')
          }}>
            Forgot your password?
          </button>

          <button style={styles.link} onClick={() => {
            setMode('register')
            setMessage('')
          }}>
            New member? Create an account
          </button>
        </>
      )}

      {mode !== 'login' && (
        <button style={styles.link} onClick={() => {
          setMode('login')
          setMessage('')
        }}>
          Back to Member Login
        </button>
      )}

      <p style={{ textAlign: 'center', fontSize: '12px', marginTop: '22px' }}>
        FGCK Nyeri LCA · Kamakwa Branch
      </p>
    </div>
  )
}
