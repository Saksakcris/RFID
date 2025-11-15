import React, { useState, useEffect } from 'react';

function App() {
  const [data, setData] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const parseCSV = (text) => {
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length === 0) return [];
    
    const result = [];
    
    for (let line of lines) {
      const row = [];
      let current = '';
      let insideQuotes = false;
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        const nextChar = line[i + 1];
        
        if (char === '"' && nextChar === '"') {
          current += '"';
          i++;
        } else if (char === '"') {
          insideQuotes = !insideQuotes;
        } else if (char === ',' && !insideQuotes) {
          row.push(current.trim());
          current = '';
        } else if (char !== '\r') {
          current += char;
        }
      }
      row.push(current.trim());
      result.push(row);
    }
    
    return result;
  };

  const fetchSpreadsheetData = async (isAutoRefresh = false) => {
    try {
      if (!isAutoRefresh) {
        setLoading(true);
      }
      setError(null);
      
      // Add timestamp to prevent caching
      const timestamp = new Date().getTime();
      const csvUrl = `https://docs.google.com/spreadsheets/d/e/2PACX-1vS9m0qX-4QTNRQHE3FlWSeGmxTjPkdZfdzmGZRpTI2KiBHZ27A-BkcD-HNceWzoknJjLQOEARF39B18/pub?output=csv&timestamp=${timestamp}`;
      
      const response = await fetch(csvUrl, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      
      if (!response.ok) {
        throw new Error('Gagal mengambil data dari spreadsheet');
      }
      
      const text = await response.text();
      const rows = parseCSV(text);
      
      if (rows.length > 0) {
        const newHeaders = rows[0];
        const newData = rows.slice(1).filter(row => row.some(cell => cell && cell.trim()));
        
        // Pastikan jumlah kolom konsisten
        const maxColumns = Math.max(newHeaders.length, headers.length || 0);
        
        // Pad headers jika kurang
        while (newHeaders.length < maxColumns) {
          newHeaders.push(`Column ${newHeaders.length + 1}`);
        }
        
        // Pad data rows jika kurang
        const paddedData = newData.map(row => {
          const paddedRow = [...row];
          while (paddedRow.length < maxColumns) {
            paddedRow.push('');
          }
          return paddedRow;
        });
        
        // Selalu update data termasuk saat data kosong
        const dataChanged = JSON.stringify(paddedData) !== JSON.stringify(data);
        if (dataChanged || !isAutoRefresh) {
          setHeaders(newHeaders);
          setData(paddedData);
          setLastUpdate(new Date());
        }
      } else {
        // Jika tidak ada data sama sekali (spreadsheet kosong), reset semua
        if (data.length > 0 || headers.length > 0) {
          setHeaders([]);
          setData([]);
          setLastUpdate(new Date());
        }
      }
      
      setLoading(false);
    } catch (err) {
      console.error('Error:', err);
      // Jangan set error saat auto-refresh agar tidak mengganggu UX
      if (!isAutoRefresh) {
        setError(err.message);
      }
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchSpreadsheetData(false);
    
    // Auto-refresh every 5 seconds for real-time updates
    const interval = setInterval(() => {
      fetchSpreadsheetData(true);
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    fetchSpreadsheetData(false);
  };

  const getColumnLabel = (index) => {
    let label = '';
    let num = index;
    while (num >= 0) {
      label = String.fromCharCode(65 + (num % 26)) + label;
      num = Math.floor(num / 26) - 1;
    }
    return label;
  };

  const filteredData = searchTerm === '' 
    ? data 
    : data.filter(row => 
        row.some(cell => 
          cell && String(cell).toLowerCase().includes(searchTerm.toLowerCase())
        )
      );

  return (
    <div style={styles.app}>
      {/* Animated Background */}
      <div style={styles.bgAnimation}>
        <div style={styles.shape1}></div>
        <div style={styles.shape2}></div>
        <div style={styles.shape3}></div>
      </div>

      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.logoSection}>
            <div style={styles.iconWrapper}>
              <svg style={styles.icon} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="4" y="6" width="16" height="12" rx="2" stroke="white" strokeWidth="2" fill="none"/>
                <circle cx="8" cy="10" r="1.5" fill="white"/>
                <circle cx="12" cy="10" r="1.5" fill="white"/>
                <circle cx="16" cy="10" r="1.5" fill="white"/>
                <path d="M6 14 L18 14" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                <path d="M8 17 L16 17" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <h1 style={styles.h1}>Tapin</h1>
              <p style={styles.subtitle}>Real-time Google Sheets Data</p>
            </div>
          </div>
          
          <div style={styles.headerActions}>
            <div style={styles.searchBox}>
              <span style={styles.searchIcon}>🔍</span>
              <input
                type="text"
                placeholder="Cari data..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={styles.searchInput}
                autoComplete="off"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  style={styles.clearButton}
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
            
            {lastUpdate && (
              <div style={styles.updateBadge}>
                <span style={styles.pulsingDot}></span>
                <span style={styles.updateText}>
                  {lastUpdate.toLocaleTimeString('id-ID')}
                </span>
              </div>
            )}
            
            <button 
              onClick={handleRefresh} 
              style={{
                ...styles.refreshButton,
                ...(loading ? styles.refreshButtonLoading : {})
              }}
              disabled={loading}
            >
              <span style={styles.refreshIcon}></span>
              <span>{loading ? 'Loading...' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </header>

      <main style={styles.main}>
        {loading && data.length === 0 ? (
          <div style={styles.loadingContainer}>
            <div style={styles.loadingSpinner}>
              <div style={styles.spinnerRing}></div>
              <div style={styles.spinnerRing2}></div>
              <div style={styles.spinnerRing3}></div>
            </div>
            <h2 style={styles.loadingTitle}>Memuat Data</h2>
            <p style={styles.loadingText}>Mengambil data dari Google Sheets...</p>
          </div>
        ) : error ? (
          <div style={styles.errorContainer}>
            <div style={styles.errorIcon}>⚠️</div>
            <h2 style={styles.errorTitle}>Oops! Terjadi Kesalahan</h2>
            <p style={styles.errorText}>{error}</p>
            <button onClick={handleRefresh} style={styles.retryButton}>
              <span>🔄</span> Coba Lagi
            </button>
          </div>
        ) : (
          <div style={styles.contentWrapper}>
            <div style={styles.statsBar}>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="#667eea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M14 2V8H20" stroke="#667eea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M16 13H8" stroke="#667eea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M16 17H8" stroke="#667eea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M10 9H9H8" stroke="#667eea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div>
                  <div style={styles.statValue}>{filteredData.length}</div>
                  <div style={styles.statLabel}>Total Baris</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="3" y="3" width="7" height="7" rx="1" stroke="#667eea" strokeWidth="2"/>
                    <rect x="14" y="3" width="7" height="7" rx="1" stroke="#667eea" strokeWidth="2"/>
                    <rect x="3" y="14" width="7" height="7" rx="1" stroke="#667eea" strokeWidth="2"/>
                    <rect x="14" y="14" width="7" height="7" rx="1" stroke="#667eea" strokeWidth="2"/>
                  </svg>
                </div>
                <div>
                  <div style={styles.statValue}>{headers.length}</div>
                  <div style={styles.statLabel}>Total Kolom</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="#667eea" strokeWidth="2"/>
                    <path d="M12 6V12L16 14" stroke="#667eea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div>
                  <div style={styles.statValue}>5s</div>
                  <div style={styles.statLabel}>Auto Refresh</div>
                </div>
              </div>
            </div>

            {data.length === 0 && headers.length === 0 ? (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>📋</div>
                <h2 style={styles.emptyTitle}>Tidak Ada Data</h2>
                <p style={styles.emptyText}>Spreadsheet masih kosong. Tambahkan data untuk melihat hasilnya di sini.</p>
              </div>
            ) : (
              <div style={styles.tableCard}>
                <div style={styles.tableContainer}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.rowHeader}>
                          <div style={styles.rowNumber}>#</div>
                        </th>
                        {headers.map((header, index) => (
                          <th key={index} style={styles.colHeader}>
                            <div style={styles.colTitle}>
                              {header && header.trim() ? header.trim() : `Column ${index + 1}`}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredData.map((row, rowIndex) => (
                        <tr key={rowIndex} style={styles.tableRow}>
                          <td style={styles.rowHeader}>
                            <div style={styles.rowNumber}>{rowIndex + 1}</div>
                          </td>
                          {headers.map((_, colIndex) => {
                            const cellKey = `${rowIndex}-${colIndex}`;
                            const isHovered = hoveredCell === cellKey;
                            return (
                              <td 
                                key={colIndex} 
                                style={{
                                  ...styles.cell,
                                  ...(isHovered ? styles.cellHovered : {})
                                }}
                                onMouseEnter={() => setHoveredCell(cellKey)}
                                onMouseLeave={() => setHoveredCell(null)}
                              >
                                <div style={styles.cellContent}>
                                  {row[colIndex] !== undefined && row[colIndex] !== null 
                                    ? String(row[colIndex]).trim() 
                                    : ''}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
      
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
        
        @keyframes float2 {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-30px) rotate(-5deg); }
        }
        
        @keyframes float3 {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-25px) rotate(3deg); }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.1); }
        }
        
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes shimmer {
          0% { background-position: -1000px 0; }
          100% { background-position: 1000px 0; }
        }
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        html, body, #root {
          height: 100%;
          width: 100%;
          overflow: hidden;
        }
        
        ::-webkit-scrollbar {
          width: 10px;
          height: 10px;
        }
        
        ::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        
        ::-webkit-scrollbar-thumb {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 10px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(135deg, #764ba2 0%, #667eea 100%);
        }
      `}</style>
    </div>
  );
}

const styles = {
  app: {
    height: '100vh',
    width: '100vw',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    position: 'relative',
  },
  bgAnimation: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    zIndex: 0,
  },
  shape1: {
    position: 'absolute',
    width: '300px',
    height: '300px',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.1)',
    top: '-100px',
    right: '-100px',
    animation: 'float 8s ease-in-out infinite',
  },
  shape2: {
    position: 'absolute',
    width: '200px',
    height: '200px',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.08)',
    bottom: '50px',
    left: '100px',
    animation: 'float2 10s ease-in-out infinite',
  },
  shape3: {
    position: 'absolute',
    width: '250px',
    height: '250px',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.06)',
    top: '50%',
    left: '50%',
    animation: 'float3 12s ease-in-out infinite',
  },
  header: {
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(20px)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
    padding: '1.25rem 2rem',
    flexShrink: 0,
    position: 'relative',
    zIndex: 10,
    borderBottom: '1px solid rgba(255, 255, 255, 0.3)',
  },
  headerContent: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '2rem',
    flexWrap: 'wrap',
  },
  logoSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  iconWrapper: {
    width: '50px',
    height: '50px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
    position: 'relative',
  },
  icon: {
    width: '28px',
    height: '28px',
    position: 'relative',
  },
  h1: {
    fontSize: '1.5rem',
    fontWeight: '700',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.75rem',
    color: '#718096',
    marginTop: '0.25rem',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    background: 'white',
    border: '2px solid #e2e8f0',
    borderRadius: '12px',
    padding: '0.5rem 1rem',
    gap: '0.5rem',
    transition: 'all 0.3s',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
  },
  searchIcon: {
    fontSize: '1rem',
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    fontSize: '0.875rem',
    width: '200px',
    background: 'transparent',
    color: '#2d3748',
    fontWeight: '500',
  },
  clearButton: {
    background: 'transparent',
    border: 'none',
    color: '#a0aec0',
    cursor: 'pointer',
    fontSize: '1rem',
    padding: '0',
    width: '20px',
    height: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    transition: 'all 0.2s',
  },
  updateBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    background: 'rgba(102, 126, 234, 0.1)',
    padding: '0.5rem 1rem',
    borderRadius: '20px',
    border: '1px solid rgba(102, 126, 234, 0.2)',
  },
  pulsingDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: '#48bb78',
    animation: 'pulse 2s ease-in-out infinite',
  },
  updateText: {
    fontSize: '0.8rem',
    color: '#667eea',
    fontWeight: '600',
  },
  refreshButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '0.65rem 1.5rem',
    borderRadius: '12px',
    fontSize: '0.875rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s',
    boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
  },
  refreshButtonLoading: {
    opacity: 0.7,
    cursor: 'not-allowed',
  },
  refreshIcon: {
    fontSize: '1rem',
  },
  main: {
    flex: 1,
    padding: '1.5rem',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    zIndex: 1,
  },
  loadingContainer: {
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(20px)',
    borderRadius: '24px',
    padding: '4rem',
    textAlign: 'center',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
    margin: 'auto',
    maxWidth: '500px',
    animation: 'slideIn 0.5s ease-out',
  },
  loadingSpinner: {
    position: 'relative',
    width: '80px',
    height: '80px',
    margin: '0 auto 2rem',
  },
  spinnerRing: {
    position: 'absolute',
    width: '80px',
    height: '80px',
    border: '4px solid transparent',
    borderTopColor: '#667eea',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  spinnerRing2: {
    position: 'absolute',
    width: '60px',
    height: '60px',
    top: '10px',
    left: '10px',
    border: '4px solid transparent',
    borderTopColor: '#764ba2',
    borderRadius: '50%',
    animation: 'spin 1.5s linear infinite',
  },
  spinnerRing3: {
    position: 'absolute',
    width: '40px',
    height: '40px',
    top: '20px',
    left: '20px',
    border: '4px solid transparent',
    borderTopColor: '#667eea',
    borderRadius: '50%',
    animation: 'spin 2s linear infinite',
  },
  loadingTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: '0.5rem',
  },
  loadingText: {
    fontSize: '1rem',
    color: '#718096',
  },
  errorContainer: {
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(20px)',
    borderRadius: '24px',
    padding: '3rem',
    textAlign: 'center',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
    margin: 'auto',
    maxWidth: '500px',
    animation: 'slideIn 0.5s ease-out',
  },
  errorIcon: {
    fontSize: '4rem',
    marginBottom: '1rem',
  },
  errorTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#e53e3e',
    marginBottom: '0.5rem',
  },
  errorText: {
    fontSize: '1rem',
    color: '#718096',
    marginBottom: '2rem',
  },
  retryButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    background: 'linear-gradient(135deg, #e53e3e 0%, #fc8181 100%)',
    color: 'white',
    border: 'none',
    padding: '0.75rem 2rem',
    borderRadius: '12px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s',
    boxShadow: '0 4px 15px rgba(229, 62, 62, 0.4)',
  },
  emptyState: {
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(20px)',
    borderRadius: '24px',
    padding: '4rem',
    textAlign: 'center',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
    margin: 'auto',
    maxWidth: '500px',
    animation: 'slideIn 0.5s ease-out',
  },
  emptyIcon: {
    fontSize: '4rem',
    marginBottom: '1rem',
  },
  emptyTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: '0.5rem',
  },
  emptyText: {
    fontSize: '1rem',
    color: '#718096',
  },
  contentWrapper: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
    overflow: 'hidden',
    animation: 'slideIn 0.5s ease-out',
  },
  statsBar: {
    display: 'flex',
    gap: '1rem',
    flexShrink: 0,
  },
  statCard: {
    flex: 1,
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(20px)',
    borderRadius: '16px',
    padding: '1.25rem',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    transition: 'all 0.3s',
  },
  statIcon: {
    width: '50px',
    height: '50px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
    borderRadius: '12px',
  },
  statValue: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#2d3748',
    lineHeight: 1,
  },
  statLabel: {
    fontSize: '0.75rem',
    color: '#718096',
    marginTop: '0.25rem',
  },
  tableCard: {
    flex: 1,
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(20px)',
    borderRadius: '20px',
    overflow: 'hidden',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    display: 'flex',
    flexDirection: 'column',
  },
  tableContainer: {
    flex: 1,
    overflow: 'auto',
    position: 'relative',
  },
  table: {
    width: '100%',
    borderCollapse: 'separate',
    borderSpacing: 0,
    fontSize: '0.875rem',
  },
  tableRow: {
    transition: 'all 0.2s',
  },
  rowHeader: {
    background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
    color: '#667eea',
    fontWeight: '700',
    padding: '1rem',
    border: 'none',
    borderRight: '2px solid rgba(102, 126, 234, 0.1)',
    textAlign: 'center',
    minWidth: '70px',
    position: 'sticky',
    left: 0,
    zIndex: 11,
  },
  rowNumber: {
    fontSize: '0.875rem',
  },
  colHeader: {
    background: 'linear-gradient(to bottom, rgba(255, 255, 255, 0.98), rgba(247, 250, 252, 0.98))',
    backdropFilter: 'blur(10px)',
    color: '#2d3748',
    fontWeight: '700',
    padding: '1rem',
    border: 'none',
    borderBottom: '2px solid rgba(102, 126, 234, 0.2)',
    textAlign: 'left',
    minWidth: '180px',
    position: 'sticky',
    top: 0,
    zIndex: 10,
  },
  colTitle: {
    fontSize: '0.875rem',
    color: '#2d3748',
    fontWeight: '700',
  },
  cell: {
    padding: 0,
    border: 'none',
    borderBottom: '1px solid #f0f0f0',
    background: 'white',
    minWidth: '180px',
    maxWidth: '400px',
    transition: 'all 0.2s',
  },
  cellHovered: {
    background: 'rgba(102, 126, 234, 0.05)',
    transform: 'scale(1.01)',
  },
  cellContent: {
    padding: '1rem',
    minHeight: '50px',
    wordWrap: 'break-word',
    overflowWrap: 'break-word',
    color: '#2d3748',
    fontSize: '0.875rem',
    lineHeight: '1.6',
    whiteSpace: 'normal',
  },
};

export default App;