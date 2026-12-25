import { Transform } from "class-transformer";

/* Text shown on the website: tidy the spaces, no HTML, and inch marks as proper typographic quotes */
export const cleanText = (v: unknown) =>
  typeof v === "string"
    ? v
        .replace(/[<>]/g, "")
        .replace(/(^|[\s(])"/g, "$1“")
        .replace(/"/g, "”")
        .replace(/[ \t]+/g, " ")
        .trim()
    : v;

export const Clean = () => Transform(({ value }) => cleanText(value));
export const ToBool = () => Transform(({ value }) => (typeof value === "string" ? value === "true" : value));
export const ToNumber = () => Transform(({ value }) => (value === "" || value == null ? undefined : Number(value)));
