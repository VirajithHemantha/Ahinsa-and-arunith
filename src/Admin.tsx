import React, { useEffect, useRef, useState } from "react";
import { Check, Link as LinkIcon, MessageSquare, Sparkles } from "lucide-react";
import {
  GUEST_PREFIXES,
  INVITATION,
  type GuestPrefix,
  buildDisplayName,
  buildGreeting,
  buildInvitationLink,
  buildInvitationMessage,
} from "./invitation";

type Generated = {
  displayName: string;
  link: string;
  message: string;
};

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy method
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function Admin() {
  const [prefix, setPrefix] = useState<GuestPrefix>("Mr.");
  const [guestName, setGuestName] = useState("");
  const [generated, setGenerated] = useState<Generated | null>(null);
  const [nameError, setNameError] = useState(false);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const [copied, setCopied] = useState<"link" | "message" | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    document.title = `Invitation Link Generator · ${INVITATION.couple.bride} & ${INVITATION.couple.groom}`;

    // The invitation page (or global CSS) may lock page scrolling with
    // overflow: hidden. Unlock it while the admin page is open, and put
    // the previous values back when leaving.
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyHeight: body.style.height,
      bodyPosition: body.style.position,
    };
    html.style.overflow = "auto";
    body.style.overflow = "auto";
    body.style.height = "auto";
    body.style.position = "static";

    return () => {
      window.clearTimeout(toastTimer.current);
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      body.style.height = prev.bodyHeight;
      body.style.position = prev.bodyPosition;
    };
  }, []);

  const liveDisplayName = buildDisplayName(prefix, guestName);

  const showToast = (text: string, ok = true) => {
    setToast({ text, ok });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      setCopied(null);
    }, 2000);
  };

  // A generated link becomes stale as soon as the inputs change, so clear it.
  const updatePrefix = (value: GuestPrefix) => {
    setPrefix(value);
    setGenerated(null);
  };

  const updateName = (value: string) => {
    setGuestName(value);
    setNameError(false);
    setGenerated(null);
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const displayName = buildDisplayName(prefix, guestName);
    if (!displayName) {
      setNameError(true);
      return;
    }
    const link = buildInvitationLink(window.location.origin, displayName);
    setGenerated({ displayName, link, message: buildInvitationMessage(displayName, link) });
  };

  const handleCopy = async (kind: "link" | "message") => {
    if (!generated) return;
    const ok = await copyText(kind === "link" ? generated.link : generated.message);
    if (ok) {
      setCopied(kind);
      showToast(kind === "link" ? "Link copied!" : "Message copied!");
    } else {
      showToast("Copy failed. Please select and copy manually.", false);
    }
  };

  const fieldClass =
    "w-full p-4 rounded-xl border bg-[#FDF8F5] text-[#333333] font-medium transition-colors focus:outline-none focus:border-[#996515]";

  return (
    <div className="fixed inset-0 overflow-y-auto overscroll-contain bg-[#FDF8F5] p-4 md:p-12 font-montserrat text-[#3E2723]" style={{ WebkitOverflowScrolling: "touch" }}>
      <div className="max-w-3xl mx-auto bg-white p-6 md:p-12 rounded-3xl shadow-xl border border-[#996515]/20">
        <h1 className="text-4xl md:text-5xl text-center font-playball text-[#996515] mb-1">
          {INVITATION.couple.bride} & {INVITATION.couple.groom}
        </h1>
        <h2 className="text-sm md:text-base text-center font-cinzel text-[#3E2723] mb-10 tracking-[0.3em] font-bold uppercase">
          Invitation Link Generator
        </h2>

        <form onSubmit={handleGenerate} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <div className="space-y-2">
              <label htmlFor="prefix" className="block text-xs font-bold text-[#5C3A21] uppercase tracking-wider">
                Select Prefix
              </label>
              <select
                id="prefix"
                value={prefix}
                onChange={(e) => updatePrefix(e.target.value as GuestPrefix)}
                className={`${fieldClass} border-[#C0C0C0]`}
              >
                {GUEST_PREFIXES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label htmlFor="guestName" className="block text-xs font-bold text-[#5C3A21] uppercase tracking-wider">
                Guest Name
              </label>
              <input
                id="guestName"
                type="text"
                placeholder="e.g. Sanjaya"
                value={guestName}
                onChange={(e) => updateName(e.target.value)}
                autoComplete="off"
                className={`${fieldClass} ${nameError ? "border-red-400" : "border-[#C0C0C0]"}`}
              />
              {nameError && <p className="text-xs text-red-500">Please enter a guest name.</p>}
            </div>
          </div>

          {/* Live greeting preview */}
          <div className="rounded-2xl border border-dashed border-[#996515]/40 bg-[#FDF8F5] px-5 py-4 text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#5C3A21]/70 mb-1">Greeting Preview</p>
            {liveDisplayName ? (
              <p className="font-playball text-2xl md:text-3xl text-[#996515]">{buildGreeting(liveDisplayName)}</p>
            ) : (
              <p className="text-sm italic text-gray-400">Enter a guest name to see the greeting…</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-[#996515] text-white font-bold uppercase tracking-wider text-sm rounded-xl hover:bg-[#7a5111] transition-all shadow-lg"
          >
            <Sparkles className="w-5 h-5" />
            Generate Link
          </button>
        </form>

        <div className="mt-10 pt-8 border-t border-[#996515]/20 space-y-6">
          <div>
            <h3 className="text-xs font-bold text-[#5C3A21] uppercase tracking-wider mb-3">Generated Link</h3>
            <div className="bg-[#FDF8F5] px-4 py-3 rounded-xl border border-[#C0C0C0] font-mono text-sm break-all min-h-[3rem] flex items-center">
              {generated ? (
                <a href={generated.link} target="_blank" rel="noreferrer" className="text-[#996515] underline underline-offset-2">
                  {generated.link}
                </a>
              ) : (
                <span className="text-gray-400 italic font-sans">Click “Generate Link” to create the invitation link.</span>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#5C3A21] uppercase tracking-wider mb-3">WhatsApp Message Preview</h3>
            <div className="bg-[#FDF8F5] p-5 rounded-2xl border border-[#C0C0C0] whitespace-pre-wrap text-sm md:text-base text-[#333333] leading-relaxed">
              {generated ? generated.message : <span className="text-gray-400 italic">The full message will appear here after generating.</span>}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 sm:justify-end">
            <button
              type="button"
              onClick={() => handleCopy("link")}
              disabled={!generated}
              className="flex items-center justify-center gap-2 px-6 py-4 bg-white border-2 border-[#996515] text-[#996515] font-bold uppercase tracking-wider text-sm rounded-xl hover:bg-[#996515] hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-[#996515]"
            >
              {copied === "link" ? <Check className="w-5 h-5" /> : <LinkIcon className="w-5 h-5" />}
              Copy Link Only
            </button>
            <button
              type="button"
              onClick={() => handleCopy("message")}
              disabled={!generated}
              className="flex items-center justify-center gap-2 px-6 py-4 bg-[#996515] text-white font-bold uppercase tracking-wider text-sm rounded-xl hover:bg-[#7a5111] transition-all shadow-lg disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#996515]"
            >
              {copied === "message" ? <Check className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
              Copy Full Message
            </button>
          </div>
        </div>
      </div>

      {/* Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed left-1/2 bottom-8 -translate-x-1/2 px-5 py-3 rounded-full shadow-xl text-sm font-semibold text-white transition-all duration-300 ${
          toast ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
        } ${toast && !toast.ok ? "bg-red-600" : "bg-emerald-600"}`}
      >
        {toast?.text}
      </div>
    </div>
  );
}
