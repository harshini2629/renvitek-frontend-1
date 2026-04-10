import React from 'react';
import Card from './Card';
import { ResponsiveContainer } from 'recharts';

const ChartContainer = ({ title, children, height = 300, action }) => {
  return (
    <Card title={title} action={action} className="w-full h-full flex flex-col">
      <div style={{ height: `${height}px`, width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export default ChartContainer;
