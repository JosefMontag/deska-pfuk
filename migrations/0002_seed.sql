INSERT OR IGNORE INTO proposals (
  id, text, font_id, scale, tracking, per_line_fit, uppercase, stone_color, text_color, author_name, note, status
) VALUES
(
  'puvodni',
  'LA PROPRIÉTÉ,' || char(10) || 'C''EST LE VOL!',
  'Petrona-245',
  1.0,
  0.065,
  1,
  1,
  NULL,
  '#edcf87',
  'Pierre-Joseph Proudhon (1840)',
  'Původní nápis na desce. Zařazen pro srovnání.',
  'published'
),
(
  'navrh-1',
  'LA PROPRIÉTÉ,' || char(10) || 'JE LIDSKÝ PRÁVO VOLE!',
  'Petrona-245',
  1.0,
  0.065,
  1,
  1,
  NULL,
  '#edcf87',
  'Anonym',
  'Ukázkový návrh z přípravy webu.',
  'published'
),
(
  'navrh-2',
  'VLASTNICTVÍ' || char(10) || 'ZAVAZUJE.',
  'Brygada-400',
  1.0,
  0.065,
  1,
  1,
  NULL,
  '#edcf87',
  'Anonym',
  'Ukázkový návrh podle čl. 11 odst. 3 Listiny základních práv a svobod.',
  'published'
);
