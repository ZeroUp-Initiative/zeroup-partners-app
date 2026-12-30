import 'server-only'
import { sendMail } from '@/lib/mailer'
import { APP_URL } from '@/lib/app-url'
import { getAdminDb } from '@/lib/firebase/admin'

const BASE_URL = APP_URL

const sharedStyles = `
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f4f4f5; }
  .wrapper { padding: 32px 16px; }
  .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
  .header { background: #1b2540; color: #f4f0e5; padding: 36px 32px; text-align: center; }
  .header h1 { margin: 0; font-size: 24px; font-weight: 700; }
  .header p { margin: 8px 0 0; opacity: 0.85; font-size: 15px; }
  .body { padding: 32px; }
  .body p { margin: 0 0 16px; color: #444; }
  .highlight { background: #faf8f2; border-left: 4px solid #1b2540; border-radius: 4px; padding: 16px; margin: 20px 0; }
  .highlight strong { color: #1b2540; display: block; margin-bottom: 4px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; }
  .btn { display: inline-block; background: #1b2540; color: #f4f0e5 !important; text-decoration: none; padding: 13px 28px; border-radius: 8px; font-weight: 600; font-size: 15px; margin-top: 8px; }
  .footer { text-align: center; padding: 24px 32px; color: #888; font-size: 13px; border-top: 1px solid #f0f0f0; }
  .receipt { border: 1px solid #e5d6f5; border-radius: 10px; padding: 18px 22px; margin: 24px 0; background: #faf7ff; }
  .receipt-title { font-size: 12px; text-transform: uppercase; letter-spacing: 1.5px; color: #1b2540; font-weight: 700; margin-bottom: 12px; text-align: center; }
  .receipt table { width: 100%; border-collapse: collapse; }
  .receipt td { padding: 7px 0; font-size: 14px; color: #444; vertical-align: middle; border-bottom: 1px solid #efe6fb; }
  .receipt tr:last-child td { border-bottom: none; }
  .receipt td.label { color: #999; }
  .receipt td.value { text-align: right; font-weight: 600; color: #333; }
  .receipt .amount-row td { font-size: 19px; color: #1b2540; font-weight: 700; }
  .receipt .status { color: #16a34a; font-weight: 700; }
  .signoff { margin-top: 24px; color: #444; }
`

export type EmailData = Record<string, string | undefined>

// Format a value as Naira without ever producing "NaN". Accepts numbers,
// numeric strings, comma-formatted strings ("1,000"), or "₦1,000" — anything
// non-numeric falls back to 0.
function formatNaira(value: unknown): string {
  const n =
    typeof value === 'number'
      ? value
      : parseFloat(String(value ?? '').replace(/[^0-9.]/g, ''))
  return `₦${(Number.isFinite(n) ? n : 0).toLocaleString()}`
}

