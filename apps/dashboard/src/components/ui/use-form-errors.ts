'use client';

import { useEffect, useRef, useState } from 'react';

/** Focus only after submission. Clearing errors while typing must leave focus alone. */
export function useFormErrors<T extends object>(initial: T) {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState(initial);
  const submitted = useRef(false);

  function reportErrors(next: T) {
    submitted.current = true;
    setErrors(next);
  }

  useEffect(() => {
    if (!submitted.current) return;
    submitted.current = false;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')?.focus();
  }, [errors]);

  return { formRef, errors, setErrors, reportErrors };
}
