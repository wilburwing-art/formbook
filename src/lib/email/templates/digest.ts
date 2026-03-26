export function digestEmail(opts: {
  entries: { name: string; artistName: string; url: string }[];
  period: 'daily' | 'weekly';
}) {
  const entriesHtml = opts.entries
    .map(e => `
      <li style="margin-bottom: 8px;">
        <a href="${e.url}" style="color: #1c1917; text-decoration: none; font-size: 13px;">
          ${e.name}
        </a>
        <span style="color: #a8a29e; font-size: 11px;"> by ${e.artistName}</span>
      </li>
    `)
    .join('');

  return {
    subject: `Formbook ${opts.period} digest — ${opts.entries.length} new form${opts.entries.length === 1 ? '' : 's'}`,
    html: `
      <div style="font-family: 'IBM Plex Mono', monospace; color: #1c1917; max-width: 480px;">
        <h2 style="font-family: Georgia, serif; font-size: 18px; font-weight: 400;">
          ${opts.period === 'daily' ? 'Today' : 'This week'} on Formbook
        </h2>
        <ul style="padding-left: 16px; list-style: none;">
          ${entriesHtml}
        </ul>
        <p style="margin-top: 24px; font-size: 10px; color: #a8a29e;">
          You received this ${opts.period} digest because of your notification settings on Formbook.
        </p>
      </div>
    `,
  };
}
