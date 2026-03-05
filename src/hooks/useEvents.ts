import { useState, useEffect, useRef, useCallback } from "react";
import { rpc as SorobanRpc, scValToNative } from "@stellar/stellar-sdk";
import { server, getContractId } from "../lib/stellar";
import type { ContractEvent, EventFeedState } from "../types";

const POLL_MS = 5000;


function scNativeToString(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Uint8Array) return new TextDecoder().decode(v);
  return String(v);
}

function decodeEvent(raw: SorobanRpc.Api.EventResponse): ContractEvent | null {
  try {
    const topic = raw.topic.map((t) => scNativeToString(scValToNative(t)));

   
    const value = scValToNative(raw.value) as unknown[];

    const author = scNativeToString(value[0]);
    const text = scNativeToString(value[1]);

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


export function useEvents(enabled = true) {
  const [state, setState] = useState<EventFeedState>({
    events: [],
    isPolling: false,
    lastError: null,
  });

  const cursorRef = useRef<string | undefined>(undefined);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      let contractId: string;
      try {
        contractId = getContractId();
      } catch {
        return;
      }

      
      let response: Awaited<ReturnType<typeof server.getEvents>>;
      const filters = [{ type: "contract" as const, contractIds: [contractId], topics: [["*", "*"]] }];

      if (cursorRef.current) {
        response = await server.getEvents({ filters, cursor: cursorRef.current, limit: 100 });
      } else {
        const { sequence } = await server.getLatestLedger();
        response = await server.getEvents({ filters, startLedger: Math.max(1, sequence - 500), limit: 100 });
      }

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
