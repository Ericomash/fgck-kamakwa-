
import { useState } from 'react'
import { supabase } from './supabaseClient'

function MpesaPayment() {
  const [form, setForm] = useState({
    member_name: '',
    phone: '',
    payment_type: 'Tithe',
    amount: ''
  })

  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  async function handlePayment(e) {
    e.preventDefault()

    setLoading(true)
    setMessage('')
    setSuccess(false)

    try {
      // Confirm the user is signed in.
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      if (sessionError) throw sessionError

      if (!sessionData.session) {
        throw new Error(
          'Please sign in to your church member account before making a payment.'
        )
      }

      if (Number(form.amount) <= 0 ||
          !Number.isInteger(Number(form.amount))) {
        throw new Error('Enter a valid whole-number amount.')
      }

      // Call the deployed Supabase Edge Function.
      const { data, error } = await supabase.functions.invoke(
        'mpesa-stk-push',
        {
          body: {
            member_name: form.member_name,
            phone: form.phone,
            payment_type: form.payment_type,
            amount: Number(form.amount)
          }
        }
      )

      if (error) throw error

      if (!data?.success) {
        throw new Error(data?.message || 'Payment request failed.')
      }

      setSuccess(true)
      setMessage(
        data.message ||
        'M-Pesa request sent. Check your phone and enter your PIN.'
      )

    } catch (error) {
      setMessage(error.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section
      id="mpesa-payment"
      className="section"
      style={{
        background: '#f8faf7',
        padding: '60px 20px'
      }}
    >
      <div
        style={{
          maxWidth: '600px',
          margin: 'auto',
          background: '#fff',
          padding: '30px',
          borderRadius: '15px',
          boxShadow: '0 5px 25px rgba(0,0,0,0.08)'
        }}
      >
        <p className="eyebrow">SUPPORT OUR MINISTRY</p>

        <h2 style={{ textAlign: 'center' }}>
          Give Through M-Pesa
        </h2>

        <p style={{ textAlign: 'center' }}>
          Make your tithe, offering or other church contribution
          securely through M-Pesa.
        </p>

        <form onSubmit={handlePayment} className="booking-form">

          <label>Full Name
            <input
              name="member_name"
              value={form.member_name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />
          </label>

          <label>M-Pesa Phone Number
            <input
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              placeholder="0712345678"
              required
            />
          </label>

          <label>Payment Type
            <select
              name="payment_type"
              value={form.payment_type}
              onChange={handleChange}
              required
            >
              <option value="Tithe">Tithe</option>
              <option value="Offering">Offering</option>
              <option value="Thanksgiving">Thanksgiving</option>
              <option value="Building Fund">Building Fund</option>
              <option value="Welfare">Welfare</option>
              <option value="Other">Other Contribution</option>
            </select>
          </label>

          <label>Amount (KSh)
            <input
              type="number"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              placeholder="Enter amount"
              min="1"
              max="150000"
              step="1"
              required
            />
          </label>

          <button
            type="submit"
            className="button gold-button"
            disabled={loading}
            style={{ width: '100%' }}
          >
            {loading ? 'Sending Request...' : 'Pay with M-Pesa'}
          </button>

        </form>

        {message && (
          <div
            role="status"
            style={{
              marginTop: '20px',
              padding: '15px',
              borderRadius: '8px',
              background: success ? '#e7f8ec' : '#fff0f0',
              color: success ? '#176534' : '#b42318'
            }}
          >
            {message}
          </div>
        )}

        <p style={{
          textAlign: 'center',
          fontSize: '13px',
          marginTop: '20px'
        }}>
          FGCK Nyeri LCA – Kamakwa Branch
        </p>

      </div>
    </section>
  )
}

export default MpesaPayment
