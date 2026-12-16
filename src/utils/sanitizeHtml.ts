import DOMPurify from "dompurify";

/**
 * Vendor-written rich text is shown as HTML. Sanitize it before rendering: the login
 * token lives in localStorage, so a stored script could steal any visitor's session.
 */
export const sanitizeHtml = (html: string | null | undefined) =>
  DOMPurify.sanitize(html ?? "", { USE_PROFILES: { html: true } });
