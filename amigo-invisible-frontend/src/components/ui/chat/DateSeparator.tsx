import React from 'react';

interface DateSeparatorProps {
  dateText: string;
}

const DateSeparator: React.FC<DateSeparatorProps> = ({ dateText }) => {
  return (
    <div className="date-separator" style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(220, 220, 220, 0.5)', // Gris claro con transparencia
      padding: '4px 8px',
      borderRadius: '10px',
      margin: '8px auto', // Centrado horizontal
      width: 'fit-content',
    }}>
      <span style={{
        fontSize: '0.8em', // Texto más pequeño
        color: '#666',
      }}>{dateText}</span>
    </div>
  );
};

export default DateSeparator;
