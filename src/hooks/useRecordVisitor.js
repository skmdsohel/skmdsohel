import { useEffect } from "react";

const SESSION_KEY = "portfolio_visitor_recorded";

function visitorApiBase() {
  const fromEnv = process.env.REACT_APP_VISITOR_API_URL;
  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }
  return "/api/visitors";
}

export function useRecordVisitor() {
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY)) {
      return;
    }

    let cancelled = false;

    async function record() {
      try {
        const response = await fetch(visitorApiBase(), { method: "POST" });
        if (!cancelled && response.ok) {
          sessionStorage.setItem(SESSION_KEY, "1");
        }
      } catch {
        /* ignore — counter is optional */
      }
    }

    record();

    return () => {
      cancelled = true;
    };
  }, []);
}