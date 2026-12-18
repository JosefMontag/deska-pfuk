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
  'z3yvu4',
  'LA PROPRIÉTÉ,' || char(10) || 'JEST LIDSKÝ PRÁVO,' || char(10) || 'VOLE!',
  'Petrona-245',
  1.01,
  0.14,
  1,
  1,
  '#4a2228',
  '#edcf87',
  'Pepa',
  '',
  'published'
),
(
  'g7femu',
  'Právo brát se o' || char(10) || 'vlastní štěstí',
  'Petrona-245',
  1.0,
  0.065,
  1,
  1,
  '#233b30',
  '#f0f0ec',
  'Pepa',
  '',
  'published'
);
