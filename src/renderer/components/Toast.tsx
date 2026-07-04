import React from 'react';

interface Props {
  message: string;
}

export default function Toast({ message }: Props) {
  return <div className="toast text-secondary">{message}</div>;
}
