export function ResearchDiagram() {
  return <svg viewBox="0 0 520 470" fill="none" role="img" aria-labelledby="research-title research-description">
    <title id="research-title">経済学・情報技術・プログラミングが交わる学び</title>
    <desc id="research-description">経済学、AI・機械学習、実用的プログラミングの3つの円が重なり、中心にマシンエコノミクスがあります。</desc>
    <g stroke="#ffffff" strokeOpacity=".07"><path d="M0 80H520M0 160H520M0 240H520M0 320H520M0 400H520M100 0V470M180 0V470M260 0V470M340 0V470M420 0V470" /></g>
    <circle cx="260" cy="175" r="126" fill="#e6bc61" fillOpacity=".06" stroke="#e6bc61" strokeWidth="1.5" />
    <circle cx="184" cy="297" r="126" fill="#98c7d9" fillOpacity=".04" stroke="#98c7d9" strokeWidth="1.5" />
    <circle cx="336" cy="297" r="126" fill="#bec9f6" fillOpacity=".04" stroke="#bec9f6" strokeWidth="1.5" />
    <g fill="#f7f5ef" textAnchor="middle" fontFamily="inherit">
      <text x="260" y="117" fontSize="11" letterSpacing="2" fill="#e6bc61">ECONOMICS</text><text x="260" y="146" fontSize="22" fontWeight="700">経済学</text>
      <text x="147" y="310" fontSize="10" letterSpacing="1.5" fill="#98c7d9">PROGRAMMING</text><text x="147" y="337" fontSize="16" fontWeight="700">実用的な</text><text x="147" y="360" fontSize="16" fontWeight="700">プログラミング</text>
      <text x="373" y="310" fontSize="10" letterSpacing="1.5" fill="#bec9f6">AI & DATA</text><text x="373" y="337" fontSize="18" fontWeight="700">機械学習・</text><text x="373" y="363" fontSize="18" fontWeight="700">情報技術</text>
      <text x="260" y="250" fontSize="30" fontFamily="Georgia, serif" fontStyle="italic">Me.</text><text x="260" y="273" fontSize="8" letterSpacing="1">MEET. EXPLORE. CREATE.</text>
    </g>
    <g fill="#e6bc61"><circle cx="260" cy="49" r="4" /><circle cx="69" cy="348" r="4" /><circle cx="451" cy="348" r="4" /></g>
  </svg>;
}
