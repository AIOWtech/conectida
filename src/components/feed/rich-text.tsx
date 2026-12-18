import Link from "next/link";

const TOKEN = /(#[A-Za-z0-9_]{2,40}|@[A-Za-z0-9_]{3,20}|https?:\/\/[^\s<]+)/g;

/** Renders hashtags, @mentions and bare URLs as links. Never uses dangerouslySetInnerHTML. */
export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(TOKEN);
  return (
    <p className={className} style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        if (part.startsWith("#"))
          return <Link key={i} href={`/search?q=${encodeURIComponent(part)}&type=posts`} className="font-medium text-primary hover:underline">{part}</Link>;
        if (part.startsWith("@"))
          return <Link key={i} href={`/profile/${part.slice(1).toLowerCase()}`} className="font-medium text-primary hover:underline">{part}</Link>;
        return <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="text-primary hover:underline">{part}</a>;
      })}
    </p>
  );
}
