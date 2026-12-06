/** One website edit: replaces `original` with `value` on a page (or everywhere). */
export interface SiteEdit {
  scope: string; // "global" or a page path such as "/about"
  kind: "text" | "img" | "href";
  original: string;
  value: string;
  updated_at?: number;
}

export interface SiteContentResponse {
  edits: SiteEdit[];
}
