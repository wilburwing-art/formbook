export function commentEmail(opts: {
  entryName: string;
  commenterName: string;
  commentBody: string;
  entryUrl: string;
}) {
  const safeBody = opts.commentBody
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');

  return {
    subject: `${opts.commenterName} commented on your form "${opts.entryName}"`,
    html: `
      <div style="font-family: 'IBM Plex Mono', monospace; color: #1c1917; max-width: 480px;">
        <h2 style="font-family: Georgia, serif; font-size: 18px; font-weight: 400;">
          ${opts.entryName}
        </h2>
        <p style="font-size: 13px; color: #57534e;">
          ${opts.commenterName} left a comment:
        </p>
        <blockquote style="margin: 12px 0; padding: 12px 16px; border-left: 3px solid #d4896a; background: #fafaf9; font-size: 13px; color: #1c1917;">
          ${safeBody}
        </blockquote>
        <a href="${opts.entryUrl}"
           style="display: inline-block; margin-top: 12px; padding: 8px 16px; font-size: 12px; color: #fff; background: #1c1917; text-decoration: none; border-radius: 2px;">
          View the conversation
        </a>
        <p style="margin-top: 24px; font-size: 10px; color: #a8a29e;">
          You received this because someone commented on your work on Formbook.
        </p>
      </div>
    `,
  };
}
