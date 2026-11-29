'use client';

import { useState } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';

export function ProfileFormClient({
  initialName,
  initialPhone,
  email,
}: {
  initialName: string;
  initialPhone: string;
  email: string;
}) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      });
      if (res.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-md space-y-4">
      <div>
        <label className="block text-xs font-bold mb-1">Email (Read-Only)</label>
        <input
          disabled
          value={email}
          className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-500"
        />
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Full Name</label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs font-bold mb-1">Phone Number</label>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-full gold-pill-btn text-xs font-bold px-6 py-3 inline-flex items-center gap-2 cursor-pointer"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Profile'}
      </button>

      {saved && (
        <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          Profile updated!
        </p>
      )}
    </form>
  );
}
