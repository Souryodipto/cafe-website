export const formatCurrency = (amount, currency = 'INR') => {
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  const symbol = symbols[currency] || currency;
  return `${symbol}${Number(amount).toFixed(2)}`;
};

export const formatCurrencyShort = (amount, currency = 'INR') => {
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  const symbol = symbols[currency] || currency;
  if (amount >= 100000) return `${symbol}${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `${symbol}${(amount / 1000).toFixed(1)}K`;
  return `${symbol}${Number(amount).toFixed(0)}`;
};

export const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
};

export const formatTime = (dateString) => {
  return new Date(dateString).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true
  });
};

export const formatDateTime = (dateString) => {
  return `${formatDate(dateString)}, ${formatTime(dateString)}`;
};

export const getDietIcon = (dietType) => {
  switch (dietType) {
    case 'veg': return '🟢';
    case 'non-veg': return '🔴';
    case 'vegan': return '🌿';
    default: return '🟢';
  }
};

export const getStatusColor = (status) => {
  switch (status) {
    case 'new': return 'bg-yellow-500';
    case 'preparing': return 'bg-blue-500';
    case 'ready': return 'bg-green-500';
    case 'completed': return 'bg-gray-500';
    default: return 'bg-gray-500';
  }
};

export const getStatusEmoji = (status) => {
  switch (status) {
    case 'new': return '🟡';
    case 'preparing': return '🔵';
    case 'ready': return '🟢';
    case 'completed': return '✅';
    default: return '⚪';
  }
};
