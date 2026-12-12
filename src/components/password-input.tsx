"use client";

import { useState, type InputHTMLAttributes } from "react";

// A password box with a Show/Hide button inside its right end, so a password
// typed on the iPad's keyboard can be checked before it is sent. The button is
// type="button": a tap never submits the form. It sits inside the field's
// <label>, but a tap on a button inside a label goes to the button only.
export function PasswordInput({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <span className="relative flex">
      <input
        {...props}
        type={shown ? "text" : "password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`${className} w-full pr-20`}
      />
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-label={shown ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex min-h-11 min-w-16 items-center justify-center px-3 text-sm font-medium text-link active:opacity-70"
      >
        {shown ? "Hide" : "Show"}
      </button>
    </span>
  );
}
