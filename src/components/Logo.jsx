// Símbolo quadrado: uma cama macia com uma folha de acolhimento.
export default function Logo({ tamanho = 40 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" fill="none" role="img" aria-label="Logo Rusticidade Hostel">
      <rect x="4" y="4" width="56" height="56" rx="14" stroke="currentColor" strokeWidth="4" />
      <rect x="13" y="26" width="5" height="22" rx="2" fill="currentColor" />
      <rect x="46" y="32" width="5" height="16" rx="2" fill="currentColor" />
      <rect x="13" y="35" width="38" height="9" rx="3" fill="currentColor" />
      <rect x="20" y="29" width="10" height="6" rx="2.5" fill="currentColor" />
      <rect x="33" y="29" width="10" height="6" rx="2.5" fill="currentColor" />
      <path d="M41 21c1-7 7-10 13-9 0 7-5 11-13 9z" fill="currentColor" />
      <path d="M41 21c3-3 6-5 9-7" stroke="var(--logo-fundo, #fff)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}
