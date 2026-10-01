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
export function FieldGraphic({ field }: { field: string }) {
  return <svg viewBox="0 0 320 130" fill="none" aria-hidden="true">
    <path d="M30 110H290M30 20V110" stroke="currentColor" opacity=".2" />
    {field === "finance" ? <><path d="M55 108V87M93 108V69M131 108V80M169 108V50M207 108V37M245 108V19" stroke="currentColor" strokeWidth="16" opacity=".18" /><path d="M42 93L90 73L130 79L170 46L213 43L274 16" stroke="currentColor" strokeWidth="2" /><circle cx="274" cy="16" r="4" fill="currentColor" /></> : field === "ai-data" ? <>
      <path d="M63 34L155 23L257 63L167 106L63 34L59 98L257 63M155 23L167 106M63 34L257 63M59 98L155 23" stroke="currentColor" opacity=".35" />
      {[[63,34],[155,23],[257,63],[167,106],[59,98]].map(([cx,cy],i) => <circle key={i} cx={cx} cy={cy} r={i===2?9:6} fill="currentColor" />)}
    </> : <><rect x="59" y="17" width="201" height="96" rx="4" stroke="currentColor" opacity=".6" /><path d="M59 38H260M104 59L84 75L104 91M216 59L236 75L216 91M175 52L151 97" stroke="currentColor" strokeWidth="2" /><circle cx="73" cy="28" r="2" fill="currentColor" /><circle cx="82" cy="28" r="2" fill="currentColor" /><circle cx="91" cy="28" r="2" fill="currentColor" /></>}
  </svg>;
}
