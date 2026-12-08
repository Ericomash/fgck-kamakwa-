
import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

export default function MemberPortal({ session }) {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [profile, setProfile] = useState(null)
  const [bookings, setBookings] = useState([])
  const [events, setEvents] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const user = session?.user

  const [bookingForm, setBookingForm] = useState({
    full_name: '',
    phone: '',
    email: user?.email || '',
    service_type: '',
    preferred_date: '',
    additional_info: ''
  })

  useEffect(() => {
    if (user) loadDashboard()
  }, [user?.id])

  async function loadDashboard() {
    setLoading(true)
    setMessage('')

    try {
      const [profileResult, bookingsResult, eventsResult, announcementsResult] =
        await Promise.all([
          supabase.from('member_profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle(),

          supabase.from('booking_requests')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),

          supabase.from('church_events')
            .select('*')
            .eq('is_published', true)
            .order('event_date', { ascending: true }),

          supabase.from('church_announcements')
            .select('*')
            .eq('is_published', true)
            .order('created_at', { ascending: false })
        ])

      if (profileResult.error) throw profileResult.error
      if (bookingsResult.error) throw bookingsResult.error

      setProfile(profileResult.data || {
        id: user.id,
        full_name: user.user_metadata?.full_name || '',
        email: user.email,
        phone: ''
      })

      setBookings(bookingsResult.data || [])
      setEvents(eventsResult.data || [])
      setAnnouncements(announcementsResult.data || [])

      setBookingForm(previous => ({
        ...previous,
        full_name: profileResult.data?.full_name ||
          user.user_metadata?.full_name || '',
        email: user.email || '',
        phone: profileResult.data?.phone || ''
      }))

    } catch (error) {
      setMessage('Unable to load dashboard: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function saveProfile(e) {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    try {
      const { error } = await supabase
        .from('member_profiles')
        .upsert({
          id: user.id,
          full_name: profile.full_name,
          email: user.email
        })

      if (error) throw error

      setMessage('Profile updated successfully.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function submitBooking(e) {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    try {
      const { error } = await supabase
        .from('booking_requests')
        .insert({
          ...bookingForm,
          status: 'Pending',
          user_id: user.id
        })

      if (error) throw error

      setMessage('Booking submitted successfully!')

      setBookingForm({
        full_name: profile?.full_name || '',
        phone: profile?.phone || '',
        email: user.email || '',
        service_type: '',
        preferred_date: '',
        additional_info: ''
      })

      await loadDashboard()
      setActiveTab('bookings')

    } catch (error) {
      setMessage('Booking failed: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(error.message)
    } else {
      window.location.href = '/'
    }
  }

  const menu = [
    { id: 'dashboard', icon: '⌂', label: 'Dashboard' },
    { id: 'profile', icon: '♙', label: 'My Profile' },
    { id: 'bookings', icon: '▣', label: 'My Bookings' },
    { id: 'newbooking', icon: '+', label: 'Make a Booking' },
    { id: 'giving', icon: '♡', label: 'Giving & Payments' },
    { id: 'announcements', icon: '◉', label: 'Announcements' },
    { id: 'events', icon: '▦', label: 'Church Events' },
    { id: 'account', icon: '⚙', label: 'My Account' }
  ]

  const styles = {
    app: {
      minHeight: '100vh',
      display: 'flex',
      background: '#f4f2f8',
      color: '#282039',
      fontFamily: 'Arial, sans-serif'
    },
    sidebar: {
      width: '255px',
      minHeight: '100vh',
      background: '#211535',
      color: 'white',
      padding: '25px 15px',
      boxSizing: 'border-box',
      flexShrink: 0
    },
    brand: {
      padding: '8px 12px 28px',
      borderBottom: '1px solid #49385d',
      marginBottom: '25px'
    },
    menuButton: {
      display: 'flex',
      alignItems: 'center',
      gap: '13px',
      width: '100%',
      padding: '13px 15px',
      border: 'none',
      borderRadius: '9px',
      marginBottom: '7px',
      textAlign: 'left',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: 600
    },
    main: {
      flex: 1,
      minWidth: 0,
      padding: '30px',
      overflowX: 'hidden'
    },
    topbar: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '15px',
      marginBottom: '30px'
    },
    card: {
      background: 'white',
      padding: '23px',
      borderRadius: '13px',
      boxShadow: '0 3px 15px rgba(30,20,50,0.05)',
      marginBottom: '20px'
    },
    input: {
      display: 'block',
      width: '100%',
      padding: '13px',
      border: '1px solid #ded9e7',
      borderRadius: '8px',
      marginTop: '7px',
      marginBottom: '18px',
      boxSizing: 'border-box',
      fontSize: '14px'
    },
    button: {
      background: '#291943',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      padding: '13px 22px',
      cursor: 'pointer',
      fontWeight: 'bold'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      textAlign: 'left',
      fontSize: '13px'
    }
  }

  const heading = menu.find(item => item.id === activeTab)?.label

  const panelTitle = (title, description) => (
    <div style={{ marginBottom: '25px' }}>
      <h1 style={{ margin: '0 0 8px', color: '#291943' }}>{title}</h1>
      <p style={{ color: '#777', margin: 0 }}>{description}</p>
    </div>
  )

  const statCard = (title, value, icon, color) => (
    <div style={{
      ...styles.card,
      borderTop: `4px solid ${color}`,
      flex: '1 1 180px'
    }}>
      <div style={{ color: '#777', fontSize: '14px' }}>{icon} {title}</div>
      <h2 style={{ fontSize: '30px', margin: '12px 0', color: '#291943' }}>
        {value}
      </h2>
    </div>
  )

  if (loading) {
    return (
      <div style={{ padding: 50, textAlign: 'center' }}>
        Loading your FGCK Kamakwa member dashboard...
      </div>
    )
  }

  return (
    <div style={styles.app}>

      {/* LEFT SIDEBAR */}
      <aside style={styles.sidebar}>
        <div style={styles.brand}>
          <div style={{ fontSize: '28px', color: '#e6c477' }}>✝</div>
          <h2 style={{ fontSize: '18px', margin: '8px 0' }}>
            FGCK KAMAKWA
          </h2>
          <small style={{ color: '#c5b8d8' }}>MEMBER PORTAL</small>
        </div>

        <div style={{ marginBottom: '20px', padding: '0 10px' }}>
          <div style={{ color: '#c5b8d8', fontSize: '12px' }}>
            SIGNED IN AS
          </div>
          <strong>{profile?.full_name || 'Church Member'}</strong>
        </div>

        <small style={{ color: '#a99bbd', padding: '10px' }}>
          MAIN MENU
        </small>

        {menu.map(item => (
          <button
            key={item.id}
            onClick={() => {
              setActiveTab(item.id)
              setMessage('')
            }}
            style={{
              ...styles.menuButton,
              background: activeTab === item.id ? '#d6ae60' : 'transparent',
              color: activeTab === item.id ? '#211535' : '#eee8f5'
            }}
          >
            <span style={{ fontSize: '20px', width: '23px' }}>
              {item.icon}
            </span>
            {item.label}
          </button>
        ))}

        <div style={{
          borderTop: '1px solid #49385d',
          marginTop: '30px',
          paddingTop: '20px'
        }}>
          <button
            onClick={logout}
            style={{
              ...styles.menuButton,
              color: '#ffb5b5',
              background: 'transparent'
            }}
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main style={styles.main}>

        <header style={styles.topbar}>
          <div>
            <h2 style={{ margin: 0, color: '#291943' }}>
              {heading}
            </h2>
            <small style={{ color: '#777' }}>
              FGCK Nyeri LCA · Kamakwa Branch
            </small>
          </div>

          <div style={{
            background: 'white',
            padding: '12px 18px',
            borderRadius: '10px'
          }}>
            ♙ {profile?.full_name || 'Member'}
          </div>
        </header>

        {message && (
          <div style={{
            background: '#eee9f7',
            color: '#291943',
            padding: '14px',
            borderRadius: '8px',
            marginBottom: '20px'
          }}>
            {message}
          </div>
        )}

        {/* DASHBOARD */}
        {activeTab === 'dashboard' && (
          <>
            {panelTitle(
              `Welcome, ${profile?.full_name || 'Church Member'}!`,
              'Here is an overview of your church membership.'
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px' }}>
              {statCard('Total Bookings', bookings.length, '▣', '#d6ae60')}
              {statCard(
                'Pending Bookings',
                bookings.filter(b => b.status?.toLowerCase() === 'pending').length,
                '◷',
                '#e5a65a'
              )}
              {statCard('Church Events', events.length, '▦', '#7052a0')}
              {statCard('Announcements', announcements.length, '◉', '#4a9c85')}
            </div>

            <div style={styles.card}>
              <h3>Quick Actions</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <button style={styles.button} onClick={() => setActiveTab('newbooking')}>
                  + Make a Booking
                </button>
                <button style={styles.button} onClick={() => setActiveTab('profile')}>
                  ♙ View My Profile
                </button>
                <button style={styles.button} onClick={() => setActiveTab('events')}>
                  ▦ View Church Events
                </button>
              </div>
            </div>

            <div style={styles.card}>
              <h3>Recent Bookings</h3>
              {bookings.length === 0 ? (
                <p style={{ color: '#777' }}>You have not made any bookings yet.</p>
              ) : (
                bookings.slice(0, 5).map(b => (
                  <p key={b.id}>
                    <strong>{b.service_type}</strong> — {b.preferred_date}
                    <span style={{ float: 'right' }}>{b.status}</span>
                  </p>
                ))
              )}
            </div>
          </>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <>
            {panelTitle('My Profile', 'Manage your personal member information.')}

            <div style={styles.card}>
              <form onSubmit={saveProfile}>
                <label>Full Name</label>
                <input
                  style={styles.input}
                  value={profile?.full_name || ''}
                  onChange={e => setProfile({
                    ...profile,
                    full_name: e.target.value
                  })}
                  required
                />

                <label>Email Address</label>
                <input
                  style={styles.input}
                  value={user.email || ''}
                  disabled
                />

                <label>Phone Number</label>
                <input
                  style={styles.input}
                  value={profile?.phone || ''}
                  onChange={e => setProfile({
                    ...profile,
                    phone: e.target.value
                  })}
                  placeholder="Enter your phone number"
                />

                <button style={styles.button} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          </>
        )}

        {/* BOOKINGS */}
        {activeTab === 'bookings' && (
          <>
            {panelTitle('My Bookings', 'View and track your booking requests.')}

            <div style={styles.card}>
              {bookings.length === 0 ? (
                <p>You have no bookings yet.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th>Service</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Submitted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map(b => (
                        <tr key={b.id}>
                          <td>{b.service_type}</td>
                          <td>{b.preferred_date}</td>
                          <td>{b.status}</td>
                          <td>{b.created_at
                            ? new Date(b.created_at).toLocaleDateString()
                            : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <button style={styles.button} onClick={() => setActiveTab('newbooking')}>
              + Make New Booking
            </button>
          </>
        )}

        {/* NEW BOOKING */}
        {activeTab === 'newbooking' && (
          <>
            {panelTitle('Make a Booking', 'Submit a request to the church administration.')}

            <div style={styles.card}>
              <form onSubmit={submitBooking}>
                <label>Full Name</label>
                <input
                  style={styles.input}
                  required
                  value={bookingForm.full_name}
                  onChange={e => setBookingForm({
                    ...bookingForm,
                    full_name: e.target.value
                  })}
                />

                <label>Phone Number</label>
                <input
                  style={styles.input}
                  required
                  value={bookingForm.phone}
                  onChange={e => setBookingForm({
                    ...bookingForm,
                    phone: e.target.value
                  })}
                />

                <label>Email</label>
                <input style={styles.input} value={user.email || ''} disabled />

                <label>Type of Booking</label>
                <select
                  style={styles.input}
                  required
                  value={bookingForm.service_type}
                  onChange={e => setBookingForm({
                    ...bookingForm,
                    service_type: e.target.value
                  })}
                >
                  <option value="">Select a service</option>
                  <option>Prayer Session</option>
                  <option>Church Event</option>
                  <option>Wedding</option>
                  <option>Church Hall Hire</option>
                  <option>Pastor Appointment</option>
                  <option>Counselling Session</option>
                  <option>Other Request</option>
                </select>

                <label>Preferred Date</label>
                <input
                  type="date"
                  style={styles.input}
                  min={new Date().toISOString().split('T')[0]}
                  required
                  value={bookingForm.preferred_date}
                  onChange={e => setBookingForm({
                    ...bookingForm,
                    preferred_date: e.target.value
                  })}
                />

                <label>Additional Information</label>
                <textarea
                  style={styles.input}
                  rows="5"
                  value={bookingForm.additional_info}
                  onChange={e => setBookingForm({
                    ...bookingForm,
                    additional_info: e.target.value
                  })}
                />

                <button style={styles.button} disabled={saving}>
                  {saving ? 'Submitting...' : 'Submit Booking'}
                </button>
              </form>
            </div>
          </>
        )}

        {/* GIVING */}
        {activeTab === 'giving' && (
          <>
            {panelTitle('Giving & Payments', 'Support the work of God through giving.')}

            <div style={styles.card}>
              <h3>Church Contributions</h3>
              <p>Your generosity supports worship, ministry and church activities.</p>
              <p>Use the church's approved M-Pesa giving channel.</p>
              <p style={{ color: '#777' }}>
                Payment history and automated receipts will be connected
                when the payment records are integrated.
              </p>
            </div>
          </>
        )}

        {/* ANNOUNCEMENTS */}
        {activeTab === 'announcements' && (
          <>
            {panelTitle('Church Announcements', 'Stay informed about church updates.')}

            {announcements.length === 0 ? (
              <div style={styles.card}>No announcements have been published.</div>
            ) : announcements.map(item => (
              <div style={styles.card} key={item.id}>
                <small style={{ color: '#a17a34' }}>{item.category}</small>
                <h3>{item.title}</h3>
                <p>{item.message}</p>
                <small style={{ color: '#777' }}>
                  {item.created_at
                    ? new Date(item.created_at).toLocaleDateString()
                    : ''}
                </small>
              </div>
            ))}
          </>
        )}

        {/* EVENTS */}
        {activeTab === 'events' && (
          <>
            {panelTitle('Church Events', 'Discover upcoming church programmes.')}

            {events.length === 0 ? (
              <div style={styles.card}>No upcoming events have been published.</div>
            ) : events.map(event => (
              <div style={styles.card} key={event.id}>
                <h3>{event.title}</h3>
                <p>{event.description}</p>
                <p><strong>Date:</strong> {event.event_date}</p>
                <p><strong>Time:</strong> {event.event_time || 'To be announced'}</p>
                <p><strong>Location:</strong> {event.location || 'FGCK Kamakwa'}</p>
              </div>
            ))}
          </>
        )}

        {/* ACCOUNT */}
        {activeTab === 'account' && (
          <>
            {panelTitle('My Account', 'Manage your login and account access.')}

            <div style={styles.card}>
              <h3>Account Information</h3>
              <p><strong>Name:</strong> {profile?.full_name}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Member ID:</strong> {user.id}</p>
              <p><strong>Account:</strong> Active</p>
            </div>

            <div style={styles.card}>
              <h3>Security</h3>
              <p>Your account is protected by Supabase authentication.</p>
              <button
                style={styles.button}
                onClick={() => window.location.href = '/'}
              >
                Return to Church Website
              </button>
            </div>
          </>
        )}

        <footer style={{
          marginTop: '40px',
          padding: '20px 0',
          borderTop: '1px solid #ddd',
          color: '#888',
          fontSize: '12px'
        }}>
          © {new Date().getFullYear()} FGCK Nyeri LCA, Kamakwa Branch.
          All rights reserved.
        </footer>

      </main>
    </div>
  )
}
