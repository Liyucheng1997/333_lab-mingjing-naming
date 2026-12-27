// 线描图：首页图块与观相取景框共用
export const Face = ({ labels }) => <svg viewBox={labels ? '-20 0 340 380' : '30 0 240 380'} className="art" aria-hidden="true">
  <path d="M150 40C88 40 60 90 61 152c1 54 10 94 35 133 19 31 39 48 54 48s35-17 54-48c25-39 34-79 35-133 1-62-27-112-89-112Z" />
  <path d="M61 152c-14-9-20 9-15 34 4 21 14 29 21 24M239 152c14-9 20 9 15 34-4 21-14 29-21 24" />
  <path d="M66 118C70 78 104 62 150 62s80 16 84 56M118 42C116 14 134 6 150 6s34 8 32 36M112 42h76" />
  <path d="M88 141q24-17 50-5M162 136q26-12 50 5" className="thick" /><path d="M93 164q21-15 42 0-21 11-42 0ZM165 164q21-15 42 0-21 11-42 0Z" /><circle cx="114" cy="163" r="5" /><circle cx="186" cy="163" r="5" />
  <path d="M143 158c0 24-6 46-12 60-3 12 9 15 19 17 10-2 22-5 19-17-6-14-12-36-12-60" /><path d="M119 270q17-9 31-3 14-6 31 3-31 20-62 0Zm0 0q31 5 62 0" /><path d="M136 306q14 7 28 0" />
  {labels && <g className="guide"><path d="M52 117H248M52 240H248" />{[['官禄', 150, 88, 0], ['命宫', 150, 144, 0], ['财帛', 150, 224, 0], ['迁移', 82, 106, -1], ['夫妻', 80, 163, -1], ['奴仆', 104, 292, -1], ['福德', 214, 102, 1], ['兄弟', 192, 128, 1], ['子女', 187, 186, 1]].map(([t, x, y, side]) => <g key={t}><circle cx={x} cy={y} r="3" />{side ? <><path d={`M${x + side * 7} ${y}H${side < 0 ? 22 : 278}`} /><text x={side < 0 ? 2 : 298} y={y + 5}>{t}</text></> : <text x={x} y={y - 9}>{t}</text>}</g>)}</g>}
</svg>
export const Palm = ({ labels }) => <svg viewBox="0 0 300 380" className="art" aria-hidden="true">
  <path d="M106 372c-1-32-11-54-26-76-20-28-38-54-54-80-9-16 6-30 22-18 16 13 28 27 41 39 0-38-5-78-11-138-1-20 20-23 24-4 6 34 10 54 15 81 0-46 0-86 2-124 1-20 24-20 25 0 2 38 3 78 4 122 3-40 7-74 13-108 4-18 25-14 23 4-3 36-5 70-6 110 7-24 15-48 25-70 8-16 26-8 21 10-9 36-13 76-15 112-2 40-8 68-12 94-2 18-1 32 0 46" />
  <g className="thick"><path d="M207 220c-28-4-56-12-84-30" /><path d="M91 238c36-8 74 6 107 34" /><path d="M91 238c30 14 42 60 26 118" /><path d="M150 352c4-50 2-98-7-146" /></g>
  {labels && <g className="guide">{[['感情线', 178, 208], ['智慧线', 176, 250], ['生命线', 104, 312], ['事业线', 172, 326], ['木星丘', 100, 196], ['金星丘', 78, 268]].map(([t, x, y]) => <text key={t} x={x} y={y}>{t}</text>)}</g>}
</svg>
export const Body = () => <svg viewBox="0 0 300 380" className="art" aria-hidden="true">
  <path d="M150 18c-16 0-23 12-22 27 1 17 10 29 22 29s21-12 22-29c1-15-6-27-22-27ZM136 70v14c-22 6-44 11-50 32-8 28-14 62-20 96l18 6 18-66M164 70v14c22 6 44 11 50 32 8 28 14 62 20 96l-18 6-18-66M136 84l14 16 14-16M102 152c2 34-4 60-8 92-4 36-6 74-6 108h124c0-34-2-72-6-108-4-32-10-58-8-92M104 190h92M150 190v162M120 352v12h-20M180 352v12h20" /><path d="M150 100v90" />
  <g className="guide"><path d="M150 4v372M70 112h160M80 190h140" /></g>
