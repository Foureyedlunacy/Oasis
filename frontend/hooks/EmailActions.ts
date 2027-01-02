'use server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendComplaint(_: string, form: FormData) {
  const name = String(form.get('name') ?? '').trim()
  const email = String(form.get('email') ?? '').trim()
  const message = String(form.get('message') ?? '').trim()

  if (!name || !email || !message || message.length > 5000)
    return 'Please fill in all fields (max 5000 characters).'

  const { error } = await resend.emails.send({
    from: 'Complaints <onboarding@resend.dev>',
    to: process.env.MY_EMAIL!,
    replyTo: email,
    subject: `Complaint from ${name}`,
    text: `${name} (${email})\n\n${message}`,
  })

  return error ? 'Could not send. Try again.' : 'Sent. Thank you!'
}