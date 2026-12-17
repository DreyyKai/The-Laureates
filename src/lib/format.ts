export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Math.max(0, Date.now() - then);
  const seconds = Math.floor(diff / 1000);

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;

  return formatDate(iso);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function titleCaseSegment(segment: string): string {
  if (!segment) return "";
  const match = segment.match(/^([^A-Za-z0-9]*)([A-Za-z0-9])(.*)$/);
  if (!match) return segment.toLowerCase();
  const [, prefix, first, rest] = match;
  return `${prefix}${first.toUpperCase()}${rest.toLowerCase()}`;
}

export function formatDisplayName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";

  return trimmed
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.split("-").map(titleCaseSegment).join("-"))
    .join(" ");
}

export function formatCompactName(name: string): string {
  const formatted = formatDisplayName(name);
  const parts = formatted.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];

  const [first, ...rest] = parts;
  const initials = rest
    .map((part) => {
      const char = part.match(/[A-Za-z0-9]/)?.[0] ?? part.charAt(0);
      return char ? `${char.toUpperCase()}.` : "";
    })
    .filter(Boolean)
    .join("");

  return initials ? `${first} ${initials}` : first;
}

export function normalizeCommentText(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

export interface ThreadReplyItem<T> {
  item: T;
  replyToAuthor?: string;
}

export interface CommentThread<T> {
  root: T;
  replies: ThreadReplyItem<T>[];
}

export function groupCommentReplies<
  T extends {
    id: string;
    parentId?: string | null;
    author: string;
    createdAt: string;
  },
>(items: T[]): CommentThread<T>[] {
  const byId = new Map<string, T>();
  for (const item of items) {
    byId.set(item.id, item);
  }

  const rootFor = new Map<string, string>();
  const resolveRootId = (item: T): string => {
    const cached = rootFor.get(item.id);
    if (cached) return cached;

    const visited = new Set<string>([item.id]);
    let current: T = item;
    while (current.parentId) {
      const parent = byId.get(current.parentId);
      if (!parent || visited.has(parent.id)) break;
      visited.add(parent.id);
      current = parent;
    }
    rootFor.set(item.id, current.id);
    return current.id;
  };

  const roots: T[] = [];
  const repliesByRoot = new Map<string, ThreadReplyItem<T>[]>();

  for (const item of items) {
    const rootId = resolveRootId(item);
    if (rootId === item.id) {
      roots.push(item);
    } else {
      const directParent = item.parentId ? byId.get(item.parentId) : undefined;
      const list = repliesByRoot.get(rootId) ?? [];
      list.push({
        item,
        replyToAuthor:
          directParent && directParent.id !== rootId
            ? directParent.author
            : undefined,
      });
      repliesByRoot.set(rootId, list);
    }
  }

  return roots.map((root) => {
    const replies = (repliesByRoot.get(root.id) ?? []).sort((a, b) =>
      a.item.createdAt.localeCompare(b.item.createdAt)
    );
    return { root, replies };
  });
}
