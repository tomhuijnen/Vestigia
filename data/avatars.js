/* Vestigia – avatars: tekeningen in een vak van 100 × 100, bedoeld voor een ronde achtergrond.
   currentColor = de lichte tint, var(--av-bg) = de achtergrondkleur (voor uitsparingen), #1f3428 = donker.
   De medaille-avatars (één per medaillesoort) zijn in kleur. Prijs, te koop en gratis staan in Supabase (shop_items), niet hier. */
"use strict";
const AVATARS = {
  "das": `<path fill="currentColor" fill-opacity=".55" d="M2 104C6 82 22 70 38 68H62C78 70 94 82 98 104Z"/>
<path fill="currentColor" d="M50 88C45 88 42 84 40 80L26 54C21 44 22 31 31 24C37 19 43 17 50 17C57 17 63 19 69 24C78 31 79 44 74 54L60 80C58 84 55 88 50 88Z"/>
<path fill="#1f3428" d="M27 33C30 27 36 26 39 30C42 35 43 44 45 56L47 72C47 77 44 78 42 74L31 54C27 46 25 39 27 33Z"/>
<path fill="#1f3428" d="M73 33C70 27 64 26 61 30C58 35 57 44 55 56L53 72C53 77 56 78 58 74L69 54C73 46 75 39 73 33Z"/>
<circle cx="27" cy="27" r="6.5" fill="#1f3428"/><circle cx="73" cy="27" r="6.5" fill="#1f3428"/>
<path d="M22 25C23 21 27 19 31 21M78 25C77 21 73 19 69 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="39.5" cy="47" r="1.8" fill="currentColor"/><circle cx="60.5" cy="47" r="1.8" fill="currentColor"/>
<path fill="#1f3428" d="M44 80C44 76 47 75 50 75C53 75 56 76 56 80C56 84 53 86 50 86C47 86 44 84 44 80Z"/>`,
  "egel": `<path fill="currentColor" fill-opacity=".55" d="M8 72C7 50 22 33 44 31C62 30 76 39 80 52L78 72Z"/>
<path d="M8.9 63.2L4.1 68.3 M10.7 56.9L5.1 61.1 M13.4 51.0L7.2 54.3 M16.9 45.6L10.3 47.9 M21.2 41.0L14.3 42.1 M26.1 37.3L19.1 37.2 M31.5 34.5L24.6 33.3 M37.3 32.7L30.7 30.4 M43.2 32.0L37.1 28.6 M49.2 32.4L43.7 28.1 M55.0 33.9L50.3 28.7 M60.5 36.4L56.7 30.6 M65.5 39.9L62.8 33.5 M70.0 44.3L68.3 37.5 M73.8 49.5L73.2 42.5 M76.7 55.3L77.3 48.3 M14.5 65.8L10.6 70.3 M16.2 59.6L11.5 63.3 M18.9 53.9L13.6 56.6 M22.6 48.8L16.9 50.4 M27.2 44.7L21.2 45.1 M32.3 41.6L26.4 40.9 M38.0 39.7L32.3 37.8 M43.8 39.0L38.6 36.0 M49.7 39.6L45.1 35.7 M55.3 41.4L51.6 36.7 M60.5 44.5L57.8 39.1 M65.1 48.5L63.5 42.7 M68.8 53.5L68.4 47.5 M71.7 59.2L72.4 53.3 M20.8 65.2L16.6 69.4 M23.2 59.1L18.0 62.1 M26.8 53.9L21.0 55.5 M31.5 49.8L25.5 49.9 M37.0 47.1L31.2 45.8 M43.0 46.0L37.7 43.2 M49.0 46.6L44.6 42.6 M54.7 48.7L51.4 43.7 M59.8 52.4L57.8 46.7 M63.8 57.3L63.3 51.3 M26.4 67.8L22.4 72.2 M28.7 62.0L23.4 64.8 M32.6 57.3L26.7 58.3 M37.8 54.2L31.9 53.2 M43.6 53.0L38.3 50.1 M49.5 53.9L45.5 49.5 M54.8 56.8L52.4 51.3 M58.9 61.3L58.4 55.3 M33.0 67.3L28.2 70.9 M36.9 62.3L30.9 63.0 M42.7 60.1L37.3 57.6 M49.0 61.1L45.5 56.2 M53.8 65.1L53.3 59.1" fill="none" stroke="#1f3428" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.4 66.4L4.0 71.9 M9.7 60.0L4.5 64.7 M11.9 53.8L6.1 57.7 M15.1 48.2L8.6 51.0 M19.0 43.2L12.2 44.9 M23.6 39.0L16.6 39.6 M28.8 35.7L21.8 35.1 M34.4 33.5L27.6 31.7 M40.2 32.2L33.8 29.4 M46.2 32.1L40.4 28.2 M52.1 33.0L47.0 28.3 M57.8 35.0L53.5 29.5 M63.1 38.1L59.8 31.9 M67.9 42.0L65.6 35.4 M72.0 46.8L70.9 39.9 M75.3 52.3L75.4 45.3 M15.2 62.7L10.9 66.8 M17.4 56.7L12.4 59.9 M20.7 51.2L15.1 53.4 M24.8 46.6L18.9 47.7 M29.7 43.0L23.7 42.8 M35.1 40.5L29.2 39.2 M40.9 39.2L35.4 36.7 M46.7 39.1L41.9 35.7 M52.5 40.4L48.4 36.0 M58.0 42.8L54.8 37.7 M62.9 46.4L60.7 40.8 M67.1 50.9L66.1 45.0 M70.4 56.3L70.5 50.3 M20.2 68.4L16.5 73.1 M21.8 62.1L17.1 65.7 M24.8 56.4L19.3 58.7 M29.0 51.7L23.1 52.6 M34.2 48.3L28.2 47.6 M40.0 46.4L34.4 44.3 M46.0 46.1L41.1 42.7 M51.9 47.5L48.0 42.9 M57.4 50.4L54.7 45.0 M61.9 54.7L60.7 48.8 M65.3 60.1L65.6 54.1 M27.3 64.8L22.6 68.5 M30.5 59.5L24.8 61.4 M35.1 55.5L29.1 55.5 M40.6 53.3L35.0 51.4 M46.6 53.2L41.9 49.5 M52.2 55.1L49.0 50.1 M57.0 58.9L55.6 53.0 M60.3 64.0L60.9 58.1 M34.6 64.5L29.0 66.8 M39.7 60.8L33.7 59.9 M45.9 60.2L41.3 56.4 M51.6 62.8L49.6 57.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
<path fill="currentColor" d="M70 72C69 62 72 53 79 50C85 51 89 56 93 62C95 64 94 66 92 67L84 70C80 73 74 74 70 72Z"/>
<circle cx="94" cy="64.5" r="2.4" fill="#1f3428"/><circle cx="81" cy="57" r="2.2" fill="#1f3428"/>
<path fill="#1f3428" d="M74 53C74 49 78 48 80 51C79 53 77 54 74 53Z"/>
<path fill="#1f3428" d="M20 71L18 78C18 80 23 80 23 78L25 71ZM34 72L33 79C33 81 38 81 38 79L39 72ZM60 72L60 79C60 81 65 81 65 79L65 72ZM73 71L74 78C74 80 79 80 79 78L78 71Z"/>`,
  "eekhoorn": `<path fill="currentColor" fill-opacity=".55" d="M44.0 90.0Q37.4 93.6 30.0 92.0L30.0 92.0Q22.8 91.3 18.0 86.0L18.0 86.0Q12.3 81.3 11.0 74.0L11.0 74.0Q7.4 67.4 9.0 60.0L9.0 60.0Q8.0 52.5 12.0 46.0L12.0 46.0Q12.7 38.8 18.0 34.0L18.0 34.0Q20.0 27.4 26.0 24.0L26.0 24.0Q29.2 19.2 35.0 19.0L35.0 19.0Q39.3 16.9 43.0 20.0L43.0 20.0Q47.2 21.6 47.0 26.0L47.0 26.0Q47.9 30.5 44.0 33.0L44.0 33.0Q42.3 38.3 37.0 40.0L37.0 40.0Q37.4 46.0 33.0 50.0L33.0 50.0Q35.6 56.0 33.0 62.0L33.0 62.0Q37.5 67.2 37.0 74.0L37.0 74.0Q42.1 76.4 43.0 82.0L43.0 82.0Q46.1 85.7 44.0 90.0Z"/>
<path d="M18 50C20 40 26 30 34 25M16 66C16 58 18 52 22 46M24 80C20 74 20 68 22 62" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
<path fill="currentColor" d="M50 48C45 56 40 66 42 76C43 85 49 90 58 90C66 90 70 84 69 74C68 64 64 56 59 50Z"/>
<path fill="currentColor" fill-opacity=".72" d="M44 74C44 66 50 62 56 64C62 66 64 74 62 82C60 88 52 90 47 88C44 85 43 80 44 74Z"/>
<path fill="currentColor" d="M48 44C47 35 53 29 61 29C67 29 71 33 74 38C76 41 75 44 72 45C68 47 63 50 58 52C53 52 49 49 48 44Z"/>
<path fill="currentColor" d="M53 33L50 18L58 30ZM60 30L62 17L66 31Z"/>
<circle cx="64" cy="37" r="2.4" fill="#1f3428"/><circle cx="74.5" cy="40" r="1.6" fill="#1f3428"/>
<path fill="currentColor" d="M62 54C66 52 70 52 72 55L68 58C66 58 64 57 62 54Z" fill-opacity=".72"/>
<ellipse cx="72" cy="59" rx="4" ry="5" fill="#1f3428"/><path fill="currentColor" d="M69 56C70 53 74 53 75 56Z"/>
<path fill="currentColor" fill-opacity=".72" d="M48 87C52 86 58 86 62 88C62 91 48 91 48 87Z"/>`,
  "vos": `<path fill="#1f3428" d="M23 42L18 9L44 27Z"/><path fill="#1f3428" d="M77 42L82 9L56 27Z"/>
<path fill="currentColor" d="M26 36L22 16L38 28Z" fill-opacity=".85"/><path fill="currentColor" d="M74 36L78 16L62 28Z" fill-opacity=".85"/>
<path fill="currentColor" fill-opacity=".55" d="M50 26C62 26 72 30 78 40C82 47 80 56 72 61L58 79C55 83 45 83 42 79L28 61C20 56 18 47 22 40C28 30 38 26 50 26Z"/>
<path fill="currentColor" d="M22 46C26 56 36 58 44 62C47 66 48 72 50 72C52 72 53 66 56 62C64 58 74 56 78 46C82 54 80 60 72 64L58 80C55 84 45 84 42 80L28 64C20 60 18 54 22 46Z"/>
<path fill="#1f3428" d="M33 47C36 45 41 46 43 49C40 50 36 50 33 47ZM67 47C64 45 59 46 57 49C60 50 64 50 67 47Z"/>
<path fill="#1f3428" d="M45 78C45 75 48 74 50 74C52 74 55 75 55 78C55 81 52 83 50 83C48 83 45 81 45 78Z"/>
`,
  "otter": `<path fill="currentColor" fill-opacity=".3" d="M0 66H100V100H0Z"/>
<path fill="currentColor" fill-opacity=".55" d="M18 66C16 46 30 30 50 30C70 30 84 46 82 66Z"/>
<circle cx="24" cy="40" r="5" fill="currentColor" fill-opacity=".55"/><circle cx="76" cy="40" r="5" fill="currentColor" fill-opacity=".55"/>
<path fill="currentColor" d="M32 66C30 58 36 52 42 52C45 52 47 53 50 53C53 53 55 52 58 52C64 52 70 58 68 66Z"/>
<circle cx="37" cy="44" r="2.8" fill="#1f3428"/><circle cx="63" cy="44" r="2.8" fill="#1f3428"/>
<path fill="#1f3428" d="M44 52C44 48 47 47 50 47C53 47 56 48 56 52C56 55 53 57 50 57C47 57 44 55 44 52Z"/>
<path d="M50 57V61M45 62C48 64 52 64 55 62" fill="none" stroke="#1f3428" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M34 58L12 54M34 61L13 63M66 58L88 54M66 61L87 63" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M8 72C14 69 20 69 26 72M74 72C80 69 86 69 92 72M30 80C38 77 46 77 54 80" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  "bever": `<path fill="currentColor" fill-opacity=".55" d="M6 104C8 80 24 68 50 68C76 68 92 80 94 104Z"/>
<path fill="currentColor" fill-opacity=".55" d="M50 18C68 18 80 32 80 50C80 66 68 80 50 80C32 80 20 66 20 50C20 32 32 18 50 18Z"/>
<circle cx="24" cy="30" r="5.5" fill="currentColor" fill-opacity=".55"/><circle cx="76" cy="30" r="5.5" fill="currentColor" fill-opacity=".55"/>
<circle cx="24" cy="30" r="2.6" fill="#1f3428"/><circle cx="76" cy="30" r="2.6" fill="#1f3428"/>
<path fill="currentColor" d="M36 62C34 54 40 48 50 48C60 48 66 54 64 62C62 68 56 70 50 70C44 70 38 68 36 62Z" fill-opacity=".8"/>
<circle cx="38" cy="40" r="2.6" fill="#1f3428"/><circle cx="62" cy="40" r="2.6" fill="#1f3428"/>
<path fill="#1f3428" d="M44 52C44 49 47 48 50 48C53 48 56 49 56 52C56 55 53 56 50 56C47 56 44 55 44 52Z"/>
<path fill="#1f3428" d="M43 64C46 66 54 66 57 64L56 70H44Z"/>
<path fill="currentColor" d="M44.5 65.5H55.5V77C55.5 79 53 80 50 80C47 80 44.5 79 44.5 77Z"/>
<path d="M50 66V80" fill="none" stroke="#1f3428" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M36 58L18 55M36 62L19 65M64 58L82 55M64 62L81 65" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>`,
  "ree": `<path fill="currentColor" fill-opacity=".55" d="M36 36C28 38 16 34 10 26C20 22 30 26 38 32ZM64 36C72 38 84 34 90 26C80 22 70 26 62 32Z"/>
<path fill="currentColor" d="M34 34C26 34 18 30 14 27C22 26 29 29 34 32ZM66 34C74 34 82 30 86 27C78 26 71 29 66 32Z" fill-opacity=".7"/>
<path fill="currentColor" d="M43 30L41 20L37 10M41 20L46 13M41 24L36 22M57 30L59 20L63 10M59 20L54 13M59 24L64 22" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
<path fill="currentColor" fill-opacity=".55" d="M50 28C60 28 68 34 68 44C68 52 64 58 62 66L58 82C56 88 44 88 42 82L38 66C36 58 32 52 32 44C32 34 40 28 50 28Z"/>
<path fill="currentColor" d="M42 30C46 28 54 28 58 30L56 34C52 33 48 33 44 34Z" fill-opacity=".9"/>
<path fill="#1f3428" d="M38 46C40 44 44 45 45 48C42 49 39 48 38 46ZM62 46C60 44 56 45 55 48C58 49 61 48 62 46Z"/>
<path fill="#1f3428" d="M45 78C45 75 47 74 50 74C53 74 55 75 55 78C55 80 53 81 50 81C47 81 45 80 45 78Z"/>
<path fill="currentColor" d="M44 82C46 86 54 86 56 82C55 87 53 89 50 89C47 89 45 87 44 82Z"/>`,
  "ijsvogel": `<path fill="#1f3428" d="M0 80C30 76 66 78 100 74L100 79C66 82 30 80 0 85Z"/>
<path fill="currentColor" fill-opacity=".55" d="M34 68L26 82L32 83L40 72Z"/>
<path fill="currentColor" fill-opacity=".55" d="M40 22C50 18 60 22 62 32C63 38 60 42 58 44C62 52 62 62 56 70C50 76 40 78 34 72C28 66 28 54 32 44C30 36 32 26 40 22Z"/>
<path fill="currentColor" d="M58 44C62 52 62 62 56 70C51 75 44 76 40 73C46 70 52 62 52 52C52 48 54 45 58 44Z" fill-opacity=".9"/>
<path fill="#1f3428" d="M60 30L95 37L60 38Z"/>
<path fill="currentColor" d="M54 38C57 40 59 42 58 46C55 46 52 44 52 40Z"/>
<path fill="#1f3428" d="M42 32C46 30 52 31 58 34C54 36 48 36 42 35Z" fill-opacity=".7"/>
<circle cx="54" cy="31" r="2.6" fill="#1f3428"/><circle cx="54.8" cy="30.2" r=".8" fill="currentColor"/>
<path d="M36 50C40 56 42 62 40 68M38 46C44 52 46 60 44 68" fill="none" stroke="#1f3428" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
<path fill="#1f3428" d="M46 74L45 79M51 73L51 78" stroke="#1f3428" stroke-width="2.2" stroke-linecap="round"/>`,
  "kerkuil": `<path fill="currentColor" fill-opacity=".55" d="M50 22C66 22 80 34 82 52C84 70 72 88 50 94C28 88 16 70 18 52C20 34 34 22 50 22Z"/>
<path fill="currentColor" d="M50 74C62 74 70 80 72 90C66 96 58 98 50 98C42 98 34 96 28 90C30 80 38 74 50 74Z" fill-opacity=".9"/>
<path fill="currentColor" d="M50 36C46 28 36 24 29 28C22 33 22 44 26 54C30 64 40 72 50 76C60 72 70 64 74 54C78 44 78 33 71 28C64 24 54 28 50 36Z"/>
<path d="M50 36C46 28 36 24 29 28C22 33 22 44 26 54C30 64 40 72 50 76C60 72 70 64 74 54C78 44 78 33 71 28C64 24 54 28 50 36Z" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="40" cy="47" rx="4" ry="4.5" fill="#1f3428"/><ellipse cx="60" cy="47" rx="4" ry="4.5" fill="#1f3428"/>
<path fill="currentColor" fill-opacity=".55" d="M50 48C48 52 47 58 50 63C53 58 52 52 50 48Z"/>
<path d="M34 38C38 36 44 38 47 44M66 38C62 36 56 38 53 44" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
<g fill="#1f3428"><circle cx="42" cy="84" r="1.1"/><circle cx="50" cy="86" r="1.1"/><circle cx="58" cy="84" r="1.1"/><circle cx="46" cy="91" r="1.1"/><circle cx="54" cy="91" r="1.1"/></g>
<g fill="#1f3428" fill-opacity=".5"><circle cx="30" cy="70" r="1"/><circle cx="70" cy="70" r="1"/><circle cx="26" cy="60" r="1"/><circle cx="74" cy="60" r="1"/></g>`,
  "oehoe": `<path fill="currentColor" fill-opacity=".55" d="M30 30L20 8L40 22C46 20 54 20 60 22L80 8L70 30C78 40 80 56 74 70C68 84 60 94 50 96C40 94 32 84 26 70C20 56 22 40 30 30Z"/>
<path fill="currentColor" d="M50 58C60 58 68 66 70 78C66 88 58 94 50 94C42 94 34 88 30 78C32 66 40 58 50 58Z" fill-opacity=".55"/>
<path fill="currentColor" d="M50 34C44 28 32 28 28 36C26 44 30 54 38 58C44 60 48 58 50 56C52 58 56 60 62 58C70 54 74 44 72 36C68 28 56 28 50 34Z" fill-opacity=".55"/>
<circle cx="39" cy="43" r="7.5" fill="currentColor"/><circle cx="61" cy="43" r="7.5" fill="currentColor"/>
<circle cx="39" cy="43" r="4" fill="#1f3428"/><circle cx="61" cy="43" r="4" fill="#1f3428"/>
<circle cx="40.5" cy="41.5" r="1.1" fill="currentColor"/><circle cx="62.5" cy="41.5" r="1.1" fill="currentColor"/>
<path fill="#1f3428" d="M50 46L46 52C47 56 49 58 50 59C51 58 53 56 54 52Z"/>
<path d="M40 66l0 5 M46 70l0 6 M52 68l0 6 M58 66l0 5 M44 78l0 5 M50 80l0 6 M56 78l0 5 M38 76l0 4 M62 75l0 4 M48 88l0 4 M54 88l0 4" fill="none" stroke="#1f3428" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M24 18L30 26M76 18L70 26" fill="none" stroke="#1f3428" stroke-opacity=".5" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  "levendbarende-hagedis": `<path fill="currentColor" fill-opacity=".3" d="M0 62C30 58 70 58 100 62V100H0Z"/>
<path d="M20 74C30 72 40 74 50 72M56 76C66 74 76 76 86 74M30 84C44 82 56 84 70 82" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
<g transform="translate(4 -16) scale(1.1)"><path fill="currentColor" fill-opacity=".55" d="M10 56C10 51 14 48 20 48C24 48 28 49 32 50C42 48 56 50 66 54C76 58 86 58 96 54C90 62 80 64 68 62C56 62 44 62 32 62C24 62 18 62 14 60C11 59 10 58 10 56Z"/>
<path fill="currentColor" d="M16 57C22 60 28 61 34 61C44 61 56 61 66 60C58 64 44 64 32 64C24 64 18 62 16 57Z" fill-opacity=".85"/>
<path fill="#1f3428" d="M32 50C42 48 56 50 66 54C70 56 74 57 78 57C70 58 66 55 60 54C50 52 40 52 30 53Z" fill-opacity=".9"/>
<circle cx="18" cy="52" r="1.8" fill="#1f3428"/>
<path fill="#1f3428" d="M10 56L15 56" stroke="#1f3428" stroke-width="1.2"/>
<g fill="#1f3428" fill-opacity=".6"><circle cx="40" cy="57" r="1"/><circle cx="48" cy="58" r="1"/><circle cx="56" cy="57" r="1"/><circle cx="44" cy="55" r=".9"/><circle cx="52" cy="55" r=".9"/></g>
<path fill="currentColor" fill-opacity=".55" d="M30 60L26 68L22 68M30 60L28 69M56 60L54 68L50 69M56 60L58 69"  fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  "zandhagedis": `<path fill="currentColor" fill-opacity=".3" d="M50 76C50 86 56 92 64 94C70 95 76 92 78 88C72 90 66 90 60 86C55 83 53 80 52 74Z" fill-opacity=".55"/>
<path d="M45 36L34 31L29 25M45 36L33 38L28 35M55 36L66 31L71 25M55 36L67 38L72 35M45 57L34 62L30 69M45 57L35 66L34 72M55 57L66 62L70 69M55 57L65 66L66 72" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<path fill="currentColor" fill-opacity=".55" d="M50 12C55 12 58 16 58 21C58 25 56 27 55 29C59 35 60 46 58 56C56 64 53 70 50 76C47 70 44 64 42 56C40 46 41 35 45 29C44 27 42 25 42 21C42 16 45 12 50 12Z"/>
<path fill="#1f3428" d="M50 22C53 22 54 26 54 30C55 40 55 52 53 62C52 68 51 72 50 76C49 72 48 68 47 62C45 52 45 40 46 30C46 26 47 22 50 22Z" fill-opacity=".85"/>
<g fill="currentColor"><circle cx="48.3" cy="34" r="1"/><circle cx="51.7" cy="40" r="1"/><circle cx="48.2" cy="46" r="1"/><circle cx="51.8" cy="52" r="1"/><circle cx="48.6" cy="58" r="1"/><circle cx="51.3" cy="64" r="1"/></g>
<circle cx="46.5" cy="19" r="1.4" fill="#1f3428"/><circle cx="53.5" cy="19" r="1.4" fill="#1f3428"/>`,
  "adder": `<g transform="translate(9 3) scale(.84)"><path fill="#a4c1a6" d="M11.0 81.1 L12.5 82.6 L14.3 84.1 L16.2 85.4 L18.4 86.7 L20.7 87.9 L23.2 89.0 L25.8 90.0 L28.5 90.9 L31.3 91.7 L34.2 92.4 L37.1 93.1 L40.2 93.6 L43.2 94.0 L46.3 94.4 L49.4 94.7 L52.5 94.8 L55.6 94.9 L58.6 94.9 L61.6 94.7 L64.5 94.5 L67.4 94.2 L70.1 93.7 L72.8 93.1 L75.4 92.4 L77.8 91.6 L80.2 90.6 L82.4 89.5 L84.4 88.2 L86.3 86.6 L87.7 85.1 L80.3 78.9 L79.5 80.1 L78.6 81.0 L77.5 81.9 L76.1 82.9 L74.5 83.7 L72.6 84.6 L70.6 85.3 L68.4 86.0 L66.0 86.6 L63.5 87.1 L60.9 87.6 L58.1 87.9 L55.3 88.1 L52.5 88.3 L49.6 88.3 L46.7 88.3 L43.8 88.2 L40.9 88.0 L38.0 87.7 L35.2 87.3 L32.4 86.8 L29.7 86.3 L27.1 85.6 L24.6 84.9 L22.3 84.1 L20.1 83.2 L18.1 82.2 L16.2 81.2 L14.5 80.1 L13.0 78.9Z"/>
<path d="M12.6 79.4 L14.7 83.4 L19.7 84.0 L23.5 88.0 L29.4 87.3 L34.4 91.3 L40.7 89.2 L46.4 93.0 L52.5 89.8 L58.5 93.3 L63.7 88.8 L69.7 92.0 L73.3 86.3 L79.3 88.9 L79.9 82.6 L86.0 83.7" fill="none" stroke="#1f3428" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/>
<path fill="#a4c1a6" d="M88.4 83.9 L89.2 82.5 L89.8 80.8 L90.2 79.0 L90.3 77.2 L90.3 75.4 L89.9 73.6 L89.3 71.9 L88.6 70.3 L87.6 68.8 L86.5 67.4 L85.3 66.2 L83.9 65.0 L82.5 63.9 L81.0 63.0 L79.4 62.1 L77.7 61.2 L76.0 60.5 L74.1 59.9 L72.2 59.3 L70.3 58.8 L68.3 58.3 L66.2 58.0 L64.1 57.7 L62.0 57.5 L59.8 57.5 L57.6 57.6 L55.3 57.8 L53.1 58.0 L50.8 58.4 L48.7 58.8 L51.3 73.2 L53.2 72.9 L54.9 72.7 L56.6 72.5 L58.3 72.5 L60.0 72.4 L61.6 72.5 L63.2 72.4 L64.8 72.4 L66.3 72.5 L67.8 72.6 L69.2 72.8 L70.5 73.0 L71.8 73.3 L73.0 73.6 L74.1 73.9 L75.1 74.3 L76.0 74.7 L76.8 75.1 L77.5 75.5 L78.1 75.8 L78.6 76.2 L78.9 76.5 L79.2 76.8 L79.5 77.1 L79.7 77.4 L79.8 77.7 L79.9 78.0 L79.9 78.5 L79.9 79.1 L79.6 80.1Z"/>
<path d="M81.6 80.9 L87.6 80.3 L82.2 77.6 L87.6 74.4 L81.1 75.1 L84.6 69.3 L78.4 72.8 L79.7 65.5 L74.1 70.8 L73.3 62.8 L68.3 69.5 L65.9 61.2 L61.7 69.1 L57.7 60.9 L54.5 69.4 L49.3 62.0" fill="none" stroke="#1f3428" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/>
<path fill="#a4c1a6" d="M48.7 58.8 L47.0 59.1 L45.5 59.3 L44.1 59.4 L42.8 59.5 L41.7 59.4 L40.6 59.3 L39.6 59.2 L38.8 59.0 L38.1 58.8 L37.5 58.5 L37.0 58.3 L36.6 58.1 L36.3 57.9 L36.1 57.7 L36.0 57.6 L35.9 57.5 L35.8 57.5 L35.8 57.5 L35.8 57.5 L35.7 57.4 L35.7 57.4 L35.7 57.2 L35.8 57.0 L35.9 56.7 L36.1 56.4 L36.5 55.9 L36.9 55.4 L37.5 54.9 L38.3 54.3 L39.4 53.5 L32.6 42.5 L31.0 43.4 L29.4 44.5 L28.0 45.7 L26.6 47.0 L25.5 48.4 L24.4 49.9 L23.6 51.5 L22.9 53.2 L22.4 55.0 L22.2 56.8 L22.2 58.6 L22.4 60.4 L22.9 62.2 L23.6 63.9 L24.5 65.4 L25.6 66.9 L26.9 68.2 L28.2 69.3 L29.7 70.3 L31.3 71.2 L32.9 72.0 L34.7 72.6 L36.5 73.1 L38.5 73.5 L40.4 73.8 L42.5 73.9 L44.6 73.9 L46.8 73.8 L49.1 73.6 L51.3 73.2Z"/>
<path d="M50.7 70.0 L45.8 62.6 L42.6 70.7 L40.1 62.5 L35.6 69.6 L36.1 61.4 L30.1 66.8 L33.7 59.8 L26.4 62.4 L32.8 58.1 L25.2 56.9 L32.8 56.3 L27.0 51.5 L34.2 53.9 L31.3 46.8 L37.9 51.1" fill="none" stroke="#1f3428" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
<path fill="#a4c1a6" d="M39.3 53.6 L40.2 53.0 L41.1 52.5 L41.9 52.1 L42.7 51.6 L43.6 51.2 L44.4 50.7 L45.2 50.3 L46.0 49.9 L46.8 49.5 L47.6 49.1 L48.4 48.7 L49.2 48.3 L50.0 47.9 L50.8 47.5 L51.6 47.0 L52.4 46.5 L53.3 46.0 L54.1 45.5 L54.9 44.9 L55.7 44.3 L56.5 43.6 L57.2 42.9 L58.0 42.1 L58.7 41.3 L59.4 40.4 L60.0 39.5 L60.6 38.5 L61.2 37.5 L61.7 36.4 L62.2 35.4 L51.8 30.6 L51.5 31.3 L51.1 31.9 L50.8 32.4 L50.5 32.8 L50.1 33.2 L49.8 33.6 L49.5 33.9 L49.1 34.3 L48.7 34.6 L48.3 34.8 L47.9 35.1 L47.5 35.4 L47.0 35.7 L46.4 36.0 L45.9 36.2 L45.3 36.5 L44.6 36.8 L43.9 37.1 L43.2 37.4 L42.4 37.8 L41.6 38.1 L40.7 38.5 L39.8 38.9 L38.9 39.3 L37.9 39.7 L36.9 40.2 L35.9 40.7 L34.8 41.2 L33.8 41.8 L32.7 42.4Z"/>
<path d="M34.2 44.9 L39.7 50.0 L38.2 42.7 L43.1 48.2 L41.9 41.0 L46.4 46.6 L45.1 39.6 L49.6 45.0 L47.8 38.3 L52.6 43.2 L50.0 37.0 L55.4 40.9 L51.8 35.3 L57.9 38.0 L53.4 33.1 L59.8 34.3" fill="none" stroke="#1f3428" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
<g transform="translate(62 30) scale(1.18) translate(-62 -30)"><path fill="#a4c1a6" d="M49 40C48 31 53 24 61 22C68 20.5 75 21 80 24C83 26 83 30 79 31.5C73 33.5 65 34 59 40C56 42 50 43 49 40Z"/>
<path d="M53 33C57 29.5 62 28 66.5 27.5" fill="none" stroke="#1f3428" stroke-width="3" stroke-linecap="round"/>
<circle cx="70" cy="25.6" r="2.6" fill="currentColor"/><path d="M70 23.6V27.6" stroke="#1f3428" stroke-width="1.2" stroke-linecap="round"/>
<path d="M66.8 23.4C68.6 22 71.6 21.8 73.4 23" fill="none" stroke="#1f3428" stroke-width="1.5" stroke-linecap="round"/>
<path d="M80.5 29.6C75 30.6 70 31 65 31" fill="none" stroke="#1f3428" stroke-width="1" stroke-linecap="round" stroke-opacity=".8"/>
<circle cx="79.6" cy="25.6" r=".7" fill="#1f3428"/></g></g>`,
  "boomkikker": `<path fill="currentColor" fill-opacity=".3" d="M0 92C30 84 70 84 100 92V100H0Z"/>
<path fill="currentColor" fill-opacity=".55" d="M50 38C64 38 74 48 74 60C74 72 64 80 50 80C36 80 26 72 26 60C26 48 36 38 50 38Z"/>
<path fill="currentColor" d="M36 66C42 74 58 74 64 66C62 76 56 80 50 80C44 80 38 76 36 66Z" fill-opacity=".85"/>
<path fill="#1f3428" d="M28 52C32 56 34 62 34 70L30 68C28 64 27 58 28 52ZM72 52C68 56 66 62 66 70L70 68C72 64 73 58 72 52Z"/>
<circle cx="38" cy="38" r="9" fill="currentColor" fill-opacity=".55"/><circle cx="62" cy="38" r="9" fill="currentColor" fill-opacity=".55"/>
<circle cx="38" cy="37" r="5.5" fill="#1f3428"/><circle cx="62" cy="37" r="5.5" fill="#1f3428"/>
<circle cx="39.5" cy="35.5" r="1.5" fill="currentColor"/><circle cx="63.5" cy="35.5" r="1.5" fill="currentColor"/>
<path d="M42 52C46 54 54 54 58 52" fill="none" stroke="var(--av-bg,#4b7a5e)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M30 56C22 54 16 50 14 44M14 44L9 41M14 44L11 49M70 56C76 52 76 46 74 40M74 40L70 36M74 40L78 36M32 74C24 80 22 86 24 92M24 92L18 94M24 92L28 97M68 74C74 80 76 86 74 92M74 92L80 94M74 92L70 97" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
<g fill="currentColor"><circle cx="9" cy="41" r="2.6"/><circle cx="11" cy="49" r="2.6"/><circle cx="70" cy="36" r="2.6"/><circle cx="78" cy="36" r="2.6"/><circle cx="18" cy="94" r="2.6"/><circle cx="28" cy="97" r="2.6"/><circle cx="80" cy="94" r="2.6"/><circle cx="70" cy="97" r="2.6"/></g>`,
  "vuursalamander": `<path d="M44 36L32 30L27 23M56 36L68 30L73 23M44 58L32 64L27 71M56 58L68 64L73 71" fill="none" stroke="#1f3428" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
<g fill="#1f3428"><circle cx="27" cy="23" r="2"/><circle cx="73" cy="23" r="2"/><circle cx="27" cy="71" r="2"/><circle cx="73" cy="71" r="2"/></g>
<path fill="#1f3428" d="M50 74C50 82 48 88 42 93C46 86 46 80 46 74Z"/>
<path fill="#1f3428" d="M50 10C57 10 62 15 62 22C62 26 60 28 58 31C60 38 60 48 58 58C57 64 54 70 50 76C46 70 43 64 42 58C40 48 40 38 42 31C40 28 38 26 38 22C38 15 43 10 50 10Z"/>
<g fill="currentColor"><path d="M42 18C43 14 47 14 47 18C47 21 43 22 42 18ZM58 18C57 14 53 14 53 18C53 21 57 22 58 18Z"/>
<ellipse cx="45" cy="36" rx="2.8" ry="4.2"/><ellipse cx="55" cy="42" rx="2.8" ry="5"/><ellipse cx="45.5" cy="51" rx="2.6" ry="4"/><ellipse cx="54" cy="60" rx="2.2" ry="3.6"/><ellipse cx="49" cy="27" rx="2.6" ry="1.8"/><ellipse cx="48" cy="85" rx="1.5" ry="2.2"/><ellipse cx="31" cy="30" rx="1.6" ry="1.2"/><ellipse cx="69" cy="64" rx="1.6" ry="1.2"/></g>
<circle cx="44" cy="22" r="1.8" fill="#1f3428"/><circle cx="56" cy="22" r="1.8" fill="#1f3428"/>`,
  "gewone-pad": `<path fill="currentColor" fill-opacity=".55" d="M14 70C14 52 30 42 50 42C70 42 86 52 86 70C86 80 70 84 50 84C30 84 14 80 14 70Z"/>
<path fill="currentColor" d="M30 78C38 82 62 82 70 78C64 86 36 86 30 78Z" fill-opacity=".8"/>
<path fill="#1f3428" d="M24 50C28 46 34 46 36 50C34 54 28 56 24 54ZM76 50C72 46 66 46 64 50C66 54 72 56 76 54Z" fill-opacity=".45"/>
<g fill="#1f3428" fill-opacity=".45"><circle cx="35.3" cy="64.1" r="1.3"/><circle cx="68.9" cy="56.7" r="1.2"/><circle cx="77.8" cy="62.2" r="1.8"/><circle cx="30.4" cy="66.5" r="1.8"/><circle cx="59.6" cy="51.7" r="1.7"/><circle cx="23.7" cy="72.5" r="1.4"/><circle cx="62.3" cy="72.8" r="1.6"/><circle cx="73.6" cy="60.3" r="1.7"/><circle cx="46.9" cy="74.3" r="1.8"/><circle cx="27.5" cy="53.5" r="1.2"/><circle cx="76.1" cy="61.3" r="1.6"/><circle cx="38.9" cy="63.2" r="1.3"/><circle cx="41.7" cy="65.2" r="1.5"/><circle cx="72.6" cy="67.7" r="1.8"/><circle cx="70.0" cy="75.8" r="1.6"/><circle cx="31.1" cy="72.4" r="1.9"/><circle cx="72.7" cy="64.8" r="1.6"/><circle cx="33.8" cy="71.6" r="1.5"/><circle cx="38.0" cy="51.6" r="1.8"/><circle cx="66.8" cy="60.7" r="1.1"/></g>
<circle cx="35" cy="42" r="8.5" fill="currentColor" fill-opacity=".55"/><circle cx="65" cy="42" r="8.5" fill="currentColor" fill-opacity=".55"/>
<circle cx="35" cy="41" r="5.6" fill="currentColor" fill-opacity=".9"/><circle cx="65" cy="41" r="5.6" fill="currentColor" fill-opacity=".9"/>
<path fill="#1f3428" d="M30 41C33 39 37 39 40 41C37 43 33 43 30 41ZM60 41C63 39 67 39 70 41C67 43 63 43 60 41Z"/>
<path d="M32 66C42 70 58 70 68 66" fill="none" stroke="var(--av-bg,#4b7a5e)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M18 74L10 84L4 83M10 84L8 90M10 84L14 90M82 74L90 84L96 83M90 84L92 90M90 84L86 90" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  "grote-modderkruiper": `<path fill="currentColor" fill-opacity=".55" d="M88 45L97 38V62L88 56Z"/>
<path fill="currentColor" fill-opacity=".55" d="M14 50C14 44 20 41 28 41H70C78 41 84 43 90 46V55C84 58 78 60 70 60H28C20 60 14 56 14 50Z"/>
<path fill="currentColor" d="M16 54C20 58 26 60 32 60H70C76 60 82 58 88 55C80 61 72 62 64 62H30C22 62 17 59 16 54Z" fill-opacity=".85"/>
<path fill="#1f3428" d="M26 46H86C86 47.5 86 48 86 48.5H26Z"/><path fill="#1f3428" d="M30 52.5H88V54.5H30Z" fill-opacity=".8"/>
<path fill="#1f3428" d="M30 43.5H80V44.6H30Z" fill-opacity=".45"/>
<circle cx="22" cy="47" r="2" fill="#1f3428"/>
<path d="M16 52L8 55M17 54L11 60M19 55L16 63M16 50L7 50M18 56L20 64" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
<path fill="currentColor" fill-opacity=".55" d="M54 41L60 34L68 41Z"/><path fill="currentColor" fill-opacity=".55" d="M60 60L64 66L70 60Z"/>`,
  "kwabaal": `<path fill="currentColor" fill-opacity=".3" d="M46 42C56 34 72 35 81 44L80 47C70 45 58 44 46 44Z"/><path fill="currentColor" fill-opacity=".3" d="M46 63C58 70 72 68 81 57L80 55C70 59 58 61 46 62Z"/><path fill="currentColor" fill-opacity=".55" d="M80 46L93 38C96 46 96 56 93 64L80 56Z"/>

<path fill="currentColor" fill-opacity=".55" d="M10 52C10 42 20 38 34 40C48 42 66 44 80 46V56C66 60 48 64 34 64C20 64 10 60 10 52Z"/>
<path fill="currentColor" d="M12 56C18 62 28 64 36 63C50 62 66 60 80 56C68 64 50 66 34 66C22 66 14 62 12 56Z" fill-opacity=".8"/>
<path fill="currentColor" fill-opacity=".55" d="M38 40L42 33L48 41Z"/>
<g fill="#1f3428" fill-opacity=".55"><ellipse cx="34" cy="48" rx="3" ry="2"/><ellipse cx="44" cy="52" rx="3.4" ry="2.2"/><ellipse cx="54" cy="48" rx="3" ry="2"/><ellipse cx="64" cy="52" rx="3.2" ry="2"/><ellipse cx="72" cy="49" rx="2.4" ry="1.6"/><ellipse cx="26" cy="53" rx="2.2" ry="1.6"/></g>
<circle cx="20" cy="47" r="2.2" fill="#1f3428"/>
<path d="M11 54C14 56 18 56 21 55" fill="none" stroke="#1f3428" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M16 58L15 68" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  "beekdonderpad": `<g fill="currentColor" fill-opacity=".3"><ellipse cx="22" cy="82" rx="14" ry="7"/><ellipse cx="54" cy="86" rx="18" ry="7"/><ellipse cx="84" cy="80" rx="12" ry="6"/></g>
<path fill="currentColor" fill-opacity=".55" d="M80 52L92 44V66L80 60Z"/>
<path fill="currentColor" fill-opacity=".3" d="M50 45C58 36 72 38 80 50L79 52C70 48 60 46 50 46Z"/><path fill="currentColor" fill-opacity=".55" d="M10 60C10 46 20 38 34 38C44 38 54 44 64 48L82 52V60C66 64 50 68 36 68C20 68 10 66 10 60Z"/>
<path fill="currentColor" d="M12 62C20 66 30 66 38 66C52 66 66 62 82 59C68 66 52 70 36 70C22 70 14 67 12 62Z" fill-opacity=".8"/>
<path fill="currentColor" fill-opacity=".55" d="M36 38L41 31L48 41Z"/>

<g fill="#1f3428" fill-opacity=".5"><ellipse cx="44" cy="48" rx="4" ry="2.6"/><ellipse cx="60" cy="52" rx="4" ry="2.4"/><ellipse cx="72" cy="55" rx="3" ry="2"/></g>
<path d="M10 60L26 62" fill="none" stroke="#1f3428" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="25" cy="45" r="3.4" fill="#1f3428"/><circle cx="26" cy="44" r="1" fill="currentColor"/>
<path fill="currentColor" d="M36 54C38 64 44 72 56 76C54 66 48 58 42 54Z" fill-opacity=".7"/>
<path d="M40 57L47 70M43 56L51 68" fill="none" stroke="var(--av-bg,#4b7a5e)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  "tweekleurige-vleermuis": `<defs><radialGradient id="{id}m" cx=".4" cy=".4" r=".6"><stop offset="0" stop-color="#fbf3d0"/><stop offset="1" stop-color="#e9d9a0"/></radialGradient>
<linearGradient id="{id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2f2a"/><stop offset="1" stop-color="#1f1916"/></linearGradient></defs>
<circle cx="50" cy="44" r="40" fill="#fff" opacity=".07"/><circle cx="50" cy="44" r="28" fill="#fff" opacity=".06"/><circle cx="70" cy="28" r="15" fill="url(#{id}m)"/><circle cx="65" cy="24" r="2.4" fill="#e3d08e"/><circle cx="74" cy="33" r="1.8" fill="#e3d08e"/>
<path fill="url(#{id}w)" d="M44 46C36 36 22 32 4 38C10 42 12 48 9 56C16 52 22 53 27 58C29 52 33 51 36 55C38 50 41 49 44 52ZM56 46C64 36 78 32 96 38C90 42 88 48 91 56C84 52 78 53 73 58C71 52 67 51 64 55C62 50 59 49 56 52Z"/>
<path d="M44 46L24 38L4 38M44 47L9 56M44 49L27 58M44 50L36 55M56 46L76 38L96 38M56 47L91 56M56 49L73 58M56 50L64 55" fill="none" stroke="#5a4a42" stroke-width=".9" stroke-linecap="round"/>
<path fill="#3d312b" d="M50 34C43 34 40 41 40 51C40 61 44 68 50 70C56 68 60 61 60 51C60 41 57 34 50 34Z"/>
<path fill="#ece6da" d="M45.5 51C46.5 47 53.5 47 54.5 51C55.5 58 53.5 63 50 65C46.5 63 44.5 58 45.5 51Z"/>
<g fill="#e4ded2" opacity=".9"><circle cx="46.3" cy="53.1" r="0.6"/><circle cx="55.8" cy="51.4" r="0.7"/><circle cx="43.9" cy="40.3" r="0.6"/><circle cx="46.6" cy="45.6" r="0.7"/><circle cx="49.6" cy="60.1" r="0.6"/><circle cx="48.6" cy="60.7" r="0.5"/><circle cx="51.9" cy="60.8" r="0.7"/><circle cx="48.5" cy="40.4" r="0.5"/><circle cx="45.2" cy="63.0" r="0.5"/><circle cx="47.2" cy="40.7" r="0.6"/><circle cx="49.6" cy="57.3" r="0.6"/><circle cx="53.0" cy="62.1" r="0.6"/><circle cx="53.2" cy="53.8" r="0.5"/><circle cx="55.3" cy="42.3" r="0.5"/><circle cx="49.9" cy="46.2" r="0.7"/><circle cx="49.1" cy="55.0" r="0.6"/><circle cx="48.9" cy="60.0" r="0.7"/><circle cx="47.9" cy="54.0" r="0.7"/><circle cx="46.3" cy="48.1" r="0.5"/><circle cx="55.0" cy="63.8" r="0.7"/><circle cx="52.7" cy="56.8" r="0.6"/><circle cx="56.5" cy="61.7" r="0.7"/><circle cx="44.5" cy="55.7" r="0.7"/><circle cx="54.6" cy="53.8" r="0.6"/><circle cx="44.7" cy="51.6" r="0.7"/><circle cx="56.9" cy="42.1" r="0.5"/><circle cx="48.7" cy="43.6" r="0.6"/><circle cx="49.0" cy="50.0" r="0.5"/><circle cx="43.6" cy="54.7" r="0.5"/><circle cx="48.3" cy="54.1" r="0.7"/><circle cx="55.3" cy="63.5" r="0.7"/><circle cx="46.3" cy="40.9" r="0.5"/><circle cx="44.1" cy="54.4" r="0.5"/><circle cx="56.3" cy="63.3" r="0.6"/><circle cx="51.5" cy="43.7" r="0.5"/><circle cx="56.7" cy="48.2" r="0.6"/><circle cx="56.4" cy="61.5" r="0.6"/><circle cx="48.3" cy="60.9" r="0.6"/><circle cx="52.0" cy="54.3" r="0.7"/><circle cx="44.4" cy="63.3" r="0.7"/><circle cx="46.8" cy="55.2" r="0.7"/><circle cx="46.3" cy="47.2" r="0.6"/><circle cx="50.3" cy="53.2" r="0.5"/><circle cx="54.0" cy="63.7" r="0.6"/><circle cx="43.3" cy="54.8" r="0.7"/><circle cx="44.9" cy="55.2" r="0.6"/></g>
<path fill="#2a211d" d="M43.5 37C40.5 33 40.5 28 43 25.5C46.5 27 47.5 31.5 46.5 35.5ZM56.5 37C59.5 33 59.5 28 57 25.5C53.5 27 52.5 31.5 53.5 35.5Z"/>
<path fill="#5d4a40" d="M43.2 33C42.4 31 42.6 29 43.4 27.6C44.6 28.8 45 31 44.6 33Z"/><path fill="#5d4a40" d="M56.8 33C57.6 31 57.4 29 56.6 27.6C55.4 28.8 55 31 55.4 33Z"/>
<path fill="#3d312b" d="M44.5 38C44.5 33.5 47 31.5 50 31.5C53 31.5 55.5 33.5 55.5 38C55.5 42 53 44 50 44C47 44 44.5 42 44.5 38Z"/>
<circle cx="47.6" cy="37.2" r="1.2" fill="#0c0c0c"/><circle cx="52.4" cy="37.2" r="1.2" fill="#0c0c0c"/><circle cx="47.9" cy="36.9" r=".35" fill="#fff"/><circle cx="52.7" cy="36.9" r=".35" fill="#fff"/>
<path d="M48.6 41.2Q50 42.2 51.4 41.2" fill="none" stroke="#1a1411" stroke-width=".7" stroke-linecap="round"/>`,
  "grijze-grootoorvleermuis": `<defs><linearGradient id="{id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6a4c"/><stop offset="1" stop-color="#5e4632"/></linearGradient>
<linearGradient id="{id}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d8682"/><stop offset=".5" stop-color="#a9a29d"/><stop offset="1" stop-color="#7f7874"/></linearGradient></defs>
<circle cx="50" cy="44" r="40" fill="#fff" opacity=".07"/><circle cx="50" cy="44" r="28" fill="#fff" opacity=".06"/><rect x="-2" y="6" width="104" height="12" fill="url(#{id}b)"/><path d="M-2 8H102M10 12H40M58 14H92" stroke="#4b3826" stroke-width=".8" opacity=".6"/>
<path d="M44 18L46 21M56 18L54 21" stroke="#2f2622" stroke-width="2.2" stroke-linecap="round"/>
<path fill="#3e3632" d="M42 22C34 26 30 38 34 50C38 46 41 47 43 50Z M58 22C66 26 70 38 66 50C62 46 59 47 57 50Z"/>
<path fill="url(#{id}f)" d="M50 20C43 20 40 27 40 37C40 48 44 56 50 58C56 56 60 48 60 37C60 27 57 20 50 20Z"/>
<path d="M44 26C45 34 45 42 47 50M56 26C55 34 55 42 53 50M50 22V54" fill="none" stroke="#c9c3be" stroke-width=".6" opacity=".7"/>
<path fill="#b9b1ab" d="M45 57C38 66 30 80 32 96C42 94 48 80 49 64Z"/><path fill="#b9b1ab" d="M55 57C62 66 70 80 68 96C58 94 52 80 51 64Z"/>
<path fill="#d9cbc4" d="M44.5 60C40 69 36 80 36.5 91C42 88 46 78 47.5 65Z" opacity=".55"/><path fill="#d9cbc4" d="M55.5 60C60 69 64 80 63.5 91C58 88 54 78 52.5 65Z" opacity=".55"/>
<path d="M36 90C39 87 42 87 44 89M37 82C40 79 43 79 45 81M39 74C42 71 44 71 46 73M64 90C61 87 58 87 56 89M63 82C60 79 57 79 55 81M61 74C58 71 56 71 54 73" fill="none" stroke="#8c7a72" stroke-width=".9" stroke-linecap="round"/>
<path fill="#f0e3db" d="M47 60C46 66 46 72 47.5 76C48.5 71 48.6 65 48.2 60ZM53 60C54 66 54 72 52.5 76C51.5 71 51.4 65 51.8 60Z"/>
<path fill="#2b2421" d="M43.5 58C45 54 55 54 56.5 58C57 63 54 67 50 67.5C46 67 43 63 43.5 58Z"/>
<circle cx="47" cy="59.5" r="1.5" fill="#0b0b0b"/><circle cx="53" cy="59.5" r="1.5" fill="#0b0b0b"/><circle cx="47.4" cy="59.1" r=".45" fill="#fff"/><circle cx="53.4" cy="59.1" r=".45" fill="#fff"/>
<path fill="#caa09a" d="M48.6 64H51.4L50 65.8Z"/>`,
  "noordse-woelmuis": `<defs><linearGradient id="{id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4130"/><stop offset=".7" stop-color="#7a5a42"/><stop offset="1" stop-color="#b09276"/></linearGradient>
<linearGradient id="{id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f9aa6"/><stop offset="1" stop-color="#3d6874"/></linearGradient></defs>
<circle cx="50" cy="44" r="40" fill="#fff" opacity=".07"/><circle cx="50" cy="44" r="28" fill="#fff" opacity=".06"/><path d="M8 100C6.8 74 5.6 50 4.0 30" fill="none" stroke="#8fa864" stroke-width="2.2" stroke-linecap="round"/><path d="M16 100C17.8 74 19.6 50 22.0 18" fill="none" stroke="#a3b876" stroke-width="2.6" stroke-linecap="round"/><path d="M26 100C25.1 74 24.2 50 23.0 36" fill="none" stroke="#7f9858" stroke-width="2" stroke-linecap="round"/><path d="M76 100C77.5 74 79.0 50 81.0 14" fill="none" stroke="#a3b876" stroke-width="2.6" stroke-linecap="round"/><path d="M86 100C84.2 74 82.4 50 80.0 26" fill="none" stroke="#8fa864" stroke-width="2.2" stroke-linecap="round"/><path d="M94 100C94.9 74 95.8 50 97.0 40" fill="none" stroke="#7f9858" stroke-width="2" stroke-linecap="round"/><path fill="url(#{id}w)" d="M0 80C30 77 70 77 100 80V100H0Z"/>
<path d="M8 86H26M40 90H62M72 85H92M18 94H34M56 96H80" stroke="#a9cbd3" stroke-width="1" stroke-linecap="round" opacity=".7"/>
<path fill="#6c7b3f" d="M14 80C24 74 40 72 52 74C64 72 80 74 88 80C70 82 30 82 14 80Z"/>
<path d="M24 76L20 66M34 74L32 62M66 74L70 63M80 76L85 67" stroke="#9db06c" stroke-width="1.6" stroke-linecap="round"/>
<path fill="url(#{id}v)" d="M22 70C22 55 35 46 52 46C64 46 72 52 75 60C77 66 74 74 66 76H32C26 76 22 74 22 70Z"/>
<path d="M30 56C38 52 50 50 60 52M28 62C36 58 48 57 58 58" fill="none" stroke="#4a3426" stroke-width=".8" opacity=".6"/>
<path fill="#5a4130" d="M68 54C76 52 82 58 82 64C82 69 78 72 72 72Z"/>
<path fill="#6c4e39" d="M60 48C60 44 65 42 68 45C68 48 64 50 60 48Z"/><path fill="#a07d61" d="M62 47.2C62.4 45.4 64.6 44.6 66 45.8C65.4 47 63.6 47.8 62 47.2Z"/>
<circle cx="72.5" cy="58.5" r="2.4" fill="#0f0f0f"/><circle cx="73.3" cy="57.7" r=".8" fill="#fff"/>
<circle cx="82" cy="64" r="1.7" fill="#2b2019"/>
<path d="M80 66L91 64M80 67L90 71M79 65L89 59" fill="none" stroke="#efe7da" stroke-width=".7" stroke-linecap="round"/>
<path d="M22 70C16 70 12 72 9 76" fill="none" stroke="#5a4130" stroke-width="2.4" stroke-linecap="round"/>
<path fill="#d9c3ad" d="M40 76L38 79.5H43L44 76ZM60 76L61 79.5H66L65 76Z"/>`,
  "knoflookpad": `<defs><linearGradient id="{id}z" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2cf9f"/><stop offset="1" stop-color="#c9b283"/></linearGradient>
<radialGradient id="{id}h" cx=".5" cy=".35" r=".65"><stop offset="0" stop-color="#cdbb95"/><stop offset="1" stop-color="#a8956f"/></radialGradient>
<radialGradient id="{id}o" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#f0bf55"/><stop offset="1" stop-color="#b9792a"/></radialGradient></defs>
<circle cx="50" cy="44" r="40" fill="#fff" opacity=".07"/><circle cx="50" cy="44" r="28" fill="#fff" opacity=".06"/><path fill="url(#{id}z)" d="M0 76C30 70 70 70 100 76V100H0Z"/><circle cx="46.8" cy="92.9" r="1" fill="#b39a68"/><circle cx="69.9" cy="94.0" r="0.6" fill="#b39a68"/><circle cx="7.8" cy="92.8" r="1" fill="#e8d9b4"/><circle cx="62.3" cy="85.7" r="1" fill="#c4ab78"/><circle cx="36.9" cy="85.9" r="1" fill="#b39a68"/><circle cx="27.4" cy="95.0" r="0.6" fill="#c4ab78"/><circle cx="95.3" cy="93.0" r="0.8" fill="#e8d9b4"/><circle cx="50.0" cy="92.4" r="1" fill="#c4ab78"/><circle cx="33.5" cy="92.9" r="0.6" fill="#c4ab78"/><circle cx="59.7" cy="98.0" r="0.8" fill="#e8d9b4"/><circle cx="79.7" cy="98.3" r="0.6" fill="#e8d9b4"/><circle cx="73.2" cy="84.1" r="1.2" fill="#e8d9b4"/><circle cx="23.6" cy="82.3" r="0.8" fill="#e8d9b4"/><circle cx="79.5" cy="95.9" r="0.8" fill="#e8d9b4"/><circle cx="34.7" cy="95.7" r="0.6" fill="#b39a68"/><circle cx="35.1" cy="82.5" r="1" fill="#b39a68"/><circle cx="78.2" cy="85.2" r="1" fill="#b39a68"/><circle cx="42.0" cy="88.0" r="1.2" fill="#c4ab78"/><circle cx="90.4" cy="83.0" r="0.6" fill="#e8d9b4"/><circle cx="92.6" cy="96.7" r="1.2" fill="#b39a68"/><circle cx="93.2" cy="97.6" r="0.8" fill="#c4ab78"/><circle cx="73.6" cy="95.9" r="1" fill="#b39a68"/><circle cx="34.7" cy="84.3" r="0.6" fill="#b39a68"/><circle cx="95.2" cy="82.3" r="0.8" fill="#c4ab78"/><circle cx="5.4" cy="95.3" r="0.8" fill="#e8d9b4"/><circle cx="57.4" cy="80.2" r="0.6" fill="#c4ab78"/><circle cx="50.3" cy="84.5" r="0.6" fill="#b39a68"/><circle cx="53.6" cy="81.0" r="0.6" fill="#e8d9b4"/><circle cx="14.0" cy="98.5" r="1.2" fill="#c4ab78"/><circle cx="35.8" cy="83.7" r="0.6" fill="#c4ab78"/><circle cx="25.0" cy="85.2" r="0.8" fill="#c4ab78"/><circle cx="48.8" cy="90.8" r="1.2" fill="#c4ab78"/><circle cx="74.6" cy="84.7" r="1.2" fill="#c4ab78"/><circle cx="47.4" cy="94.8" r="0.6" fill="#c4ab78"/><circle cx="76.4" cy="80.9" r="0.6" fill="#c4ab78"/><circle cx="48.4" cy="80.6" r="0.6" fill="#b39a68"/><circle cx="50.2" cy="86.0" r="1" fill="#c4ab78"/><circle cx="35.7" cy="92.3" r="1" fill="#e8d9b4"/><circle cx="27.4" cy="98.8" r="1.2" fill="#c4ab78"/><circle cx="14.3" cy="80.1" r="1.2" fill="#c4ab78"/>
<path fill="url(#{id}h)" d="M16 70C16 54 30 44 50 44C70 44 84 54 84 70C84 77 70 80 50 80C30 80 16 77 16 70Z"/>
<path fill="#e6dcc3" d="M28 74C38 78 62 78 72 74C66 80 34 80 28 74Z"/>
<g fill="#6f6a3c"><path d="M30 56C34 52 42 54 42 60C40 64 32 64 30 56Z"/><path d="M58 58C62 52 72 54 72 60C70 66 60 66 58 58Z"/><path d="M44 66C48 63 54 64 55 68C53 72 46 71 44 66Z"/><path d="M22 66C25 63 29 65 28 69C26 71 22 70 22 66Z"/><path d="M74 66C77 64 80 66 79 70C76 71 74 69 74 66Z"/></g>
<g fill="#8b8550" opacity=".7"><path d="M32 57C35 55 39 56 39.5 59C38 61 34 61 32 57Z"/><path d="M60 59C63 56 68 57 69 60C67 62 62 62 60 59Z"/></g>
<g fill="#c4572f"><circle cx="38" cy="70" r=".9"/><circle cx="62" cy="70" r=".9"/><circle cx="50" cy="58" r=".8"/><circle cx="26" cy="60" r=".8"/><circle cx="70" cy="66" r=".7"/></g>
<path d="M30 73C40 75.5 60 75.5 70 73" fill="none" stroke="#7d6c4e" stroke-width="1" stroke-linecap="round"/>
<circle cx="46" cy="66" r=".8" fill="#5b4f3a"/><circle cx="54" cy="66" r=".8" fill="#5b4f3a"/>
<circle cx="36" cy="45" r="9.5" fill="#b8a582"/><circle cx="64" cy="45" r="9.5" fill="#b8a582"/>
<circle cx="36" cy="44" r="6.8" fill="url(#{id}o)"/><circle cx="64" cy="44" r="6.8" fill="url(#{id}o)"/>
<path d="M31 43Q36 41 41 43M59 43Q64 41 69 43" fill="none" stroke="#8a5420" stroke-width=".5" opacity=".7"/>
<path fill="#121212" d="M34.7 38C35.6 40.5 35.6 47.5 34.7 50H37.3C36.4 47.5 36.4 40.5 37.3 38ZM62.7 38C63.6 40.5 63.6 47.5 62.7 50H65.3C64.4 47.5 64.4 40.5 65.3 38Z"/>
<circle cx="33.6" cy="41.2" r="1.1" fill="#fff" opacity=".85"/><circle cx="61.6" cy="41.2" r="1.1" fill="#fff" opacity=".85"/>
<path d="M18 73L11 79L5 78M11 79L9 84M82 73L89 79L95 78M89 79L91 84" fill="none" stroke="#a8956f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  "gestippelde-alver": `<defs><linearGradient id="{id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="{id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f7f74"/><stop offset=".45" stop-color="#b9c7c9"/><stop offset=".55" stop-color="#e7eded"/><stop offset="1" stop-color="#f6f8f8"/></linearGradient></defs>
<rect x="0" y="0" width="100" height="100" fill="url(#{id}w)"/>
<path d="M6 22C20 19 30 25 44 22M54 16C66 13 78 19 92 16M14 30C24 28 32 32 40 30" fill="none" stroke="#fff" stroke-width="1" opacity=".25" stroke-linecap="round"/>
<ellipse cx="10" cy="92" rx="8" ry="4" fill="#8c8a7c"/><ellipse cx="26" cy="96" rx="7" ry="3.4" fill="#a39f8f"/><ellipse cx="44" cy="93" rx="9" ry="4.2" fill="#7b796c"/><ellipse cx="62" cy="97" rx="8" ry="3.6" fill="#9a9686"/><ellipse cx="80" cy="93" rx="9" ry="4" fill="#868375"/><ellipse cx="94" cy="97" rx="6" ry="3" fill="#a6a292"/>
<path fill="#d9a85a" d="M84 48L96 37C93 46 93 54 96 63L84 54Z"/>
<path fill="#d9a85a" d="M46 38L54 29L60 39ZM52 61L56 70L61 61ZM32 58L26 66L37 60Z" opacity=".9"/>
<path fill="url(#{id}f)" d="M10 50C18 40 34 36 54 38C66 39 78 42 86 47V53C78 58 66 62 54 62C34 64 18 60 10 50Z"/>
<path d="M30 43C40 41 56 41 70 44" fill="none" stroke="#3f5a52" stroke-width=".6" opacity=".5"/>
<g fill="#222"><circle cx="28" cy="46.2" r="1.1"/><circle cx="28" cy="49.8" r="1.1"/><circle cx="33" cy="45.8" r="1.1"/><circle cx="33" cy="49.4" r="1.1"/><circle cx="38" cy="45.5" r="1.1"/><circle cx="38" cy="49.1" r="1.1"/><circle cx="43" cy="45.3" r="1.1"/><circle cx="43" cy="48.9" r="1.1"/><circle cx="48" cy="45.2" r="1.1"/><circle cx="48" cy="48.8" r="1.1"/><circle cx="53" cy="45.2" r="1.1"/><circle cx="53" cy="48.8" r="1.1"/><circle cx="58" cy="45.3" r="1.1"/><circle cx="58" cy="48.9" r="1.1"/><circle cx="63" cy="45.5" r="1.1"/><circle cx="63" cy="49.1" r="1.1"/><circle cx="68" cy="45.8" r="1.1"/><circle cx="68" cy="49.4" r="1.1"/><circle cx="73" cy="46.3" r="1.1"/><circle cx="73" cy="49.9" r="1.1"/></g>
<path d="M24 41C22 46 22 54 25 59" fill="none" stroke="#6b8580" stroke-width="1" opacity=".8"/>
<circle cx="18.5" cy="47" r="2.8" fill="#e9d79a"/><circle cx="18.5" cy="47" r="1.8" fill="#151515"/><circle cx="19.1" cy="46.4" r=".6" fill="#fff"/>
<path d="M10 50L14.5 51.5" fill="none" stroke="#555" stroke-width="1.2" stroke-linecap="round"/>`,
  "europese-steur": `<defs><linearGradient id="{id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5a52"/><stop offset=".55" stop-color="#7f8e83"/><stop offset=".75" stop-color="#c9cfc4"/><stop offset="1" stop-color="#e9ebe3"/></linearGradient>
<linearGradient id="{id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8a47a"/><stop offset="1" stop-color="#8c7b55"/></linearGradient></defs>
<circle cx="50" cy="44" r="40" fill="#fff" opacity=".07"/><circle cx="50" cy="44" r="28" fill="#fff" opacity=".06"/><path fill="url(#{id}b)" d="M0 78C20 74 40 79 60 75C76 72 90 76 100 74V100H0Z"/>
<path d="M6 84C14 82 20 86 28 84M40 88C50 86 56 90 66 88M74 84C82 82 88 85 96 83" fill="none" stroke="#a08d63" stroke-width="1.2" stroke-linecap="round"/>
<path fill="#4b5a52" d="M86 47C91 41 95 34 98 26C97 37 96 46 91 53Z"/><path fill="#5d6c62" d="M86 53C90 55 94 59 96 64C91 62 88 59 85 56Z"/>
<path fill="url(#{id}s)" d="M3 51C8 47 16 44 26 42C46 39 70 41 88 48V55C70 61 46 63 26 61C16 60 8 56 3 51Z"/>
<path fill="#4b5a52" d="M40 60L35 70L47 61.5ZM64 59L68 67L72 58ZM58 41L64 34L69 42Z"/>
<path d="M22 44C20 48 20 55 22 59" fill="none" stroke="#3f4c45" stroke-width="1.1"/>
<g fill="#eef0e8" stroke="#3b443d" stroke-width=".6"><path d="M22.8 42.6L26 40.2L29.2 42.6L26 44.6Z"/><path d="M30.8 41.4L34 39.0L37.2 41.4L34 43.4Z"/><path d="M38.8 40.8L42 38.4L45.2 40.8L42 42.8Z"/><path d="M46.8 40.6L50 38.2L53.2 40.6L50 42.6Z"/><path d="M54.8 41L58 38.6L61.2 41L58 43Z"/><path d="M62.8 41.8L66 39.4L69.2 41.8L66 43.8Z"/><path d="M70.8 43.2L74 40.800000000000004L77.2 43.2L74 45.2Z"/><path d="M78.8 45.4L82 43.0L85.2 45.4L82 47.4Z"/><path d="M27.4 51L30 49.4L32.6 51L30 52.6Z"/><path d="M35.4 51L38 49.4L40.6 51L38 52.6Z"/><path d="M43.4 51.2L46 49.6L48.6 51.2L46 52.800000000000004Z"/><path d="M51.4 51.4L54 49.8L56.6 51.4L54 53.0Z"/><path d="M59.4 51.6L62 50.0L64.6 51.6L62 53.2Z"/><path d="M67.4 51.6L70 50.0L72.6 51.6L70 53.2Z"/><path d="M75.4 51.4L78 49.8L80.6 51.4L78 53.0Z"/></g>
<circle cx="15" cy="47.5" r="1.9" fill="#121212"/><circle cx="15.5" cy="47" r=".6" fill="#fff"/>
<path d="M8 55L7 60.5M10 55.6L10 61M12 56L13 61.2M14 56.2L16 60.8" fill="none" stroke="#d8c396" stroke-width="1.1" stroke-linecap="round"/>`,
  "zwarte-wouw": `<defs><radialGradient id="{id}z" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d6" stop-opacity=".9"/><stop offset=".45" stop-color="#ffe7a3" stop-opacity=".35"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient>
<linearGradient id="{id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4b35"/><stop offset="1" stop-color="#3a271b"/></linearGradient>
<linearGradient id="{id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9e2e3"/><stop offset="1" stop-color="#8fa3a8"/></linearGradient></defs>
<circle cx="72" cy="24" r="26" fill="url(#{id}z)"/><circle cx="72" cy="24" r="7" fill="#fff4cf" opacity=".9"/>
<path d="M6 30C12 26 20 27 22 31C26 30 31 32 29 35H4C3 33 4 31 6 30ZM70 82C74 79 80 80 82 83C86 82 90 84 89 87H68C67 85 68 83 70 82Z" fill="#fff" opacity=".16"/>
<g transform="rotate(-10 50 50)">
<path fill="url(#{id}v)" d="M48 40C38 30 22 24 2 28C9 33 17 39 24 46C32 47 41 49 48 52Z"/>
<path fill="url(#{id}v)" d="M52 40C62 31 77 27 97 32C90 37 82 42 75 48C67 49 59 50 52 52Z"/>
<path fill="#b8956f" d="M14 31C22 30 30 32 37 37C30 38 23 38 17 38Z" opacity=".85"/><path fill="#b8956f" d="M86 34C78 33 70 35 63 39C70 40 77 40 83 40Z" opacity=".85"/>
<path fill="#d9c3a6" d="M8 29C11 31 14 33 16 35L12 36C10 34 9 31 8 29ZM92 32C89 34 86 36 84 38L88 39C90 37 91 34 92 32Z" opacity=".6"/>
<path d="M3 28L-1 35M6 30L3 37M9 32L7 39M12 34L11 41M96 32L100 39M93 34L96 41M90 36L92 43M87 38L88 45" fill="none" stroke="#24170f" stroke-width="2.4" stroke-linecap="round"/>
<path d="M24 45C31 44 39 46 46 49M75 47C68 46 60 47 54 49" fill="none" stroke="#2c1f17" stroke-width=".8" opacity=".6"/>
<path fill="#5a3f2d" d="M44.5 37C44.5 31 47.2 28 50 28C52.8 28 55.5 31 55.5 37L56.5 56C56.5 60 53.5 62 50 62C46.5 62 43.5 60 43.5 56Z"/>
<path fill="#4a3426" d="M44 60L36 84L46.5 78.5L50 73L53.5 78.5L64 84L56 60Z"/>
<path d="M44.5 65L40 80M55.5 65L60 80M47 63L44.5 77M53 63L55.5 77" stroke="#7a5b46" stroke-width=".8"/>
<path fill="#cdb79a" d="M45.5 31.5C46.5 28.6 53.5 28.6 54.5 31.5C54.5 35 52.5 36.6 50 36.6C47.5 36.6 45.5 35 45.5 31.5Z"/>
<path d="M46.5 31.4L48.6 33.2M53.5 31.4L51.4 33.2M48 29.6L49.2 31.4M52 29.6L50.8 31.4" stroke="#7a5b46" stroke-width=".6"/>
<path fill="#e7b93c" d="M48.3 28.6H51.7L51.2 31.2H48.8Z"/><path fill="#1c1410" d="M49.2 31.2L50 34.2L50.8 31.2Z"/>
<path d="M45 41C47 43 53 43 55 41M45 46C47 48 53 48 55 46M45 51C47 53 53 53 55 51" fill="none" stroke="#3a281d" stroke-width="1" stroke-linecap="round"/>
<path d="M47 60L46 65M53 60L54 65" stroke="#e7b93c" stroke-width="1.8" stroke-linecap="round"/>
<path fill="#c9d3d6" d="M38 66C42 63 52 63 58 66C55 69 44 70 38 66Z"/><path fill="url(#{id}k)" d="M38 66C42 64.6 52 64.6 58 66C54 67.6 44 68 38 66Z"/>
<path fill="#8fa3a8" d="M58 66L63 63L62 69Z"/><circle cx="41" cy="65.8" r=".7" fill="#1a1a1a"/>
<path d="M45.4 64.4L46 66.6M54.6 64.4L54 66.6" stroke="#1c1410" stroke-width="1" stroke-linecap="round"/>
</g>`,
  "hop": `<defs><linearGradient id="{id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8b38c"/><stop offset="1" stop-color="#c98e66"/></linearGradient></defs>
<circle cx="50" cy="44" r="40" fill="#fff" opacity=".07"/><circle cx="50" cy="44" r="28" fill="#fff" opacity=".06"/><path fill="#d9c08c" d="M0 88C30 84 70 84 100 88V100H0Z"/><path d="M14 88L12 80M18 88L19 79M22 88L25 81M80 87L78 80M84 87L86 79" stroke="#8fae6a" stroke-width="1.6" stroke-linecap="round"/>
<path d="M58 88L58 76M66 88L64 78" fill="none" stroke="#6b5a4d" stroke-width="2.2" stroke-linecap="round"/><path d="M55 88H61M62 88H68" stroke="#6b5a4d" stroke-width="1.6" stroke-linecap="round"/>
<path fill="url(#{id}l)" d="M40 52C46 44 60 44 70 50C78 56 80 66 76 74C70 80 58 80 50 76C42 72 36 62 40 52Z"/>
<path fill="#1d1d1d" d="M60 51C70 53 81 60 91 74C82 77 71 75 62 70Z"/>
<g fill="#f3eee6"><path d="M65 57L75 59.5L73.6 61.6L64.2 59.6Z"/><path d="M67 62.4L78.4 65.6L76.8 67.8L66.2 64.6Z"/><path d="M69.4 67.6L82.2 71L80.4 73.2L68.6 69.8Z"/></g>
<path fill="#1d1d1d" d="M85 70L98 76L96 82L84 76Z"/><path fill="#f3eee6" d="M88.6 72.6L93.6 74.6L93 76.4L88 74.4Z"/>
<path fill="#e7b18a" d="M30 42C30 34 36 30 42 31C48 32 50 38 48 44C46 50 40 52 36 50C32 48 30 46 30 42Z"/>
<g fill="#e8955a"><path d="M33 34C30 24 30 16 34 9C38 16 39 26 38 33Z"/><path d="M38 32C38 22 41 14 46 9C48 18 45 26 42 33Z"/><path d="M42 33C45 25 50 18 57 16C55 24 50 30 45 35Z"/><path d="M45 36C50 31 57 27 63 28C60 34 53 37 47 39Z"/></g>
<g fill="#c9783f" opacity=".7"><path d="M34.4 30C33 24 33 18 34 13C35.6 18 36 24 35.8 30Z"/><path d="M40 30C40.4 24 42 18 44.6 14C44.6 20 43 26 41.4 31Z"/></g>
<g fill="#1d1d1d"><path d="M34 9C33 12 33 14.6 33.6 17L35.4 16.6C35.4 14 35 11.6 34 9Z"/><path d="M46 9C44 12 43 14.6 42.6 17.4L44.4 17.8C45 15.4 45.8 12.6 46 9Z"/><path d="M57 16C54 17.4 51.6 19.4 50 21.8L51.4 23C53.2 21 55 18.6 57 16Z"/><path d="M63 28C60 28 57.4 28.8 55.4 30L56.2 31.6C58.6 30.6 60.8 29.4 63 28Z"/></g>
<g fill="#fff"><path d="M33.4 18L35.8 17.4L36 19.6L33.8 20Z"/><path d="M42.4 18.4L44.6 18.8L44 21L42 20.4Z"/><path d="M49 22.6L50.6 24L49 25.6L47.6 24.2Z"/><path d="M54.6 31.2L55.6 33L53.4 33.8L52.8 32Z"/></g>
<path d="M31 42C24 44 16 49 8 56" fill="none" stroke="#2a2420" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="35.5" cy="40" r="2.1" fill="#151515"/><circle cx="36.1" cy="39.4" r=".65" fill="#fff"/>`,
  "kleine-vliegenvanger": `<defs><linearGradient id="{id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a8d80"/><stop offset=".45" stop-color="#b1a596"/><stop offset=".75" stop-color="#e6dfd2"/><stop offset="1" stop-color="#f3eee5"/></linearGradient>
<radialGradient id="{id}t" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#f08a4b"/><stop offset="1" stop-color="#d9562a"/></radialGradient></defs>
<circle cx="50" cy="44" r="40" fill="#fff" opacity=".07"/>
<path d="M4 76C30 72 60 74 98 64" fill="none" stroke="#6d5442" stroke-width="3.6" stroke-linecap="round"/>
<path d="M72 69L84 58M20 74L12 64" fill="none" stroke="#6d5442" stroke-width="2" stroke-linecap="round"/>
<path fill="#8fae6a" d="M84 58C88 52 94 52 96 54C92 58 88 60 84 58Z"/><path fill="#7c9a58" d="M12 64C8 58 2 58 1 60C4 64 8 66 12 64Z"/><path fill="#9cba74" d="M86 62C92 60 97 63 98 66C93 67 89 66 86 62Z"/>
<path fill="#1f1f1f" d="M58 57L81 49L86.5 55.5L65 66Z"/>
<path fill="#f6f6f1" d="M61 57.8L74.6 52.6L76 54.6L63 60ZM66.6 62.6L80.6 57.4L82 59.4L68.6 64.4Z"/>
<path fill="url(#{id}b)" d="M42 22C35 22 30 27 30 34C30 38 31.6 41 34 43C34.6 54 39 64 49 68.6C57 68 63 61 64.6 52C65.4 46 62 41.4 56.6 40C55 39.6 53.4 38.8 52.6 37C53.4 35.6 54 34 54 32C53 26 48 22 42 22Z"/>
<path fill="#7c6f63" d="M45 46C52 43.4 61 46 66 54.6C60.4 59 52.4 59.4 46.4 57C44 54 43.6 49.6 45 46Z"/>
<path d="M49 50.4L60 52.6M48.6 53.6L58.6 55.6" stroke="#665b51" stroke-width=".7" stroke-linecap="round"/>
<path fill="url(#{id}t)" d="M31.8 39C33.6 43.6 37.6 46.4 42.4 46.8C44.6 48.6 44.4 51.6 41.6 52.6C37 52.4 33.8 48.6 32.4 44.6C31.8 42.8 31.6 40.8 31.8 39Z"/>
<path fill="#2a2420" d="M30.4 31.4L23 33.2L30.4 34.8Z"/>
<circle cx="37" cy="31" r="3.4" fill="#f4f1e8"/><circle cx="37" cy="31" r="2.2" fill="#121212"/><circle cx="37.7" cy="30.3" r=".7" fill="#fff"/>
<path d="M50 68.4L50 75M54 68L55 74.4" fill="none" stroke="#3a302a" stroke-width="1.4" stroke-linecap="round"/>`,
  "ruigpootuil": `<!-- ruigpootuil (update 75b, 16 november 2026): driekwart van opzij naar Toms foto's, sluier in twee helften, zonder boomschors -->
<circle cx="50" cy="46" r="40" fill="#fff" opacity=".07"/><circle cx="50" cy="46" r="27" fill="#fff" opacity=".06"/>
<!-- tak -->
<path d="M0 90C28 86 62 88 100 82" fill="none" stroke="#7d756a" stroke-width="5.6" stroke-linecap="round"/>
<path d="M2 89C28 85.4 62 87.4 98 81.6" fill="none" stroke="#9a9184" stroke-width="1.3" stroke-linecap="round"/>
<circle cx="8" cy="89.4" r="2.2" fill="#bfc9b0"/><circle cx="9.3" cy="88.80000000000001" r="1.32" fill="#dfe4d3"/><circle cx="20" cy="88" r="1.6" fill="#bfc9b0"/><circle cx="21.3" cy="87.4" r="0.96" fill="#dfe4d3"/><circle cx="76" cy="84.6" r="2" fill="#bfc9b0"/><circle cx="77.3" cy="84" r="1.2" fill="#dfe4d3"/><circle cx="88" cy="83" r="2.4" fill="#bfc9b0"/><circle cx="89.3" cy="82.4" r="1.44" fill="#dfe4d3"/>
<!-- staart -->
<path fill="#665344" d="M56 86L68 99H50Z"/>
<!-- lijf -->
<path fill="#7a6656" d="M31 54C24 62 23 76 29 85C34 91 43 94 52 93C65 92 75 84 77 72C79 61 74 53 66 51Z"/>
<!-- borst (alleen de voorkant), gestreept -->
<path fill="#ddd3c4" d="M31 57C26 65 26 77 31 85C35 90 40 92 45 92C43 81 43 67 47 57Z"/>
<g fill="#7a6656" opacity=".8"><path d="M33 62c-1 1.2-1.3 3.3-.8 5c.3 1 .8 1.5 1.2 1.5c.5 0 .9-.6 1.1-1.5c.2-1.8-.2-3.8-1.5-5z"/><path d="M39 61c-1 1.2-1.3 3.3-.8 5c.3 1 .8 1.5 1.2 1.5c.5 0 .9-.6 1.1-1.5c.2-1.8-.2-3.8-1.5-5z"/><path d="M31 69c-1 1.2-1.3 3.3-.8 5c.3 1 .8 1.5 1.2 1.5c.5 0 .9-.6 1.1-1.5c.2-1.8-.2-3.8-1.5-5z"/><path d="M37 68c-1 1.2-1.3 3.3-.8 5c.3 1 .8 1.5 1.2 1.5c.5 0 .9-.6 1.1-1.5c.2-1.8-.2-3.8-1.5-5z"/><path d="M42 67c-1 1.2-1.3 3.3-.8 5c.3 1 .8 1.5 1.2 1.5c.5 0 .9-.6 1.1-1.5c.2-1.8-.2-3.8-1.5-5z"/><path d="M33 76c-1 1.2-1.3 3.3-.8 5c.3 1 .8 1.5 1.2 1.5c.5 0 .9-.6 1.1-1.5c.2-1.8-.2-3.8-1.5-5z"/><path d="M39 75c-1 1.2-1.3 3.3-.8 5c.3 1 .8 1.5 1.2 1.5c.5 0 .9-.6 1.1-1.5c.2-1.8-.2-3.8-1.5-5z"/><path d="M35 83c-1 1.2-1.3 3.3-.8 5c.3 1 .8 1.5 1.2 1.5c.5 0 .9-.6 1.1-1.5c.2-1.8-.2-3.8-1.5-5z"/><path d="M41 82c-1 1.2-1.3 3.3-.8 5c.3 1 .8 1.5 1.2 1.5c.5 0 .9-.6 1.1-1.5c.2-1.8-.2-3.8-1.5-5z"/></g>
<!-- vleugel: bedekt het grootste deel van het lijf -->
<path fill="#6d594a" d="M45 55C58 52 71 57 75 67C78 77 73 87 63 93L54 97C49 86 45 72 45 55Z"/>
<path fill="none" stroke="#5a4839" stroke-width=".8" d="M50 76C57 77 64 76 71 73M52 84C58 85 63 84 68 81"/>
<ellipse cx="52" cy="60" rx="2" ry="1.60" fill="#ece4d6"/><ellipse cx="58" cy="59" rx="2" ry="1.60" fill="#ece4d6"/><ellipse cx="64" cy="60.5" rx="2" ry="1.60" fill="#ece4d6"/><ellipse cx="69" cy="63" rx="1.8" ry="1.44" fill="#ece4d6"/><ellipse cx="50" cy="67" rx="1.9" ry="1.52" fill="#ece4d6"/><ellipse cx="56" cy="66.4" rx="2" ry="1.60" fill="#ece4d6"/><ellipse cx="62" cy="66.6" rx="2" ry="1.60" fill="#ece4d6"/><ellipse cx="68" cy="68.6" rx="1.8" ry="1.44" fill="#ece4d6"/><ellipse cx="52" cy="73" rx="1.7" ry="1.36" fill="#ece4d6"/><ellipse cx="58" cy="72.6" rx="1.8" ry="1.44" fill="#ece4d6"/><ellipse cx="64" cy="72.6" rx="1.7" ry="1.36" fill="#ece4d6"/><ellipse cx="70" cy="74" rx="1.5" ry="1.20" fill="#ece4d6"/><ellipse cx="55" cy="80" rx="1.5" ry="1.20" fill="#ece4d6"/><ellipse cx="61" cy="79.6" rx="1.5" ry="1.20" fill="#ece4d6"/><ellipse cx="66" cy="79" rx="1.4" ry="1.12" fill="#ece4d6"/><ellipse cx="58" cy="87" rx="1.3" ry="1.04" fill="#ece4d6"/><ellipse cx="63" cy="86" rx="1.2" ry="0.96" fill="#ece4d6"/>
<!-- ruige witte poten op de tak -->
<path fill="#efe9df" d="M33.4 86C33.4 83 36 81.8 38.4 82.6C40.6 83.4 41.4 86 40.8 88.2C40.2 90.2 35 90.4 33.8 88.4Z"/>
<path fill="#efe9df" d="M41.6 86.6C41.6 83.8 44 82.6 46.2 83.4C48.2 84.2 48.8 86.6 48.2 88.6C47.6 90.4 42.8 90.6 41.8 88.8Z"/>
<g stroke="#1b1612" stroke-width=".95" stroke-linecap="round"><path d="M35 90.2L34.4 92M37.2 90.6V92.4M39.4 90.2L40 92M43 90.6L42.6 92.2M45 90.8V92.6M47 90.4L47.6 92"/></g>
<!-- kop: rond met een vlakke bovenkant, schouders lopen erin over -->
<path fill="#7a6656" d="M21 32C21 17 34 9 50 9C66 9 79 17 79 32C79 43 77 49 73 54C67 59.5 59 61 50 61C41 61 33 59.5 27 54C23 49 21 43 21 32Z"/>
<ellipse cx="49.5" cy="23.3" rx="0.49" ry="0.64" fill="#e3dacd" opacity="0.68"/><ellipse cx="50.3" cy="12.7" rx="0.76" ry="0.76" fill="#e3dacd" opacity="0.67"/><ellipse cx="58.2" cy="12.7" rx="0.62" ry="0.63" fill="#e3dacd" opacity="0.75"/><ellipse cx="32.2" cy="23.3" rx="0.62" ry="0.61" fill="#e3dacd" opacity="0.57"/><ellipse cx="30.3" cy="20.8" rx="0.78" ry="0.62" fill="#e3dacd" opacity="0.68"/><ellipse cx="52.6" cy="25.8" rx="0.55" ry="0.61" fill="#e3dacd" opacity="0.85"/><ellipse cx="47.2" cy="16.1" rx="0.64" ry="0.67" fill="#e3dacd" opacity="0.60"/><ellipse cx="64.2" cy="18.7" rx="0.57" ry="0.58" fill="#e3dacd" opacity="0.83"/><ellipse cx="48.5" cy="16.2" rx="0.66" ry="0.69" fill="#e3dacd" opacity="0.78"/><ellipse cx="57.9" cy="14.0" rx="0.53" ry="0.71" fill="#e3dacd" opacity="0.58"/><ellipse cx="26.5" cy="20.1" rx="0.69" ry="0.78" fill="#e3dacd" opacity="0.84"/><ellipse cx="40.9" cy="20.6" rx="0.62" ry="0.70" fill="#e3dacd" opacity="0.80"/><ellipse cx="47.4" cy="20.7" rx="0.54" ry="0.63" fill="#e3dacd" opacity="0.77"/><ellipse cx="30.9" cy="16.9" rx="0.72" ry="0.85" fill="#e3dacd" opacity="0.84"/><ellipse cx="62.9" cy="25.1" rx="0.64" ry="0.56" fill="#e3dacd" opacity="0.65"/><ellipse cx="42.6" cy="15.7" rx="0.59" ry="0.79" fill="#e3dacd" opacity="0.77"/><ellipse cx="54.5" cy="20.7" rx="0.48" ry="0.90" fill="#e3dacd" opacity="0.69"/><ellipse cx="69.4" cy="23.9" rx="0.61" ry="0.59" fill="#e3dacd" opacity="0.79"/><ellipse cx="70.6" cy="16.8" rx="0.46" ry="0.60" fill="#e3dacd" opacity="0.76"/><ellipse cx="60.3" cy="25.5" rx="0.75" ry="0.63" fill="#e3dacd" opacity="0.80"/><ellipse cx="49.7" cy="12.1" rx="0.55" ry="0.72" fill="#e3dacd" opacity="0.57"/><ellipse cx="42.5" cy="16.1" rx="0.55" ry="0.83" fill="#e3dacd" opacity="0.59"/><ellipse cx="56.4" cy="12.9" rx="0.59" ry="0.59" fill="#e3dacd" opacity="0.69"/><ellipse cx="45.6" cy="11.2" rx="0.71" ry="0.71" fill="#e3dacd" opacity="0.77"/><ellipse cx="61.3" cy="25.1" rx="0.54" ry="0.68" fill="#e3dacd" opacity="0.57"/><ellipse cx="39.8" cy="11.6" rx="0.66" ry="0.70" fill="#e3dacd" opacity="0.66"/><ellipse cx="51.5" cy="20.3" rx="0.49" ry="0.86" fill="#e3dacd" opacity="0.75"/><ellipse cx="59.3" cy="21.1" rx="0.79" ry="0.86" fill="#e3dacd" opacity="0.67"/><ellipse cx="49.9" cy="26.5" rx="0.73" ry="0.87" fill="#e3dacd" opacity="0.71"/><ellipse cx="75.5" cy="25.0" rx="0.74" ry="0.70" fill="#e3dacd" opacity="0.57"/><ellipse cx="74.6" cy="23.2" rx="0.68" ry="0.69" fill="#e3dacd" opacity="0.78"/><ellipse cx="64.7" cy="22.0" rx="0.61" ry="0.86" fill="#e3dacd" opacity="0.77"/><ellipse cx="58.3" cy="14.4" rx="0.69" ry="0.61" fill="#e3dacd" opacity="0.61"/><ellipse cx="51.4" cy="17.9" rx="0.46" ry="0.89" fill="#e3dacd" opacity="0.70"/>
<!-- grijze sluier -->
<path fill="#d9d2c7" d="M50 35C46.6 29.4 42 27 37.4 27.2C29.4 27.6 23.8 34 23.8 42C23.8 50.4 30 57 38.4 58.6C42.4 59.2 46.2 59.4 50 59.4C53.8 59.4 57.6 59.2 61.6 58.6C70 57 76.2 50.4 76.2 42C76.2 34 70.6 27.6 62.6 27.2C58 27 53.4 29.4 50 35Z"/>
<ellipse cx="50" cy="45" rx="20" ry="11" fill="#e8e3da" opacity=".7"/>
<g stroke="#b3aa9d" stroke-width=".55" stroke-linecap="round" fill="none"><path d="M33 45L26 42M33 47L25.4 47.4M34 49L27 53M36 51L31 56M38 52.4L35 57.4M67 45L74 42M67 47L74.6 47.4M66 49L73 53M64 51L69 56M62 52.4L65 57.4"/></g>
<!-- dunne donkere rand langs zijkant en onderkant -->
<path fill="none" stroke="#2e241d" stroke-width="1.8" stroke-linecap="round" d="M31 29.4C26.4 32 23.8 36.6 23.8 42C23.8 50.4 30 57 38.4 58.6C42.4 59.2 46.2 59.4 50 59.4C53.8 59.4 57.6 59.2 61.6 58.6C70 57 76.2 50.4 76.2 42C76.2 36.6 73.6 32 69 29.4"/>
<!-- donkere halve maantjes boven de ogen (de ‘frons’) -->
<path fill="#3a2e25" d="M30.6 41C31.4 35 35.4 32.6 40 33.2C44.4 33.8 47.2 37.4 47 41.6C45 37.8 42 36.2 38.8 36.4C35.4 36.6 32.6 38.4 30.6 41Z"/>
<path fill="#3a2e25" d="M69.4 41C68.6 35 64.6 32.6 60 33.2C55.6 33.8 52.8 37.4 53 41.6C55 37.8 58 36.2 61.2 36.4C64.6 36.6 67.4 38.4 69.4 41Z"/>
<!-- smalle witte wenkbrauwen in een V -->
<path d="M49 47C46.8 40 42.6 35 35 33.6M51 47C53.2 40 57.4 35 65 33.6" fill="none" stroke="#f7f3ec" stroke-width="1.5" stroke-linecap="round"/>
<!-- ogen met zwarte ring -->
<circle cx="39" cy="42.6" r="7" fill="#1f1914"/><circle cx="61" cy="42.6" r="7" fill="#1f1914"/>
<circle cx="39" cy="42.6" r="5.6" fill="#f2d23a"/><circle cx="61" cy="42.6" r="5.6" fill="#f2d23a"/>
<circle cx="39.2" cy="42.8" r="3" fill="#0e0b08"/><circle cx="60.8" cy="42.8" r="3" fill="#0e0b08"/>
<circle cx="40.3" cy="41.5" r="1" fill="#fff"/><circle cx="61.9" cy="41.5" r="1" fill="#fff"/>
<!-- snavel -->
<path fill="#e5d79a" d="M48.2 47.4C49.1 46.7 50.9 46.7 51.8 47.4L50.5 52.6C50.3 53.2 49.7 53.2 49.5 52.6Z"/>`,
  /* update 14: vliegend hert (mannetje van boven, met gewei), bosbeekjuffer (van boven, vleugels open) en grote vos
     (gecentreerd op 90%, zodat de vleugelpunten binnen de cirkel blijven) */
  "vliegend-hert": `<path fill="currentColor" fill-opacity=".9" d="M45 31C42 26 37 22 33 16C31 12 31 8 34 6C34 10 36 13 39 16L40 12C41 15 41 18 41 21C43 24 46 27 47 30Z"/>
<path fill="currentColor" fill-opacity=".9" d="M55 31C58 26 63 22 67 16C69 12 69 8 66 6C66 10 64 13 61 16L60 12C59 15 59 18 59 21C57 24 54 27 53 30Z"/>
<path d="M32 49L18 44L12 36M31 57L15 58L9 66M33 66L20 76L18 86M68 49L82 44L88 36M69 57L85 58L91 66M67 66L80 76L82 86" fill="none" stroke="#1f3428" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M39 34L30 31L25 26M61 34L70 31L75 26" fill="none" stroke="#1f3428" stroke-width="1.8" stroke-linecap="round"/>
<path fill="currentColor" d="M38 30C42 28 58 28 62 30C64 33 64 38 61 40H39C36 38 36 33 38 30Z"/>
<circle cx="39.5" cy="35" r="2" fill="#1f3428"/><circle cx="60.5" cy="35" r="2" fill="#1f3428"/>
<path fill="#1f3428" d="M35 41C40 39 60 39 65 41C68 44 68 50 65 53H35C32 50 32 44 35 41Z"/>
<path fill="currentColor" fill-opacity=".72" d="M50 54C40 54 33 57 33 66C33 80 40 93 50 95C60 93 67 80 67 66C67 57 60 54 50 54Z"/>
<path d="M50 55V94" stroke="#1f3428" stroke-width="1.6"/>
<path d="M40 60C38 68 39 78 43 86M60 60C62 68 61 78 57 86" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>`,
  "bosbeekjuffer": `<g transform="rotate(-38 50 50)">
<path fill="#1f3428" fill-opacity=".86" d="M48 40C38 30 20 23 9 25C5 27 7 33 13 36C22 40 37 42 48 43Z"/>
<path fill="#1f3428" fill-opacity=".86" d="M52 40C62 30 80 23 91 25C95 27 93 33 87 36C78 40 63 42 52 43Z"/>
<path fill="#1f3428" fill-opacity=".86" d="M48 46C38 50 21 54 11 52C6 51 7 46 12 44C21 41 37 43 48 44Z"/>
<path fill="#1f3428" fill-opacity=".86" d="M52 46C62 50 79 54 89 52C94 51 93 46 88 44C79 41 63 43 52 44Z"/>
<path d="M14 29C24 28 36 33 46 40M86 29C76 28 64 33 54 40M14 48C24 47 36 45 46 45M86 48C76 47 64 45 54 45" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round"/>
<path fill="currentColor" fill-opacity=".55" d="M10 25.6C7 27 8 31 11 33C9 30 9 27 10 25.6ZM90 25.6C93 27 92 31 89 33C91 30 91 27 90 25.6Z"/>
<path fill="currentColor" d="M50 30C53 30 54 33 54 36V50C54 53 52 54 50 54C48 54 46 53 46 50V36C46 33 47 30 50 30Z"/>
<circle cx="45.5" cy="28.5" r="3.4" fill="currentColor"/><circle cx="54.5" cy="28.5" r="3.4" fill="currentColor"/>
<circle cx="45.5" cy="28" r="1.6" fill="#1f3428"/><circle cx="54.5" cy="28" r="1.6" fill="#1f3428"/>
<path fill="currentColor" d="M48.3 53H51.7L51.2 96C51.1 98 48.9 98 48.8 96Z"/>
<path d="M48.6 60H51.4M48.7 67H51.3M48.8 74H51.2M48.8 81H51.2M48.9 88H51.1" stroke="#1f3428" stroke-opacity=".45" stroke-width=".9"/>
<path fill="currentColor" fill-opacity=".6" d="M48.8 92H51.2L51.1 96C51 97.6 49 97.6 48.9 96Z"/>
</g>`,
  "grote-vos": `<g transform="translate(50 50) scale(.9) translate(-49.9 -45.5)">
<path fill="currentColor" fill-opacity=".8" d="M48 40C42 28 30 18 16 16C9 15 6 19 8 26C10 34 13 43 18 48C28 50 40 48 48 46Z"/>
<path fill="currentColor" fill-opacity=".8" d="M52 40C58 28 70 18 84 16C91 15 94 19 92 26C90 34 87 43 82 48C72 50 60 48 52 46Z"/>
<path fill="currentColor" fill-opacity=".8" d="M48 48C40 50 28 52 22 58C17 64 18 74 24 79C30 83 39 80 44 72C47 66 48 58 48 48Z"/>
<path fill="currentColor" fill-opacity=".8" d="M52 48C60 50 72 52 78 58C83 64 82 74 76 79C70 83 61 80 56 72C53 66 52 58 52 48Z"/>
<path fill="#1f3428" d="M9 23C14 21 22 22 28 25C22 23 15 24 10 27ZM91 23C86 21 78 22 72 25C78 23 85 24 90 27Z"/>
<path fill="#1f3428" d="M8 25C6 20 9 15 16 16C11 17 9 20 9.5 24ZM92 25C94 20 91 15 84 16C89 17 91 20 90.5 24Z"/>
<path fill="#1f3428" d="M17 48C13 43 10 35 8 27L11 27C13 35 16 42 19 47ZM83 48C87 43 90 35 92 27L89 27C87 35 84 42 81 47Z"/>
<ellipse cx="27" cy="28" rx="4.2" ry="3.4" fill="#1f3428" transform="rotate(-20 27 28)"/><ellipse cx="73" cy="28" rx="4.2" ry="3.4" fill="#1f3428" transform="rotate(20 73 28)"/>
<ellipse cx="35" cy="36" rx="3.6" ry="3" fill="#1f3428"/><ellipse cx="65" cy="36" rx="3.6" ry="3" fill="#1f3428"/>
<ellipse cx="22" cy="39" rx="3.2" ry="2.6" fill="#1f3428"/><ellipse cx="78" cy="39" rx="3.2" ry="2.6" fill="#1f3428"/>
<path fill="#1f3428" d="M38 23C41 20 45 22 45 27C43 30 39 29 38 23ZM62 23C59 20 55 22 55 27C57 30 61 29 62 23Z"/>
<ellipse cx="38" cy="54" rx="4" ry="3" fill="#1f3428"/><ellipse cx="62" cy="54" rx="4" ry="3" fill="#1f3428"/>
<path fill="#1f3428" d="M23 79C18 74 17 65 22 58C20 65 21 72 26 77ZM77 79C82 74 83 65 78 58C80 65 79 72 74 77Z"/>
<path d="M21.5 62.5L21 66M21.8 70.5L22.6 73.6M25 77.2L27.4 78.6M78.5 62.5L79 66M78.2 70.5L77.4 73.6M75 77.2L72.6 78.6" stroke="currentColor" stroke-opacity=".85" stroke-width="2.2" stroke-linecap="round"/>
<path fill="#1f3428" d="M50 30C52.5 30 53.5 33 53.5 36V64C53.5 68 52 71 50 71C48 71 46.5 68 46.5 64V36C46.5 33 47.5 30 50 30Z"/>
<circle cx="50" cy="28.5" r="3.2" fill="#1f3428"/>
<path d="M49 26C47 20 44 15 41 12M51 26C53 20 56 15 59 12" fill="none" stroke="#1f3428" stroke-width="1.2" stroke-linecap="round"/>
<circle cx="41" cy="12" r="1.4" fill="#1f3428"/><circle cx="59" cy="12" r="1.4" fill="#1f3428"/>
</g>`
};
/* dwaalgasten (update 9): alleen te verdienen, in kleur, met een eigen achtergrond */
AVATARS["dg-lynx"] = `<defs><linearGradient id="{id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c79459"/><stop offset=".5" stop-color="#d9b07a"/><stop offset=".78" stop-color="#ead5b0"/><stop offset="1" stop-color="#f3e8d2"/></linearGradient></defs>
<path fill="#6f8a5a" d="M0 86C25 80 75 80 100 86V100H0Z"/>
<path fill="#9c6a3a" d="M32 92C32 84 41 80 50 80C59 80 68 84 68 92L70 100H30Z"/>
<g transform="translate(9 9) scale(.82)">
<path fill="#a8733f" d="M22 38L28 6L45 27Z"/><path fill="#a8733f" d="M78 38L72 6L55 27Z"/>
<path fill="#e8d2a8" d="M26 33L29 15L38 27Z"/><path fill="#e8d2a8" d="M74 33L71 15L62 27Z"/>
<path fill="#1d1d1d" d="M26.6 9L28 -1L31 8Z"/><path fill="#1d1d1d" d="M73.4 9L72 -1L69 8Z"/>
<path fill="url(#{id}k)" d="M50 20C66 20 79 29 80 44C81 52 83 58 87 64L82 64C84 69 87 74 92 78L84 78C85 83 86 87 84 92C80 88 76 85 71 84C68 88 63 91 58 91L54 87L50 92L46 87L42 91C37 91 32 88 29 84C24 85 20 88 16 92C14 87 15 83 16 78L8 78C13 74 16 69 18 64L13 64C17 58 19 52 20 44C21 29 34 20 50 20Z"/>
<g fill="none" stroke="#2b1b0e" stroke-width="1.8" stroke-linecap="round"><path d="M22 60C20 66 19 71 17 76M27 66C26 72 25 78 22 84M78 60C80 66 81 71 83 76M73 66C74 72 75 78 78 84"/></g>
<path d="M24 50C27 56 30 60 34 63M76 50C73 56 70 60 66 63" stroke="#3a2614" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<g fill="#7a5028"><circle cx="40" cy="28" r="1.5"/><circle cx="50" cy="26" r="1.6"/><circle cx="60" cy="28" r="1.5"/><circle cx="45" cy="32" r="1.2"/><circle cx="55" cy="32" r="1.2"/></g>
<path fill="#f7eedc" d="M37 57C39 51 44 49 50 53C56 49 61 51 63 57C63 66 57 72 50 72C43 72 37 66 37 57Z"/>
<ellipse cx="38.5" cy="44" rx="6" ry="4.4" fill="#c9d65a"/><ellipse cx="61.5" cy="44" rx="6" ry="4.4" fill="#c9d65a"/>
<ellipse cx="38.5" cy="44" rx="1.5" ry="3.7" fill="#151515"/><ellipse cx="61.5" cy="44" rx="1.5" ry="3.7" fill="#151515"/>
<path d="M32.5 44C34.5 40 42.5 40 44.5 44M55.5 44C57.5 40 65.5 40 67.5 44" fill="none" stroke="#3a2614" stroke-width="1.4"/>
<path d="M39 48.5L37 54M61 48.5L63 54" stroke="#3a2614" stroke-width="1.2" stroke-linecap="round"/>
<path fill="#8a4f42" d="M45.5 54H54.5L50 59.5Z"/><path d="M50 59.5V63M50 63C47 66 43.5 65.5 42.5 63.5M50 63C53 66 56.5 65.5 57.5 63.5" fill="none" stroke="#3a2614" stroke-width="1.4" stroke-linecap="round"/>
<path d="M41 62L25 60M41 65L27 68M59 62L75 60M59 65L73 68" stroke="#fff" stroke-opacity=".85" stroke-width=".9"/>
</g>`;

AVATARS["dg-walrus"] = `<defs><linearGradient id="{id}z" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c93b5"/><stop offset="1" stop-color="#2e5f80"/></linearGradient></defs>
<path fill="url(#{id}z)" d="M0 70H100V100H0Z"/><path fill="#eaf4f8" d="M-4 76L30 70L58 74L104 70V100H-4Z" opacity=".95"/><path d="M8 82H30M60 86H88" stroke="#b7d3df" stroke-width="2" stroke-linecap="round"/>
<path fill="#8c5f45" d="M14 62C12 36 28 18 50 18C72 18 88 36 86 62C84 76 70 84 50 84C30 84 16 76 14 62Z"/>
<path fill="#a87458" d="M22 48C24 32 36 24 50 24C64 24 76 32 78 48C70 40 60 38 50 38C40 38 30 40 22 48Z" opacity=".7"/>
<circle cx="36" cy="40" r="2.6" fill="#1d1410"/><circle cx="64" cy="40" r="2.6" fill="#1d1410"/><circle cx="36.8" cy="39.2" r=".8" fill="#fff"/><circle cx="64.8" cy="39.2" r=".8" fill="#fff"/>
<path fill="#f1ead8" d="M38 66L36 98L42 98L45 68Z"/><path fill="#f1ead8" d="M62 66L64 98L58 98L55 68Z"/><path d="M38 70L41 96M62 70L59 96" stroke="#cfc4a6" stroke-width="1"/>
<path fill="#c49478" d="M26 58C26 48 36 44 50 50C64 44 74 48 74 58C74 68 64 72 50 66C36 72 26 68 26 58Z"/>
<g fill="#6b4532"><circle cx="34" cy="55" r="1"/><circle cx="38" cy="59" r="1"/><circle cx="33" cy="62" r="1"/><circle cx="42" cy="55" r="1"/><circle cx="43" cy="61" r="1"/><circle cx="66" cy="55" r="1"/><circle cx="62" cy="59" r="1"/><circle cx="67" cy="62" r="1"/><circle cx="58" cy="55" r="1"/><circle cx="57" cy="61" r="1"/></g>
<path d="M30 60L14 58M30 64L15 66M70 60L86 58M70 64L85 66" stroke="#e9dcc8" stroke-width="1.1" stroke-linecap="round"/>
<path fill="#5a3a2a" d="M46 47C48 45 52 45 54 47C53 50 47 50 46 47Z"/>`;

AVATARS["dg-beloega"] = `<defs><linearGradient id="{id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7fae"/><stop offset="1" stop-color="#0f3e63"/></linearGradient><linearGradient id="{id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfdde4"/></linearGradient></defs>
<path fill="url(#{id}w)" d="M0 0H100V100H0Z"/><path d="M0 18C20 14 40 22 60 16S90 14 100 18" stroke="#8cc4e2" stroke-opacity=".5" stroke-width="2" fill="none"/>
<g fill="#cfe9f7" opacity=".7"><circle cx="18" cy="34" r="2.4"/><circle cx="24" cy="26" r="1.6"/><circle cx="14" cy="22" r="1.2"/></g>
<path fill="url(#{id}b)" d="M10 54C10 38 24 30 40 32C50 33 56 28 66 30C82 34 96 46 104 58V82C92 80 80 78 66 78C46 78 30 76 20 70C13 66 10 60 10 54Z"/>
<path fill="#ffffff" d="M14 50C14 38 24 32 34 34C26 38 22 44 22 52Z" opacity=".7"/>
<path d="M14 60C20 64 28 64 34 62" fill="none" stroke="#7f98a4" stroke-width="1.6" stroke-linecap="round"/>
<circle cx="36" cy="50" r="2.2" fill="#22333b"/><circle cx="36.7" cy="49.3" r=".7" fill="#fff"/>
<path fill="#dbe7ec" d="M48 70C50 80 44 88 36 90C40 82 40 76 42 70Z"/><path d="M60 74C70 74 84 72 98 70" stroke="#b6c9d2" stroke-width="1.4" fill="none"/>`;

AVATARS["dg-lammergier"] = `<defs><linearGradient id="{id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6ead2"/><stop offset=".45" stop-color="#f0c991"/><stop offset="1" stop-color="#d98a45"/></linearGradient><linearGradient id="{id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fbcd0"/><stop offset="1" stop-color="#6f8ea6"/></linearGradient></defs>
<path fill="url(#{id}l)" d="M0 72L14 56L24 64L40 44L54 58L70 40L86 56L100 50V100H0Z" opacity=".6"/><path fill="#ffffff" d="M36 49L40 44L44 49L41 48L39 51Z M66 45L70 40L74 45L71 44L69 47Z" opacity=".75"/>
<path fill="#3a3d43" d="M2 100C4 80 16 66 34 62L46 66C42 78 40 90 42 100Z"/>
<g stroke="#8d939b" stroke-width="1.3" stroke-linecap="round"><path d="M16 84L24 78M20 92L30 84M28 96L36 88M30 78L38 73M36 86L42 80"/></g>
<path fill="url(#{id}h)" d="M36 50C34 38 40 26 52 23C62 21 70 26 72 34C73 40 71 46 69 52L72 58L69 60L74 68L70 70L76 79L72 81L78 90L74 92L80 100H38C36 88 34 74 36 64L33 60L37 58L34 53Z"/>
<path d="M44 64C48 66 52 66 56 64M42 74C47 77 54 77 60 74M44 86C50 89 58 89 66 86" stroke="#c4762f" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".7"/>
<path d="M42 56C44 58 46 58 48 57M38 46L36 42" stroke="#e8d6b4" stroke-width="1.2" fill="none" stroke-linecap="round"/>
<path fill="#7a7c80" d="M66 31C73 30 80 31 85 35C88 37 89 41 87 45C86 43 84 41 81 40L67 39Z"/>
<path fill="#5a5c60" d="M81 40C84 41 86 43 87 45C87 48 85 49 84 48C85 46 84 43 81 41Z"/>
<path fill="#9a9ca0" d="M67 38H79C76 40 71 41 67 41Z"/>
<path fill="#1b1b1d" d="M44 32C50 30 58 30 64 31L70 31L71 39L66 39C60 39 55 38 50 37C47 36 45 34 44 32Z"/>
<path fill="#1b1b1d" d="M66 39C70 40 73 41 75 43C74 46 72 50 69 53C68 50 66 46 65 43Z"/>
<g stroke="#1b1b1d" stroke-width="1.2" stroke-linecap="round"><path d="M70 47L71 54M72 45L74 51M68 49L67 55"/></g>
<circle cx="60" cy="34" r="4" fill="#d8322a"/><circle cx="60" cy="34" r="2.7" fill="#f7efc4"/><circle cx="60.2" cy="34" r="1.3" fill="#121212"/><circle cx="59.6" cy="33.4" r=".45" fill="#fff"/>`;

AVATARS["dg-sneeuwuil"] = `<defs><linearGradient id="{id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e3eaee"/></linearGradient></defs>
<path fill="#e6eef2" d="M0 84C26 80 74 80 100 84V100H0Z"/><path d="M8 90H26M70 92H90" stroke="#c7d6de" stroke-width="2" stroke-linecap="round"/>
<path fill="url(#{id}b)" d="M14 100C13 78 20 62 31 56H69C80 62 87 78 86 100Z"/>
<path fill="#dfe6ea" d="M18 96C18 80 24 66 32 60C30 72 30 86 34 98Z"/><path fill="#dfe6ea" d="M82 96C82 80 76 66 68 60C70 72 70 86 66 98Z"/>
<g stroke="#3a3f43" stroke-width="1.8" stroke-linecap="round"><path d="M26 70l3.2 .9l3.2 -.9"/><path d="M36 76l3.2 .9l3.2 -.9"/><path d="M48 72l3.2 .9l3.2 -.9"/><path d="M60 76l3.2 .9l3.2 -.9"/><path d="M70 70l3.2 .9l3.2 -.9"/><path d="M30 84l3.2 .9l3.2 -.9"/><path d="M42 88l3.2 .9l3.2 -.9"/><path d="M54 86l3.2 .9l3.2 -.9"/><path d="M66 84l3.2 .9l3.2 -.9"/><path d="M22 92l3.2 .9l3.2 -.9"/><path d="M74 92l3.2 .9l3.2 -.9"/><path d="M31 64l3.2 .9l3.2 -.9"/><path d="M66 64l3.2 .9l3.2 -.9"/><path d="M45 80l3.2 .9l3.2 -.9"/><path d="M58 80l3.2 .9l3.2 -.9"/></g>
<path fill="#ffffff" d="M25 44C25 30 36 23 50 23C64 23 75 30 75 44C75 57 64 64 50 64C36 64 25 57 25 44Z"/>
<path d="M31 52C35 58 42 61 50 61C58 61 65 58 69 52" fill="none" stroke="#e4eaee" stroke-width="1.1"/>
<g fill="#33383c"><path d="M38 28l2.4-1 .8 1.3-2.4 1z"/><path d="M48 26l2.4-1 .8 1.3-2.4 1z"/><path d="M58 28l2.4-1 .8 1.3-2.4 1z"/><path d="M43 32l2-1 .7 1.1-2 1z"/><path d="M54 32l2-1 .7 1.1-2 1z"/></g>
<ellipse cx="39.5" cy="43" rx="6" ry="4.4" fill="#f2bd25"/><ellipse cx="60.5" cy="43" rx="6" ry="4.4" fill="#f2bd25"/>
<circle cx="40" cy="43.4" r="2.9" fill="#111"/><circle cx="60" cy="43.4" r="2.9" fill="#111"/><circle cx="40.9" cy="42.6" r=".8" fill="#fff"/><circle cx="60.9" cy="42.6" r=".8" fill="#fff"/>
<path fill="#ffffff" d="M32 38L47 41.5L47 36L32 35Z"/><path fill="#ffffff" d="M68 38L53 41.5L53 36L68 35Z"/>
<path d="M33.5 38.6L46.5 41.6M66.5 38.6L53.5 41.6" stroke="#9aa6ad" stroke-width="1.1" stroke-linecap="round"/>
<path fill="#ffffff" d="M33 47.5C36 49 43 49 46 46.5L46 49C42 51 36 50.5 33 47.5ZM67 47.5C64 49 57 49 54 46.5L54 49C58 51 64 50.5 67 47.5Z"/>
<path fill="#2a2a2a" d="M47.6 45C48.6 44 51.4 44 52.4 45L50.8 51C50.4 52 49.6 52 49.2 51Z"/>
<path d="M46 45.5C45 48 45.5 51 47 53M54 45.5C55 48 54.5 51 53 53" stroke="#e3eaee" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;

AVATARS["dg-scharrelaar"] = `<defs><linearGradient id="{id}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7ad8e6"/><stop offset="1" stop-color="#2a97b8"/></linearGradient><linearGradient id="{id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb0ea"/><stop offset="1" stop-color="#2c5fc4"/></linearGradient></defs>
<path d="M-2 82C24 78 52 80 104 70" stroke="#6b4a2f" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M74 75C80 68 88 66 94 68" stroke="#6b4a2f" stroke-width="2.6" stroke-linecap="round" fill="none"/>
<path fill="#5c8a3a" d="M88 66C92 60 99 60 101 64C97 68 92 68 88 66Z"/>
<g transform="translate(2 -5) scale(1.08)"><path fill="#1f3f86" d="M55 70L63 98L71 97L61 68Z"/><path d="M60 72L66 96" stroke="#2f6fb8" stroke-width="1.3"/>
<path fill="url(#{id}t)" d="M29 35C29 27 35 22 42 23C48 24 51 30 53 36C61 44 65 56 63 67L59 76C53 78 47 74 43 66C37 56 32 46 29 35Z"/>
<path fill="#a8653a" d="M45 30C53 33 60 42 62 53C57 50 52 45 48 40C46 37 45 34 45 30Z"/>
<path fill="#1d2a5e" d="M48 44C57 47 63 57 64 68L66 88C60 82 54 74 50 64C47 57 46 50 48 44Z"/>
<path fill="url(#{id}w)" d="M48 44C56 46 61 53 62 61C56 60 51 55 48 50Z"/>
<path d="M51 66L60 84M54 64L63 80" stroke="#33478f" stroke-width="1" fill="none"/>
<path fill="#151a22" d="M31.5 28.6L20 32.4C19.4 33.4 20 34.3 21 34.3L31.5 35.6Z"/><path d="M20 32.6C19 33.6 19.4 35 20.6 35" stroke="#151a22" stroke-width="1.2" fill="none"/>
<path d="M31 32H35M39 31.5C42 31 44 32 46 33.5" stroke="#1f2a38" stroke-width="1.6" stroke-linecap="round"/>
<circle cx="37" cy="31.5" r="2.3" fill="#141414"/><circle cx="37.6" cy="30.9" r=".7" fill="#fff"/>
<path d="M50 76L49 81M55 77L56 82" stroke="#3a3a3a" stroke-width="1.8" stroke-linecap="round"/>
</g>`;

AVATARS["dg-lederschildpad"] = `<defs><radialGradient id="{id}w" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#5cb3d3"/><stop offset="1" stop-color="#2a7398"/></radialGradient></defs>
<path fill="url(#{id}w)" d="M0 0H100V100H0Z"/><g fill="#9fd3ea" opacity=".35"><path d="M8 20C20 16 30 22 40 18" stroke="#9fd3ea" stroke-width="1.4" fill="none"/><path d="M60 88C72 84 82 90 94 86" stroke="#9fd3ea" stroke-width="1.4" fill="none"/></g>
<path fill="#2b3338" d="M30 40C18 34 6 36 2 44C12 46 22 48 32 50Z"/><path fill="#2b3338" d="M70 40C82 34 94 36 98 44C88 46 78 48 68 50Z"/>
<path fill="#2b3338" d="M40 78C36 84 34 90 36 94C40 90 44 86 46 80Z"/><path fill="#2b3338" d="M60 78C64 84 66 90 64 94C60 90 56 86 54 80Z"/>
<path stroke="#c9e3ee" stroke-width="1.6" stroke-opacity=".75" fill="#353f45" d="M50 22C40 22 32 30 32 46C32 64 40 80 50 92C60 80 68 64 68 46C68 30 60 22 50 22Z"/>
<path d="M50 24V90M42 28C40 44 42 64 48 84M58 28C60 44 58 64 52 84M36 36C34 50 38 64 44 76M64 36C66 50 62 64 56 76" fill="none" stroke="#1c2327" stroke-width="1.6"/>
<g fill="#cfd8dc"><circle cx="45" cy="38" r=".9"/><circle cx="55" cy="44" r=".9"/><circle cx="39" cy="52" r=".9"/><circle cx="61" cy="58" r=".9"/><circle cx="47" cy="64" r=".9"/><circle cx="53" cy="30" r=".8"/><circle cx="57" cy="70" r=".8"/></g>
<path stroke="#c9e3ee" stroke-width="1.2" stroke-opacity=".75" fill="#3d474d" d="M44 22C44 14 47 10 50 10C53 10 56 14 56 22Z"/><circle cx="46.5" cy="15" r="1.2" fill="#0d0d0d"/><circle cx="53.5" cy="15" r="1.2" fill="#0d0d0d"/>
<g fill="#cfd8dc"><circle cx="49" cy="12.5" r=".6"/><circle cx="51.5" cy="18" r=".6"/></g>`;

AVATARS["dg-zwaardvis"] = `<defs><linearGradient id="{id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b8fbf"/><stop offset="1" stop-color="#123f63"/></linearGradient><linearGradient id="{id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f74"/><stop offset=".55" stop-color="#5d6aa0"/><stop offset="1" stop-color="#d8dee8"/></linearGradient></defs>
<path fill="url(#{id}w)" d="M0 0H100V100H0Z"/><g fill="#bde3f5" opacity=".6"><circle cx="82" cy="24" r="2"/><circle cx="88" cy="16" r="1.3"/></g>
<g transform="translate(49 51) scale(.7) translate(-53 -50)"><path fill="url(#{id}f)" d="M26 52C34 44 50 40 66 42C76 43 84 46 90 50C84 56 74 60 62 62C46 64 34 60 26 52Z"/>
<path fill="#c6ccd8" d="M2 49L28 50L28 53L2 52Z"/>
<path fill="#2f3566" d="M46 43C48 32 54 22 60 18C60 28 58 36 60 42Z"/>
<path fill="#2f3566" d="M88 50C92 40 98 34 104 30L104 70C98 66 92 60 88 50Z"/>
<path fill="#4a5590" d="M52 60C50 66 46 70 42 72C44 66 46 62 48 60Z"/>
<circle cx="33" cy="50" r="2.4" fill="#10142b"/><circle cx="33.7" cy="49.3" r=".7" fill="#fff"/>
<path d="M38 56C46 58 58 58 70 56" stroke="#eef2f6" stroke-width="1" fill="none" opacity=".8"/></g>`;

AVATARS["dg-oleanderpijlstaart"] = `<defs><linearGradient id="{id}v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fb45a"/><stop offset="1" stop-color="#3f7a3a"/></linearGradient></defs>
<g transform="translate(50 51) scale(.78) translate(-50 -44)"><path fill="#ec9ab8" d="M52 40C62 34 76 40 80 52C70 56 60 54 52 48Z" opacity=".25"/>
<path fill="url(#{id}v)" d="M50 34C40 26 22 20 6 24C8 34 14 46 24 52C32 56 42 54 50 48Z"/>
<path fill="url(#{id}v)" d="M50 34C60 26 78 20 94 24C92 34 86 46 76 52C68 56 58 54 50 48Z"/>
<path fill="#557f3c" d="M48 48C40 54 30 62 26 72C34 74 44 68 50 58Z"/><path fill="#557f3c" d="M52 48C60 54 70 62 74 72C66 74 56 68 50 58Z"/>
<path fill="#d98fb2" d="M30 60C34 62 40 60 44 56M70 60C66 62 60 60 56 56" stroke="#d98fb2" stroke-width="2"/>
<path d="M10 28C20 30 32 36 42 44M90 28C80 30 68 36 58 44" stroke="#eef3d8" stroke-width="2.2" fill="none" opacity=".85"/>
<path d="M16 38C24 38 34 42 44 48M84 38C76 38 66 42 56 48" stroke="#2e5a2c" stroke-width="1.6" fill="none"/>
<path fill="#c88ad1" d="M14 26C18 24 22 26 22 30C18 31 15 29 14 26ZM86 26C82 24 78 26 78 30C82 31 85 29 86 26Z"/>
<g fill="#f2f6e2"><circle cx="30" cy="30" r="1.6"/><circle cx="70" cy="30" r="1.6"/></g>
<path fill="#4d7f3c" d="M46 30C46 26 54 26 54 30L53 66C52 72 48 72 47 66Z"/>
<path d="M47 40H53M47 46H53M47.5 52H52.5M48 58H52" stroke="#e9f0cf" stroke-width="1.2"/>
<path d="M48 28C44 20 40 16 36 14M52 28C56 20 60 16 64 14" stroke="#2e3a26" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>`;

AVATARS["dg-grote-trap"] = `<defs><linearGradient id="{id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c6d8"/><stop offset="1" stop-color="#e9e1c4"/></linearGradient><linearGradient id="{id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd2d3"/><stop offset="1" stop-color="#aab0b3"/></linearGradient><linearGradient id="{id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d49455"/><stop offset="1" stop-color="#a96a34"/></linearGradient></defs>
<path fill="url(#{id}s)" d="M0 0H100V100H0Z"/>
<path fill="#cbbb74" d="M0 78C30 74 70 74 100 78V100H0Z"/>
<path fill="url(#{id}r)" d="M33 58C20 62 10 76 6 100H40Z"/><path fill="url(#{id}r)" d="M67 58C80 62 90 76 94 100H60Z"/>
<g stroke="#2a1d12" stroke-width="1.5" stroke-linecap="round"><path d="M27 66L24 69M20 74L17 77M31 72L28 75M24 82L21 85M15 86L12 89M30 84L27 87M19 94L16 97M28 95L25 98M73 66L76 69M80 74L83 77M69 72L72 75M76 82L79 85M85 86L88 89M70 84L73 87M81 94L84 97M72 95L75 98"/></g>
<path fill="#f4f1ea" d="M9 92C14 88 20 87 26 90L24 100H6ZM91 92C86 88 80 87 74 90L76 100H94Z"/>
<path fill="url(#{id}n)" d="M39 28C36 40 32 52 30 62C38 67 62 67 70 62C68 52 64 40 61 28Z"/>
<path fill="#c3c8cb" d="M40 34C44 38 56 38 60 34C61 42 58 48 50 50C42 48 39 42 40 34Z"/>
<path fill="#f5f2ea" d="M31 70C36 66 64 66 69 70C71 80 70 92 66 100H34C30 92 29 80 31 70Z"/>
<path fill="#c0652b" d="M32 60C40 64 60 64 68 60L70 70C62 74 38 74 30 70Z"/>
<path d="M33 61C41 65 59 65 67 61" stroke="#d98a4c" stroke-width="1.2" fill="none"/>
<ellipse cx="50" cy="25" rx="12" ry="11" fill="url(#{id}n)"/>
<path d="M43 16C47 14 53 14 57 16" stroke="#9aa1a4" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<circle cx="42.8" cy="24" r="2" fill="#2a1a10"/><circle cx="57.2" cy="24" r="2" fill="#2a1a10"/><circle cx="42.3" cy="23.4" r=".6" fill="#fff"/><circle cx="56.7" cy="23.4" r=".6" fill="#fff"/>
<path fill="#8a8170" d="M46.8 27C48.5 26.2 51.5 26.2 53.2 27L50.7 33C50.3 33.8 49.7 33.8 49.3 33Z"/>
<g fill="#ffffff"><path d="M47 34C42 38 36 41 27 42C34 44 41 41 47.5 36Z"/><path d="M47.5 35C43 41 38 46 31 49C38 49.5 44 44 48.5 37Z"/><path d="M48.5 35.5C46 41 43 47 39 52C44 50 47 44 49.5 37.5Z"/>
<path d="M53 34C58 38 64 41 73 42C66 44 59 41 52.5 36Z"/><path d="M52.5 35C57 41 62 46 69 49C62 49.5 56 44 51.5 37Z"/><path d="M51.5 35.5C54 41 57 47 61 52C56 50 53 44 50.5 37.5Z"/></g>
<g stroke="#ffffff" stroke-width=".7" stroke-linecap="round"><path d="M27 42L24 41.6M31 49L28 50M39 52L37 54.5M73 42L76 41.6M69 49L72 50M61 52L63 54.5"/></g>`;

/* update 11: kerstavondcadeau uit de adventkalender (24 december). Niet te koop; een beschermde soort die in de winter
   echt wit wordt, met het zwarte staartpuntje dat een hermelijn altijd houdt. */
AVATARS["winter-hermelijn"] = `<defs><linearGradient id="{id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f3a56"/><stop offset="1" stop-color="#4d7596"/></linearGradient><linearGradient id="{id}p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e4ebf1"/><stop offset=".45" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe7ee"/></linearGradient></defs>
<path fill="url(#{id}l)" d="M0 0H100V100H0Z"/>
<g fill="#ffffff"><circle cx="16" cy="22" r="1.6"/><circle cx="26" cy="12" r="1.1"/><circle cx="82" cy="18" r="1.7"/><circle cx="88" cy="34" r="1.1"/><circle cx="12" cy="44" r="1.2"/><circle cx="74" cy="8" r="1"/><circle cx="20" cy="62" r="1.3" opacity=".8"/><circle cx="90" cy="54" r="1.2" opacity=".8"/></g>

<path fill="url(#{id}p)" d="M58 86C67 84 73 77 75 68C76.5 61 76 54 74 48L79 47C82 54 82.5 62 80.5 70C78 80 70 88 60 90Z"/><path fill="#1d1d22" d="M73.6 49C72 43 73 37 77 34.5C80.5 33.5 83 37 82.6 42C82.3 45.5 81 48 79.4 49.5C77.5 48.6 75.5 48.4 73.6 49Z"/>
<path fill="url(#{id}p)" d="M40 92C38 80 38 66 41 56C42.5 50 46 46 50 46C54 46 57.5 50 59 56C62 66 62 80 60 92Z"/>

<path d="M43 60C43 57 47 56 48 59C48 61 44 62 43 60ZM57 60C57 57 53 56 52 59C52 61 56 62 57 60Z" fill="#ffffff" stroke="#cfd9e3" stroke-width=".9"/>
<ellipse cx="36" cy="24" rx="4.6" ry="4" fill="#eef2f6"/><ellipse cx="64" cy="24" rx="4.6" ry="4" fill="#eef2f6"/><ellipse cx="36.3" cy="24.5" rx="2.4" ry="2" fill="#e3c4c6"/><ellipse cx="63.7" cy="24.5" rx="2.4" ry="2" fill="#e3c4c6"/>
<path fill="#ffffff" d="M32 31C32 24 40 20 50 20C60 20 68 24 68 31C68 36 63 41 57 44.5C54 46.5 52 47.5 50 47.5C48 47.5 46 46.5 43 44.5C37 41 32 36 32 31Z"/>
<path d="M38 39C42 43 46 45.5 50 46C54 45.5 58 43 62 39" fill="none" stroke="#dbe3ea" stroke-width="1.1"/>
<ellipse cx="42.5" cy="31.5" rx="2.4" ry="2.2" fill="#121418"/><ellipse cx="57.5" cy="31.5" rx="2.4" ry="2.2" fill="#121418"/><circle cx="43.2" cy="30.8" r=".7" fill="#fff"/><circle cx="58.2" cy="30.8" r=".7" fill="#fff"/>
<path fill="#3a2c2e" d="M47.8 40.4C48.8 39.7 51.2 39.7 52.2 40.4C51.8 41.8 50.8 42.5 50 42.5C49.2 42.5 48.2 41.8 47.8 40.4Z"/>
<path d="M50 42.5V44M50 44C48.8 45 47.6 44.8 47 44.2M50 44C51.2 45 52.4 44.8 53 44.2" fill="none" stroke="#7d6a6c" stroke-width=".9" stroke-linecap="round"/>
<path d="M46 42L32 40M46 43.4L33 45.6M54 42L68 40M54 43.4L67 45.6" stroke="#aebccb" stroke-width=".7"/>
<path fill="#f4f8fb" d="M-2 86C14 80 30 84 42 88C56 84 72 80 102 86V102H-2Z"/>
<path d="M8 92C16 90 24 91 30 93M66 94C74 92 84 92 92 94" stroke="#c9d7e3" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;

/* prestige-avatars (update 39): in de gewone stijl (currentColor op de achtergrondkleur), met gouden details en glans */
const AV_GOUD = `<linearGradient id="{id}au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c2"/><stop offset=".3" stop-color="#ecc55c"/><stop offset=".62" stop-color="#a77722"/><stop offset="1" stop-color="#f4d478"/></linearGradient>`;
AVATARS["wolf"] = `<defs>${AV_GOUD}</defs>
<path fill="currentColor" fill-opacity=".45" d="M50 22C66 22 79 30 83 44L92 50L86 56L95 64L84 66L89 76L76 74L62 90C57 95 43 95 38 90L24 74L11 76L16 66L5 64L14 56L8 50L17 44C21 30 34 22 50 22Z"/>
<path fill="#1f3428" d="M17 48C14 30 17 14 22 2C31 9 39 18 45 27Z"/><path fill="#1f3428" d="M83 48C86 30 83 14 78 2C69 9 61 18 55 27Z"/>
<path d="M17 46C14 30 17 14 22 2C31 9 39 18 45 27M83 46C86 30 83 14 78 2C69 9 61 18 55 27" fill="none" stroke="url(#{id}au)" stroke-width="1.7" stroke-linejoin="round"/>
<path fill="currentColor" fill-opacity=".8" d="M22 38C21 28 22 19 24.5 11C30 16 35 21 39 28ZM78 38C79 28 78 19 75.5 11C70 16 65 21 61 28Z"/>
<path fill="currentColor" fill-opacity=".62" d="M50 24C61 24 71 30 76 40C70 38 62 40 56 44L50 52L44 44C38 40 30 38 24 40C29 30 39 24 50 24Z"/>
<path fill="currentColor" d="M50 50C47 56 42 59 33 60C25 61 19 63 15 66L24 68L19 74L31 72L41 87C45 92 55 92 59 87L69 72L81 74L76 68L85 66C81 63 75 61 67 60C58 59 53 56 50 50Z"/>
<path fill="currentColor" d="M24 40C28 37 35 37 39 40L36 43C33 41 28 41 24 42ZM76 40C72 37 65 37 61 40L64 43C67 41 72 41 76 42Z"/>
<path fill="#1f3428" fill-opacity=".55" d="M50 26C47 32 45 40 50 48C55 40 53 32 50 26Z"/>
<path fill="url(#{id}au)" d="M45 51.5C41 47.5 35 45.8 28 45.8C31.5 50.2 37.5 52.8 45 51.5ZM55 51.5C59 47.5 65 45.8 72 45.8C68.5 50.2 62.5 52.8 55 51.5Z"/>
<circle cx="37.6" cy="49" r="1.95" fill="#1f3428"/><circle cx="62.4" cy="49" r="1.95" fill="#1f3428"/><circle cx="38.3" cy="48.3" r=".55" fill="#fff"/><circle cx="63.1" cy="48.3" r=".55" fill="#fff"/>
<path fill="#1f3428" d="M47.5 46.8L25 42L26.6 39.2L48.8 43.6ZM52.5 46.8L75 42L73.4 39.2L51.2 43.6Z"/>
<path d="M45.5 54L43 58M54.5 54L57 58" fill="none" stroke="#1f3428" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".5"/>
<path fill="#1f3428" d="M42.5 78C42.5 74.5 46 73.5 50 73.5C54 73.5 57.5 74.5 57.5 78C57.5 81.5 54 83.5 50 83.5C46 83.5 42.5 81.5 42.5 78Z"/>
<path d="M45.5 75.5C47 74.8 49 74.6 50.5 74.7" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-opacity=".7"/>
<path d="M50 83.5V86M43 88Q50 85.5 57 88" fill="none" stroke="#1f3428" stroke-width="1.5" stroke-linecap="round"/>`;
AVATARS["zeearend"] = `<defs>${AV_GOUD}<linearGradient id="{id}sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8e08e"/><stop offset=".5" stop-color="#dcaa3c"/><stop offset="1" stop-color="#946818"/></linearGradient></defs>
<path fill="currentColor" fill-opacity=".38" d="M-2 104C0 86 10 76 24 72L50 78L76 72C90 76 100 86 102 104Z"/>
<path d="M14 88L20 96M26 82L31 92M74 82L69 92M86 88L80 96M38 86L41 96M62 86L59 96" fill="none" stroke="#1f3428" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/>
<path fill="currentColor" fill-opacity=".85" d="M50 16L56 12L60 17L67 14L69 20L76 19L76 26C80 30 82 35 83 40C84 50 88 56 92 62L84 62L88 70L78 69L80 78L71 74L68 84L60 77L55 87L50 79L45 87L40 77L32 84L29 74L20 78L22 69L12 70L16 62L8 62C12 56 16 50 17 40C18 35 20 30 24 26L24 19L31 20L33 14L40 17L44 12Z"/>
<path d="M36 22L33 28M64 22L67 28M28 30L24 35M72 30L76 35M42 18L41 23M58 18L59 23" fill="none" stroke="#1f3428" stroke-opacity=".22" stroke-width="1.3" stroke-linecap="round"/>
<path fill="#1f3428" fill-opacity=".28" d="M22 46C26 52 32 54 38 52L40 46C34 44 27 44 22 46ZM78 46C74 52 68 54 62 52L60 46C66 44 73 44 78 46Z"/>
<circle cx="31" cy="46" r="5" fill="url(#{id}au)"/><circle cx="69" cy="46" r="5" fill="url(#{id}au)"/>
<circle cx="31.4" cy="46.6" r="2.4" fill="#1f3428"/><circle cx="68.6" cy="46.6" r="2.4" fill="#1f3428"/>
<circle cx="32.4" cy="45.8" r=".8" fill="#fff"/><circle cx="69.6" cy="45.8" r=".8" fill="#fff"/>
<path fill="#1f3428" d="M47 47.5L19 37L18 41.5L30 44L38 46ZM53 47.5L81 37L82 41.5L70 44L62 46Z"/>
<path fill="currentColor" fill-opacity=".95" d="M47 44.5L20 34L19 37L47 47.5ZM53 44.5L80 34L81 37L53 47.5Z"/>
<path fill="url(#{id}sn)" d="M43 47C43 43.5 57 43.5 57 47L58 58C58 67 55.5 75 50 86C44.5 75 42 67 42 58Z"/>
<path fill="#c9962e" d="M43 47C43 43.5 57 43.5 57 47L57.3 51.5C54 50.2 46 50.2 42.7 51.5Z"/>
<ellipse cx="46.6" cy="48.6" rx="1.3" ry=".9" fill="#1f3428"/><ellipse cx="53.4" cy="48.6" rx="1.3" ry=".9" fill="#1f3428"/>
<path d="M50 53V80" stroke="#fff6d2" stroke-width="1.4" stroke-linecap="round" stroke-opacity=".7"/>
<path d="M42.5 58C43.5 65 45.5 71 48 76M57.5 58C56.5 65 54.5 71 52 76" fill="none" stroke="#7a5414" stroke-width="1.1" stroke-linecap="round"/>
<path fill="#5c3f0c" d="M46.8 80L50 86L53.2 80C51.8 81.6 48.2 81.6 46.8 80Z"/>`;
AVATARS["edelhert"] = `<defs>${AV_GOUD}</defs>
<g transform="translate(2.5 4.5) scale(.95)"><g fill="none" stroke="url(#{id}au)" stroke-linecap="round" stroke-linejoin="round">
<path stroke-width="4.2" d="M41 36C35 31 29 26 27 19C26 15 27 11 30 8M59 36C65 31 71 26 73 19C74 15 73 11 70 8"/>
<path stroke-width="3" d="M38 33C37 28 38 24 41 21M62 33C63 28 62 24 59 21M33 29C27 29 21 28 15 24M67 29C73 29 79 28 85 24M28 21C23 19 18 16 14 12M72 21C77 19 82 16 86 12M30 9L25 8M70 9L75 8M30 9L33 4M70 9L67 4M30 9L37 5M70 9L63 5"/></g>
<g fill="none" stroke="#fff6d2" stroke-width="1" stroke-linecap="round" stroke-opacity=".75"><path d="M39 33C34 29 30 25 28.5 19M61 33C66 29 70 25 71.5 19M33 28C28 28 23 27 18 24M72 20C76 18 80 16 83 13"/></g></g>
<path fill="currentColor" fill-opacity=".42" d="M8 104C10 88 18 78 28 74L22 70L32 70L30 64L50 74L70 64L68 70L78 70L72 74C82 78 90 88 92 104Z"/>
<path d="M20 88L24 98M30 80L33 92M70 80L67 92M80 88L76 98M40 84L42 96M60 84L58 96M50 86V98" fill="none" stroke="#1f3428" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/>
<path fill="currentColor" fill-opacity=".55" d="M33 44C25 46 15 44 8 37C17 32 27 34 35 40ZM67 44C75 46 85 44 92 37C83 32 73 34 65 40Z"/>
<path fill="currentColor" fill-opacity=".85" d="M31 42C25 42 18 40 13 37C20 36 27 37 32 40ZM69 42C75 42 82 40 87 37C80 36 73 37 68 40Z"/>
<path fill="currentColor" fill-opacity=".62" d="M50 33C62 33 69 39 69 48C69 55 66 61 63 69L59 84C57 91 43 91 41 84L37 69C34 61 31 55 31 48C31 39 38 33 50 33Z"/>
<path fill="#1f3428" fill-opacity=".38" d="M50 34C46 38 45 46 46 56L50 62L54 56C55 46 54 38 50 34Z"/>
<path fill="currentColor" d="M35 45C38 43 44 44 46 48C42 50 37 49 35 45ZM65 45C62 43 56 44 54 48C58 50 63 49 65 45Z" fill-opacity=".9"/>
<path fill="#f6efdc" fill-opacity=".92" d="M35.6 46.2C38.2 43.8 43.4 44.4 45.4 48.6C41.8 50.4 37.8 49.6 35.6 46.2Z"/><path fill="#f6efdc" fill-opacity=".92" d="M64.4 46.2C61.8 43.8 56.6 44.4 54.6 48.6C58.2 50.4 62.2 49.6 64.4 46.2Z"/><path fill="#1f3428" d="M37 46.5C39 45 43 45.6 44.4 48.4C41.4 49.4 38.6 48.6 37 46.5ZM63 46.5C61 45 57 45.6 55.6 48.4C58.6 49.4 61.4 48.6 63 46.5Z"/>
<circle cx="41.6" cy="46.9" r=".7" fill="#fff"/><circle cx="58.4" cy="46.9" r=".7" fill="#fff"/>
<path d="M35.5 43.5L45 45.5M64.5 43.5L55 45.5" stroke="#1f3428" stroke-width="1.3" stroke-linecap="round"/>
<path fill="currentColor" fill-opacity=".95" d="M42 72C42 68 46 66 50 66C54 66 58 68 58 72L57 82C56 87 44 87 43 82Z"/>
<path fill="#1f3428" d="M43.5 77C43.5 73.5 46.5 72.5 50 72.5C53.5 72.5 56.5 73.5 56.5 77C56.5 80 53.5 81.5 50 81.5C46.5 81.5 43.5 80 43.5 77Z"/>
<path d="M46 74.6C48 73.8 52 73.8 54 74.6" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-opacity=".8"/>
<path d="M50 81.5V84.5M46 86Q50 87.5 54 86" fill="none" stroke="#1f3428" stroke-width="1.2" stroke-linecap="round"/>`;
const PRESTIGE_AVATARS = new Set(["wolf", "zeearend", "edelhert"]);
/* update 124 (Tom, 28 november 2026): de nachtegaal, variant B (rustig, snavel dicht). Niet te koop: je krijgt hem één
   keer als je pushmeldingen aanzet en 7 dagen aan laat staan (js/nachtegaal.js, Vestigia-database 068). Tekening uit
   techniek/nachtegaal-124.js in het Project; kop en lijf zijn één vorm, zodat er geen naad in de hals ontstaat. */
AVATARS["nachtegaal"] = `<path fill="#1f3428" d="M0 84C30 80 66 82 100 78L100 83C66 86 30 84 0 89Z"/>
<path d="M80 80.4L87 73.6M87 73.6C89 71.6 92 71.6 93.2 73.2" fill="none" stroke="#1f3428" stroke-width="2.4" stroke-linecap="round"/>
<g transform="translate(-3 0)"><path fill="currentColor" fill-opacity=".9" d="M36 62C29 67 22 74 17 82C15.4 85 18.6 87.8 21.6 86.2C29 82 37 76 45 69Z"/>
<path d="M33 67L21 82.6M37 69L25.6 83.4" fill="none" stroke="#1f3428" stroke-opacity=".2" stroke-width="1" stroke-linecap="round"/>
<path fill="currentColor" fill-opacity=".55" d="M30 63C30 51 38 43 48 39C50 29 56 21 65 21C73 21 79 27 79 34C79 40 76 44 72 47C75 55 72 65 64 71C56 77 44 78 37 73C33 70 30 67 30 63Z"/>
<path fill="#1f3428" fill-opacity=".28" d="M32 63C36 53 46 47 57 48C60 48 61 51 59 54C55 61 47 67 38 69C34 69.6 32 66.6 32 63Z"/>
<path d="M39 63.6C45 60.6 51 56.6 55 51.6M36 60.6C42 56.6 48 53.6 52 49.6" fill="none" stroke="#1f3428" stroke-opacity=".3" stroke-width="1" stroke-linecap="round"/>
<path fill="currentColor" d="M78 36C79 43 75 47 71 49C74 57 71 65 64 70C58 74 51 76 45 75C56 70 64 61 66 51C67 47 70 45 73 43C76 41 77 39 78 36Z"/>
<path d="M50 75L48.8 82M56.6 73L57.2 81.2M46.6 82.2H51.4M55 81.4H59.6" fill="none" stroke="#1f3428" stroke-width="2" stroke-linecap="round"/>
<circle cx="67.6" cy="31.6" r="4.3" fill="currentColor"/><circle cx="67.8" cy="31.6" r="3" fill="#1f3428"/><circle cx="68.9" cy="30.5" r=".95" fill="currentColor"/>
<path fill="#1f3428" d="M78.4 32.6L89.6 35L78.6 37.4Z"/></g>`;
/* update 231: beloning voor wie een Soortkennischeck afrondt (niet te koop, geen niveau 2). Getekend in techniek/avatar-231-schets.py in het Project. */
AVATARS["lw-rups"] = `<circle cx="50" cy="50" r="38" fill="currentColor" fill-opacity=".13"/><path d="M-4 80C30 88 62 88 104 74" fill="none" stroke="#3c6b2c" stroke-width="6" stroke-linecap="round"/><path d="M-4 80C30 88 62 88 104 74" fill="none" stroke="#7fae4c" stroke-width="3" stroke-linecap="round"/><g transform="translate(88 78) rotate(24) scale(0.95)" fill="none" stroke-linecap="round"><path d="M0 0L0 -22M0 -7L-7 -13M0 -7L7 -13M0 -13L-6 -19M0 -13L6 -19" stroke="#3c6b2c" stroke-width="4.4"/><path d="M0 0L0 -22M0 -7L-7 -13M0 -7L7 -13M0 -13L-6 -19M0 -13L6 -19" stroke="#8cbc55" stroke-width="2.4"/></g><path d="M12.0 71.5L11.6 78.1M18.0 71.5L18.0 78.1" stroke="#7da534" stroke-width="4.6" stroke-linecap="round"/><path d="M31.0 77.5L30.6 84.1M37.0 77.5L37.0 84.1" stroke="#7da534" stroke-width="4.6" stroke-linecap="round"/><path d="M39.8 76.8L39.4 83.4M45.8 76.8L45.8 83.4" stroke="#7da534" stroke-width="4.6" stroke-linecap="round"/><path d="M48.3 73.3L47.9 79.9M54.3 73.3L54.3 79.9" stroke="#7da534" stroke-width="4.6" stroke-linecap="round"/><path d="M74.6 52.1l5.1 5.1" stroke="#1c1a17" stroke-width="3" stroke-linecap="round"/><path d="M81.4 36.0l5.6 4.3" stroke="#1c1a17" stroke-width="3" stroke-linecap="round"/><ellipse transform="translate(15.0 66.0) rotate(15)" rx="8.6" ry="10.0" fill="#4e6a26"/><ellipse transform="translate(24.7 68.1) rotate(9)" rx="10.2" ry="12.0" fill="#4e6a26"/><ellipse transform="translate(34.0 68.9) rotate(-0)" rx="11.1" ry="13.1" fill="#4e6a26"/><ellipse transform="translate(42.8 67.8) rotate(-14)" rx="11.5" ry="13.5" fill="#4e6a26"/><ellipse transform="translate(51.3 64.3) rotate(-31)" rx="11.5" ry="13.5" fill="#4e6a26"/><ellipse transform="translate(59.3 57.6) rotate(-47)" rx="11.1" ry="13.1" fill="#4e6a26"/><ellipse transform="translate(66.9 47.4) rotate(-59)" rx="10.6" ry="12.5" fill="#4e6a26"/><ellipse transform="translate(74.0 33.0) rotate(-68)" rx="9.8" ry="11.5" fill="#4e6a26"/><circle cx="76.5" cy="24.0" r="11.5" fill="#4e6a26"/><g transform="translate(15.0 66.0) rotate(15)"><ellipse rx="7.1" ry="8.5" fill="#b9dc5c"/><path d="M-2 -5.3Q0 -8.1 3 -5.9" fill="none" stroke="#e6f5a8" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -6.5Q1.7 0 0 6.5" fill="none" stroke="#1c1a17" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="0" cy="-4.8" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="0.2" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="5.1" rx="1.7" ry="1.9" fill="#ff9a2e"/></g><g transform="translate(24.7 68.1) rotate(9)"><ellipse rx="8.7" ry="10.5" fill="#b9dc5c"/><path d="M-2 -6.5Q0 -10.0 3 -7.3" fill="none" stroke="#e6f5a8" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -8.0Q2.1 0 0 8.0" fill="none" stroke="#1c1a17" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="0" cy="-5.9" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="0.2" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="6.3" rx="1.7" ry="1.9" fill="#ff9a2e"/></g><g transform="translate(34.0 68.9) rotate(-0)"><ellipse rx="9.6" ry="11.6" fill="#b9dc5c"/><path d="M-2 -7.2Q0 -11.0 3 -8.1" fill="none" stroke="#e6f5a8" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -8.8Q2.3 0 0 8.8" fill="none" stroke="#1c1a17" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="0" cy="-6.5" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="0.2" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="7.0" rx="1.7" ry="1.9" fill="#ff9a2e"/></g><g transform="translate(42.8 67.8) rotate(-14)"><ellipse rx="10.0" ry="12" fill="#b9dc5c"/><path d="M-2 -7.4Q0 -11.4 3 -8.4" fill="none" stroke="#e6f5a8" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -9.1Q2.4 0 0 9.1" fill="none" stroke="#1c1a17" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="0" cy="-6.7" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="0.2" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="7.2" rx="1.7" ry="1.9" fill="#ff9a2e"/></g><g transform="translate(51.3 64.3) rotate(-31)"><ellipse rx="10.0" ry="12" fill="#b9dc5c"/><path d="M-2 -7.4Q0 -11.4 3 -8.4" fill="none" stroke="#e6f5a8" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -9.1Q2.4 0 0 9.1" fill="none" stroke="#1c1a17" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="0" cy="-6.7" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="0.2" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="7.2" rx="1.7" ry="1.9" fill="#ff9a2e"/></g><g transform="translate(59.3 57.6) rotate(-47)"><ellipse rx="9.6" ry="11.6" fill="#b9dc5c"/><path d="M-2 -7.2Q0 -11.0 3 -8.1" fill="none" stroke="#e6f5a8" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -8.8Q2.3 0 0 8.8" fill="none" stroke="#1c1a17" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="0" cy="-6.5" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="0.2" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="7.0" rx="1.7" ry="1.9" fill="#ff9a2e"/></g><g transform="translate(66.9 47.4) rotate(-59)"><ellipse rx="9.1" ry="11" fill="#b9dc5c"/><path d="M-2 -6.8Q0 -10.4 3 -7.7" fill="none" stroke="#e6f5a8" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -8.4Q2.2 0 0 8.4" fill="none" stroke="#1c1a17" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="0" cy="-6.2" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="0.2" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="6.6" rx="1.7" ry="1.9" fill="#ff9a2e"/></g><g transform="translate(74.0 33.0) rotate(-68)"><ellipse rx="8.3" ry="10" fill="#b9dc5c"/><path d="M-2 -6.2Q0 -9.5 3 -7.0" fill="none" stroke="#e6f5a8" stroke-width="1.6" stroke-linecap="round"/><path d="M0 -7.6Q2.0 0 0 7.6" fill="none" stroke="#1c1a17" stroke-width="4.6" stroke-linecap="round"/><ellipse cx="0" cy="-5.6" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="0.2" rx="1.7" ry="1.9" fill="#ff9a2e"/><ellipse cx="0" cy="6.0" rx="1.7" ry="1.9" fill="#ff9a2e"/></g><g transform="translate(76.5 24.0)"><circle r="10" fill="#b9dc5c"/><path d="M-7.2 -6.6Q-3 -1.5 -5.6 7.6M2.6 -9.4Q3.4 -7.6 3 -6" stroke="#1c1a17" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="3.6" cy="-.5" r="2.7" fill="#1c1a17"/><circle cx="4.5" cy="-1.5" r=".95" fill="#fff"/><path d="M2.6 3.8Q5 7 8.2 3.6" stroke="#1c1a17" stroke-width="1.5" fill="none" stroke-linecap="round"/></g>`;
