import React from "react";
import type { EventFeedState } from "../types";

interface Props {
  feed: EventFeedState;
  onClear: () => void;
}

function truncateAddr(addr: string): string {
  return addr.length > 10 ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : addr;
}

function timeAgo(iso: string): string {
  const delta = Date.now() - new Date(iso).getTime();
  const s = Math.floor(delta / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

export const EventFeed: React.FC<Props> = ({ feed, onClear }) => {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-white">Live Events</h2>
          {feed.isPolling && (
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              5s poll
            </span>
          )}
        </div>
        {feed.events.length > 0 && (
          <button
            onClick={onClear}
            className="text-xs text-slate-500 transition hover:text-slate-300"
          >
            Clear
          </button>
        )}
      </div>

      {/* Error banner */}
      {feed.lastError && (
        <div className="mb-3 rounded-lg border border-red-500/20 bg-red-900/10 px-3 py-2">
          <p className="text-xs text-red-400">{feed.lastError}</p>
        </div>
      )}

      {/* Empty state */}
      {feed.events.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-slate-600">No events yet.</p>
          <p className="mt-1 text-xs text-slate-700">
            Post a message to see contract events appear here.
          </p>
        </div>
      ) : (
        <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
          {feed.events.map((event) => (
            <li
              key={event.id}
              className="rounded-lg border border-white/5 bg-slate-800/40 px-3 py-2.5
                         transition hover:border-white/10"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {/* Topic badges */}
                  <div className="mb-1 flex flex-wrap gap-1">
                    {event.topic.map((t, i) => (
                      <span
                        key={i}
                        className="rounded bg-indigo-900/60 px-1.5 py-0.5
                                   font-mono text-[10px] text-indigo-300"
                      >
                        {t}
                      </span>
                    ))}
                    <span className="rounded bg-slate-700/60 px-1.5 py-0.5
                                     font-mono text-[10px] text-slate-400">
                      ledger {event.ledger}
                    </span>
                  </div>

                  {/* Message text */}
                  <p className="break-words text-sm text-slate-200">
                    {event.text}
                  </p>

                  {/* Author */}
                  <p className="mt-1 font-mono text-xs text-slate-500">
                    {truncateAddr(event.author)}
                  </p>
                </div>

                {/* Timestamp */}
                <span className="shrink-0 text-xs text-slate-600">
                  {timeAgo(event.ledgerClosedAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
