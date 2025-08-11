// Web3 utility functions
export const formatAddress = (address) => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

export const formatBalance = (balance) => {
  return (parseInt(balance, 16) / Math.pow(10, 18)).toFixed(4);
};

export const isValidAddress = (address) => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

export const getNetworkName = (chainId) => {
  const networks = {
    1: 'Ethereum Mainnet',
    137: 'Polygon',
    5: 'Goerli Testnet',
    80001: 'Mumbai Testnet'
  };
  return networks[chainId] || 'Unknown Network';
};