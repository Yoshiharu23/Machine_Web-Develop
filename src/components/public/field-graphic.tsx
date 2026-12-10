import Image from "next/image";
import styles from "./field-graphic.module.css";

function FinancialStatements() {
  return <figure className={styles.graphic}>
    <svg className={styles.drawing} viewBox="0 0 480 290" fill="none" role="img" aria-label="財務三表の概念図。貸借対照表は資産・負債・純資産、損益計算書は売上・費用・利益、キャッシュフロー計算書は営業・投資・財務を表します。">
      {[8, 170, 332].map((x) => <g key={x}><rect x={x} y="16" width="140" height="252" rx="12" fill="white" stroke="currentColor" strokeOpacity=".3" /><path d={`M${x + 14} 76h112`} stroke="currentColor" strokeOpacity=".25" /></g>)}
      <g fill="currentColor" textAnchor="middle" fontFamily="inherit" fontSize="28" fontWeight="900"><text x="78" y="57">B/S</text><text x="240" y="57">P/L</text><text x="402" y="57">C/F</text></g>
      <rect x="22" y="96" width="52" height="148" rx="4" fill="currentColor" fillOpacity=".14" /><rect x="80" y="96" width="54" height="80" rx="4" fill="currentColor" fillOpacity=".3" /><rect x="80" y="182" width="54" height="62" rx="4" fill="currentColor" fillOpacity=".1" />
      <g fill="currentColor" textAnchor="middle" fontFamily="inherit" fontSize="16" fontWeight="700"><text x="48" y="175">資産</text><text x="107" y="141">負債</text><text x="107" y="218">純資産</text></g>
      <rect x="184" y="96" width="112" height="42" rx="4" fill="currentColor" fillOpacity=".28" /><rect x="184" y="149" width="78" height="42" rx="4" fill="currentColor" fillOpacity=".12" /><rect x="184" y="202" width="50" height="42" rx="4" fill="currentColor" fillOpacity=".45" />
      <g fill="currentColor" fontFamily="inherit" fontSize="16" fontWeight="700"><text x="195" y="123">売上</text><text x="195" y="176">費用</text><text x="195" y="229">利益</text></g>
      <path d="M402 96v148" stroke="currentColor" strokeOpacity=".4" /><rect x="402" y="98" width="50" height="31" rx="3" fill="currentColor" fillOpacity=".4" /><rect x="353" y="151" width="49" height="31" rx="3" fill="currentColor" fillOpacity=".15" /><rect x="402" y="204" width="30" height="31" rx="3" fill="currentColor" fillOpacity=".3" />
      <g fill="currentColor" fontFamily="inherit" fontSize="16" fontWeight="700"><text x="353" y="121">営業</text><text x="413" y="174">投資</text><text x="353" y="227">財務</text></g>
    </svg>
    <figcaption className={styles.statements}><span><b>B/S</b> 貸借対照表</span><span><b>P/L</b> 損益計算書</span><span><b>C/F</b> キャッシュフロー計算書</span></figcaption>
  </figure>;
}

const layers = [
  { x: 48, ys: [82, 150, 218] },
  { x: 176, ys: [48, 116, 184, 252] },
  { x: 304, ys: [48, 116, 184, 252] },
  { x: 432, ys: [116, 184] },
];
function NeuralNetwork() {
  return <figure className={styles.graphic}>
    <svg className={styles.drawing} viewBox="0 0 480 300" fill="none" role="img" aria-label="入力層から2つの隠れ層を経て出力層へつながるニューラルネットワークの概念図">
      <g stroke="currentColor" strokeWidth="1.5" strokeOpacity=".2">{layers.slice(0, -1).flatMap((layer, index) => layer.ys.flatMap((y) => layers[index + 1].ys.map((nextY) => <path key={`${index}-${y}-${nextY}`} d={`M${layer.x} ${y}L${layers[index + 1].x} ${nextY}`} />)))}</g>
      <path d="M48 150L176 116L304 184L432 116" stroke="currentColor" strokeWidth="3" strokeOpacity=".8" />
      {layers.map((layer, index) => <g key={layer.x}>{layer.ys.map((y) => <g key={y}><circle cx={layer.x} cy={y} r="20" fill="white" stroke="currentColor" strokeWidth="2" /><circle cx={layer.x} cy={y} r={index === 3 ? 12 : 8} fill="currentColor" fillOpacity={index === 3 ? .9 : .3} /></g>)}</g>)}
    </svg>
    <figcaption className={styles.layers}><span>入力層</span><span>隠れ層</span><span>出力層</span></figcaption>
  </figure>;
}

const technologies = [
  { file: "html5", label: "HTML" },
  { file: "css3", label: "CSS" },
  { file: "javascript", label: "JavaScript" },
  { file: "terraform", label: "Terraform" },
];
export function FieldGraphic({ field }: { field: string }) {
  if (field === "finance") return <FinancialStatements />;
  if (field === "ai-data") return <NeuralNetwork />;
  return <figure className={styles.graphic} aria-label="アプリ開発で使う技術">
    <ul className={styles.technologies}>{technologies.map(({ file, label }) => <li key={file}><Image src={`/icons/technologies/${file}.svg`} width={72} height={72} alt="" unoptimized /><span>{label}</span></li>)}</ul>
  </figure>;
}
