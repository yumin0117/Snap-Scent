import { useEffect, useRef } from 'react';

// 7장 useRef/useEffect + 13장 합성: 창의 내용은 children으로 받습니다.
export default function Modal({ title, onClose, children, wide = false }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const previousFocus = document.activeElement;
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      if (dialog.open) dialog.close();
      previousFocus?.focus();
    };
  }, []);
  return <dialog ref={dialogRef} className={`app-modal ${wide ? 'app-modal-wide' : ''}`} aria-labelledby="dialog-heading"
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}>
    <div className="modal-inner">
      <button type="button" className="modal-close" onClick={onClose} aria-label="창 닫기">×</button>
      <h2 id="dialog-heading">{title}</h2>
      {children}
    </div>
  </dialog>;
}
