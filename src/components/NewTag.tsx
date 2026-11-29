import { isNewRelease } from "../lib/release";

export default function NewTag({ date, className = "" }: { date?: string; className?: string }) {
  if (!isNewRelease(date)) return null;
  return <span className={`new-tag ${className}`.trim()}>New</span>;
}
