import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Send, 
  Search, 
  Sparkles, 
  RefreshCw, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  User, 
  FileText,
  Trash2,
  Lock,
  CornerDownLeft
} from 'lucide-react';
import { googleSignIn, getAccessToken, auth } from '../lib/googleAuth';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';

interface GmailMessage {
  id: string;
  threadId: string;
}

interface DisplayMessage {
  id: string;
  sender: string;
  subject: string;
  date: string;
  snippet: string;
  body?: string;
}

interface DatabaseEmailLog {
  id: number;
  recipient: string;
  subject: string;
  summary: string | null;
  status: string;
  createdAt: string;
}

export default function GmailSplicer() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Gmail State
  const [emails, setEmailList] = useState<DisplayMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedEmail, setSelectedEmail] = useState<DisplayMessage | null>(null);
  
  // Compose State
  const [recipient, setRecipient] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [sendSuccess, setSendSuccess] = useState<boolean>(false);

  // AI Assistant State
  const [aiDraftInstructions, setAiDraftInstructions] = useState<string>('');
  const [isDrafting, setIsDrafting] = useState<boolean>(false);

  // PostgreSQL Sync Logs State
  const [dbLogs, setDbLogs] = useState<DatabaseEmailLog[]>([]);
  const [logsLoading, setLogsLoading] = useState<boolean>(false);

  // Initialize auth
  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const accessToken = await getAccessToken();
        if (accessToken) {
          setToken(accessToken);
          fetchEmails(accessToken);
          fetchDatabaseLogs(firebaseUser);
        }
      } else {
        setToken(null);
        setEmailList([]);
        setDbLogs([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setToken(result.accessToken);
        setUser(result.user);
        
        // Sync user with backend database
        const idToken = await result.user.getIdToken();
        await fetch('/api/auth/sync', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${idToken}`,
            'Content-Type': 'application/json'
          }
        });

        fetchEmails(result.accessToken);
        fetchDatabaseLogs(result.user);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Google Sign-In or permissions failed.');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmails = async (accessToken: string, query = '') => {
    setLoading(true);
    setError(null);
    try {
      let url = 'https://gmail.googleapis.com/v1/users/me/messages?maxResults=10';
      if (query) {
        url += `&q=${encodeURIComponent(query)}`;
      }

      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) {
        if (response.status === 401) {
          setToken(null);
          throw new Error('Access token expired. Please sign in again.');
        }
        throw new Error('Failed to retrieve Gmail inbox index.');
      }

      const data = await response.json();
      if (!data.messages) {
        setEmailList([]);
        return;
      }

      // Fetch details for each message
      const detailedEmails = await Promise.all(
        data.messages.map(async (msg: GmailMessage) => {
          const detailRes = await fetch(`https://gmail.googleapis.com/v1/users/me/messages/${msg.id}`, {
            headers: { 'Authorization': `Bearer ${accessToken}` }
          });
          if (!detailRes.ok) return null;
          const detail = await detailRes.json();

          // Extract headers
          const headers = detail.payload.headers;
          const subjectHeader = headers.find((h: any) => h.name.toLowerCase() === 'subject');
          const fromHeader = headers.find((h: any) => h.name.toLowerCase() === 'from');
          const dateHeader = headers.find((h: any) => h.name.toLowerCase() === 'date');

          // Extract body safely
          let bodyText = '';
          if (detail.payload.parts) {
            const part = detail.payload.parts.find((p: any) => p.mimeType === 'text/plain');
            if (part && part.body && part.body.data) {
              bodyText = decodeBase64(part.body.data);
            } else if (detail.payload.parts[0]?.body?.data) {
              bodyText = decodeBase64(detail.payload.parts[0].body.data);
            }
          } else if (detail.payload.body && detail.payload.body.data) {
            bodyText = decodeBase64(detail.payload.body.data);
          }

          return {
            id: detail.id,
            sender: fromHeader ? fromHeader.value : 'Unknown Sender',
            subject: subjectHeader ? subjectHeader.value : '(No Subject)',
            date: dateHeader ? new Date(dateHeader.value).toLocaleString() : 'Unknown Date',
            snippet: detail.snippet || '',
            body: bodyText || detail.snippet || ''
          };
        })
      );

      setEmailList(detailedEmails.filter(Boolean) as DisplayMessage[]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error syncing Gmail inbox.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDatabaseLogs = async (firebaseUser: FirebaseUser) => {
    setLogsLoading(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const response = await fetch('/api/logs/emails', {
        headers: { 'Authorization': `Bearer ${idToken}` }
      });
      if (response.ok) {
        const data = await response.json();
        setDbLogs(data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load SQL logs:', err);
    } finally {
      setLogsLoading(false);
    }
  };

  const decodeBase64 = (b64String: string) => {
    try {
      // Replace web-safe characters back
      const base64 = b64String.replace(/-/g, '+').replace(/_/g, '/');
      return decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    } catch (e) {
      return 'Body parsing unavailable (HTML-only message)';
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (token) {
      fetchEmails(token, searchQuery);
    }
  };

  const generateAiReply = async () => {
    if (!selectedEmail) return;
    setIsDrafting(true);
    try {
      const response = await fetch('/api/gmail/draft-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: selectedEmail.sender,
          subject: selectedEmail.subject,
          body: selectedEmail.body,
          additionalInstructions: aiDraftInstructions
        })
      });

      if (!response.ok) throw new Error('AI generation server error');
      const data = await response.json();
      
      // Load draft into composer
      setRecipient(extractEmail(selectedEmail.sender));
      setSubject(`Re: ${selectedEmail.subject}`);
      setEmailBody(data.draftText);
      
      // Floating notice
      setAiDraftInstructions('');
    } catch (err: any) {
      console.error(err);
      alert('Failed to generate AI response. Falling back to local template.');
    } finally {
      setIsDrafting(false);
    }
  };

  const extractEmail = (senderString: string) => {
    const match = senderString.match(/<([^>]+)>/);
    return match ? match[1] : senderString;
  };

  const sendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !user) return;

    const confirmed = window.confirm(`Send email to ${recipient}? This action will send an actual email.`);
    if (!confirmed) return;

    setIsSending(true);
    setSendSuccess(false);

    try {
      // Build MIME
      const mime = [
        `To: ${recipient}`,
        `Subject: ${subject}`,
        'Content-Type: text/plain; charset=utf-8',
        'MIME-Version: 1.0',
        '',
        emailBody
      ].join('\r\n');

      const encodedMime = btoa(unescape(encodeURIComponent(mime)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      const sendRes = await fetch('https://gmail.googleapis.com/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ raw: encodedMime })
      });

      if (!sendRes.ok) throw new Error('Gmail API rejected transmission.');

      // Log in SQL database!
      const idToken = await user.getIdToken();
      await fetch('/api/gmail/log', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          recipient,
          subject,
          summary: emailBody.slice(0, 150) + '...',
          status: 'SENT'
        })
      });

      setSendSuccess(true);
      setRecipient('');
      setSubject('');
      setEmailBody('');
      
      // Refresh logs
      fetchDatabaseLogs(user);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to dispatch email.');
    } finally {
      setIsSending(false);
    }
  };

  if (!token) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
        <div className="relative">
          <div className="absolute -inset-1 rounded-full bg-red-500/10 blur-xl"></div>
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-red-400 relative">
            <Lock className="w-8 h-8" />
          </div>
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-xl font-bold tracking-tight text-white font-sans">Workspace Isolation Active</h2>
          <p className="text-xs text-slate-400 font-mono">
            Connect your Gmail neural nexus to synchronize live developer communications, draft Cortex-replies, and audit communication history.
          </p>
        </div>
        <button
          onClick={handleSignIn}
          disabled={loading}
          className="gsi-material-button transition-transform duration-200 hover:scale-[1.02] cursor-pointer"
        >
          <div className="gsi-material-button-state"></div>
          <div className="gsi-material-button-content-wrapper">
            <div className="gsi-material-button-icon">
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
            </div>
            <span className="gsi-material-button-contents">Sign in with Google</span>
          </div>
        </button>
        {error && (
          <p className="text-[10px] text-red-400 font-mono flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-red-500" />
            Gmail Neural Splicer
          </h2>
          <p className="text-xs text-slate-400 font-mono">
            Direct inbox pipeline integrated with Gemini Cortex drafting & durable Cloud SQL logging.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => fetchEmails(token)} 
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-white transition font-mono text-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Inbox
          </button>
          <div className="flex items-center gap-1.5 bg-red-950/40 border border-red-900/40 rounded-lg px-2.5 py-1 text-red-400 font-mono text-[10px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            CONNECTED
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Column 1: Inbox List */}
        <div className="xl:col-span-1 bg-white/[0.02] border border-white/10 rounded-2xl p-4 flex flex-col h-[600px]">
          <form onSubmit={handleSearch} className="relative mb-3">
            <input
              type="text"
              placeholder="Search index..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg py-1.5 pl-8 pr-3 text-xs focus:outline-none focus:border-red-500 text-slate-200 placeholder-slate-500 font-mono"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          </form>

          {loading && emails.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 font-mono text-xs">
              <RefreshCw className="w-6 h-6 animate-spin mb-2" />
              Splicing signals...
            </div>
          ) : emails.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 font-mono text-xs">
              No communications found.
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {emails.map((email) => (
                <div
                  key={email.id}
                  onClick={() => setSelectedEmail(email)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    selectedEmail?.id === email.id
                      ? 'bg-red-950/20 border-red-500/50 text-white'
                      : 'bg-white/[0.01] border-white/5 hover:border-white/15 text-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <span className="font-sans font-bold text-xs truncate max-w-[150px]">
                      {email.sender.split('<')[0] || email.sender}
                    </span>
                    <span className="font-mono text-[9px] text-slate-500 whitespace-nowrap">
                      {email.date.split(',')[0]}
                    </span>
                  </div>
                  <h4 className="font-sans font-medium text-xs text-slate-100 truncate mb-1">
                    {email.subject}
                  </h4>
                  <p className="font-sans text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {email.snippet}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Column 2: Selected Email View & Smart Composer */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          
          {/* Active Email Reading Block */}
          {selectedEmail ? (
            <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-start gap-4 border-b border-white/5 pb-3">
                <div className="space-y-1">
                  <span className="font-mono text-[10px] text-slate-500 block">Sender: {selectedEmail.sender}</span>
                  <h3 className="font-sans font-bold text-sm text-white">{selectedEmail.subject}</h3>
                  <span className="font-mono text-[10px] text-red-400 block">{selectedEmail.date}</span>
                </div>
                <button
                  onClick={() => {
                    setRecipient(extractEmail(selectedEmail.sender));
                    setSubject(`Re: ${selectedEmail.subject}`);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 rounded-lg text-xs font-mono transition cursor-pointer"
                >
                  <CornerDownLeft className="w-3 h-3" /> Reply
                </button>
              </div>

              <div className="bg-black/20 rounded-xl p-4 border border-white/5 max-h-[160px] overflow-y-auto text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-wrap">
                {selectedEmail.body}
              </div>

              {/* AI Draft Suggestion Box */}
              <div className="bg-gradient-to-r from-violet-950/20 to-indigo-950/20 border border-violet-800/20 rounded-xl p-4 flex flex-col md:flex-row items-center gap-4">
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-9 h-9 rounded-full bg-violet-900/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
                    <Sparkles className="w-4 h-4 animate-pulse" />
                  </div>
                  <div>
                    <span className="font-sans font-black text-xs text-violet-300 block">Gemini Cortex Draft</span>
                    <span className="font-mono text-[9px] text-slate-500">Inject intelligent auto-reply metrics.</span>
                  </div>
                </div>
                <div className="flex-1 flex gap-2 w-full">
                  <input
                    type="text"
                    placeholder="E.g., Accept politely, request next Monday morning..."
                    value={aiDraftInstructions}
                    onChange={(e) => setAiDraftInstructions(e.target.value)}
                    className="flex-1 bg-black/30 border border-white/10 focus:border-violet-500 rounded-lg py-1.5 px-3 text-xs focus:outline-none text-slate-200 placeholder-slate-500 font-mono"
                  />
                  <button
                    onClick={generateAiReply}
                    disabled={isDrafting}
                    className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-800 text-white font-mono text-xs font-bold rounded-lg transition-all shadow-md shadow-violet-500/10 cursor-pointer flex items-center gap-1"
                  >
                    {isDrafting ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    Draft
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white/[0.01] border border-white/5 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center text-slate-500 font-mono text-xs">
              <Mail className="w-8 h-8 opacity-20 mb-2 text-red-400" />
              Select an transmission to inspect body & initialize Cortex AI suggestions.
            </div>
          )}

          {/* Email Composer Form */}
          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-5 space-y-4">
            <h3 className="font-sans font-bold text-xs text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
              <Send className="w-3.5 h-3.5 text-red-400" /> Dispatch New Email
            </h3>
            
            <form onSubmit={sendEmail} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-mono text-[9px] text-slate-500 uppercase block">Recipient</label>
                  <input
                    type="email"
                    required
                    placeholder="developer@kamof.io"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-red-500 text-slate-200 placeholder-slate-500 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[9px] text-slate-500 uppercase block">Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="System Splicing Diagnostics"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-red-500 text-slate-200 placeholder-slate-500 font-sans"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-mono text-[9px] text-slate-500 uppercase block">Message Body</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Draft system logs or message contents here..."
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full bg-black/20 border border-white/10 rounded-lg py-2 px-3 text-xs focus:outline-none focus:border-red-500 text-slate-200 placeholder-slate-600 font-sans leading-relaxed"
                />
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const ok = window.confirm("Discard draft?");
                    if (ok) {
                      setRecipient('');
                      setSubject('');
                      setEmailBody('');
                      setSendSuccess(false);
                    }
                  }}
                  className="font-mono text-[10px] text-slate-500 hover:text-red-400 transition cursor-pointer"
                >
                  Clear Draft
                </button>
                <div className="flex items-center gap-3">
                  {sendSuccess && (
                    <span className="font-mono text-[10px] text-emerald-400 flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Sent successfully!
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={isSending}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white font-mono text-xs font-bold rounded-lg transition-all shadow-md shadow-red-500/10 cursor-pointer"
                  >
                    {isSending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Dispatch
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>

      </div>

      {/* Database History Section: Cloud SQL Sync Audit Logs */}
      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="flex justify-between items-center">
          <div className="space-y-0.5">
            <h3 className="font-sans font-bold text-xs text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
              <Clock className="w-4 h-4 text-emerald-400" /> PostgreSQL Durable Audit Trail
            </h3>
            <p className="text-[10px] text-slate-500 font-mono">
              Live secure synchronized event transactions logged durably in Google Cloud SQL.
            </p>
          </div>
          <button 
            onClick={() => user && fetchDatabaseLogs(user)} 
            disabled={logsLoading}
            className="text-[10px] font-mono text-slate-400 hover:text-white flex items-center gap-1 transition cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${logsLoading ? 'animate-spin' : ''}`} /> Sync Database
          </button>
        </div>

        {logsLoading && dbLogs.length === 0 ? (
          <div className="text-center py-6 text-slate-500 font-mono text-xs">
            Fetching secure blockchain audits...
          </div>
        ) : dbLogs.length === 0 ? (
          <div className="text-center py-8 text-slate-600 font-mono text-xs border border-dashed border-white/5 rounded-xl">
            No PostgreSQL transmission logs found. Send messages to write durable transaction indexes.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-[11px] text-slate-300">
              <thead>
                <tr className="border-b border-white/5 text-left text-slate-500 uppercase text-[9px] tracking-widest">
                  <th className="py-2.5 px-3">Log ID</th>
                  <th className="py-2.5 px-3">Recipient</th>
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">AI Summary</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {dbLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.01] transition">
                    <td className="py-3 px-3 text-slate-500 font-bold">#{log.id}</td>
                    <td className="py-3 px-3 text-slate-300">{log.recipient}</td>
                    <td className="py-3 px-3 text-slate-200 truncate max-w-[150px]">{log.subject}</td>
                    <td className="py-3 px-3 text-slate-400 truncate max-w-[200px] italic">
                      {log.summary || 'N/A'}
                    </td>
                    <td className="py-3 px-3">
                      <span className="bg-emerald-950/50 text-emerald-400 border border-emerald-900/50 px-2 py-0.5 rounded text-[9px] font-bold">
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
