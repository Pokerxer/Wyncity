'use client';
import { useId, useState } from 'react';
export default function PasswordField({
  label = 'Password',
  name = 'password',
  fresh = false,
}: {
  label?: string;
  name?: string;
  fresh?: boolean;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="ui-auth-field">
      <label htmlFor={id}>{label}</label>
      <span className="ui-auth-password">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={fresh ? 'new-password' : 'current-password'}
          required
          minLength={name === 'confirmPassword' ? undefined : fresh ? 8 : 1}
          maxLength={128}
        />
        <button
          type="button"
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </span>
    </div>
  );
}
