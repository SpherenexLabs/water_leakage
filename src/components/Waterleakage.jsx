import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue } from 'firebase/database';

const WaterLeakageDetection = () => {
  // Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyAXHnvNZkb00PXbG5JidbD4PbRgf7l6Lgg",
    authDomain: "v2v-communication-d46c6.firebaseapp.com",
    databaseURL: "https://v2v-communication-d46c6-default-rtdb.firebaseio.com",
    projectId: "v2v-communication-d46c6",
    storageBucket: "v2v-communication-d46c6.firebasestorage.app",
    messagingSenderId: "536888356116",
    appId: "1:536888356116:web:c6bbab9c6faae7c84e2601",
    measurementId: "G-FXLP4KQXWM"
  };

  // State management
  const [l1Value, setL1Value] = useState(0);
  const [l2Value, setL2Value] = useState(0);
  const [difference, setDifference] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [history, setHistory] = useState([]);
  const [totalAlerts, setTotalAlerts] = useState(0);
  const [toasts, setToasts] = useState([]);

  // Initialize Firebase
  useEffect(() => {
    const app = initializeApp(firebaseConfig);
    const database = getDatabase(app);
    const sensorRef = ref(database, 'Two_Flow_sensor');

    // Load history from localStorage
    const savedHistory = JSON.parse(localStorage.getItem('leakageHistory')) || [];
    setHistory(savedHistory);

    // Listen to Firebase data
    const unsubscribe = onValue(
      sensorRef,
      (snapshot) => {
        setIsConnected(true);
        const data = snapshot.val();
        
        if (data) {
          const l1 = parseFloat(data.L1.replace(' ML', '').replace('O', '0')) || 0;
          const l2 = parseFloat(data.L2.replace(' ML', '').replace('O', '0')) || 0;
          const diff = l1 - l2;

          setL1Value(l1);
          setL2Value(l2);
          setDifference(diff);

          // Check for leakage
          if (Math.abs(diff) > 0) {
            showToast(diff.toFixed(1));
            setTotalAlerts(prev => prev + 1);
          }

          // Add to history
          addToHistory(l1, l2, diff.toFixed(1));
        }
      },
      (error) => {
        console.error('Firebase error:', error);
        setIsConnected(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Add to history
  const addToHistory = (l1, l2, diff) => {
    const timestamp = new Date().toLocaleString();
    const status = getStatusText(parseFloat(diff));

    const newRecord = { timestamp, l1, l2, difference: diff, status };
    
    setHistory(prev => {
      const updated = [newRecord, ...prev].slice(0, 100);
      localStorage.setItem('leakageHistory', JSON.stringify(updated));
      return updated;
    });
  };

  // Show toast notification
  const showToast = (diff) => {
    const id = Date.now();
    const newToast = { id, difference: diff };
    
    setToasts(prev => [...prev, newToast]);

    // Play sound alert
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZURE');
      audio.play().catch(e => console.log('Audio play failed:', e));
    } catch (e) {
      console.log('Audio error:', e);
    }

    // Auto remove after 5 seconds
    setTimeout(() => {
      removeToast(id);
    }, 5000);
  };

  // Remove toast
  const removeToast = (id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  // Clear history
  const clearHistory = () => {
    if (window.confirm('Are you sure you want to clear all history?')) {
      setHistory([]);
      setTotalAlerts(0);
      localStorage.removeItem('leakageHistory');
    }
  };

  // Get status class
  const getStatusClass = (diff) => {
    return Math.abs(diff) > 0 ? 'status-alert' : 'status-normal';
  };

  // Get status text
  const getStatusText = (diff) => {
    return Math.abs(diff) > 0 ? '🚨 LEAKAGE DETECTED!' : '✅ Normal';
  };

  // Calculate statistics
  const stats = {
    totalReadings: history.length,
    totalAlerts: totalAlerts,
    maxDifference: history.length > 0 ? Math.max(...history.map(r => Math.abs(parseFloat(r.difference)))) : 0,
    avgDifference: history.length > 0 
      ? (history.reduce((sum, r) => sum + Math.abs(parseFloat(r.difference)), 0) / history.length).toFixed(1) 
      : 0
  };

  // Styles
  const styles = {
    body: {
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      minHeight: '100vh',
      padding: '20px',
      margin: 0
    },
    container: {
      maxWidth: '1200px',
      margin: '0 auto'
    },
    h1: {
      textAlign: 'center',
      color: 'white',
      marginBottom: '30px',
      fontSize: '2.5em',
      textShadow: '2px 2px 4px rgba(0, 0, 0, 0.3)'
    },
    sensorGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: '20px',
      marginBottom: '30px'
    },
    sensorCard: {
      background: 'white',
      borderRadius: '15px',
      padding: '25px',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)',
      transition: 'transform 0.3s ease'
    },
    sensorTitle: {
      fontSize: '1.5em',
      color: '#667eea',
      marginBottom: '15px',
      fontWeight: 'bold'
    },
    sensorValue: {
      fontSize: '3em',
      fontWeight: 'bold',
      color: '#333',
      margin: '10px 0'
    },
    sensorUnit: {
      color: '#666',
      fontSize: '1.2em'
    },
    differenceCard: {
      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      color: 'white',
      borderRadius: '15px',
      padding: '30px',
      marginBottom: '30px',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)',
      textAlign: 'center'
    },
    differenceTitle: {
      fontSize: '1.8em',
      marginBottom: '15px'
    },
    differenceValue: {
      fontSize: '4em',
      fontWeight: 'bold',
      textShadow: '2px 2px 4px rgba(0, 0, 0, 0.2)'
    },
    toastContainer: {
      position: 'fixed',
      top: '80px',
      right: '20px',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      maxWidth: '400px'
    },
    toast: {
      background: 'linear-gradient(135deg, #ff4444 0%, #cc0000 100%)',
      color: 'white',
      borderRadius: '12px',
      padding: '20px',
      boxShadow: '0 8px 25px rgba(0, 0, 0, 0.3)',
      display: 'flex',
      alignItems: 'center',
      gap: '15px',
      minWidth: '350px',
      borderLeft: '5px solid #fff',
      animation: 'slideIn 0.4s ease-out'
    },
    toastIcon: {
      fontSize: '2.5em'
    },
    toastContent: {
      flex: 1
    },
    toastTitle: {
      fontSize: '1.2em',
      fontWeight: 'bold',
      marginBottom: '5px'
    },
    toastMessage: {
      fontSize: '1em',
      opacity: 0.95
    },
    toastClose: {
      background: 'rgba(255, 255, 255, 0.2)',
      border: 'none',
      color: 'white',
      width: '30px',
      height: '30px',
      borderRadius: '50%',
      cursor: 'pointer',
      fontSize: '1.2em',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    connectionStatus: {
      position: 'fixed',
      top: '20px',
      right: '20px',
      padding: '10px 20px',
      borderRadius: '25px',
      color: 'white',
      fontWeight: 'bold',
      boxShadow: '0 5px 15px rgba(0, 0, 0, 0.2)',
      background: isConnected ? '#4CAF50' : '#f44336'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '15px',
      marginBottom: '20px'
    },
    statCard: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      padding: '20px',
      borderRadius: '10px',
      textAlign: 'center'
    },
    statLabel: {
      fontSize: '0.9em',
      opacity: 0.9,
      marginBottom: '5px'
    },
    statValue: {
      fontSize: '2em',
      fontWeight: 'bold'
    },
    historySection: {
      background: 'white',
      borderRadius: '15px',
      padding: '25px',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.2)',
      marginTop: '30px'
    },
    historyTitle: {
      fontSize: '2em',
      color: '#667eea',
      marginBottom: '20px',
      borderBottom: '3px solid #667eea',
      paddingBottom: '10px'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      overflowX: 'auto',
      display: 'block'
    },
    th: {
      background: '#667eea',
      color: 'white',
      padding: '15px',
      textAlign: 'left',
      borderBottom: '1px solid #ddd'
    },
    td: {
      padding: '15px',
      textAlign: 'left',
      borderBottom: '1px solid #ddd'
    },
    clearBtn: {
      background: '#f44336',
      color: 'white',
      border: 'none',
      padding: '12px 25px',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '1em',
      fontWeight: 'bold',
      marginTop: '15px'
    },
    statusNormal: {
      color: '#4CAF50',
      fontWeight: 'bold'
    },
    statusAlert: {
      color: '#f44336',
      fontWeight: 'bold'
    },
    timestamp: {
      fontSize: '0.9em',
      color: '#666'
    },
    noData: {
      textAlign: 'center',
      color: '#999',
      padding: '40px',
      fontSize: '1.2em'
    }
  };

  return (
    <div style={styles.body}>
      <div style={styles.connectionStatus}>
        {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
      </div>

      {/* Toast Container */}
      <div style={styles.toastContainer}>
        {toasts.map(toast => (
          <div key={toast.id} style={styles.toast}>
            <div style={styles.toastIcon}>🚨</div>
            <div style={styles.toastContent}>
              <div style={styles.toastTitle}>LEAKAGE DETECTED!</div>
              <div style={styles.toastMessage}>Difference: {toast.difference} ML</div>
            </div>
            <button style={styles.toastClose} onClick={() => removeToast(toast.id)}>×</button>
          </div>
        ))}
      </div>

      <div style={styles.container}>
        <h1 style={styles.h1}>💧 Water Leakage Detection System</h1>

        {/* Sensor Data Grid */}
        <div style={styles.sensorGrid}>
          <div style={styles.sensorCard}>
            <div style={styles.sensorTitle}>Sensor L1</div>
            <div style={styles.sensorValue}>{l1Value}</div>
            <div style={styles.sensorUnit}>ML</div>
          </div>

          <div style={styles.sensorCard}>
            <div style={styles.sensorTitle}>Sensor L2</div>
            <div style={styles.sensorValue}>{l2Value}</div>
            <div style={styles.sensorUnit}>ML</div>
          </div>
        </div>

        {/* Difference Card */}
        <div style={styles.differenceCard}>
          <div style={styles.differenceTitle}>Flow Difference (L1 - L2)</div>
          <div style={styles.differenceValue}>{difference.toFixed(1)} ML</div>
          <div style={{ marginTop: '10px', fontSize: '1.2em' }}>
            <span>{getStatusText(difference)}</span>
          </div>
        </div>

        {/* Statistics */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>Total Readings</div>
            <div style={styles.statValue}>{stats.totalReadings}</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>Alerts Triggered</div>
            <div style={styles.statValue}>{stats.totalAlerts}</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>Max Difference</div>
            <div style={styles.statValue}>{stats.maxDifference}</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>Avg Difference</div>
            <div style={styles.statValue}>{stats.avgDifference}</div>
          </div>
        </div>

        {/* History Section */}
        <div style={styles.historySection}>
          <h2 style={styles.historyTitle}>📊 Reading History</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Timestamp</th>
                  <th style={styles.th}>L1 (ML)</th>
                  <th style={styles.th}>L2 (ML)</th>
                  <th style={styles.th}>Difference (ML)</th>
                  <th style={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ ...styles.td, ...styles.noData }}>
                      No data available yet...
                    </td>
                  </tr>
                ) : (
                  history.map((record, index) => (
                    <tr key={index}>
                      <td style={{ ...styles.td, ...styles.timestamp }}>{record.timestamp}</td>
                      <td style={styles.td}>{record.l1}</td>
                      <td style={styles.td}>{record.l2}</td>
                      <td style={styles.td}>{record.difference}</td>
                      <td style={{ ...styles.td, ...(Math.abs(parseFloat(record.difference)) > 0 ? styles.statusAlert : styles.statusNormal) }}>
                        {record.status}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <button style={styles.clearBtn} onClick={clearHistory}>
            Clear History
          </button>
        </div>
      </div>
    </div>
  );
};

export default WaterLeakageDetection;
