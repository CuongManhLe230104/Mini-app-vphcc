import { parsePostContent } from "../features/posts/post-format";

export default function PostContent({ content, className = "" }) {
  if (typeof content !== "string" || !content.trim()) {
    return null;
  }

  const blocks = parsePostContent(content);
  if (blocks.length === 0) {
    return (
      <div className={className}>
        <p className="text-[16px] leading-[1.6] text-gray-800 whitespace-pre-wrap break-words">
          {content}
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      {blocks.map((block, idx) => {
        if (block.type === "heading") {
          return (
            <h2
              key={idx}
              className="text-[18px] leading-[1.35] font-bold text-gray-900 mt-5 first:mt-0 mb-2 whitespace-pre-wrap break-words"
            >
              {block.text}
            </h2>
          );
        }

        if (block.type === "list") {
          return (
            <ul
              key={idx}
              className="list-disc pl-5 space-y-1.5 my-2.5 text-[16px] leading-[1.6] text-gray-800"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="whitespace-pre-wrap break-words">
                  {item}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === "callout") {
          return (
            <div
              key={idx}
              className="bg-amber-50 border-l-4 border-amber-400 rounded-r-lg px-3.5 py-2.5 my-3 text-[16px] leading-[1.6] text-gray-800 whitespace-pre-wrap break-words"
            >
              <strong className="font-semibold text-amber-900">
                {block.label}
                {block.separator}
              </strong>
              {block.text}
            </div>
          );
        }

        if (block.type === "step") {
          return (
            <p
              key={idx}
              className="mt-3 mb-1.5 text-[16px] leading-[1.6] text-gray-800 whitespace-pre-wrap break-words"
            >
              <strong className="font-semibold text-blue-900">
                {block.label}
                {block.separator}
              </strong>
              {block.text}
            </p>
          );
        }

        return (
          <p
            key={idx}
            className="my-2.5 first:mt-0 last:mb-0 text-[16px] leading-[1.6] text-gray-800 whitespace-pre-wrap break-words"
          >
            {block.lines.join("\n")}
          </p>
        );
      })}
    </div>
  );
}
