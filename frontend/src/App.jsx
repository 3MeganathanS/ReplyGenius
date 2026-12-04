
import { useState } from 'react'

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

export default function App() {
  const [emailText, setEmailText] = useState('')
  const [tone, setTone] = useState('Professional')
  const [instructions, setInstructions] = useState('')
  const [result, setResult] = useState('')
  const [mode, setMode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [active, setActive] = useState('reply')

  // Gmail states
  const [messages, setMessages] = useState([])
  const [loadingInbox, setLoadingInbox] = useState(false)
  const [gmailError, setGmailError] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [selectedMessage, setSelectedMessage] = useState(null)
  const [draftMessage, setDraftMessage] = useState('')

  // Load Gmail messages
  async function loadInbox() {
    setLoadingInbox(true)
    setGmailError('')

    try {
      const response = await fetch(`${API}/api/gmail/messages`, {
        method: 'GET',
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error(
          response.status === 401 || response.status === 403
            ? 'Gmail connection unavailable. Please connect your Google account again.'
            : `Unable to load inbox (${response.status}).`
        )
      }

      const data = await response.json()
      setMessages(data)
    } catch (e) {
      setGmailError(e.message || 'Unable to connect to Gmail.')
    } finally {
      setLoadingInbox(false)
    }
  }

  // Select an email from Gmail
  function selectEmail(message) {
      setSelectedId(message.id);
      setSelectedMessage(message);
      setEmailText(
          `From: ${message.sender}\n` +
          `Subject: ${message.subject}\n` +
          `Date: ${message.date}\n\n` +
          (message.body || message.snippet)
      );

      setResult('');
      setDraftMessage('');
      setError('');
  }

  // Generate reply, summarize or improve writing
  async function runAction(action) {
    if (!emailText.trim()) {
      setError('Please select or paste an incoming email first.')
      return
    }

    setBusy(true)
    setError('')
    setActive(action)
    setResult('')

    try {
      const response = await fetch(`${API}/api/${action}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          emailText,
          tone,
          instructions
        })
      })

      if (!response.ok) {
        throw new Error(`Request failed (${response.status}).`)
      }

      const data = await response.json()
      setResult(data.result || '')
      setMode(data.mode || '')
    } catch (e) {
      setError(e.message || 'Unable to connect to the backend.')
    } finally {
      setBusy(false)
    }
  }

  async function copyResult() {
    if (result) {
      try {
        await navigator.clipboard.writeText(result)
      } catch {
        setError('Unable to copy text. Please copy it manually.')
      }
    }
  }

async function saveDraft() {
    if (!selectedMessage || !result.trim()) {
        setDraftMessage('Select a Gmail email and generate a reply first.')
        return
    }

    const sender = selectedMessage.sender || ''
    const match = sender.match(/<([^>]+)>/)
    const recipient = (match ? match[1] : sender).trim()

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
        setDraftMessage('Unable to identify the sender email address.')
        return
    }

    setBusy(true)
    setDraftMessage('')

    try {
        const subject = selectedMessage.subject || ''
        const replySubject = /^re:/i.test(subject)
            ? subject
            : `Re: ${subject}`

        const response = await fetch(`${API}/api/gmail/draft`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                to: recipient,
                subject: replySubject,
                body: result
            })
        })

        const data = await response.json()

        if (!response.ok) {
            throw new Error(data.error || 'Unable to save Gmail draft.')
        }

        setDraftMessage(data.message || 'Draft saved successfully!')

    } catch (e) {
        setDraftMessage(e.message || 'Unable to save Gmail draft.')
    } finally {
        setBusy(false)
    }
}

  return (
    <main className="page">

      <header className="topbar">
        <div className="brand-mark">R</div>
        <div>
          <h1>ReplyGenius</h1>
          <p>Intelligent email writing assistant</p>
        </div>
        <span className="status">AI EMAIL ASSISTANT</span>
      </header>

      <section className="intro">
        <p className="eyebrow">WRITE SMARTER · RESPOND FASTER</p>
        <h2>Your inbox, made easier.</h2>
        <p>
          Connect Gmail, select an email, and let ReplyGenius
          prepare a response you can review and edit.
        </p>
      </section>

      {/* Gmail Inbox Section */}
      <section className="panel gmail-panel">

        <div className="panel-heading">
          <div>
            <span className="step">01</span>
            <h3>Gmail Inbox</h3>
          </div>
          <span className="muted">
            {messages.length} messages loaded
          </span>
        </div>

        <div className="actions">
          <a
            className="primary"
            href={`${API}/oauth2/authorization/google`}
          >
            Connect Gmail
          </a>

          <button
            disabled={loadingInbox}
            onClick={loadInbox}
          >
            {loadingInbox ? 'Loading...' : 'Load Inbox'}
          </button>
        </div>

        {gmailError && (
          <p className="error">{gmailError}</p>
        )}

        <div className="gmail-list">

          {messages.length === 0 && !loadingInbox && (
            <p className="hint">
              No messages loaded. Click Load Inbox to retrieve your emails.
            </p>
          )}

          {messages.map(message => (
            <div
              key={message.id}
              className="gmail-message"
              style={{
                border: selectedId === message.id
                  ? '2px solid #555'
                  : '1px solid #ddd',
                padding: '14px',
                marginBottom: '10px',
                borderRadius: '8px'
              }}
            >
              <h4>{message.subject || '(No subject)'}</h4>

              <p>
                <strong>From:</strong> {message.sender}
              </p>

              <p>
                <strong>Date:</strong> {message.date}
              </p>

              <p>{message.snippet}</p>

              <button
                onClick={() => selectEmail(message)}
              >
                {selectedId === message.id
                  ? 'Selected'
                  : 'Select Email'}
              </button>
            </div>
          ))}

        </div>
      </section>

      {/* Email Writing Workspace */}
      <section className="workspace">

        <div className="panel">

          <div className="panel-heading">
            <div>
              <span className="step">02</span>
              <h3>Incoming email</h3>
            </div>
            <span className="muted">Paste or select an email</span>
          </div>

          <textarea
            value={emailText}
            onChange={e => setEmailText(e.target.value)}
            placeholder="Select an email from Gmail or paste email content here..."
          />

          <div className="field-row">
            <label htmlFor="tone">Response tone</label>

            <select
              id="tone"
              value={tone}
              onChange={e => setTone(e.target.value)}
            >
              <option>Professional</option>
              <option>Formal</option>
              <option>Friendly</option>
              <option>Casual</option>
              <option>Concise</option>
            </select>
          </div>

          <label
            className="field-label"
            htmlFor="instructions"
          >
            Additional instructions (optional)
          </label>

          <input
            id="instructions"
            value={instructions}
            onChange={e => setInstructions(e.target.value)}
            placeholder="e.g. Mention that I am available on Friday"
          />

          <div className="actions">

            <button
              className="primary"
              disabled={busy}
              onClick={() => runAction('reply')}
            >
              {busy && active === 'reply'
                ? 'Generating...'
                : '✦ Generate reply'}
            </button>

            <button
              disabled={busy}
              onClick={() => runAction('summarize')}
            >
              Summarize
            </button>

            <button
              disabled={busy}
              onClick={() => runAction('improve')}
            >
              Improve writing
            </button>

          </div>

          {error && <p className="error">{error}</p>}

        </div>

        <div className="panel output-panel">

          <div className="panel-heading">
            <div>
              <span className="step">03</span>
              <h3>Generated result</h3>
            </div>

            {mode && (
              <span className={`mode ${mode === 'GEMINI' ? 'live' : ''}`}>
                {mode} MODE
              </span>
            )}

          </div>

          <textarea
            className="output"
            value={result}
            onChange={e => setResult(e.target.value)}
            placeholder="Your generated reply or email summary will appear here."
          />

          <div className="actions output-actions">

            <button
              className="primary"
              disabled={!result}
              onClick={copyResult}
            >
              Copy text
            </button>
            <button
                className="primary"
                disabled={busy || !result.trim() || !selectedMessage}
                onClick={saveDraft}
            >
                {busy ? 'Saving...' : 'Save to Gmail Drafts'}
            </button>

            <button
              disabled={busy || !emailText.trim()}
              onClick={() => runAction('regenerate')}
            >
              Regenerate reply
            </button>

          </div>
          {draftMessage && (
              <p className="hint">{draftMessage}</p>
          )}
          <p className="hint">
            Always review the generated content before sending.
            ReplyGenius does not send emails automatically.
          </p>

        </div>

      </section>

      <footer>
        ReplyGenius · Academic project prototype ·
        AI-generated content should be reviewed by the user.
      </footer>

    </main>
  )
}
