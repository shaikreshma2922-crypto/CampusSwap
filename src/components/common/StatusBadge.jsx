import React from 'react';

export default function StatusBadge({ status }) {
  const styles = {
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Accepted: 'bg-mint-50 text-mint-700 border-mint-200',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    Completed: 'bg-skyaccent-50 text-navy border-skyaccent-200',
    Resolved: 'bg-mint-50 text-mint-700 border-mint-200',
    Dismissed: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  const key = status
    ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
    : '';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] || styles[key] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}
