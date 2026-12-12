
import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabaseClient'
import './AdminDashboard.css'

const GALLERY_TABLE = 'church_gallery'
const GALLERY_BUCKET = 'church-gallery'
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

const initialEventForm = {
  title: '',
  description: '',
  event_date: '',
  event_time: '',
  location: ''
}

const initialAnnouncementForm = {
  title: '',
  message: '',
  category: 'General'
}

const initialPaymentForm = {
  member_name: '',
  phone: '',
  payment_type: 'Tithe',
  amount: '',
  payment_method: 'Cash',
  transaction_reference: '',
  payment_date: new Date().toISOString().slice(0, 10),
  notes: ''
}

function AdminDashboard() {
  // =====================================
  // AUTHENTICATION
  // =====================================

  const [adminEmail, setAdminEmail] = useState('')
  const [authChecking, setAuthChecking] = useState(true)
  const [loggingOut, setLoggingOut] = useState(false)

  // =====================================
  // DASHBOARD STATE
  // =====================================

  const [activeTab, setActiveTab] = useState('Overview')

  const [members, setMembers] = useState([])
  const [bookings, setBookings] = useState([])
  const [events, setEvents] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [payments, setPayments] = useState([])
  const [gallery, setGallery] = useState([])

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [paymentSearch, setPaymentSearch] = useState('')
  const [galleryFiles, setGalleryFiles] = useState([])

  // =====================================
  // FORMS
  // =====================================

  const [galleryForm, setGalleryForm] = useState({
    title: '',
    description: ''
  })

  const [eventForm, setEventForm] = useState(initialEventForm)

  const [announcementForm, setAnnouncementForm] =
    useState(initialAnnouncementForm)

  const [paymentForm, setPaymentForm] =
    useState(initialPaymentForm)

  // =====================================
  // NAVIGATION
  // =====================================

  const menu = [
    'Overview',
    'Members',
    'Bookings',
    'Church Events',
    'Announcements',
    'Payments',
    'Gallery'
  ]

  // =====================================
  // ADMIN SECURITY CHECK
  // =====================================

  useEffect(() => {
    let mounted = true

    async function verifyAdmin() {
      try {
        const { data, error } = await supabase.auth.getUser()

        if (error) throw error

        const user = data?.user

        if (!user) {
          window.location.replace('/admin')
          return
        }

        if (user.app_metadata?.role !== 'admin') {
          await supabase.auth.signOut()
          window.location.replace('/admin')
          return
        }

        if (mounted) {
          setAdminEmail(user.email || 'Administrator')
          setAuthChecking(false)
        }
      } catch (err) {
        console.error('Admin verification failed:', err)

        if (mounted) {
          setError(err.message || 'Administrator verification failed.')
          setAuthChecking(false)
        }
      }
    }

    verifyAdmin()

    return () => {
      mounted = false
    }
  }, [])

  // =====================================
  // GENERAL HELPERS
  // =====================================

  function showError(err) {
    console.error(err)
    setError(err?.message || 'Something went wrong.')
  }

  function updateForm(setter, event) {
    const { name, value } = event.target

    setter(previous => ({
      ...previous,
      [name]: value
    }))
  }

  const formatMoney = amount =>
    Number(amount || 0).toLocaleString('en-KE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  // =====================================
  // LOGOUT
  // =====================================

  async function handleLogout() {
    if (!window.confirm('Are you sure you want to log out?')) {
      return
    }

    setLoggingOut(true)

    try {
      const { error } = await supabase.auth.signOut()

      if (error) throw error

      window.location.replace('/admin')
    } catch (err) {
      showError(err)
      setLoggingOut(false)
    }
  }

  // =====================================
  // OVERVIEW
  // =====================================

  const fetchOverview = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const results = await Promise.all([
        supabase
          .from('member_profiles')
          .select('*', { count: 'exact', head: true }),

        supabase
          .from('booking_requests')
          .select('*', { count: 'exact', head: true }),

        supabase
          .from('church_events')
          .select('*', { count: 'exact', head: true }),

        supabase
          .from('church_announcements')
          .select('*', { count: 'exact', head: true }),

        supabase
          .from('church_payments')
          .select('amount')
      ])

      const failed = results.find(result => result.error)

      if (failed) throw failed.error

      setMembers(Array(results[0].count || 0).fill({}))
      setBookings(Array(results[1].count || 0).fill({}))
      setEvents(Array(results[2].count || 0).fill({}))
      setAnnouncements(Array(results[3].count || 0).fill({}))
      setPayments(results[4].data || [])

    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  // =====================================
  // MEMBERS
  // =====================================

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('member_profiles')
        .select('id, full_name, email, created_at')
        .order('created_at', { ascending: false })

      if (error) throw error

      setMembers(data || [])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  // =====================================
  // BOOKINGS
  // =====================================

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('booking_requests')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      setBookings(data || [])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  async function updateBookingStatus(id, status) {
    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('booking_requests')
        .update({ status })
        .eq('id', id)

      if (error) throw error

      await fetchBookings()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // CHURCH EVENTS
  // =====================================

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('church_events')
        .select('*')
        .order('event_date', { ascending: true })

      if (error) throw error

      setEvents(data || [])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  async function addEvent(event) {
    event.preventDefault()

    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('church_events')
        .insert([{
          ...eventForm,
          event_time: eventForm.event_time || null,
          location: eventForm.location || null
        }])

      if (error) throw error

      setEventForm(initialEventForm)

      await fetchEvents()

      alert('Church event created successfully!')
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  async function toggleEvent(event) {
    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('church_events')
        .update({
          is_published: !event.is_published
        })
        .eq('id', event.id)

      if (error) throw error

      await fetchEvents()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  async function deleteEvent(id) {
    if (!window.confirm('Delete this church event?')) return

    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('church_events')
        .delete()
        .eq('id', id)

      if (error) throw error

      await fetchEvents()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // ANNOUNCEMENTS
  // =====================================

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('church_announcements')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      setAnnouncements(data || [])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  async function addAnnouncement(event) {
    event.preventDefault()

    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('church_announcements')
        .insert([announcementForm])

      if (error) throw error

      setAnnouncementForm(initialAnnouncementForm)

      await fetchAnnouncements()

      alert('Announcement published successfully!')
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  async function toggleAnnouncement(item) {
    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('church_announcements')
        .update({
          is_published: !item.is_published
        })
        .eq('id', item.id)

      if (error) throw error

      await fetchAnnouncements()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  async function deleteAnnouncement(id) {
    if (!window.confirm('Delete this announcement?')) return

    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('church_announcements')
        .delete()
        .eq('id', id)

      if (error) throw error

      await fetchAnnouncements()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // PAYMENTS
  // =====================================

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('church_payments')
        .select('*')
        .order('payment_date', { ascending: false })

      if (error) throw error

      setPayments(data || [])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  async function addPayment(event) {
    event.preventDefault()

    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
      setError('Enter a valid payment amount.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError

      const user = data?.user

      if (!user || user.app_metadata?.role !== 'admin') {
        throw new Error('Administrator access is required.')
      }

      const newPayment = {
        ...paymentForm,
        amount: Number(paymentForm.amount),
        phone: paymentForm.phone || null,
        transaction_reference:
          paymentForm.transaction_reference || null,
        notes: paymentForm.notes || null,
        recorded_by: user.id
      }

      const { error } = await supabase
        .from('church_payments')
        .insert([newPayment])

      if (error) throw error

      setPaymentForm({
        ...initialPaymentForm,
        payment_date: new Date().toISOString().slice(0, 10)
      })

      await fetchPayments()

      alert('Payment recorded successfully!')
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  async function deletePayment(id) {
    if (!window.confirm('Delete this payment record?')) return

    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('church_payments')
        .delete()
        .eq('id', id)

      if (error) throw error

      await fetchPayments()

      alert('Payment record deleted.')
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // PAYMENT STATISTICS
  // =====================================

  const totalPayments = payments.reduce(
    (total, payment) =>
      total + Number(payment.amount || 0),
    0
  )

  const filteredPayments = payments.filter(payment => {
    const search = paymentSearch.toLowerCase()

    return (
      (payment.member_name || '').toLowerCase().includes(search) ||
      (payment.payment_type || '').toLowerCase().includes(search) ||
      (payment.payment_method || '').toLowerCase().includes(search) ||
      (payment.transaction_reference || '').toLowerCase().includes(search)
    )
  })

  const thisMonthTotal = payments
    .filter(payment =>
      payment.payment_date?.slice(0, 7) ===
      new Date().toISOString().slice(0, 7)
    )
    .reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0
    )

  // =====================================
  // GALLERY: FETCH IMAGES
  // =====================================

  const fetchGallery = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from(GALLERY_TABLE)
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      const galleryWithUrls = await Promise.all(
        (data || []).map(async item => {
          if (!item.storage_path) {
            return {
              ...item,
              display_url: item.image_url || ''
            }
          }

          const { data: signedData, error: signedError } =
            await supabase.storage
              .from(GALLERY_BUCKET)
              .createSignedUrl(item.storage_path, 3600)

          if (signedError) {
            console.error('Image URL error:', signedError)

            return {
              ...item,
              display_url: item.image_url || ''
            }
          }

          return {
            ...item,
            display_url: signedData?.signedUrl || ''
          }
        })
      )

      setGallery(galleryWithUrls)
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  // =====================================
  // GALLERY: UPLOAD IMAGES
  // =====================================

  async function uploadGalleryImages(event) {
    event.preventDefault()

    if (galleryFiles.length === 0) {
      setError('Please select at least one image.')
      return
    }

    for (const file of galleryFiles) {
      if (!file.type.startsWith('image/')) {
        setError(`${file.name} is not an image.`)
        return
      }

      if (file.size > MAX_IMAGE_SIZE) {
        setError(`${file.name} exceeds the 5 MB limit.`)
        return
      }
    }

    setLoading(true)
    setError('')

    const uploadedPaths = []

    try {
      for (const file of galleryFiles) {
        const safeName = file.name.replace(
          /[^a-zA-Z0-9._-]/g,
          '-'
        )

        const storagePath =
          `gallery/${Date.now()}-${crypto.randomUUID()}-${safeName}`

        const { error: uploadError } = await supabase.storage
          .from(GALLERY_BUCKET)
          .upload(storagePath, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type
          })

        if (uploadError) throw uploadError

        uploadedPaths.push(storagePath)

        const { error: insertError } = await supabase
          .from(GALLERY_TABLE)
          .insert([{
            title: galleryForm.title.trim() || file.name,
            description: galleryForm.description.trim(),
            image_url: '',
            storage_path: storagePath,
            is_published: false
          }])

        if (insertError) throw insertError
      }

      setGalleryForm({
        title: '',
        description: ''
      })

      setGalleryFiles([])

      await fetchGallery()

      alert('Gallery images uploaded successfully!')
    } catch (err) {
      console.error('Gallery upload error:', err)

      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage
          .from(GALLERY_BUCKET)
          .remove(uploadedPaths)

        if (cleanupError) {
          console.error('Storage cleanup error:', cleanupError)
        }
      }

      showError(err)
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // GALLERY: PUBLISH OR HIDE
  // =====================================

  async function toggleGalleryImage(item) {
    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from(GALLERY_TABLE)
        .update({
          is_published: !item.is_published
        })
        .eq('id', item.id)

      if (error) throw error

      await fetchGallery()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // GALLERY: DELETE
  // =====================================

  async function deleteGalleryImage(item) {
    if (!window.confirm('Delete this gallery image permanently?')) {
      return
    }

    setLoading(true)
    setError('')

    try {
      if (item.storage_path) {
        const { error: storageError } = await supabase.storage
          .from(GALLERY_BUCKET)
          .remove([item.storage_path])

        if (storageError) throw storageError
      }

      const { error: databaseError } = await supabase
        .from(GALLERY_TABLE)
        .delete()
        .eq('id', item.id)

      if (databaseError) throw databaseError

      await fetchGallery()

      alert('Gallery image deleted successfully!')
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  // =====================================
  // LOAD ACTIVE DASHBOARD TAB
  // =====================================

  useEffect(() => {
    if (authChecking) return

    if (activeTab === 'Overview') fetchOverview()
    if (activeTab === 'Members') fetchMembers()
    if (activeTab === 'Bookings') fetchBookings()
    if (activeTab === 'Church Events') fetchEvents()
    if (activeTab === 'Announcements') fetchAnnouncements()
    if (activeTab === 'Payments') fetchPayments()
    if (activeTab === 'Gallery') fetchGallery()

  }, [
    activeTab,
    authChecking,
    fetchOverview,
    fetchMembers,
    fetchBookings,
    fetchEvents,
    fetchAnnouncements,
    fetchPayments,
    fetchGallery
  ])

  // =====================================
  // AUTHENTICATION SCREEN
  // =====================================

  if (authChecking) {
    return (
      <div className="admin-loading">
        <h2>FGCK KAMAKWA</h2>
        <p>Verifying administrator access...</p>
      </div>
    )
  }

  
  // =====================================
  // DASHBOARD DISPLAY
  // =====================================

  async function handleLogout() {
    const confirmed = window.confirm(
      'Are you sure you want to logout?'
    )

    if (!confirmed) return

    const { error } = await supabase.auth.signOut()

    if (error) {
      showError(error)
      return
    }

    window.location.replace('/admin')
  }

  const tabIcons = {
    Overview: '📊',
    Members: '👥',
    Bookings: '📅',
    'Church Events': '⛪',
    Announcements: '📢',
    Payments: '💰',
    Gallery: '🖼️'
  }

  return (
    <div className="admin-dashboard">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <div className="admin-brand">
          <h2>FGCK KAMAKWA</h2>
          <p>CHURCH ADMINISTRATION</p>
        </div>

        <div className="admin-sidebar-heading">
          MAIN MENU
        </div>

        <nav className="admin-navigation">
          {menu.map(item => (
            <button
              type="button"
              key={item}
              className={
                activeTab === item ? 'active' : ''
              }
              onClick={() => {
                setActiveTab(item)
                setError('')
              }}
            >
              <span>{tabIcons[item]}</span>
              {item}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <small>FGCK NYERI LCA</small>
          <small>Kamakwa Branch</small>

          <button
            type="button"
            onClick={handleLogout}
            className="admin-logout"
          >
            🚪 Logout
          </button>
        </div>

      </aside>

      {/* MAIN DASHBOARD */}

      <main className="admin-main">

        {/* TOP HEADER */}

        <header className="admin-header">

          <div>
            <p className="admin-breadcrumb">
              Administration / {activeTab}
            </p>

            <h1>{activeTab}</h1>

            <p>
              Manage FGCK Nyeri LCA, Kamakwa Branch.
            </p>
          </div>

          <div className="admin-user">
            <div className="admin-avatar">
              A
            </div>

            <div>
              <strong>Administrator</strong>
              <small>Church Management</small>
            </div>
          </div>

        </header>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="admin-error" role="alert">
            <strong>Something went wrong:</strong>
            <p>{error}</p>

            <button
              type="button"
              onClick={() => setError('')}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* LOADING */}

        {loading && (
          <div className="admin-loading-bar">
            Please wait. Processing your request...
          </div>
        )}

        {/* =================================
            OVERVIEW
        ================================= */}

        {activeTab === 'Overview' && (
          <section className="admin-content">

            <div className="admin-welcome">
              <div>
                <p>WELCOME TO YOUR ADMIN PANEL</p>

                <h2>
                  Church Administration Dashboard
                </h2>

                <p>
                  Manage members, bookings, church activities,
                  contributions and photographs from one place.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchOverview}
                disabled={loading}
              >
                ↻ Refresh Dashboard
              </button>
            </div>

            <h2>Church Statistics</h2>

            <div className="admin-cards">

              <div className="admin-card">
                <span>👥</span>
                <h3>Registered Members</h3>
                <strong>{members.length}</strong>
              </div>

              <div className="admin-card">
                <span>📅</span>
                <h3>Booking Requests</h3>
                <strong>{bookings.length}</strong>
              </div>

              <div className="admin-card">
                <span>⛪</span>
                <h3>Church Events</h3>
                <strong>{events.length}</strong>
              </div>

              <div className="admin-card">
                <span>📢</span>
                <h3>Announcements</h3>
                <strong>{announcements.length}</strong>
              </div>

              <div className="admin-card">
                <span>💰</span>
                <h3>Total Contributions</h3>
                <strong>
                  KSh {formatMoney(totalPayments)}
                </strong>
              </div>

            </div>

            <div className="admin-panel">
              <h2>Quick Actions</h2>

              <div className="admin-quick-actions">

                <button
                  type="button"
                  onClick={() => setActiveTab('Members')}
                >
                  👥 View Members
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('Bookings')}
                >
                  📅 Manage Bookings
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('Church Events')}
                >
                  ⛪ Create Event
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('Announcements')}
                >
                  📢 New Announcement
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('Payments')}
                >
                  💰 Manage Payments
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('Gallery')}
                >
                  🖼️ Manage Gallery
                </button>

              </div>
            </div>

          </section>
        )}

        {/* =================================
            MEMBERS
        ================================= */}

        {activeTab === 'Members' && (
          <section className="admin-content">

            <h2>Registered Church Members</h2>

            <button
              type="button"
              onClick={fetchMembers}
              disabled={loading}
            >
              ↻ Refresh Members
            </button>

            <h3>Total Members: {members.length}</h3>

            <div className="admin-table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Full Name</th>
                    <th>Email Address</th>
                    <th>Registration Date</th>
                  </tr>
                </thead>

                <tbody>
                  {members.length === 0 ? (
                    <tr>
                      <td colSpan="3">
                        No registered members found.
                      </td>
                    </tr>
                  ) : (
                    members.map(member => (
                      <tr key={member.id}>
                        <td>
                          {member.full_name || 'Not provided'}
                        </td>

                        <td>
                          {member.email || 'N/A'}
                        </td>

                        <td>
                          {member.created_at
                            ? new Date(
                                member.created_at
                              ).toLocaleDateString()
                            : 'N/A'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </section>
        )}

        {/* =================================
            BOOKINGS
        ================================= */}

        {activeTab === 'Bookings' && (
          <section className="admin-content">

            <h2>Church Booking Requests</h2>

            <p>
              Review, approve or reject requests submitted
              through the church website.
            </p>

            <button
              type="button"
              onClick={fetchBookings}
              disabled={loading}
            >
              ↻ Refresh Bookings
            </button>

            <h3>Total Requests: {bookings.length}</h3>

            <div className="admin-table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Service</th>
                    <th>Date</th>
                    <th>Information</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan="7">
                        No booking requests available.
                      </td>
                    </tr>
                  ) : (
                    bookings.map(booking => (
                      <tr key={booking.id}>
                        <td>{booking.full_name}</td>

                        <td>{booking.phone}</td>

                        <td>{booking.service_type}</td>

                        <td>{booking.preferred_date}</td>

                        <td>
                          {booking.additional_info || 'None'}
                        </td>

                        <td>
                          <span className={
                            booking.status === 'Approved'
                              ? 'status-approved'
                              : booking.status === 'Rejected'
                                ? 'status-rejected'
                                : 'status-pending'
                          }>
                            {booking.status || 'Pending'}
                          </span>
                        </td>

                        <td>
                          {booking.status === 'Pending' ? (
                            <div className="admin-actions">

                              <button
                                type="button"
                                disabled={loading}
                                onClick={() =>
                                  updateBookingStatus(
                                    booking.id,
                                    'Approved'
                                  )
                                }
                              >
                                Approve
                              </button>

                              <button
                                type="button"
                                disabled={loading}
                                onClick={() =>
                                  updateBookingStatus(
                                    booking.id,
                                    'Rejected'
                                  )
                                }
                              >
                                Reject
                              </button>

                            </div>
                          ) : (
                            'Processed'
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </section>
        )}

        {/* =================================
            CHURCH EVENTS
        ================================= */}

        {activeTab === 'Church Events' && (
          <section className="admin-content">

            <h2>Create a Church Event</h2>

            <form
              className="booking-form"
              onSubmit={addEvent}
            >

              <label>
                Event Title

                <input
                  name="title"
                  value={eventForm.title}
                  onChange={e =>
                    updateForm(setEventForm, e)
                  }
                  required
                />
              </label>

              <label>
                Description

                <textarea
                  name="description"
                  value={eventForm.description}
                  onChange={e =>
                    updateForm(setEventForm, e)
                  }
                  rows="4"
                />
              </label>

              <label>
                Event Date

                <input
                  type="date"
                  name="event_date"
                  value={eventForm.event_date}
                  onChange={e =>
                    updateForm(setEventForm, e)
                  }
                  required
                />
              </label>

              <label>
                Event Time

                <input
                  type="time"
                  name="event_time"
                  value={eventForm.event_time}
                  onChange={e =>
                    updateForm(setEventForm, e)
                  }
                />
              </label>

              <label>
                Location

                <input
                  name="location"
                  value={eventForm.location}
                  onChange={e =>
                    updateForm(setEventForm, e)
                  }
                  placeholder="FGCK Kamakwa Church"
                />
              </label>

              <button type="submit" disabled={loading}>
                Publish Church Event
              </button>

            </form>

            <hr />

            <h2>Existing Church Events</h2>

            <button
              type="button"
              onClick={fetchEvents}
              disabled={loading}
            >
              ↻ Refresh Events
            </button>

            <div className="admin-table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Location</th>
                    <th>Visibility</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {events.length === 0 ? (
                    <tr>
                      <td colSpan="6">
                        No church events available.
                      </td>
                    </tr>
                  ) : (
                    events.map(event => (
                      <tr key={event.id}>
                        <td>
                          <strong>{event.title}</strong>
                          <p>{event.description}</p>
                        </td>

                        <td>{event.event_date}</td>

                        <td>
                          {event.event_time || 'Not set'}
                        </td>

                        <td>
                          {event.location || 'Not set'}
                        </td>

                        <td>
                          {event.is_published
                            ? 'Published'
                            : 'Hidden'}
                        </td>

                        <td>
                          <div className="admin-actions">

                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => toggleEvent(event)}
                            >
                              {event.is_published
                                ? 'Hide'
                                : 'Publish'}
                            </button>

                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => deleteEvent(event.id)}
                            >
                              Delete
                            </button>

                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </section>
        )}

        {/* =================================
            ANNOUNCEMENTS
        ================================= */}

        {activeTab === 'Announcements' && (
          <section className="admin-content">

            <h2>Create Church Announcement</h2>

            <form
              className="booking-form"
              onSubmit={addAnnouncement}
            >

              <label>
                Announcement Title

                <input
                  name="title"
                  value={announcementForm.title}
                  onChange={e =>
                    updateForm(setAnnouncementForm, e)
                  }
                  required
                />
              </label>

              <label>
                Category

                <select
                  name="category"
                  value={announcementForm.category}
                  onChange={e =>
                    updateForm(setAnnouncementForm, e)
                  }
                >
                  <option value="General">General</option>
                  <option value="Prayer">Prayer</option>
                  <option value="Youth">Youth</option>
                  <option value="Worship">Worship</option>
                  <option value="Conference">Conference</option>
                  <option value="Fundraising">Fundraising</option>
                </select>
              </label>

              <label>
                Announcement Message

                <textarea
                  name="message"
                  value={announcementForm.message}
                  onChange={e =>
                    updateForm(setAnnouncementForm, e)
                  }
                  rows="5"
                  required
                />
              </label>

              <button type="submit" disabled={loading}>
                Publish Announcement
              </button>

            </form>

            <hr />

            <h2>Existing Announcements</h2>

            <button
              type="button"
              onClick={fetchAnnouncements}
              disabled={loading}
            >
              ↻ Refresh Announcements
            </button>

            <div className="admin-table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Message</th>
                    <th>Visibility</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {announcements.length === 0 ? (
                    <tr>
                      <td colSpan="5">
                        No announcements available.
                      </td>
                    </tr>
                  ) : (
                    announcements.map(item => (
                      <tr key={item.id}>
                        <td>{item.title}</td>

                        <td>{item.category}</td>

                        <td>{item.message}</td>

                        <td>
                          {item.is_published
                            ? 'Published'
                            : 'Hidden'}
                        </td>

                        <td>
                          <div className="admin-actions">

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          toggleGalleryImage(item)
                        }
                      >
                        {item.is_published
                          ? 'Hide Photo'
                          : 'Publish Photo'}
                      </button>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          deleteGalleryImage(item)
                        }
                      >
                        Delete Photo
                      </button>

                    </div>

                  </div>

                </article>
              ))}

            </div>

          </section>
        )}

              {/* FOOTER */}

        <footer className="admin-footer">
          <p>
            © {new Date().getFullYear()} FGCK Nyeri LCA,
            Kamakwa Branch.
          </p>

          <small>
            Church Administration System
          </small>
        </footer>

      </main>

    </div>
  )
}

export default AdminDashboard
        
