export function bookmarkEmail(opts: {
  entryName: string;
  saverName: string;
  entryUrl: string;
}) {
  return {
    subject: `${opts.saverName} saved your form "${opts.entryName}"`,
    html: `
      <div style="font-family: 'IBM Plex Mono', monospace; color: #1c1917; max-width: 480px;">
        <h2 style="font-family: Georgia, serif; font-size: 18px; font-weight: 400;">
          ${opts.entryName}
        </h2>
        <p style="font-size: 13px; color: #57534e;">
          ${opts.saverName} saved your form to their library.
        </p>
        <a href="${opts.entryUrl}"
           style="display: inline-block; margin-top: 12px; padding: 8px 16px; font-size: 12px; color: #fff; background: #1c1917; text-decoration: none; border-radius: 2px;">
          View your form
        </a>
        <p style="margin-top: 24px; font-size: 10px; color: #a8a29e;">
          You received this because someone saved your work on Formbook.
        </p>
      </div>
    `,
  };
}
