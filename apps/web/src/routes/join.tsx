import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useSession } from "@hsk/auth/client";

export const Route = createFileRoute("/join")({
  component: JoinClassPage,
});

function JoinClassPage() {
  const { data: session, isPending } = useSession();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "joining" | "joined" | "error">("idle");
  const [className, setClassName] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qCode = params.get("code");
    if (qCode) setCode(qCode);
  }, []);

  async function joinNow(joinCode: string) {
    if (!joinCode.trim()) return;
    setStatus("joining");
    setErrorMsg("");
    try {
      const res = await fetch("/api/trpc/classroom.joinByCode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode: joinCode.trim() }),
      });
      if (!res.ok) {
        setStatus("error");
        setErrorMsg("Could not find that classroom. Please double-check with your teacher.");
        return;
      }
      const json = (await res.json()) as { result?: { data?: { name?: string } } };
      setClassName(json?.result?.data?.name ?? "your teacher's class");
      setStatus("joined");
    } catch {
      setStatus("error");
      setErrorMsg("Network error while joining class.");
    }
  }

  useEffect(() => {
    if (session?.user && code && status === "idle") {
      joinNow(code);
    }
  }, [session?.user, code, status]);

  if (isPending) {
    return <div className="p-8 text-center text-sm text-slate-500">Checking your session...</div>;
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Join Your Teacher&apos;s Class</h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in or create a free student account to connect with your teacher and receive assignments.
        </p>
        <Link
          to="/signin"
          className="mt-6 inline-block w-full rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700"
        >
          Sign In / Create Account
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      {status === "joined" ? (
        <>
          <div className="text-4xl">🎉</div>
          <h1 className="mt-3 text-xl font-bold text-slate-900">You&apos;re in {className}!</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your teacher can now share assignments and track your progress.
          </p>
          <Link
            to="/learn"
            className="mt-6 inline-block rounded-xl bg-red-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-red-700"
          >
            Go to My Lessons →
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-xl font-bold text-slate-900">Join a Classroom</h1>
          <p className="mt-2 text-sm text-slate-600">
            Scan your teacher&apos;s QR code or enter their class link code below.
          </p>
          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Class code"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              disabled={status === "joining"}
              onClick={() => joinNow(code)}
              className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
            >
              Join
            </button>
          </div>
          {errorMsg && <p className="mt-3 text-xs text-rose-600">{errorMsg}</p>}
        </>
      )}
    </div>
  );
}