</svg>
export const Glyph = ({ char = '永' }) => <svg viewBox="36 76 228 228" className="art" aria-hidden="true"><path d="M40 80h220v220H40z" /><g className="guide"><path d="M150 80v220M40 190h220M40 80l220 220M260 80 40 300" /></g><text x="150" y="262" className="ink-char">{char}</text></svg>
export const Room = () => <svg viewBox="0 0 300 380" className="art" aria-hidden="true"><path d="M20 70h260v250H20zM84 120h132v138H84zM20 70l64 50M280 70l-64 50M20 320l64-62M280 320l-64-62M116 140h68v62h-68zM150 140v62M116 171h68" /><path d="M96 296l22-34h64l22 34zM104 296v18M196 296v18M36 150v120l28-24v-78zM246 180l16 8v80l-16-14z" /><g className="guide"><path d="M150 96v240M60 220q90-44 180 0" /></g></svg>
export const GUIDES = { 面相: () => <Face labels />, 手相: () => <Palm labels />, 体相: Body, 字相: Glyph, 居相: Room }

const walk = [46, 58, 40, 52, 66, 60, 78, 64, 82, 96, 84, 70, 58, 66, 50, 62, 74, 92, 104, 92, 112, 98, 118, 106, 90, 100, 84, 96, 110, 122, 108, 126, 114, 130, 118, 102, 112, 96, 106, 120]
export const ArtCurve = () => <svg viewBox="0 0 800 160" className="art" aria-hidden="true">{walk.map((v, i) => { const prev = walk[i - 1] ?? 50; const x = 10 + i * 20; const up = v >= prev; return <g key={i}><path d={`M${x} ${148 - Math.max(v, prev) - 12}V${148 - Math.min(v, prev) + 10}`} /><rect x={x - 5.5} y={148 - Math.max(v, prev)} width="11" height={Math.max(3, Math.abs(v - prev))} className={up ? 'solid' : 'hollow'} /></g> })}</svg>
export const ArtMatch = () => <svg viewBox="46 8 210 154" className="art" aria-hidden="true">{[115, 185].map((x, k) => <g key={x}><circle cx={x} cy="85" r="68" /><circle cx={x} cy="85" r="52" />{Array.from({ length: 12 }, (_, i) => <line key={i} x1={x} y1="17" x2={x} y2="33" transform={`rotate(${i * 30 + k * 15} ${x} 85)`} />)}</g>)}</svg>
export const ArtHexagram = ({ bits = [1, 0, 1, 1, 0, 0] }) => <svg viewBox="30 8 140 150" className="art" aria-hidden="true">{bits.map((b, i) => { const y = 148 - i * 26; return b ? <path key={i} className="bar" d={`M30 ${y}h140`} /> : <path key={i} className="bar" d={`M30 ${y}h60M110 ${y}h60`} /> })}</svg>
export const ArtBook = () => <svg viewBox="58 10 186 154" className="art" aria-hidden="true"><path d="M60 14h180v146H60zM76 14v146" /><path d="M76 40H60M76 74H60M76 108H60M76 138H60" />{[108, 134, 160, 186, 212].map((x, i) => <path key={x} className="thick" d={`M${x} 34v${[92, 70, 104, 58, 84][i]}`} />)}</svg>
export const ArtTalk = () => <svg viewBox="28 20 246 136" className="art" aria-hidden="true"><path d="M30 24h150v56H74L52 98V80H30zM270 78H140v56h84l22 18v-18h24z" /><path d="M52 44h96M52 60h62M162 98h84M162 114h50" className="thick" /></svg>
