import { handlePhoneInput, formatPhoneDisplay } from '../utils/validation';

export default function PhoneInput({ value, onChange, placeholder = 'Телефон (+7 ...)', className, ...props }) {
  const displayValue = value ? formatPhoneDisplay(value) : value;

  function handleChange(e) {
    const raw = e.target.value;
    const next = handlePhoneInput(raw);
    onChange(next);
  }

  return (
    <input
      type="tel"
      placeholder={placeholder}
      value={displayValue}
      onChange={handleChange}
      className={className}
      {...props}
    />
  );
}
