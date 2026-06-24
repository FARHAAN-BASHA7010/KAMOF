import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  Plus, 
  Search, 
  RefreshCw, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Sparkles, 
  Edit3, 
  Save, 
  BarChart2, 
  Activity, 
  Database,
  Lock,
  Download
} from 'lucide-react';
import { googleSignIn, getAccessToken, auth } from '../lib/googleAuth';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';

interface SpreadsheetFile {
  id: string;
  name: string;
  modifiedTime: string;
}

interface DatabaseSheetLog {
  id: number;
  spreadsheetId: string;
  title: string;
  actionType: string;
  createdAt: string;
}

export default function QuantumSheets() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Sheets list state
  const [spreadsheets, setSpreadsheets] = useState<SpreadsheetFile[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Active Spreadsheet State
  const [selectedSheetId, setSelectedSheetId] = useState<string>('');
  const [selectedSheetTitle, setSelectedSheetTitle] = useState<string>('');
  const [sheetValues, setSheetValues] = useState<any[][]>([]);
  const [sheetLoading, setSheetLoading] = useState<boolean>(false);

  // Cell Editing State
  const [editRow, setEditRow] = useState<number | null>(null);
  const [editCol, setEditCol] = useState<number | null>(null);
  const [editVal, setEditVal] = useState<string>('');

  // Create spreadsheet state
  const [newSheetTitle, setNewSheetTitle] = useState<string>('');
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // AI Insights State
  const [aiInsights, setAiInsights] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  // Database activity history
  const [dbLogs, setDbLogs] = useState<DatabaseSheetLog[]>([]);
  const [logsLoading, setLogsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const accessToken = await getAccessToken();
        if (accessToken) {
          setToken(accessToken);
          fetchSpreadsheets(accessToken);
          fetchDatabaseLogs(firebaseUser);
        }
      } else {
        setToken(null);
        setSpreadsheets([]);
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

        // Sync with backend database
        const idToken = await result.user.getIdToken();
        await fetch('/api/auth/sync', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${idToken}`,
            'Content-Type': 'application/json'
          }
        });

        fetchSpreadsheets(result.accessToken);
        fetchDatabaseLogs(result.user);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Google Auth permission verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSpreadsheets = async (accessToken: string, query = '') => {
    setLoading(true);
    setError(null);
    try {
      // Find spreadsheets in user's Google Drive
      let q = "mimeType = 'application/vnd.google-apps.spreadsheet'";
      if (query) {
        q += ` and name contains '${query.replace(/'/g, "\\'")}'`;
      }
      const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&pageSize=15`;
      
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) {
        if (response.status === 401) {
          setToken(null);
          throw new Error('OAuth Token expired. Please re-authenticate.');
        }
        throw new Error('Failed to retrieve Drive spreadsheet index.');
      }

      const data = await response.json();
      setSpreadsheets(data.files || []);
      
      // Auto-load first spreadsheet if available
      if (data.files && data.files.length > 0 && !selectedSheetId) {
        loadSpreadsheet(accessToken, data.files[0].id, data.files[0].name);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error loading Google Sheets.');
    } finally {
      setLoading(false);
    }
  };

  const loadSpreadsheet = async (accessToken: string, fileId: string, fileName: string) => {
    setSheetLoading(true);
    setSelectedSheetId(fileId);
    setSelectedSheetTitle(fileName);
    setAiInsights('');
    try {
      // Retrieve A1:Z100 values
      const range = 'Sheet1!A1:Z100';
      const url = `https://sheets.googleapis.com/v1/spreadsheets/${fileId}/values/${encodeURIComponent(range)}`;
      
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (!response.ok) {
        // Fallback to primary default sheet name if sheet1 isn't standard
        const fallbackUrl = `https://sheets.googleapis.com/v1/spreadsheets/${fileId}/values/A1:Z100`;
        const fallbackRes = await fetch(fallbackUrl, {
          headers: { 'Authorization': `Bearer ${accessToken}` }
        });
        if (!fallbackRes.ok) throw new Error('Unassigned grid. Check file access permissions.');
        const fbData = await fallbackRes.json();
        setSheetValues(fbData.values || []);
        return;
      }

      const data = await response.json();
      setSheetValues(data.values || []);

      // Log reading in PostgreSQL
      if (user) {
        const idToken = await user.getIdToken();
        await fetch('/api/sheets/log', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${idToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            spreadsheetId: fileId,
            title: fileName,
            actionType: 'READ'
          })
        });
        fetchDatabaseLogs(user);
      }
    } catch (err: any) {
      console.error(err);
      setSheetValues([['Error', 'Could not fetch grid values. Check file access permission.']]);
    } finally {
      setSheetLoading(false);
    }
  };

  const fetchDatabaseLogs = async (firebaseUser: FirebaseUser) => {
    setLogsLoading(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const response = await fetch('/api/logs/sheets', {
        headers: { 'Authorization': `Bearer ${idToken}` }
      });
      if (response.ok) {
        const data = await response.json();
        setDbLogs(data.logs || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLogsLoading(false);
    }
  };

  const createSpreadsheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newSheetTitle || !user) return;

    setIsCreating(true);
    setError(null);
    try {
      const createUrl = 'https://sheets.googleapis.com/v1/spreadsheets';
      const createRes = await fetch(createUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          properties: { title: newSheetTitle }
        })
      });

      if (!createRes.ok) throw new Error('Sheets API rejected spreadsheet generation.');
      const data = await createRes.json();

      // Write default headers to A1:C1
      const fileId = data.spreadsheetId;
      const writeUrl = `https://sheets.googleapis.com/v1/spreadsheets/${fileId}/values/Sheet1!A1:C3?valueInputOption=USER_ENTERED`;
      await fetch(writeUrl, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          range: 'Sheet1!A1:C3',
          majorDimension: 'ROWS',
          values: [
            ['Metric', 'Target', 'Actual'],
            ['Latency (ms)', '50', '42'],
            ['Throughput (req/s)', '100', '125']
          ]
        })
      });

      // Log in SQL database
      const idToken = await user.getIdToken();
      await fetch('/api/sheets/log', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          spreadsheetId: fileId,
          title: newSheetTitle,
          actionType: 'CREATE'
        })
      });

      setNewSheetTitle('');
      fetchSpreadsheets(token);
      fetchDatabaseLogs(user);
      loadSpreadsheet(token, fileId, newSheetTitle);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Spreadsheet creation failed.');
    } finally {
      setIsCreating(false);
    }
  };

  const saveCellEdit = async () => {
    if (editRow === null || editCol === null || !token || !selectedSheetId || !user) return;

    const rowNum = editRow + 1;
    const colLetter = String.fromCharCode(65 + editCol); // A, B, C...
    const cellRange = `Sheet1!${colLetter}${rowNum}`;

    // Optimistically update local grid
    const updated = [...sheetValues];
    if (!updated[editRow]) {
      updated[editRow] = [];
    }
    updated[editRow][editCol] = editVal;
    setSheetValues(updated);

    try {
      const url = `https://sheets.googleapis.com/v1/spreadsheets/${selectedSheetId}/values/${cellRange}?valueInputOption=USER_ENTERED`;
      const res = await fetch(url, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          range: cellRange,
          majorDimension: 'ROWS',
          values: [[editVal]]
        })
      });

      if (!res.ok) throw new Error('API update rejected');

      // Log edit in Cloud SQL
      const idToken = await user.getIdToken();
      await fetch('/api/sheets/log', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          spreadsheetId: selectedSheetId,
          title: selectedSheetTitle,
          actionType: 'WRITE'
        })
      });

      setEditRow(null);
      setEditCol(null);
      fetchDatabaseLogs(user);
    } catch (e) {
      console.error('Cell write failure:', e);
      alert('Failed to push cell changes. Resetting grid.');
      loadSpreadsheet(token, selectedSheetId, selectedSheetTitle);
    }
  };

  // Automated analytical data parsing from spreadsheet grid
  const getChartData = () => {
    if (sheetValues.length < 2) return [];
    
    // Assume Row 0 is headers. Parse remaining rows
    const dataRows = sheetValues.slice(1);
    return dataRows.map((row, idx) => {
      const rowName = row[0] || `Row ${idx + 1}`;
      const numericTarget = parseFloat(row[1]) || 0;
      const numericActual = parseFloat(row[2]) || 0;
      
      return {
        name: rowName,
        target: numericTarget,
        actual: numericActual
      };
    }).filter(d => d.target > 0 || d.actual > 0);
  };

  const generateAiInsights = async () => {
    if (sheetValues.length === 0) return;
    setIsAnalyzing(true);
    setAiInsights('');
    try {
      const gridText = sheetValues.map(row => row.join(' | ')).join('\n');
      
      // Let's call our AI Documentation route to format a beautiful doc
      // or we can invoke our AI general route
      const response = await fetch('/api/gemini/generate-docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedSheetTitle,
          code: `[GOOGLE SHEETS DATAFRAME]\n${gridText}`
        })
      });

      if (response.ok) {
        const data = await response.json();
        setAiInsights(data.markdown || 'No analytics generated.');
      } else {
        throw new Error('Analysis payload failed.');
      }
    } catch (e) {
      console.error(e);
      setAiInsights('Error analyzing spreadsheet cortex values.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (token) {
      fetchSpreadsheets(token, searchQuery);
    }
  };

  if (!token) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
        <div className="relative">
          <div className="absolute -inset-1 rounded-full bg-emerald-500/10 blur-xl"></div>
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400 relative">
            <Lock className="w-8 h-8" />
          </div>
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-xl font-bold tracking-tight text-white font-sans font-sans">Workspace Isolation Active</h2>
          <p className="text-xs text-slate-400 font-mono">
            Connect your Google Sheets engine to visualize quantum datasets, modify spreadsheet cells in real-time, and log persistent transaction states in PostgreSQL.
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

  const chartData = getChartData();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
            Quantum Sheets Grid
          </h2>
          <p className="text-xs text-slate-400 font-mono">
            Interactive, high-fidelity spreadsheet parser powered by Google Workspace & Google Cloud SQL transactions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => fetchSpreadsheets(token)} 
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-white transition font-mono text-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Drive
          </button>
          <div className="flex items-center gap-1.5 bg-emerald-950/40 border border-emerald-900/40 rounded-lg px-2.5 py-1 text-emerald-400 font-mono text-[10px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            LIVE MATRIX
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        
        {/* Left Column: List of spreadsheets + Creation */}
        <div className="xl:col-span-1 space-y-4 bg-white/[0.02] border border-white/10 rounded-2xl p-4 flex flex-col h-[600px]">
          
          {/* Create new sheet form */}
          <form onSubmit={createSpreadsheet} className="space-y-2 pb-3 border-b border-white/5">
            <span className="font-mono text-[9px] text-slate-500 uppercase block tracking-wider font-bold">Synthesize Grid</span>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Spreadsheet Title"
                value={newSheetTitle}
                onChange={(e) => setNewSheetTitle(e.target.value)}
                className="flex-1 bg-white/5 border border-white/10 focus:border-emerald-500 rounded-lg py-1.5 px-3 text-xs focus:outline-none text-slate-200 placeholder-slate-500 font-sans"
              />
              <button
                type="submit"
                disabled={isCreating}
                className="px-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-800 text-white rounded-lg flex items-center justify-center transition cursor-pointer"
                title="Create Spreadsheet"
              >
                {isCreating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              </button>
            </div>
          </form>

          {/* Search sheets list */}
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              placeholder="Search sheets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg py-1.5 pl-8 pr-3 text-xs focus:outline-none focus:border-emerald-500 text-slate-200 placeholder-slate-500 font-mono"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          </form>

          {/* List of files */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
            {spreadsheets.length === 0 ? (
              <p className="text-center py-10 text-slate-500 font-mono text-xs">No spreadsheets detected.</p>
            ) : (
              spreadsheets.map((file) => (
                <button
                  key={file.id}
                  onClick={() => loadSpreadsheet(token!, file.id, file.name)}
                  className={`w-full text-left p-2.5 rounded-xl border transition ${
                    selectedSheetId === file.id
                      ? 'bg-emerald-950/20 border-emerald-500/50 text-white'
                      : 'bg-white/[0.01] border-white/5 hover:border-white/10 text-slate-300'
                  }`}
                >
                  <span className="font-sans font-bold text-xs truncate block">{file.name}</span>
                  <span className="font-mono text-[9px] text-slate-500 block mt-0.5">
                    Mod: {new Date(file.modifiedTime).toLocaleDateString()}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Grid Visualization, editing, chart analytics */}
        <div className="xl:col-span-3 space-y-6">
          
          {/* Main Excel Grid Frame */}
          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <h3 className="font-sans font-bold text-sm text-slate-100">{selectedSheetTitle || 'Select Spreadsheet'}</h3>
              </div>
              {selectedSheetId && (
                <a
                  href={`https://docs.google.com/spreadsheets/d/${selectedSheetId}/edit`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] font-mono text-emerald-400 hover:underline flex items-center gap-1"
                >
                  Open in Google Sheets ↗
                </a>
              )}
            </div>

            {sheetLoading ? (
              <div className="py-20 text-center text-slate-400 font-mono text-xs flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
                Synchronizing live matrix array cells...
              </div>
            ) : sheetValues.length === 0 ? (
              <div className="py-20 text-center text-slate-500 font-mono text-xs border border-dashed border-white/5 rounded-xl">
                No cells found or sheet is entirely empty.
              </div>
            ) : (
              <div className="overflow-auto max-h-[350px] border border-white/5 rounded-xl bg-black/20 relative">
                <table className="w-full text-left font-sans text-xs border-collapse">
                  <thead className="bg-white/5 text-slate-400 font-mono text-[10px] uppercase sticky top-0 z-10">
                    <tr>
                      <th className="p-2 border-r border-b border-white/5 text-center w-10">#</th>
                      {Array.from({ length: Math.max(...sheetValues.map(row => row.length), 3) }).map((_, colIdx) => (
                        <th key={colIdx} className="p-2 border-r border-b border-white/5 text-center">
                          {String.fromCharCode(65 + colIdx)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {sheetValues.map((row, rowIdx) => (
                      <tr key={rowIdx} className="hover:bg-white/[0.01] transition">
                        <td className="p-2 border-r border-b border-white/5 font-mono text-slate-500 text-center select-none bg-white/[0.02]">
                          {rowIdx + 1}
                        </td>
                        {Array.from({ length: Math.max(...sheetValues.map(r => r.length), 3) }).map((_, colIdx) => {
                          const cellValue = row[colIdx] || '';
                          const isEditing = editRow === rowIdx && editCol === colIdx;

                          return (
                            <td 
                              key={colIdx} 
                              onClick={() => {
                                setEditRow(rowIdx);
                                setEditCol(colIdx);
                                setEditVal(cellValue);
                              }}
                              className={`p-2 border-r border-b border-white/5 cursor-pointer min-w-[80px] max-w-[200px] truncate ${
                                isEditing ? 'bg-emerald-950/40 outline-1 outline-emerald-500' : ''
                              }`}
                            >
                              {isEditing ? (
                                <div className="flex items-center gap-1.5 w-full">
                                  <input
                                    type="text"
                                    value={editVal}
                                    onChange={(e) => setEditVal(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') saveCellEdit();
                                    }}
                                    className="bg-black/40 text-white text-xs px-1 rounded border border-emerald-500 w-full focus:outline-none"
                                    autoFocus
                                  />
                                  <button onClick={saveCellEdit} className="text-emerald-400 hover:text-emerald-300">
                                    <Save className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <span className={rowIdx === 0 ? 'font-bold text-slate-200' : 'text-slate-300'}>
                                  {cellValue}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Grid visual charts & analysis */}
          {chartData.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Recharts Analytics chart */}
              <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase font-bold tracking-widest text-slate-400 pb-2 border-b border-white/5">
                  <BarChart2 className="w-4 h-4 text-emerald-400" /> Numeric Matrix Chart
                </div>
                <div className="h-[220px] w-full flex flex-col justify-between">
                  <div className="flex-1 flex items-end gap-3 px-2 pt-4">
                    {(() => {
                      const maxVal = Math.max(...chartData.map(d => Math.max(d.target, d.actual)), 1);
                      return chartData.map((d, i) => {
                        const targetHeight = (d.target / maxVal) * 100;
                        const actualHeight = (d.actual / maxVal) * 100;
                        return (
                          <div key={i} className="flex-1 flex flex-col items-center group relative min-w-0">
                            <div className="w-full flex items-end justify-center gap-1 h-[130px]">
                              {/* Target Bar */}
                              <div 
                                style={{ height: `${targetHeight}%` }} 
                                className="w-1/2 bg-gradient-to-t from-blue-600/20 to-blue-500/80 border border-blue-400/30 rounded-t transition-all duration-300 hover:brightness-125 relative group/bar"
                              >
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/bar:block bg-zinc-950/95 border border-slate-700/80 rounded px-2 py-1 text-[10px] font-mono text-white whitespace-nowrap z-50 shadow-xl backdrop-blur-sm">
                                  <div className="text-slate-400">Target</div>
                                  <div className="font-bold text-blue-400">{d.target}</div>
                                </div>
                              </div>
                              {/* Actual Bar */}
                              <div 
                                style={{ height: `${actualHeight}%` }} 
                                className="w-1/2 bg-gradient-to-t from-emerald-600/20 to-emerald-500/80 border border-emerald-400/30 rounded-t transition-all duration-300 hover:brightness-125 relative group/bar"
                              >
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/bar:block bg-zinc-950/95 border border-slate-700/80 rounded px-2 py-1 text-[10px] font-mono text-white whitespace-nowrap z-50 shadow-xl backdrop-blur-sm">
                                  <div className="text-slate-400">Actual</div>
                                  <div className="font-bold text-emerald-400">{d.actual}</div>
                                </div>
                              </div>
                            </div>
                            <span className="text-[9px] font-mono text-slate-400 mt-2 truncate w-full text-center" title={d.name}>
                              {d.name}
                            </span>
                          </div>
                        );
                      });
                    })()}
                  </div>
                  <div className="flex justify-center gap-4 text-[10px] font-mono text-slate-500 border-t border-white/5 pt-2 mt-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded bg-blue-500/80 border border-blue-400/30"></span>
                      <span>Target</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded bg-emerald-500/80 border border-emerald-400/30"></span>
                      <span>Actual</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Insights & Diagnostics */}
              <div className="bg-gradient-to-r from-emerald-950/10 to-indigo-950/10 border border-emerald-800/10 rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex justify-between items-center pb-2 border-b border-white/5">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase font-bold tracking-widest text-slate-400">
                      <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" /> Cortex Spreadsheet Analysis
                    </span>
                    <button
                      onClick={generateAiInsights}
                      disabled={isAnalyzing}
                      className="text-[10px] bg-emerald-950/50 hover:bg-emerald-900 border border-emerald-800/40 px-2 py-0.5 rounded font-mono text-emerald-400 font-bold hover:text-white transition cursor-pointer"
                    >
                      {isAnalyzing ? 'Analyzing...' : 'Generate Analysis'}
                    </button>
                  </div>
                  
                  <div className="text-[11px] font-sans leading-relaxed text-slate-300 max-h-[160px] overflow-y-auto pr-1">
                    {aiInsights ? (
                      <p className="whitespace-pre-wrap">{aiInsights}</p>
                    ) : (
                      <p className="italic text-slate-500 font-mono text-[10px]">
                        Submit spreadsheet records to the KAMOF neural analyzer core to parse vectors and predict project deadlocks.
                      </p>
                    )}
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>
      </div>

      {/* Cloud SQL Audit Logs history */}
      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="flex justify-between items-center">
          <div className="space-y-0.5">
            <h3 className="font-sans font-bold text-xs text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
              <Database className="w-4 h-4 text-emerald-400" /> PostgreSQL Durable Sheets Registry
            </h3>
            <p className="text-[10px] text-slate-500 font-mono">
              Trace-auditable record changes logged automatically inside our persistent relational database.
            </p>
          </div>
          <button 
            onClick={() => user && fetchDatabaseLogs(user)} 
            disabled={logsLoading}
            className="text-[10px] font-mono text-slate-400 hover:text-white flex items-center gap-1 transition cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${logsLoading ? 'animate-spin' : ''}`} /> Sync DB Registry
          </button>
        </div>

        {logsLoading && dbLogs.length === 0 ? (
          <div className="text-center py-6 text-slate-500 font-mono text-xs">
            Fetching secure sheet schemas...
          </div>
        ) : dbLogs.length === 0 ? (
          <div className="text-center py-8 text-slate-600 font-mono text-xs border border-dashed border-white/5 rounded-xl">
            No PostgreSQL registry items found. Select or create sheets in drive to populate transactions.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-[11px] text-slate-300">
              <thead>
                <tr className="border-b border-white/5 text-left text-slate-500 uppercase text-[9px] tracking-widest">
                  <th className="py-2.5 px-3">Registry ID</th>
                  <th className="py-2.5 px-3">Spreadsheet ID</th>
                  <th className="py-2.5 px-3">Title</th>
                  <th className="py-2.5 px-3">Action Type</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {dbLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.01] transition">
                    <td className="py-3 px-3 text-slate-500 font-bold">#{log.id}</td>
                    <td className="py-3 px-3 text-slate-400 max-w-[120px] truncate">{log.spreadsheetId}</td>
                    <td className="py-3 px-3 text-slate-200">{log.title}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        log.actionType === 'CREATE' ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-900/40' :
                        log.actionType === 'WRITE' ? 'bg-blue-950/50 text-blue-400 border border-blue-900/40' :
                        'bg-slate-950/50 text-slate-400 border border-slate-900/40'
                      }`}>
                        {log.actionType}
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
