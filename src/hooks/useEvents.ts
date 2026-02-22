import { useState, useEffect, useRef, useCallback } from "react";
import { rpc as SorobanRpc, scValToNative } from "@stellar/stellar-sdk";
import { server, getContractId } from "../lib/stellar";
import type { ContractEvent, EventFeedState } from "../types";

const POLL_MS = 5000;

// ─── Decoder ───────────────────────────────────────────────────────────────

/** Safely convert any scValToNative result to a string.
 *  Handles Buffer/Uint8Array (ScBytes) which would otherwise render as
 *  "[object Object]" in the browser when passed through String(). */
function scNativeToString(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Uint8Array) return new TextDecoder().decode(v);
  return String(v);
}

function decodeEvent(raw: SorobanRpc.Api.EventResponse): ContractEvent | null {
  try {
    const topic = raw.topic.map((t) => scNativeToString(scValToNative(t)));

    // The contract emits: env.events().publish(("message","set"), (author, text))
    // value is a tuple ScVal; scValToNative gives us an array.
    const value = scValToNative(raw.value) as unknown[];

    const author = scNativeToString(value[0]);
    const text = scNativeToString(value[1]);

    // pagingToken comes through the raw clone spread in parseRawEvents
    const pagingToken = (raw as unknown as Record<string, string>).pagingToken ?? "";

    return {
      id: raw.id,
      ledger: raw.ledger,
      ledgerClosedAt: raw.ledgerClosedAt,
      pagingToken,
      topic,
      author,
      text,
    };
  } catch {
    return null;
  }
}

// ─── Hook ──────────────────────────────────────────────────────────────────

export function useEvents(enabled = true) {
  const [state, setState] = useState<EventFeedState>({
    events: [],
    isPolling: false,
    lastError: null,
  });

  // Mutable cursor — never triggers re-renders, always current in closures.
  const cursorRef = useRef<string | undefined>(undefined);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      let contractId: string;
      try {
        contractId = getContractId();
      } catch {
        // Contract not configured yet — skip silently.
        return;
      }

      // SDK v14 requires either `cursor` OR `startLedger` — never neither.
      // On the first call (no cursor yet), fetch the latest ledger and look
      // back ~500 ledgers (~40 min) so recently-posted messages are visible.
      let response: Awaited<ReturnType<typeof server.getEvents>>;
      const filters = [{ type: "contract" as const, contractIds: [contractId], topics: [["*", "*"]] }];

      if (cursorRef.current) {
        response = await server.getEvents({ filters, cursor: cursorRef.current, limit: 100 });
      } else {
        const { sequence } = await server.getLatestLedger();
        response = await server.getEvents({ filters, startLedger: Math.max(1, sequence - 500), limit: 100 });
      }

      // Always advance the cursor from the response-level field (SDK v14).
      if (response.cursor) {
        cursorRef.current = response.cursor;
      }

      if (response.events.length === 0) return;

      const decoded = response.events
        .map(decodeEvent)
        .filter((e): e is ContractEvent => e !== null);

      if (decoded.length > 0) {
        setState((s) => ({
          ...s,
          // Newest first, cap at 50
          events: [...decoded.reverse(), ...s.events].slice(0, 50),
          lastError: null,
        }));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setState((s) => ({ ...s, lastError: msg }));
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    setState((s) => ({ ...s, isPolling: true }));
    fetchEvents();
    intervalRef.current = setInterval(fetchEvents, POLL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setState((s) => ({ ...s, isPolling: false }));
    };
  }, [enabled, fetchEvents]);

  const clearEvents = useCallback(() => {
    setState((s) => ({ ...s, events: [], lastError: null }));
    cursorRef.current = undefined;
  }, []);

  return { ...state, clearEvents };
}
