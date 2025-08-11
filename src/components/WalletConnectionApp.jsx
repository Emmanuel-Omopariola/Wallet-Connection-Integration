import React, { useState, useEffect, useCallback } from 'react';
import { Wallet, CheckCircle, AlertCircle, Loader, Copy, ExternalLink, Zap, Network, ArrowUpRight } from 'lucide-react';

const WalletConnectionApp = () => {
  // Core State Management
  const [walletState, setWalletState] = useState({
    isConnected: false,
    address: '',
    balance: '',
    network: '',
    chainId: null,
    isConnecting: false
  });
  
  const [transactionState, setTransactionState] = useState({
    isPending: false,
    isSuccess: false,
    isError: false,
    hash: '',
    message: '',
    confirmationStep: ''
  });

  const [notifications, setNotifications] = useState([]);

  // Network Configuration
  const supportedNetworks = {
    1: { name: 'Ethereum Mainnet', currency: 'ETH', color: '#3b82f6', explorer: 'https://etherscan.io' },
    137: { name: 'Polygon', currency: 'MATIC', color: '#8b5cf6', explorer: 'https://polygonscan.com' },
    5: { name: 'Goerli Testnet', currency: 'ETH', color: '#eab308', explorer: 'https://goerli.etherscan.io' },
    80001: { name: 'Mumbai Testnet', currency: 'MATIC', color: '#f97316', explorer: 'https://mumbai.polygonscan.com' }
  };

  // Notification System
  const addNotification = useCallback((type, message) => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  }, []);

  // Wallet Detection
  const isMetaMaskInstalled = () => {
    return typeof window !== 'undefined' && window.ethereum && window.ethereum.isMetaMask;
  };

  // Get Wallet Details
  const getWalletDetails = async () => {
    if (!window.ethereum) return;

    try {
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      const chainIdDecimal = parseInt(chainId, 16);
      
      if (accounts.length > 0) {
        const balance = await window.ethereum.request({
          method: 'eth_getBalance',
          params: [accounts[0], 'latest']
        });
        
        const balanceInEth = (parseInt(balance, 16) / Math.pow(10, 18)).toFixed(4);
        const network = supportedNetworks[chainIdDecimal];
        
        setWalletState({
          isConnected: true,
          address: accounts[0],
          balance: balanceInEth,
          network: network ? network.name : 'Unknown Network',
          chainId: chainIdDecimal,
          isConnecting: false
        });
      }
    } catch (error) {
      console.error('Error getting wallet details:', error);
      addNotification('error', 'Failed to get wallet details');
    }
  };

  // Connect Wallet
  const connectWallet = async () => {
    if (!isMetaMaskInstalled()) {
      addNotification('error', 'MetaMask is not installed. Please install MetaMask to continue.');
      return;
    }

    setWalletState(prev => ({ ...prev, isConnecting: true }));
    
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });
      
      if (accounts.length > 0) {
        await getWalletDetails();
        addNotification('success', 'Wallet connected successfully!');
      }
    } catch (error) {
      console.error('Connection error:', error);
      addNotification('error', 'Failed to connect wallet');
      setWalletState(prev => ({ ...prev, isConnecting: false }));
    }
  };

  // Disconnect Wallet
  const disconnectWallet = () => {
    setWalletState({
      isConnected: false,
      address: '',
      balance: '',
      network: '',
      chainId: null,
      isConnecting: false
    });
    addNotification('info', 'Wallet disconnected');
  };

  // Simulate Transaction (for demo purposes)
  const simulateTransaction = async () => {
    if (!walletState.isConnected) {
      addNotification('error', 'Please connect your wallet first');
      return;
    }

    setTransactionState({
      isPending: true,
      isSuccess: false,
      isError: false,
      hash: '',
      message: 'Preparing transaction...',
      confirmationStep: 'confirm-wallet'
    });

    try {
      // Step 1: Confirm in wallet
      setTimeout(() => {
        setTransactionState(prev => ({
          ...prev,
          message: 'Please confirm transaction in your wallet',
          confirmationStep: 'confirming'
        }));
      }, 1000);

      // Simulate transaction request
      const transactionParameters = {
        to: '0x742d35Cc6634C0532925a3b8D1c9C88cCafccFD1',
        from: walletState.address,
        value: '0x2386F26FC10000', // 0.01 ETH
        gasLimit: '0x5208', // 21000
        gasPrice: '0x9184e72a000', // 10000000000000
      };

      // This would normally be a real transaction
      const txHash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [transactionParameters],
      });

      setTransactionState({
        isPending: false,
        isSuccess: true,
        isError: false,
        hash: txHash,
        message: 'Transaction successful!',
        confirmationStep: 'completed'
      });

      addNotification('success', 'Transaction completed successfully!');
      
      // Refresh wallet details
      setTimeout(() => {
        getWalletDetails();
      }, 2000);

    } catch (error) {
      setTransactionState({
        isPending: false,
        isSuccess: false,
        isError: true,
        hash: '',
        message: error.message || 'Transaction failed',
        confirmationStep: 'failed'
      });
      addNotification('error', 'Transaction failed');
    }
  };

  // Event Listeners for MetaMask
  useEffect(() => {
    if (window.ethereum) {
      // Account change listener
      const handleAccountsChanged = (accounts) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else {
          getWalletDetails();
          addNotification('info', 'Account changed');
        }
      };

      // Network change listener
      const handleChainChanged = (chainId) => {
        const chainIdDecimal = parseInt(chainId, 16);
        const network = supportedNetworks[chainIdDecimal];
        
        setWalletState(prev => ({
          ...prev,
          chainId: chainIdDecimal,
          network: network ? network.name : 'Unknown Network'
        }));
        
        addNotification('info', `Network changed to ${network ? network.name : 'Unknown Network'}`);
        getWalletDetails();
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      // Check if already connected
      getWalletDetails();

      return () => {
        if (window.ethereum.removeListener) {
          window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
          window.ethereum.removeListener('chainChanged', handleChainChanged);
        }
      };
    }
  }, []);

  // Copy address to clipboard
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    addNotification('success', 'Address copied to clipboard');
  };

  // Format address
  const formatAddress = (address) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const notificationStyles = {
    success: { backgroundColor: '#10b981', color: 'white' },
    error: { backgroundColor: '#ef4444', color: 'white' },
    info: { backgroundColor: '#3b82f6', color: 'white' }
  };

  return (
    <div className="app-container">
      {/* Notifications */}
      <div style={{
        position: 'fixed',
        top: '1rem',
        right: '1rem',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem'
      }}>
        {notifications.map((notification) => (
          <div
            key={notification.id}
            style={{
              ...notificationStyles[notification.type],
              padding: '1rem',
              borderRadius: '0.5rem',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
              maxWidth: '24rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            {notification.type === 'success' && <CheckCircle size={20} />}
            {notification.type === 'error' && <AlertCircle size={20} />}
            {notification.type === 'info' && <Zap size={20} />}
            <span style={{ fontSize: '0.875rem' }}>{notification.message}</span>
          </div>
        ))}
      </div>

      <div className="container">
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 style={{ 
            fontSize: '2.5rem', 
            fontWeight: 'bold', 
            color: 'white', 
            marginBottom: '1rem' 
          }}>
             Wallet Connection
          </h1>
          <p style={{ color: '#d1d5db', fontSize: '1.125rem' }}>
            Connect your wallet and interact with the blockchain seamlessly
          </p>
        </div>

        {/* Main Content */}
        <div style={{ 
          maxWidth: '64rem', 
          margin: '0 auto', 
          display: 'grid', 
          gap: '2rem',
          gridTemplateColumns: window.innerWidth > 768 ? '1fr 1fr' : '1fr'
        }}>
          
          {/* Wallet Connection Card */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <Wallet style={{ color: '#60a5fa' }} size={28} />
              <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'white' }}>Wallet Status</h2>
            </div>

            {!walletState.isConnected ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ color: '#d1d5db' }}>Connect your MetaMask wallet to get started</p>
                <button
                  onClick={connectWallet}
                  disabled={walletState.isConnecting}
                  className="btn-primary"
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}
                >
                  {walletState.isConnecting ? (
                    <>
                      <Loader className="animate-spin" size={20} />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <Wallet size={20} />
                      Connect Wallet
                    </>
                  )}
                </button>
                
                {!isMetaMaskInstalled() && (
                  <div style={{
                    backgroundColor: 'rgba(234, 179, 8, 0.2)',
                    border: '1px solid rgba(234, 179, 8, 0.3)',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                    marginTop: '1rem'
                  }}>
                    <p style={{ color: '#fef08a', fontSize: '0.875rem' }}>
                      MetaMask not detected. 
                      <a 
                        href="https://metamask.io" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{ textDecoration: 'underline', marginLeft: '0.25rem' }}
                      >
                        Install MetaMask
                      </a>
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Connected Status */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981' }}>
                  <CheckCircle size={20} />
                  <span style={{ fontWeight: '600' }}>Connected</span>
                </div>

                {/* Address */}
                <div style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.2)',
                  borderRadius: '0.5rem',
                  padding: '1rem'
                }}>
                  <label style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Address</label>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
                    <span style={{ color: 'white', fontFamily: 'monospace' }}>{formatAddress(walletState.address)}</span>
                    <button
                      onClick={() => copyToClipboard(walletState.address)}
                      style={{
                        color: '#60a5fa',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0.25rem'
                      }}
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                </div>

                {/* Balance */}
                <div style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.2)',
                  borderRadius: '0.5rem',
                  padding: '1rem'
                }}>
                  <label style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Balance</label>
                  <p style={{ color: 'white', fontSize: '1.125rem', fontWeight: '600' }}>
                    {walletState.balance} {supportedNetworks[walletState.chainId]?.currency || 'ETH'}
                  </p>
                </div>

                {/* Network */}
                <div style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.2)',
                  borderRadius: '0.5rem',
                  padding: '1rem'
                }}>
                  <label style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Network</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                    <div style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: supportedNetworks[walletState.chainId]?.color || '#6b7280'
                    }}></div>
                    <span style={{ color: 'white' }}>{walletState.network}</span>
                  </div>
                </div>

                {/* Disconnect Button */}
                <button
                  onClick={disconnectWallet}
                  style={{
                    width: '100%',
                    backgroundColor: 'rgba(239, 68, 68, 0.2)',
                    color: '#f87171',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    fontWeight: '600',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '0.75rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  Disconnect
                </button>
              </div>
            )}
          </div>

          {/* Transaction Demo Card */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <Zap style={{ color: '#a855f7' }} size={28} />
              <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'white' }}>Transaction Demo</h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ color: '#d1d5db' }}>Test blockchain interaction with transaction simulation</p>

              {/* Transaction Status */}
              {transactionState.isPending && (
                <div style={{
                  backgroundColor: 'rgba(59, 130, 246, 0.2)',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  borderRadius: '0.5rem',
                  padding: '1rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Loader className="animate-spin" style={{ color: '#60a5fa' }} size={20} />
                    <div>
                      <p style={{ color: '#60a5fa', fontWeight: '600' }}>Transaction Pending</p>
                      <p style={{ color: '#93c5fd', fontSize: '0.875rem' }}>{transactionState.message}</p>
                    </div>
                  </div>
                </div>
              )}

              {transactionState.isSuccess && (
                <div style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.2)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '0.5rem',
                  padding: '1rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                    <CheckCircle style={{ color: '#10b981' }} size={20} />
                    <p style={{ color: '#10b981', fontWeight: '600' }}>Transaction Successful!</p>
                  </div>
                  {transactionState.hash && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <p style={{ color: '#a7f3d0', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Transaction Hash:</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <code style={{
                          fontSize: '0.75rem',
                          backgroundColor: 'rgba(0, 0, 0, 0.3)',
                          padding: '0.5rem',
                          borderRadius: '0.25rem',
                          color: '#10b981',
                          flex: 1,
                          wordBreak: 'break-all'
                        }}>
                          {transactionState.hash}
                        </code>
                        <a
                          href={`${supportedNetworks[walletState.chainId]?.explorer}/tx/${transactionState.hash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#10b981', textDecoration: 'none' }}
                        >
                          <ExternalLink size={16} />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {transactionState.isError && (
                <div style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.2)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '0.5rem',
                  padding: '1rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <AlertCircle style={{ color: '#f87171' }} size={20} />
                    <div>
                      <p style={{ color: '#f87171', fontWeight: '600' }}>Transaction Failed</p>
                      <p style={{ color: '#fca5a5', fontSize: '0.875rem' }}>{transactionState.message}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Demo Transaction Button */}
              <button
                onClick={simulateTransaction}
                disabled={!walletState.isConnected || transactionState.isPending}
                style={{
                  width: '100%',
                  background: 'linear-gradient(to right, #8b5cf6, #ec4899)',
                  color: 'white',
                  fontWeight: '600',
                  padding: '1rem 1.5rem',
                  borderRadius: '0.75rem',
                  border: 'none',
                  cursor: walletState.isConnected && !transactionState.isPending ? 'pointer' : 'not-allowed',
                  opacity: !walletState.isConnected || transactionState.isPending ? 0.5 : 1,
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                {transactionState.isPending ? (
                  <>
                    <Loader className="animate-spin" size={20} />
                    Processing...
                  </>
                ) : (
                  <>
                    <ArrowUpRight size={20} />
                    Send Demo Transaction
                  </>
                )}
              </button>

              <p style={{ color: '#9ca3af', fontSize: '0.75rem', textAlign: 'center' }}>
                Demo transaction (0.01 ETH) - Make sure you have sufficient balance and are on a testnet
              </p>
            </div>
          </div>
        </div>

        {/* Technical Details */}
        <div style={{ maxWidth: '64rem', margin: '3rem auto 0' }}>
          <div className="card">
            <h3 style={{ 
              fontSize: '1.25rem', 
              fontWeight: 'bold', 
              color: 'white', 
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <Network size={24} />
              Technical Implementation Details
            </h3>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: window.innerWidth > 768 ? '1fr 1fr' : '1fr',
              gap: '1.5rem', 
              fontSize: '0.875rem' 
            }}>
              <div>
                <h4 style={{ color: '#60a5fa', fontWeight: '600', marginBottom: '0.5rem' }}>Network Change Detection</h4>
                <ul style={{ color: '#d1d5db', listStyle: 'none', padding: 0, lineHeight: 1.5 }}>
                  <li>• Listens to 'chainChanged' events</li>
                  <li>• Updates UI immediately on network switch</li>
                  <li>• Supports Ethereum, Polygon, and testnets</li>
                  <li>• Visual indicators for each network</li>
                </ul>
              </div>
              
              <div>
                <h4 style={{ color: '#a855f7', fontWeight: '600', marginBottom: '0.5rem' }}>UI State Synchronization</h4>
                <ul style={{ color: '#d1d5db', listStyle: 'none', padding: 0, lineHeight: 1.5 }}>
                  <li>• Real-time wallet state updates</li>
                  <li>• Transaction lifecycle tracking</li>
                  <li>• Loading states and confirmations</li>
                  <li>• Error handling and user feedback</li>
                </ul>
              </div>
              
              <div>
                <h4 style={{ color: '#10b981', fontWeight: '600', marginBottom: '0.5rem' }}>Connection Management</h4>
                <ul style={{ color: '#d1d5db', listStyle: 'none', padding: 0, lineHeight: 1.5 }}>
                  <li>• Automatic reconnection on page load</li>
                  <li>• Account change detection</li>
                  <li>• MetaMask installation checks</li>
                  <li>• Clean disconnect functionality</li>
                </ul>
              </div>
              
              <div>
                <h4 style={{ color: '#f97316', fontWeight: '600', marginBottom: '0.5rem' }}>Transaction Feedback</h4>
                <ul style={{ color: '#d1d5db', listStyle: 'none', padding: 0, lineHeight: 1.5 }}>
                  <li>• Step-by-step confirmation process</li>
                  <li>• Success/failure notifications</li>
                  <li>• Transaction hash display</li>
                  <li>• Explorer links for verification</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
};

export default WalletConnectionApp;