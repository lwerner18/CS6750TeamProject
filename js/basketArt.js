// Crisp custom SVG product art for physical grocery items sitting inside the first-person wire cart basket

export function renderBasketItemArtwork(item) {
  const id = item.catalogId || item.key || '';
  const name = (item.name || '').toLowerCase();

  // Bananas — bright yellow curved banana bunch
  if (id === 'bananas' || name.includes('banana')) {
    return `
      <svg viewBox="0 0 72 56" width="66" height="52" aria-hidden="true">
        <path d="M18 14 C10 26, 16 44, 40 48 C52 50, 62 44, 64 36 C56 41, 44 42, 34 36 C24 30, 22 20, 24 12 Z" fill="#F2D03B" stroke="#B69217" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M24 12 C18 24, 24 40, 46 43 C56 44, 64 38, 65 30 C57 35, 46 35, 37 29 C29 24, 27 16, 29 10 Z" fill="#F9DE52" stroke="#B69217" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M29 10 C25 20, 31 33, 50 35 C58 36, 65 31, 65 24 C57 28, 48 28, 40 23 C33 18, 32 13, 33 8 Z" fill="#FFE86B" stroke="#B69217" stroke-width="1.5" stroke-linejoin="round"/>
        <rect x="20" y="6" width="14" height="6" rx="2.5" transform="rotate(-14 27 9)" fill="#6E582B"/>
      </svg>
    `;
  }

  // Avocados — pair of dark green textured Hass avocados
  if (id === 'avocados' || name.includes('avocado')) {
    return `
      <svg viewBox="0 0 68 54" width="62" height="48" aria-hidden="true">
        <ellipse cx="26" cy="31" rx="15" ry="19" transform="rotate(-18 26 31)" fill="#354F2D" stroke="#1E3019" stroke-width="1.6"/>
        <ellipse cx="23" cy="27" rx="5" ry="9" transform="rotate(-18 23 27)" fill="#4D7040" opacity="0.55"/>
        <ellipse cx="45" cy="33" rx="14" ry="18" transform="rotate(14 45 33)" fill="#2D4525" stroke="#1A2B15" stroke-width="1.6"/>
        <ellipse cx="42" cy="29" rx="4.5" ry="8" transform="rotate(14 42 29)" fill="#4C6F3E" opacity="0.5"/>
        <circle cx="20" cy="13" r="2.6" fill="#6F5738"/>
        <circle cx="50" cy="16" r="2.5" fill="#6F5738"/>
      </svg>
    `;
  }

  // Sourdough bread — warm scored artisan loaf in cream paper wrap
  if (id === 'sourdough' || name.includes('sourdough') || name.includes('bread') || name.includes('loaf') || name.includes('baguette')) {
    return `
      <svg viewBox="0 0 82 54" width="76" height="50" aria-hidden="true">
        <path d="M8 38 C8 18, 22 10, 41 10 C60 10, 74 18, 74 38 C74 44, 68 47, 60 47 L22 47 C14 47, 8 44, 8 38 Z" fill="#BA8246" stroke="#7A4F22" stroke-width="1.6"/>
        <path d="M22 22 C28 17, 36 16, 42 20" fill="none" stroke="#F4DFB8" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M38 19 C45 16, 53 17, 59 22" fill="none" stroke="#F4DFB8" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M24 27 L58 27 L61 47 L21 47 Z" fill="#F5EFE2" stroke="#D1C7B2" stroke-width="1.3"/>
        <rect x="30" y="34" width="22" height="5" rx="2" fill="#1D362A" opacity="0.8"/>
      </svg>
    `;
  }

  // Penne pasta — distinctive blue bronze-die pasta box
  if (id === 'penne' || name.includes('pasta') || name.includes('penne') || name.includes('spaghetti')) {
    const boxColor = item.color || '#28589c';
    return `
      <svg viewBox="0 0 60 66" width="56" height="60" aria-hidden="true">
        <polygon points="10,12 44,12 52,18 52,60 18,60 10,54" fill="${boxColor}" stroke="#19335A" stroke-width="1.5" stroke-linejoin="round"/>
        <polygon points="10,12 18,18 18,60 10,54" fill="rgba(0,0,0,0.2)"/>
        <polygon points="10,12 44,12 52,18 18,18" fill="rgba(255,255,255,0.2)"/>
        <rect x="22" y="23" width="26" height="14" rx="2.5" fill="#F6F7F2"/>
        <rect x="25" y="27" width="20" height="3.2" rx="1.5" fill="${boxColor}"/>
        <rect x="27" y="32" width="16" height="2.4" rx="1" fill="#8C99A8"/>
        <rect x="24" y="42" width="22" height="11" rx="2" fill="#E8C774" stroke="#B69445" stroke-width="1"/>
      </svg>
    `;
  }

  // Oat milk / cartons — tall sleek gable-top carton
  if (id === 'oat-milk' || name.includes('milk') || item.pkgType === 'carton') {
    const col = item.color || '#CFC8BA';
    return `
      <svg viewBox="0 0 54 70" width="50" height="64" aria-hidden="true">
        <polygon points="12,20 38,20 44,24 44,64 18,64 12,60" fill="${col}" stroke="#6E685C" stroke-width="1.5" stroke-linejoin="round"/>
        <polygon points="12,20 18,24 18,64 12,60" fill="rgba(0,0,0,0.12)"/>
        <polygon points="12,20 20,10 38,10 44,24 18,24" fill="#E4DFD4" stroke="#6E685C" stroke-width="1.4" stroke-linejoin="round"/>
        <rect x="19" y="7" width="19" height="4.5" rx="1.5" fill="#B7B0A1" stroke="#6E685C" stroke-width="1.2"/>
        <circle cx="34" cy="17" r="3.4" fill="#1D362A"/>
        <rect x="21" y="31" width="20" height="16" rx="2.5" fill="#1D362A"/>
        <rect x="24" y="36" width="14" height="3" rx="1" fill="#D3EE78"/>
        <rect x="25" y="41" width="12" height="2.5" rx="1" fill="#FFFFFF" opacity="0.8"/>
      </svg>
    `;
  }

  // Greek yogurt / tubs — clean tapered white tub with blue lid
  if (id === 'greek-yogurt' || name.includes('yogurt') || name.includes('skyr') || item.pkgType === 'tub') {
    const col = item.color || '#EEF2F5';
    const acc = item.accent || '#3E6D9C';
    return `
      <svg viewBox="0 0 64 56" width="58" height="52" aria-hidden="true">
        <path d="M12 18 L52 18 L47 49 C46.5 51, 44 52, 40 52 L24 52 C20 52, 17.5 51, 17 49 Z" fill="${col}" stroke="#9BA7B2" stroke-width="1.5" stroke-linejoin="round"/>
        <rect x="9" y="12" width="46" height="8" rx="3.5" fill="${acc}" stroke="#274769" stroke-width="1.4"/>
        <rect x="17" y="27" width="30" height="13" rx="3" fill="${acc}" opacity="0.88"/>
        <rect x="22" y="31" width="20" height="3" rx="1.5" fill="#FFFFFF"/>
        <rect x="25" y="36" width="14" height="2.2" rx="1" fill="#D8E8F8"/>
      </svg>
    `;
  }

  // Bottles (olive oil, juice, sauces)
  if (item.pkgType === 'bottle' || name.includes('oil') || name.includes('juice') || name.includes('sauce')) {
    const col = item.color || '#345937';
    return `
      <svg viewBox="0 0 46 70" width="44" height="64" aria-hidden="true">
        <rect x="18" y="6" width="10" height="7" rx="2" fill="#233326"/>
        <path d="M19 13 L27 13 L28 24 C34 27, 36 31, 36 38 L36 60 C36 63, 33 65, 30 65 L16 65 C13 65, 10 63, 10 60 L10 38 C10 31, 12 27, 18 24 Z" fill="${col}" stroke="#18261A" stroke-width="1.5"/>
        <rect x="13" y="36" width="20" height="18" rx="2.5" fill="#F6F3E8"/>
        <rect x="16" y="42" width="14" height="3" rx="1" fill="${col}"/>
        <rect x="17" y="47" width="12" height="2" rx="1" fill="#8D968E"/>
      </svg>
    `;
  }

  // Bags (chips, granola, frozen berries, almonds)
  if (item.pkgType === 'bag' || name.includes('chip') || name.includes('granola') || name.includes('berr') || name.includes('almond')) {
    const col = item.color || '#C79F66';
    return `
      <svg viewBox="0 0 60 64" width="56" height="58" aria-hidden="true">
        <path d="M12 10 L48 10 L52 54 C52 57, 48 59, 44 59 L16 59 C12 59, 8 57, 8 54 Z" fill="${col}" stroke="rgba(0,0,0,0.28)" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M12 10 L48 10 L46 16 L14 16 Z" fill="rgba(0,0,0,0.14)"/>
        <rect x="15" y="25" width="30" height="18" rx="4" fill="#FBFBF6" opacity="0.92"/>
        <rect x="20" y="31" width="20" height="3.5" rx="1.5" fill="${col}"/>
        <rect x="23" y="37" width="14" height="2.4" rx="1" fill="#7D867F"/>
      </svg>
    `;
  }

  // Cans
  if (item.pkgType === 'can' || name.includes('tomato') || name.includes('can')) {
    const col = item.color || '#C43B31';
    return `
      <svg viewBox="0 0 54 58" width="50" height="54" aria-hidden="true">
        <rect x="11" y="13" width="32" height="38" rx="4" fill="${col}" stroke="#6E221D" stroke-width="1.5"/>
        <ellipse cx="27" cy="13" rx="16" ry="4.5" fill="#D5DADE" stroke="#7E868C" stroke-width="1.4"/>
        <rect x="13" y="24" width="28" height="15" fill="#FAF8F0"/>
        <rect x="17" y="29" width="20" height="3" rx="1" fill="${col}"/>
      </svg>
    `;
  }

  // Generic crisp fruit / produce / box fallback
  const col = item.color || '#5B8F4C';
  return `
    <svg viewBox="0 0 60 56" width="56" height="52" aria-hidden="true">
      <rect x="10" y="12" width="40" height="36" rx="8" fill="${col}" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"/>
      <rect x="16" y="21" width="28" height="16" rx="3" fill="#FFFFFF" opacity="0.88"/>
      <rect x="20" y="26" width="20" height="3.2" rx="1.5" fill="${col}"/>
    </svg>
  `;
}