const templates: Record<string, (data: EmailData) => { subject: string; html: string }> = {
  custom: ({ name, subject: _subject, body }) => ({
    subject: _subject ?? 'A message from ZeroUp Partners',
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header"><h1>ZeroUp Partners</h1></div>
        <div class="body">
          <p>Hi ${name ?? 'Partner'},</p>
          ${(body ?? '').split('\n').map((line: string) => `<p>${line}</p>`).join('')}
          <a href="${BASE_URL}/dashboard" class="btn">Go to Dashboard</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  project_submitted: ({ name, title }) => ({
    subject: `📋 Project Received: "${title}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>📋 Submission Received!</h1>
          <p>Thank you for submitting your project.</p>
        </div>
        <div class="body">
          <p>Hi ${name},</p>
          <p>We've received your project submission and it's now pending review by our team.</p>
          <div class="highlight">
            <strong>Project</strong>
            ${title}
          </div>
          <p>Our team will review your submission within <strong>3–5 business days</strong>. You'll receive an email as soon as a decision is made.</p>
          <p>In the meantime, feel free to explore the platform and contribute to existing projects.</p>
          <a href="${BASE_URL}/projects" class="btn">View Live Projects</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  project_approved: ({ name, title, notes }) => ({
    subject: `🎉 Your Project Has Been Approved — "${title}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>🎉 Project Approved!</h1>
          <p>Your project is now live on the platform.</p>
        </div>
        <div class="body">
          <p>Hi ${name},</p>
          <p>Congratulations! Your project has been reviewed and <strong>approved</strong>. It's now publicly visible and open for contributions.</p>
          <div class="highlight">
            <strong>Project</strong>
            ${title}
          </div>
          ${notes ? `<div class="highlight"><strong>Note from our team</strong>${notes}</div>` : ''}
          <p>Partners can now discover and contribute to your project. Share the link to spread the word!</p>
          <a href="${BASE_URL}/projects" class="btn">View Your Project</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  contribution_submitted: ({ name, amount, description, date }) => ({
    subject: `📬 Contribution Received — ${formatNaira(amount)}`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>📬 Contribution Received!</h1>
          <p>We've received your contribution and it's under review.</p>
        </div>
        <div class="body">
          <p>Hi ${name},</p>
          <p>Thank you! Your contribution has been logged and is now pending verification by our team. You'll receive another email once it's approved.</p>
          <div class="highlight">
            <strong>Amount</strong>
            ${formatNaira(amount)}
          </div>
          ${description ? `<div class="highlight"><strong>Description</strong>${description}</div>` : ''}
          ${date ? `<div class="highlight"><strong>Date</strong>${date}</div>` : ''}
          <p>If you have any questions about your contribution, please don't hesitate to reach out.</p>
          <a href="${BASE_URL}/dashboard/transactions" class="btn">View My Contributions</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  welcome: ({ name }) => ({
    subject: '🎉 Welcome to ZeroUp Partners!',
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>Welcome to ZeroUp Partners! 🌟</h1>
          <p>We're thrilled to have you on board.</p>
        </div>
        <div class="body">
          <p>Hi ${name},</p>
          <p>Thank you for joining the ZeroUp Initiative! You're now part of a community of change-makers making a real difference.</p>
          <div class="highlight"><strong>What you can do</strong>Log contributions, track your impact, earn Dreamers Coins, and unlock achievements.</div>
          <p>Ready to make your first contribution?</p>
          <a href="${BASE_URL}/dashboard" class="btn">Go to Dashboard</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  contribution_approved: ({ name, amount, projectTitle, date, receiptNo }) => ({
    subject: `✅ Your ${formatNaira(amount)} contribution to education is confirmed`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>Thank you for investing in education</h1>
          <p>Your contribution has been verified and confirmed.</p>
        </div>
        <div class="body">
          <p>Hi ${name},</p>
          <p>Your contribution has been verified and <strong>confirmed</strong>. On behalf of every learner whose future you're helping build — thank you.</p>
          <p>You haven't simply made a donation; you've made an <strong>investment in education</strong> — and in the belief that opportunity should reach further than circumstance allows. That conviction is exactly what moves this mission forward, and we're honoured to have you as a partner in it.</p>
          <div class="receipt">
            <div class="receipt-title">Receipt</div>
            <table>
              ${receiptNo ? `<tr><td class="label">Receipt No.</td><td class="value">${receiptNo}</td></tr>` : ''}
              <tr class="amount-row"><td class="label">Amount</td><td class="value">${formatNaira(amount)}</td></tr>
              ${projectTitle ? `<tr><td class="label">Project</td><td class="value">${projectTitle}</td></tr>` : ''}
              ${date ? `<tr><td class="label">Date</td><td class="value">${date}</td></tr>` : ''}
              <tr><td class="label">Status</td><td class="value status">Confirmed &#10003;</td></tr>
            </table>
          </div>
          <p>Every naira you entrust to us is held and disbursed <strong>custodially through PACSDA</strong>, so your funds reach the cause exactly as intended — fully accounted for, every step of the way.</p>
          <p>You can track your impact, watch your partnership grow, and earn Dreamers rewards anytime from your dashboard.</p>
          <a href="${BASE_URL}/dashboard" class="btn">View My Dashboard</a>
          <p class="signoff">With gratitude,<br /><strong>The ZeroUp Partners Team</strong></p>
        </div>
        <div class="footer"><p>ZeroUp Partners · Investing in Education, Together</p></div>
      </div></div></body></html>
    `,
  }),

  admin_project_submitted: ({ submitterName, submitterEmail, title, category, location, fundingGoal }) => ({
    subject: `📋 New Project Submission: "${title}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>📋 New Project Submitted</h1>
          <p>A partner has submitted a project for review.</p>
        </div>
        <div class="body">
          <p>A new project has been submitted and is awaiting your review.</p>
          <div class="highlight">
            <strong>Project Title</strong>
            ${title}
          </div>
          ${category ? `<div class="highlight"><strong>Category</strong>${category}</div>` : ''}
          ${location ? `<div class="highlight"><strong>Location</strong>${location}</div>` : ''}
          ${fundingGoal ? `<div class="highlight"><strong>Funding Goal</strong>₦${Number(fundingGoal).toLocaleString()}</div>` : ''}
          <div class="highlight">
            <strong>Submitted By</strong>
            ${submitterName || 'Unknown'} ${submitterEmail ? `(${submitterEmail})` : ''}
          </div>
          <a href="${BASE_URL}/admin/projects" class="btn">Review in Admin Panel</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Admin Notification</p></div>
      </div></div></body></html>
    `,
  }),

  admin_contribution_submitted: ({ partnerName, partnerEmail, amount, projectTitle, date }) => ({
    subject: `💰 New Contribution Logged — ${formatNaira(amount)}`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>💰 New Contribution Logged</h1>
          <p>A partner has logged a new contribution for review.</p>
        </div>
        <div class="body">
          <p>A new contribution has been submitted and is pending your approval.</p>
          <div class="highlight">
            <strong>Amount</strong>
            ${formatNaira(amount)}
          </div>
          ${projectTitle ? `<div class="highlight"><strong>Project</strong>${projectTitle}</div>` : ''}
          ${date ? `<div class="highlight"><strong>Date</strong>${date}</div>` : ''}
          <div class="highlight">
            <strong>Partner</strong>
            ${partnerName || 'Unknown'} ${partnerEmail ? `(${partnerEmail})` : ''}
          </div>
          <a href="${BASE_URL}/admin/transactions" class="btn">Review in Admin Panel</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Admin Notification</p></div>
      </div></div></body></html>
    `,
  }),

  project_rejected: ({ name, title, notes }) => ({
    subject: `Update on Your Project Submission — "${title}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header" style="background: linear-gradient(135deg, #64748b, #475569);">
          <h1>Project Submission Update</h1>
          <p>We've reviewed your project submission.</p>
        </div>
        <div class="body">
          <p>Hi ${name},</p>
          <p>Thank you for submitting your project. After careful review, we were unable to approve it at this time.</p>
          <div class="highlight">
            <strong>Project</strong>
            ${title}
          </div>
          ${notes ? `<div class="highlight"><strong>Feedback from our team</strong>${notes}</div>` : `<p>If you'd like more information about this decision, please reach out to our team directly.</p>`}
          <p>You're welcome to address any concerns and resubmit your project in the future. We encourage you to keep making an impact!</p>
          <a href="${BASE_URL}/dashboard" class="btn">Go to Dashboard</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  contribution_rejected: ({ name, amount, projectTitle, rejectionReason }) => ({
    subject: `Update on Your Contribution — ${formatNaira(amount)}`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header" style="background: linear-gradient(135deg, #64748b, #475569);">
          <h1>Contribution Review Update</h1>
          <p>We've reviewed your contribution.</p>
        </div>
        <div class="body">
          <p>Hi ${name},</p>
          <p>Thank you for your contribution. After careful review, we were unable to approve it at this time.</p>
          <div class="highlight">
            <strong>Amount</strong>
            ${formatNaira(amount)}
          </div>
          ${projectTitle ? `<div class="highlight"><strong>Project</strong>${projectTitle}</div>` : ''}
          ${rejectionReason ? `<div class="highlight"><strong>Reason</strong>${rejectionReason}</div>` : `<p>If you'd like more information about this decision, please reach out to our team directly.</p>`}
          <p>We appreciate your support and encourage you to try contributing again or explore other ways to make an impact!</p>
          <a href="${BASE_URL}/projects" class="btn">View More Projects</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  milestone_reached: ({ name, milestoneLabel, contributorCount, isDreamer, drAmount, claimUrl }) => ({
    subject: `🎉 Milestone Hit: ${milestoneLabel}!`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>🎉 We Just Hit ${milestoneLabel}!</h1>
          <p>And you're one of the partners who made it happen.</p>
        </div>
        <div class="body">
          <p>Hi ${name},</p>
          <p>Thanks to ${contributorCount ? `<strong>${contributorCount} partners</strong> like you` : 'partners like you'}, ZeroUp Partners just crossed <strong>${milestoneLabel}</strong>. This wouldn't have happened without your support.</p>
          <div class="highlight">
            <strong>Your reward</strong>
            ${isDreamer === 'true' ? `A milestone badge + ${Number(drAmount || 0).toLocaleString()} DR in your Dreamer Dash wallet` : 'A milestone badge'}
          </div>
          <p>Head over and claim it — it only takes a second.</p>
          <a href="${claimUrl ?? `${BASE_URL}/badges`}" class="btn">Claim Your Badge</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  school_application_submitted: ({ schoolName, contactName }) => ({
    subject: `📋 Application Received — ${schoolName}`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>📋 Application Received!</h1>
          <p>Thank you for applying to partner with ZeroUp.</p>
        </div>
        <div class="body">
          <p>Hi ${contactName ?? 'there'},</p>
          <p>We've received your school's application to become a ZeroUp partner school.</p>
          <div class="highlight">
            <strong>School</strong>
            ${schoolName}
          </div>
          <p>Our team will review your application and get back to you shortly. Once approved, you'll be able to submit Education Cases — real, specific needs we can help find partners for.</p>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  admin_school_application_submitted: ({ schoolName, contactName, contactEmail }) => ({
    subject: `📋 New School Application: "${schoolName}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>📋 New School Application</h1>
          <p>A school has applied to partner with ZeroUp.</p>
        </div>
        <div class="body">
          <p>A new school application is awaiting your review.</p>
          <div class="highlight">
            <strong>School</strong>
            ${schoolName}
          </div>
          <div class="highlight">
            <strong>Contact</strong>
            ${contactName || 'Unknown'} ${contactEmail ? `(${contactEmail})` : ''}
          </div>
          <a href="${BASE_URL}/admin/cases" class="btn">Review in Admin Panel</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Admin Notification</p></div>
      </div></div></body></html>
    `,
  }),

  school_approved: ({ contactName, schoolName }) => ({
    subject: `🎉 ${schoolName} is Now a ZeroUp Partner School`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>🎉 Application Approved!</h1>
          <p>Welcome to the ZeroUp partner network.</p>
        </div>
        <div class="body">
          <p>Hi ${contactName ?? 'there'},</p>
          <p>Great news — <strong>${schoolName}</strong> has been approved as a ZeroUp partner school. You can now submit Education Cases for students and needs at your school, and our team will work to find partners to support them.</p>
          <a href="${BASE_URL}/dashboard" class="btn">Submit Your First Case</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  school_rejected: ({ contactName, schoolName, notes }) => ({
    subject: `Update on Your ZeroUp Partner Application — ${schoolName}`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header" style="background: linear-gradient(135deg, #64748b, #475569);">
          <h1>Application Update</h1>
          <p>We've reviewed your school's application.</p>
        </div>
        <div class="body">
          <p>Hi ${contactName ?? 'there'},</p>
          <p>Thank you for applying to partner with ZeroUp on behalf of <strong>${schoolName}</strong>. After review, we're unable to approve the application at this time.</p>
          ${notes ? `<div class="highlight"><strong>Feedback from our team</strong>${notes}</div>` : ''}
          <p>Please reach out if you'd like more information, or feel free to reapply once any concerns are addressed.</p>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  case_update: ({ contactName, message, trackUrl }) => ({
    subject: 'ZeroUp has written to you',
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header"><h1>An update on your letter</h1></div>
        <div class="body">
          <p>Hi ${contactName ?? 'there'},</p>
          <div class="highlight">${message ?? ''}</div>
          <a href="${trackUrl}" class="btn">Open your private page</a>
          <p style="margin-top:20px">You can read everything and write back there. Please keep this link to yourself.</p>
        </div>
        <div class="footer">ZeroUp Initiative</div>
      </div></div></body></html>`,
  }),

  case_needs_info: ({ contactName, schoolName, caseTitle, notes }) => ({
    subject: `More Info Needed — "${caseTitle}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>A Little More Info Needed</h1>
          <p>We're reviewing your submitted case.</p>
        </div>
        <div class="body">
          <p>Hi ${contactName ?? schoolName ?? 'there'},</p>
          <p>We're working on verifying your case and need a bit more information before we can proceed.</p>
          <div class="highlight">
            <strong>Case</strong>
            ${caseTitle}
          </div>
          ${notes ? `<div class="highlight"><strong>What we need</strong>${notes}</div>` : ''}
          <a href="${BASE_URL}/dashboard" class="btn">Update Your Case</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  case_verified: ({ contactName, schoolName, caseTitle }) => ({
    subject: `✅ Case Verified — "${caseTitle}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>✅ Case Verified!</h1>
          <p>We're preparing this case for partnership.</p>
        </div>
        <div class="body">
          <p>Hi ${contactName ?? schoolName ?? 'there'},</p>
          <p>Good news — we've verified your case and are preparing it to go live for partner funding.</p>
          <div class="highlight">
            <strong>Case</strong>
            ${caseTitle}
          </div>
          <p>We'll let you know as soon as it's published and open for partnership.</p>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  case_published: ({ contactName, schoolName, caseTitle, projectUrl }) => ({
    subject: `🎉 Your Case is Live — "${caseTitle}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>🎉 Your Case is Now Live!</h1>
          <p>Partners can now support this case directly.</p>
        </div>
        <div class="body">
          <p>Hi ${contactName ?? schoolName ?? 'there'},</p>
          <p>Your case has been published as a project on ZeroUp Partners and is now open for partner funding.</p>
          <div class="highlight">
            <strong>Case</strong>
            ${caseTitle}
          </div>
          <a href="${projectUrl ?? `${BASE_URL}/projects`}" class="btn">View the Live Project</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  admin_case_outcome_submitted: ({ schoolName, caseTitle }) => ({
    subject: `📸 Outcome Update Submitted — "${caseTitle}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>📸 Outcome Update Submitted</h1>
          <p>A school has reported back on a funded case.</p>
        </div>
        <div class="body">
          <p>A school has submitted an outcome update, awaiting your review before it goes public.</p>
          <div class="highlight">
            <strong>Case</strong>
            ${caseTitle}
          </div>
          <div class="highlight">
            <strong>School</strong>
            ${schoolName}
          </div>
          <a href="${BASE_URL}/admin/cases" class="btn">Review in Admin Panel</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Admin Notification</p></div>
      </div></div></body></html>
    `,
  }),

  case_outcome_published: ({ contactName, schoolName, caseTitle, projectUrl }) => ({
    subject: `✅ Your Outcome Update is Live — "${caseTitle}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header">
          <h1>✅ Outcome Published!</h1>
          <p>Partners can now see the impact of their support.</p>
        </div>
        <div class="body">
          <p>Hi ${contactName ?? schoolName ?? 'there'},</p>
          <p>Thank you for closing the loop — your outcome update is now visible to every partner who supported this case.</p>
          <div class="highlight">
            <strong>Case</strong>
            ${caseTitle}
          </div>
          <a href="${projectUrl ?? `${BASE_URL}/projects`}" class="btn">View the Live Project</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  case_rejected: ({ contactName, schoolName, caseTitle, notes }) => ({
    subject: `Update on Your Submitted Case — "${caseTitle}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header" style="background: linear-gradient(135deg, #64748b, #475569);">
          <h1>Case Review Update</h1>
          <p>We've reviewed your submitted case.</p>
        </div>
        <div class="body">
          <p>Hi ${contactName ?? schoolName ?? 'there'},</p>
          <p>Thank you for submitting this case. After careful review, we're unable to verify and publish it at this time.</p>
          <div class="highlight">
            <strong>Case</strong>
            ${caseTitle}
          </div>
          ${notes ? `<div class="highlight"><strong>Reason</strong>${notes}</div>` : ''}
          <a href="${BASE_URL}/dashboard" class="btn">Go to My Cases</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  organization_invite: ({ contactName, orgName, activateUrl, hours }) => ({
    subject: `Activate ${orgName} on ZeroUp Partners`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header"><h1>You're invited</h1><p>${orgName} on ZeroUp Partners</p></div>
        <div class="body">
          <p>Hi ${contactName || 'there'},</p>
          <p>ZeroUp has created an organization account for <strong>${orgName}</strong>. Set your password to activate it, then you can submit projects for partners to support.</p>
          <a href="${activateUrl}" class="btn">Activate account</a>
          <p style="margin-top:20px">This link works once and expires in ${hours} hours. If you weren't expecting it, you can ignore this email.</p>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  organization_proposal_received: ({ orgName, title }) => ({
    subject: `New project to review: "${title}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header"><h1>New project to review</h1></div>
        <div class="body">
          <p><strong>${orgName}</strong> submitted a project.</p>
          <div class="highlight"><strong>Project</strong>${title}</div>
          <a href="${BASE_URL}/admin/organizations" class="btn">Review it</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),

  organization_proposal_reviewed: ({ contactName, title, approved, notes, projectUrl }) => ({
    subject: approved === 'true' ? `"${title}" is live` : `Update on "${title}"`,
    html: `
      <!DOCTYPE html><html><head><style>${sharedStyles}</style></head>
      <body><div class="wrapper"><div class="container">
        <div class="header"><h1>${approved === 'true' ? 'Your project is live' : 'Project not approved yet'}</h1></div>
        <div class="body">
          <p>Hi ${contactName || 'there'},</p>
          <p>${approved === 'true' ? 'Partners can now see and support your project.' : 'We reviewed your project and can\'t publish it as it stands.'}</p>
          <div class="highlight"><strong>Project</strong>${title}</div>
          ${notes ? `<div class="highlight"><strong>Note from ZeroUp</strong>${notes}</div>` : ''}
          <a href="${approved === 'true' ? projectUrl : `${BASE_URL}/dashboard/organization`}" class="btn">${approved === 'true' ? 'View project' : 'Open dashboard'}</a>
        </div>
        <div class="footer"><p>ZeroUp Partners · Building Dreams Together</p></div>
      </div></div></body></html>
    `,
  }),
}

async function getActiveCustomTemplate(): Promise<{ subject: string; htmlContent: string } | null> {
  try {
    const adminDb = getAdminDb()
    if (!adminDb) return null
    const snap = await adminDb.collection('emailTemplates').where('isActive', '==', true).limit(1).get()
    if (snap.empty) return null
    const data = snap.docs[0].data()
    if (!data?.htmlContent) return null
    return { subject: String(data.subject || ''), htmlContent: String(data.htmlContent) }
  } catch {
    return null
  }
}

function escapeHtml(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function isEmailTemplate(type: unknown): type is string {
  return typeof type === 'string' && Object.prototype.hasOwnProperty.call(templates, type)
}

/**
 * Renders a template and sends it. Values typed by people are escaped, so a
 * name or note can't inject markup into an email sent in ZeroUp's name.
 * `allowCustom: false` for mails whose content matters (e.g. activation links):
 * the admin's active custom template would otherwise replace the whole body.
 */
export async function sendTemplateEmail(
  to: string,
  type: string,
  data: EmailData = {},
  opts: { allowCustom?: boolean } = {},
) {
  if (!isEmailTemplate(type)) throw new Error('Unknown email template.')
  const safe: EmailData = {}
  for (const [k, v] of Object.entries(data)) {
    // undefined must stay undefined so templates can skip optional blocks
    safe[k] = v === undefined || v === null || v === '' ? undefined : escapeHtml(v)
  }

  let subject = templates[type](data).subject
  let html = templates[type](safe).html

  if (opts.allowCustom !== false) {
    const custom = await getActiveCustomTemplate()
    if (custom) {
      subject = custom.subject || subject
      html = custom.htmlContent.replace(/\{\{name\}\}/g, safe.name || 'Partner')
    }
  }
  return sendMail({ to, subject: subject.replace(/[\r\n]+/g, ' ').slice(0, 200), html })
}
