
import { useState, useEffect, useCallback } from 'react'
import './App.css'

import Auth from './Auth'
import AdminLogin from './AdminLogin'
import { supabase } from './supabaseClient'
import MpesaPayment from './MpesaPayment'
import MemberPortal from './MemberPortal'
import PasswordRecovery from './PasswordRecovery'

function App() {
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'

  // =====================================
  // MEMBER AUTHENTICATION
  // =====================================

  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  // =====================================
  // PUBLIC CHURCH CONTENT
  // =====================================

  const [churchEvents, setChurchEvents] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [gallery, setGallery] = useState([])

  const [contentError, setContentError] = useState('')
  const [contentLoading, setContentLoading] = useState(true)
  const [galleryLoading, setGalleryLoading] = useState(true)
  const [galleryError, setGalleryError] = useState('')

  // =====================================
  // MEMBER SESSION
  // =====================================

  useEffect(() => {
    let mounted = true

    async function loadSession() {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (!mounted) return

        if (error) {
          console.error('Session error:', error)
        }

        setSession(data?.session || null)
      } catch (error) {
        console.error('Unable to check session:', error)
      } finally {
        if (mounted) {
          setAuthLoading(false)
        }
      }
    }

    loadSession()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return

      setSession(newSession)

      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true)
      }

      if (event === 'SIGNED_OUT') {
        setPasswordRecovery(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // =====================================
  // LOAD CHURCH EVENTS
  // =====================================

  const loadEvents = useCallback(async () => {
    const { data, error } = await supabase
      .from('church_events')
      .select('*')
      .eq('is_published', true)
      .order('event_date', { ascending: true })

    if (error) {
      console.error('Events error:', error)
      throw error
    }

    setChurchEvents(data || [])
  }, [])

  // =====================================
  // LOAD ANNOUNCEMENTS
  // =====================================

  const loadAnnouncements = useCallback(async () => {
    const { data, error } = await supabase
      .from('church_announcements')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Announcements error:', error)
      throw error
    }

    setAnnouncements(data || [])
  }, [])

  // =====================================
  // LOAD PRIVATE SUPABASE GALLERY
  // =====================================

  const loadGallery = useCallback(async () => {
    setGalleryLoading(true)
    setGalleryError('')

    try {
      const { data: photos, error } = await supabase
        .from('church_gallery')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false })

      if (error) {
        throw error
      }

      const photosWithUrls = await Promise.all(
        (photos || []).map(async (photo) => {
          const path = photo.storage_path?.trim()

          if (!path) {
            console.warn(
              'Missing storage path for:',
              photo.title
            )

            return {
              ...photo,
              display_url: null,
              image_error: 'Missing storage path'
            }
          }

          const { data, error: storageError } = await supabase
            .storage
            .from('church-gallery')
            .createSignedUrl(path, 3600)

          if (storageError) {
            console.error(
              `Could not load gallery image ${photo.title}:`,
              storageError
            )

            return {
              ...photo,
              display_url: null,
              image_error: storageError.message
            }
          }

          return {
            ...photo,
            display_url: data?.signedUrl || null,
            image_error: null
          }
        })
      )

      setGallery(photosWithUrls)

      const failedImages = photosWithUrls.filter(
        photo => !photo.display_url
      )

      if (failedImages.length > 0) {
        setGalleryError(
          `${failedImages.length} published photograph(s) could not be displayed. Check the browser console for details.`
        )
      }

      console.log(
        'Church gallery loaded:',
        photosWithUrls.length,
        'photographs'
      )
    } catch (error) {
      console.error('Gallery loading failed:', error)

      setGallery([])
      setGalleryError(
        error.message || 'Unable to load church gallery.'
      )
    } finally {
      setGalleryLoading(false)
    }
  }, [])

  // =====================================
  // LOAD ALL PUBLIC CONTENT
  // =====================================

  useEffect(() => {
    let mounted = true

    async function loadContent() {
      setContentLoading(true)
      setContentError('')

      const results = await Promise.allSettled([
        loadEvents(),
        loadAnnouncements()
      ])

      if (!mounted) return

      const errors = results
        .filter(result => result.status === 'rejected')
        .map(result => result.reason?.message || 'Content loading failed')

      if (errors.length > 0) {
        setContentError(errors.join('; '))
      }

      setContentLoading(false)
    }

    loadContent()
    loadGallery()

    return () => {
      mounted = false
    }
  }, [loadEvents, loadAnnouncements, loadGallery])

  // =====================================
  // BOOKING FORM
  // =====================================

  async function handleBooking(event) {
    event.preventDefault()

    const form = event.currentTarget
    const formData = new FormData(form)

    const booking = {
      full_name: formData.get('full_name')?.trim(),
      phone: formData.get('phone')?.trim(),
      email: formData.get('email')?.trim() || null,
      service_type: formData.get('service_type'),
      preferred_date: formData.get('preferred_date'),
      additional_info:
        formData.get('additional_info')?.trim() || null,
      status: 'Pending',
      user_id: session?.user?.id || null
    }

    try {
      const { error } = await supabase
        .from('booking_requests')
        .insert([booking])

      if (error) throw error

      alert('Your booking request was submitted successfully!')

      form.reset()
    } catch (error) {
      console.error('Booking error:', error)

      alert(
        error.message || 'Booking submission failed.'
      )
    }
  }

  // =====================================
  // ADMIN LOGIN ROUTE
  // =====================================

  if (currentPath === '/admin') {
    return <AdminLogin />
  }

  // =====================================
  // MEMBER PORTAL ROUTE
  // =====================================

  if (currentPath === '/member') {
    if (authLoading) {
      return <h2>Checking your account...</h2>
    }

    if (passwordRecovery) {
      return (
        <PasswordRecovery
          onComplete={() => {
            setPasswordRecovery(false)
          }}
        />
      )
    }

    if (session) {
      return <MemberPortal session={session} />
    }

    return (
      <Auth
        onAuthSuccess={() => {
          window.location.href = '/member'
        }}
      />
    )
  }

  // =====================================
  // PUBLIC WEBSITE
  // =====================================

  return (
    <div className="website">

      {/* NAVIGATION */}

      <header className="navbar">

        <a href="#home" className="logo">

          <img
            className="logo-image"
            src="/images/kamakwa-worship-centre-logo.jpg"
            alt="FGCK Kamakwa Church Logo"
          />

          <span>
            <strong>FGCK NYERI LCA</strong>
            <small>KAMAKWA BRANCH</small>
          </span>

        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#about">About Us</a>
          <a href="#ministries">Ministries</a>
          <a href="#events">Events</a>
          <a href="#announcements">Announcements</a>
          <a href="#gallery">Gallery</a>
          <a href="#booking">Bookings</a>
          <a href="#contact">Contact</a>
          <a href="/member">Member Login</a>
          <a href="/admin" className="admin-login-link">
  Admin Login
</a>
          <a href="#mpesa-payment">Give / M-Pesa</a>
        </nav>

      </header>

      <main>

        {/* HERO SECTION */}

        <section className="hero" id="home">

          <div className="hero-content">

            <p className="eyebrow">
              WELCOME TO OUR CHURCH
            </p>

            <h1>
              A Place of Faith, Hope and <span>Love</span>
            </h1>

            <p>
              Welcome to FGCK Nyeri LCA, Kamakwa Branch.
              Join us as we worship God, grow in faith and serve our community.
            </p>

            <div className="hero-buttons">

              <a href="#about" className="button gold-button">
                Discover Our Church
              </a>

              <a href="#booking" className="button outline-button">
                Book a Session
              </a>

            </div>

          </div>

          <div className="hero-note">

            <span>OUR SUNDAY SERVICE</span>

            <strong>8:00 AM – 1:00 PM</strong>

            <small>Every Sunday · Kamakwa, Nyeri</small>

          </div>

        </section>

        {/* ABOUT US */}

        <section className="welcome section" id="about">

          <p className="eyebrow">WHO WE ARE</p>

          <h2>Growing Together in God's Love</h2>

          <p className="section-intro">
            We are a Christian church committed to worship, prayer,
            fellowship, spiritual growth and sharing the love of Jesus Christ.
          </p>

          <div className="pastor-card">

            <img
              className="pastor-avatar"
              src="/images/Bishop-Nelson-Mbachia.jpg"
              alt="Bishop Nelson Mbachia"
            />

            <div>
              <p className="eyebrow">CHURCH LEADERSHIP</p>
              <h3>Bishop Nelson Mbachia</h3>
              <p>Senior Church Leader</p>
            </div>

          </div>

        </section>

        {/* WORSHIP SERVICES */}

        <section className="services section">

          <p className="eyebrow">JOIN US</p>

          <h2>Our Worship and Fellowship</h2>

          <div className="card-grid">

            <article className="info-card">
              <div className="card-icon">✦</div>
              <h3>Sunday Worship</h3>
              <p>
                Join us every Sunday for praise, worship, prayer
                and the Word of God.
              </p>
              <strong>8:00 AM – 1:00 PM</strong>
            </article>

            <article className="info-card">
              <div className="card-icon">♡</div>
              <h3>Prayer and Fellowship</h3>
              <p>
                Come together with other believers for prayer,
                encouragement and fellowship.
              </p>
              <a href="#booking">Request a prayer session</a>
            </article>

            <article className="info-card">
              <div className="card-icon">✝</div>
              <h3>Bible Teaching</h3>
              <p>
                Grow spiritually through the teaching and
                understanding of God's Word.
              </p>
              <a href="#contact">Get in touch</a>
            </article>

          </div>

        </section>

        {/* MINISTRIES */}

        <section className="ministries section" id="ministries">

          <p className="eyebrow">SERVING GOD TOGETHER</p>

          <h2>Our Ministries</h2>

          <div className="ministry-grid">
            <div>Worship and Praise</div>
            <div>Youth Ministry</div>
            <div>Women's Fellowship</div>
            <div>Men's Fellowship</div>
            <div>Children's Ministry</div>
            <div>Prayer Ministry</div>
          </div>

        </section>

        {/* EVENTS */}

        <section className="events section" id="events">

          <p className="eyebrow">BE PART OF OUR COMMUNITY</p>

          <h2>Upcoming Church Events</h2>

          <p className="section-intro">
            Stay connected with worship services, prayer meetings,
            conferences and special celebrations.
          </p>

          {contentError && (
            <p className="content-error">
              Unable to load some church information: {contentError}
            </p>
          )}

          {contentLoading ? (
            <p>Loading church events...</p>
          ) : churchEvents.length === 0 ? (
            <p>No upcoming events have been published yet.</p>
          ) : (
            <div className="card-grid">

              {churchEvents.map(event => (

                <article className="info-card" key={event.id}>

                  <h3>{event.title}</h3>

                  <p>{event.description}</p>

                  <p>
                    <strong>Date:</strong> {event.event_date}
                  </p>

                  <p>
                    <strong>Time:</strong>{' '}
                    {event.event_time || 'To be announced'}
                  </p>

                  <p>
                    <strong>Location:</strong>{' '}
                    {event.location || 'FGCK Kamakwa'}
                  </p>

                </article>

              ))}

            </div>
          )}

        </section>

        {/* ANNOUNCEMENTS */}

        <section className="announcements section" id="announcements">

          <p className="eyebrow">STAY INFORMED</p>

          <h2>Church Announcements</h2>

          <p className="section-intro">
            Important notices, programmes and updates from FGCK Kamakwa.
          </p>

          {contentLoading ? (
            <p>Loading announcements...</p>
          ) : announcements.length === 0 ? (
            <p>There are currently no published announcements.</p>
          ) : (
            <div className="card-grid">

              {announcements.map(item => (

                <article className="info-card" key={item.id}>

                  <p className="eyebrow">
                    {item.category}
                  </p>

                  <h3>{item.title}</h3>

                  <p>{item.message}</p>

                  {item.created_at && (
                    <small>
                      {new Date(item.created_at).toLocaleDateString()}
                    </small>
                  )}

                </article>

              ))}

            </div>
          )}

        </section>

        {/* DYNAMIC CHURCH PHOTO GALLERY */}

        <section className="gallery section" id="gallery">

          <p className="eyebrow">OUR CHURCH FAMILY</p>

          <h2>Moments at FGCK Kamakwa</h2>

          <p className="section-intro">
            Celebrating worship, fellowship, prayer and the
            wonderful moments we share together as a church.
          </p>

          {galleryLoading ? (
            <p>Loading church photographs...</p>
          ) : gallery.filter(photo => photo.display_url).length === 0 ? (

            <div className="gallery-empty">
              <p>
                No photographs are currently available for display.
              </p>
            </div>

          ) : (

            <div className="gallery-grid">

              {gallery
                .filter(photo => photo.display_url)
                .map(photo => (

                  <div className="gallery-item" key={photo.id}>

                    <img
                      src={photo.display_url}
                      alt={photo.title || 'FGCK Kamakwa Church'}
                      loading="lazy"
                    />

                    <div className="gallery-caption">
                      {photo.title || 'Church Moments'}
                    </div>

                  </div>

                ))}

            </div>

          )}

          {galleryError && (
            <p className="content-error">
              {galleryError}
            </p>
          )}

        </section>

        {/* BOOKINGS */}

        <section className="booking section" id="booking">

          <p className="eyebrow">WE ARE HERE FOR YOU</p>

          <h2>Make a Booking or Request</h2>

          <p className="section-intro">
            Send a request for a prayer session, wedding, church event,
            hall hire or appointment with the pastor.
            Our team will get back to you.
          </p>

          <form className="booking-form" onSubmit={handleBooking}>

            <label>
              Full Name

              <input
                type="text"
                name="full_name"
                placeholder="Enter your full name"
                minLength={2}
                maxLength={100}
                required
              />
            </label>

            <label>
              Phone Number

              <input
                type="tel"
                name="phone"
                placeholder="e.g. 0712345678"
                pattern="(\+254|254|0)?[17][0-9]{8}"
                required
              />
            </label>

            <label>
              Email Address

              <input
                type="email"
                name="email"
                placeholder="Enter your email address"
              />
            </label>

            <label>
              Type of Booking

              <select name="service_type" required defaultValue="">
                <option value="" disabled>
                  Select a service
                </option>

                <option value="Prayer Session">Prayer Session</option>
                <option value="Church Event">Church Event</option>
                <option value="Wedding">Wedding</option>
                <option value="Church Hall Hire">Church Hall Hire</option>
                <option value="Pastor Appointment">Pastor Appointment</option>
                <option value="Counselling Session">Counselling Session</option>
                <option value="Other">Other Request</option>
              </select>
            </label>

            <label>
              Preferred Date

              <input
                type="date"
                name="preferred_date"
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </label>

            <label>
              Additional Information

              <textarea
                name="additional_info"
                rows="5"
                maxLength={2000}
                placeholder="Tell us more about your request..."
              />

            </label>

            <button type="submit" className="button gold-button">
              Submit Booking Request
            </button>

            <p className="booking-note">
              Your request will be submitted securely.
              Our church administration will review it.
            </p>

          </form>

        </section>

        {/* GIVING */}

        <section className="giving section">

          <p className="eyebrow">SUPPORT THE WORK OF GOD</p>

          
<h2>Giving and Contributions</h2>

          <p>
            Your generosity helps support our ministry and church activities.
          </p>

          <a href="#mpesa-payment" className="button gold-button">
            Give with M-Pesa
          </a>

        </section>

        {/* M-PESA PAYMENT */}

        <div id="mpesa-payment">
          <MpesaPayment />
        </div>

        {/* CONTACT */}

        <section className="contact section" id="contact">

          <p className="eyebrow">
            WE WOULD LOVE TO HEAR FROM YOU
          </p>

          <h2>Visit or Contact Us</h2>

          <div className="contact-details">

            <p>
              <strong>Church:</strong> FGCK Nyeri LCA, Kamakwa Branch
            </p>

            <p>
              <strong>Location:</strong> Kamakwa, Nyeri, Kenya
            </p>

            <p>
              <strong>Church Leader:</strong> Bishop Nelson Mbachia
            </p>

            <p>
              <strong>Phone:</strong> +254 728399400
            </p>

            <p>
              <strong>Sunday Service:</strong> 8:00 AM – 1:00 PM
            </p>

          </div>

          <a
            className="button whatsapp-button"
            href="https://wa.me/254728399400"
            target="_blank"
            rel="noreferrer"
          >
            Chat with Us on WhatsApp
          </a>

        </section>

      </main>

      {/* FOOTER */}

      <footer>

        <div className="footer-logo">
          FGCK KAMAKWA
        </div>

        <p>Faith · Hope · Love</p>

        <p>
          © {new Date().getFullYear()} FGCK Nyeri LCA,
          Kamakwa Branch. All rights reserved.
        </p>

      </footer>

      {/* FLOATING WHATSAPP */}

      <a
        className="floating-whatsapp"
        href="https://wa.me/254728399400"
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with the church on WhatsApp"
      >
        WhatsApp
      </a>

    </div>
  )
}

export default App

