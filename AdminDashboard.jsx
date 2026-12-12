
import './AdminDashboard.css'
import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

const GALLERY_TABLE = 'church_gallery'
const GALLERY_BUCKET = 'church-gallery'
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

function AdminDashboard() {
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
  const [galleryForm, setGalleryForm] = useState({
    title: '',
    description: ''
  })

  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    event_date: '',
    event_time: '',
    location: ''
  })

  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    message: '',
    category: 'General'
  })

  const [paymentForm, setPaymentForm] = useState({
    member_name: '',
    phone: '',
    payment_type: 'Tithe',
    amount: '',
    payment_method: 'Cash',
    transaction_reference: '',
    payment_date: new Date().toISOString().slice(0, 10),
    notes: ''
  })

  const menu = [
    'Overview',
    'Members',
    'Bookings',
    'Church Events',
    'Announcements',
    'Payments',
    'Gallery'
  ]

  useEffect(() => {
    loadActiveTab()
  }, [activeTab])

  async function loadActiveTab() {
    if (activeTab === 'Overview') await fetchOverview()
    if (activeTab === 'Members') await fetchMembers()
    if (activeTab === 'Bookings') await fetchBookings()
    if (activeTab === 'Church Events') await fetchEvents()
    if (activeTab === 'Announcements') await fetchAnnouncements()
    if (activeTab === 'Payments') await fetchPayments()
    if (activeTab === 'Gallery') await fetchGallery()
  }

  // GENERAL HELPERS

  function showError(err) {
    console.error(err)
    setError(err?.message || 'Something went wrong.')
  }

  const formatMoney = amount =>
    Number(amount || 0).toLocaleString('en-KE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  function updateForm(setter, e) {
    const { name, value } = e.target
    setter(previous => ({
      ...previous,
      [name]: value
    }))
  }

  // OVERVIEW

  async function fetchOverview() {
    setLoading(true)
    setError('')

    try {
      const results = await Promise.all([
        supabase.from('member_profiles').select('*', { count: 'exact', head: true }),
        supabase.from('booking_requests').select('*', { count: 'exact', head: true }),
        supabase.from('church_events').select('*', { count: 'exact', head: true }),
        supabase.from('church_announcements').select('*', { count: 'exact', head: true }),
        supabase.from('church_payments').select('amount')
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
  }

  // MEMBERS

  async function fetchMembers() {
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
  }

  // BOOKINGS

  async function fetchBookings() {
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
  }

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

  // CHURCH EVENTS

  async function fetchEvents() {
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
  }

  async function addEvent(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('church_events')
        .insert([{
          ...eventForm,
          event_time: eventForm.event_time || null
        }])

      if (error) throw error

      setEventForm({
        title: '',
        description: '',
        event_date: '',
        event_time: '',
        location: ''
      })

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
        .update({ is_published: !event.is_published })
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

  // ANNOUNCEMENTS

  async function fetchAnnouncements() {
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
  }

  async function addAnnouncement(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('church_announcements')
        .insert([announcementForm])

      if (error) throw error

      setAnnouncementForm({
        title: '',
        message: '',
        category: 'General'
      })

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
        .update({ is_published: !item.is_published })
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

  // PAYMENTS

  async function fetchPayments() {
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
  }

  async function addPayment(e) {
    e.preventDefault()

    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
      setError('Enter a valid payment amount.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again.')

      const newPayment = {
        ...paymentForm,
        amount: Number(paymentForm.amount),
        phone: paymentForm.phone || null,
        transaction_reference: paymentForm.transaction_reference || null,
        notes: paymentForm.notes || null,
        recorded_by: user.id
      }

      const { error } = await supabase
        .from('church_payments')
        .insert([newPayment])

      if (error) throw error

      setPaymentForm({
        member_name: '',
        phone: '',
        payment_type: 'Tithe',
        amount: '',
        payment_method: 'Cash',
        transaction_reference: '',
        payment_date: new Date().toISOString().slice(0, 10),
        notes: ''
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

  const totalPayments = payments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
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
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)

  // GALLERY: FETCH IMAGES
  // Database table: church_gallery
  // Storage bucket: church-gallery

  async function fetchGallery() {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from(GALLERY_TABLE)
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      // Private buckets require signed URLs.
      const galleryWithUrls = await Promise.all(
        (data || []).map(async item => {
          if (!item.storage_path) {
            return { ...item, display_url: item.image_url || '' }
          }

          const { data: signedData, error: signedError } =
            await supabase.storage
              .from(GALLERY_BUCKET)
              .createSignedUrl(item.storage_path, 3600)

          if (signedError) {
            console.error('Image URL error:', signedError)
            return { ...item, display_url: item.image_url || '' }
          }

          return {
            ...item,
            display_url: signedData.signedUrl
          }
        })
      )

      setGallery(galleryWithUrls)
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  // GALLERY: UPLOAD IMAGES

  async function uploadGalleryImages(e) {
    e.preventDefault()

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

        // Upload the actual image to Supabase Storage.
        const { error: uploadError } = await supabase.storage
          .from(GALLERY_BUCKET)
          .upload(storagePath, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type
          })

        if (uploadError) throw uploadError

        uploadedPaths.push(storagePath)

        // Save image details in the DATABASE TABLE.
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

      // Remove uploaded files if database saving failed.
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

  // GALLERY: PUBLISH OR HIDE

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

  // GALLERY: DELETE

  async function deleteGalleryImage(item) {
    if (!window.confirm('Delete this gallery image permanently?')) {
      return
    }

    setLoading(true)
    setError('')

    try {
      // Delete the image file first.
      if (item.storage_path) {
        const { error: storageError } = await supabase.storage
          .from(GALLERY_BUCKET)
          .remove([item.storage_path])

        if (storageError) throw storageError
      }

      // Then delete the database record.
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

  // DASHBOARD DISPLAY

  return (
    <div className="admin-dashboard">

      <aside className="admin-sidebar">
        <h2>FGCK KAMAKWA</h2>
        <p>Administration</p>

        {menu.map(item => (
          <button
            key={item}
            className={activeTab === item ? 'active' : ''}
            onClick={() => {
              setActiveTab(item)
              setError('')
            }}
          >
            {item}
          </button>
        ))}
      </aside>

      <main className="admin-main">

        <header className="admin-header">
          <div>
            <h1>{activeTab}</h1>
            <p>FGCK Nyeri LCA, Kamakwa Branch</p>
          </div>
          <span>Admin Panel</span>
        </header>

        {error && (
          <div style={{
            color: '#b91c1c',
            background: '#fee2e2',
            padding: '12px',
            marginBottom: '15px',
            borderRadius: '6px'
          }}>
            Error: {error}
          </div>
        )}

        {loading && (
          <p style={{ color: '#64748b' }}>Please wait...</p>
        )}

        {/* OVERVIEW */}

        {activeTab === 'Overview' && (
          <>
            <div className="admin-welcome">
              <h2>Welcome to Church Administration</h2>
              <p>
                Manage church members, bookings, events,
                announcements, payments and gallery photos.
              </p>
              <button onClick={fetchOverview}>Refresh Dashboard</button>
            </div>

            <div className="admin-cards">
              <div className="admin-card">
                <h3>Registered Members</h3>
                <strong>{members.length}</strong>
              </div>

              <div className="admin-card">
                <h3>Booking Requests</h3>
                <strong>{bookings.length}</strong>
              </div>

              <div className="admin-card">
                <h3>Church Events</h3>
                <strong>{events.length}</strong>
              </div>

              <div className="admin-card">
                <h3>Announcements</h3>
                <strong>{announcements.length}</strong>
              </div>

              <div className="admin-card">
                <h3>Total Payments</h3>
                <strong>KSh {formatMoney(totalPayments)}</strong>
              </div>
            </div>
          </>
        )}

        {/* MEMBERS */}

        {activeTab === 'Members' && (
          <div className="admin-content">
            <h2>Registered Church Members</h2>
            <button onClick={fetchMembers}>Refresh Members</button>
            <h3>Total Members: {members.length}</h3>

            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Registration Date</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map(member => (
                    <tr key={member.id}>
                      <td>{member.full_name || 'Not provided'}</td>
                      <td>{member.email || 'N/A'}</td>
                      <td>
                        {member.created_at
                          ? new Date(member.created_at).toLocaleDateString()
                          : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BOOKINGS */}

        {activeTab === 'Bookings' && (
          <div className="admin-content">
            <h2>Church Booking Requests</h2>
            <button onClick={fetchBookings}>Refresh Bookings</button>
            <h3>Total Requests: {bookings.length}</h3>

            <div style={{ overflowX: 'auto' }}>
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
                  {bookings.map(booking => (
                    <tr key={booking.id}>
                      <td>{booking.full_name}</td>
                      <td>{booking.phone}</td>
                      <td>{booking.service_type}</td>
                      <td>{booking.preferred_date}</td>
                      <td>{booking.additional_info || 'None'}</td>
                      <td>{booking.status}</td>
                      <td>
                        {booking.status === 'Pending' ? (
                          <>
                            <button
                              disabled={loading}
                              onClick={() =>
                                updateBookingStatus(booking.id, 'Approved')
                              }
                            >
                              Approve
                            </button>
                            <button
                              disabled={loading}
                              onClick={() =>
                                updateBookingStatus(booking.id, 'Rejected')
                              }
                            >
                              Reject
                            </button>
                          </>
                        ) : 'Processed'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CHURCH EVENTS */}

        {activeTab === 'Church Events' && (
          <div className="admin-content">
            <h2>Create a Church Event</h2>

            <form className="booking-form" onSubmit={addEvent}>
              <label>Event Title
                <input
                  name="title"
                  value={eventForm.title}
                  onChange={e => updateForm(setEventForm, e)}
                  required
                />
              </label>

              <label>Description
                <textarea
                  name="description"
                  value={eventForm.description}
                  onChange={e => updateForm(setEventForm, e)}
                  rows="4"
                />
              </label>

              <label>Event Date
                <input
                  type="date"
                  name="event_date"
                  value={eventForm.event_date}
                  onChange={e => updateForm(setEventForm, e)}
                  required
                />
              </label>

              <label>Event Time
                <input
                  type="time"
                  name="event_time"
                  value={eventForm.event_time}
                  onChange={e => updateForm(setEventForm, e)}
                />
              </label>

              <label>Location
                <input
                  name="location"
                  value={eventForm.location}
                  onChange={e => updateForm(setEventForm, e)}
                  placeholder="FGCK Kamakwa Church"
                />
              </label>

              <button type="submit" disabled={loading}>
                Publish Church Event
              </button>
            </form>

            <hr />
            <h2>Existing Church Events</h2>
            <button onClick={fetchEvents}>Refresh Events</button>

            <div style={{ overflowX: 'auto' }}>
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
                  {events.map(event => (
                    <tr key={event.id}>
                      <td>
                        <strong>{event.title}</strong>
                        <br />
                        {event.description}
                      </td>
                      <td>{event.event_date}</td>
                      <td>{event.event_time || 'Not set'}</td>
                      <td>{event.location || 'Not set'}</td>
                      <td>
                        {event.is_published ? 'Published' : 'Hidden'}
                      </td>
                      <td>
                        <button
                          disabled={loading}
                          onClick={() => toggleEvent(event)}
                        >
                          {event.is_published ? 'Hide' : 'Publish'}
                        </button>
                        <button
                          disabled={loading}
                          onClick={() => deleteEvent(event.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS */}

        {activeTab === 'Announcements' && (
          <div className="admin-content">
            <h2>Create Church Announcement</h2>

            <form className="booking-form" onSubmit={addAnnouncement}>
              <label>Announcement Title
                <input
                  name="title"
                  value={announcementForm.title}
                  onChange={e => updateForm(setAnnouncementForm, e)}
                  required
                />
              </label>

              <label>Category
                <select
                  name="category"
                  value={announcementForm.category}
                  onChange={e => updateForm(setAnnouncementForm, e)}
                >
                  <option value="General">General</option>
                  <option value="Prayer">Prayer</option>
                  <option value="Youth">Youth</option>
                  <option value="Worship">Worship</option>
                  <option value="Conference">Conference</option>
                  <option value="Fundraising">Fundraising</option>
                </select>
              </label>

              <label>Announcement Message
                <textarea
                  name="message"
                  value={announcementForm.message}
                  onChange={e => updateForm(setAnnouncementForm, e)}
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
            <button onClick={fetchAnnouncements}>
              Refresh Announcements
            </button>

            {announcements.length === 0 ? (
              <p>No announcements have been created yet.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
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
                    {announcements.map(item => (
                      <tr key={item.id}>
                        <td>{item.title}</td>
                        <td>{item.category}</td>
                        <td>{item.message}</td>
                        <td>
                          {item.is_published ? 'Published' : 'Hidden'}
                        </td>
                        <td>
                          <button
                            disabled={loading}
                            onClick={() => toggleAnnouncement(item)}
                          >
                            {item.is_published ? 'Hide' : 'Publish'}
                          </button>
                          <button
                            disabled={loading}
                            onClick={() => deleteAnnouncement(item.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* PAYMENTS */}

        {activeTab === 'Payments' && (
          <div className="admin-content">
            <h2>Church Payments Management</h2>
            <p>Manage tithes, offerings, donations and contributions.</p>

            <div className="admin-cards">
              <div className="admin-card">
                <h3>Total Collected</h3>
                <strong>KSh {formatMoney(totalPayments)}</strong>
              </div>
              <div className="admin-card">
                <h3>Payment Records</h3>
                <strong>{payments.length}</strong>
              </div>
              <div className="admin-card">
                <h3>This Month</h3>
                <strong>KSh {formatMoney(thisMonthTotal)}</strong>
              </div>
            </div>

            <hr />
            <h2>Record a New Payment</h2>

            <form className="booking-form" onSubmit={addPayment}>
              <label>Member / Contributor Name
                <input
                  name="member_name"
                  value={paymentForm.member_name}
                  onChange={e => updateForm(setPaymentForm, e)}
                  required
                />
              </label>

              <label>Phone Number
                <input
                  type="tel"
                  name="phone"
                  value={paymentForm.phone}
                  onChange={e => updateForm(setPaymentForm, e)}
                />
              </label>

              <label>Payment Type
                <select
                  name="payment_type"
                  value={paymentForm.payment_type}
                  onChange={e => updateForm(setPaymentForm, e)}
                >
                  <option value="Tithe">Tithe</option>
                  <option value="Offering">Offering</option>
                  <option value="Donation">Donation</option>
                  <option value="Building Fund">Building Fund</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label>Amount (KSh)
                <input
                  type="number"
                  name="amount"
                  min="0.01"
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={e => updateForm(setPaymentForm, e)}
                  required
                />
              </label>

              <label>Payment Method
                <select
                  name="payment_method"
                  value={paymentForm.payment_method}
                  onChange={e => updateForm(setPaymentForm, e)}
                >
                  <option value="Cash">Cash</option>
                  <option value="M-Pesa">M-Pesa</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label>Transaction Reference
                <input
                  name="transaction_reference"
                  value={paymentForm.transaction_reference}
                  onChange={e => updateForm(setPaymentForm, e)}
                />
              </label>

              <label>Payment Date
                <input
                  type="date"
                  name="payment_date"
                  value={paymentForm.payment_date}
                  onChange={e => updateForm(setPaymentForm, e)}
                  required
                />
              </label>

              <label>Additional Notes
                <textarea
                  name="notes"
                  value={paymentForm.notes}
                  onChange={e => updateForm(setPaymentForm, e)}
                  rows="3"
                />
              </label>

              <button type="submit" disabled={loading}>
                Record Payment
              </button>
            </form>

            <hr />
            <h2>Payment Records</h2>
            <button onClick={fetchPayments}>Refresh Payments</button>

            <input
              type="search"
              value={paymentSearch}
              onChange={e => setPaymentSearch(e.target.value)}
              placeholder="Search name, type, method or reference..."
              style={{
                width: '100%',
                maxWidth: '450px',
                padding: '12px',
                margin: '15px 0'
              }}
            />

            <h3>
              Showing {filteredPayments.length} of {payments.length} records
            </h3>

            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Contributor</th>
                    <th>Phone</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Reference</th>
                    <th>Notes</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.map(payment => (
                    <tr key={payment.id}>
                      <td>{payment.payment_date}</td>
                      <td>{payment.member_name}</td>
                      <td>{payment.phone || 'N/A'}</td>
                      <td>{payment.payment_type}</td>
                      <td>KSh {formatMoney(payment.amount)}</td>
                      <td>{payment.payment_method}</td>
                      <td>{payment.transaction_reference || 'N/A'}</td>
                      <td>{payment.notes || 'N/A'}</td>
                      <td>
                        <button
                          disabled={loading}
                          onClick={() => deletePayment(payment.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* GALLERY */}

        {activeTab === 'Gallery' && (
          <div className="admin-content">
            <h2>FGCK Kamakwa Photo Gallery</h2>
            <p>
              Upload and manage photos from church services,
              worship, fellowships, conferences and other activities.
            </p>

            <form
              className="booking-form"
              onSubmit={uploadGalleryImages}
            >
              <label>Gallery Title
                <input
                  value={galleryForm.title}
                  onChange={e => setGalleryForm(previous => ({
                    ...previous,
                    title: e.target.value
                  }))}
                  placeholder="e.g. Sunday Worship"
                />
              </label>

              <label>Description
                <textarea
                  value={galleryForm.description}
                  onChange={e => setGalleryForm(previous => ({
                    ...previous,
                    description: e.target.value
                  }))}
                  placeholder="Describe these church moments"
                  rows="3"
                />
              </label>

              <label>Select Church Photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={e =>
                    setGalleryFiles(Array.from(e.target.files || []))
                  }
                  required
                />
              </label>

              <p>
                {galleryFiles.length} image(s) selected.
                Maximum 5 MB per image.
              </p>

              <button type="submit" disabled={loading}>
                {loading ? 'Uploading...' : 'Upload Photos'}
              </button>
            </form>

            <hr />

            <h2>Existing Gallery Photos</h2>
            <button
              type="button"
              onClick={fetchGallery}
              disabled={loading}
            >
              Refresh Gallery
            </button>

            {gallery.length === 0 && !loading && (
              <p>No gallery photos uploaded yet.</p>
            )}

            <div className="gallery-grid">
              {gallery.map(item => (
                <div className="gallery-item" key={item.id}>
                  {item.display_url ? (
                    <img
                      src={item.display_url}
                      alt={item.title || 'Church gallery'}
                      style={{
                        width: '100%',
                        height: '200px',
                        objectFit: 'cover',
                        borderRadius: '6px'
                      }}
                    />
                  ) : (
                    <p>Image unavailable. Check Storage permissions.</p>
                  )}

                  <div className="gallery-caption">
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                    <p>
                      {item.is_published ? 'Published' : 'Hidden'}
                    </p>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => toggleGalleryImage(item)}
                    >
                      {item.is_published ? 'Hide Photo' : 'Publish Photo'}
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => deleteGalleryImage(item)}
                    >
                      Delete Photo
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>
    </div>
  )
}

export default AdminDashboard
