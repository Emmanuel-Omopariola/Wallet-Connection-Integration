import { useState, useEffect, useCallback } from 'react';

export const useWallet = () => {
  const [walletState, setWalletState] = useState({
    isConnected: false,
    address: '',
    balance: '',
    network: '',
    chainId: null,
    isConnecting: false
  });

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      throw new Error('MetaMask not installed');
    }

    setWalletState(prev => ({ ...prev, isConnecting: true }));
    
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });
      
      if (accounts.length > 0) {
        await updateWalletState();
      }
    } catch (error) {
      setWalletState(prev => ({ ...prev, isConnecting: false }));
      throw error;
    }
  }, []);

  const updateWalletState = useCallback(async () => {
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
        
        setWalletState({
          isConnected: true,
          address: accounts[0],
          balance: balanceInEth,
          chainId: chainIdDecimal,
          isConnecting: false
        });
      }
    } catch (error) {
      console.error('Error updating wallet state:', error);
    }
  }, []);

  const disconnectWallet = useCallback(() => {
    setWalletState({
      isConnected: false,
      address: '',
      balance: '',
      network: '',
      chainId: null,
      isConnecting: false
    });
  }, []);

  return {
    walletState,
    connectWallet,
    disconnectWallet,
    updateWalletState
  };
};