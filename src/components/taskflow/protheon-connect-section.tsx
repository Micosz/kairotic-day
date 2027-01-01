import { useCallback, useEffect, useState } from "react";
import { Check, Copy, KeyRound, Trash2 } from "lucide-react";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Locale } from "@/i18n";

type TokenSummary = {
  id: string;
  label: string;
  created_at: string;
  last_used_at: string | null;
};

function generateRawToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256Hex(text: string): Promise<string> {
  const encoded = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function ProtheonConnectSection({
  locale,
  signedIn,
}: {
  locale: Locale;
  signedIn: boolean;
}) {
  const [tokens, setTokens] = useState<TokenSummary[]>([]);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTokens = useCallback(async () => {
    if (!signedIn || !isSupabaseConfigured()) return;
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: err } = await supabase
        .from("calendar_read_tokens")
        .select("id, label, created_at, last_used_at")
        .order("created_at", { ascending: false });
      if (err) throw err;
      setTokens(data ?? []);
    } catch {
      setError(locale === "th" ? "ยังโหลดรายการ token ไม่ได้ (ตรวจว่าได้รัน migration แล้ว)" : "Could not load tokens yet.");
    }
  }, [locale, signedIn]);

  useEffect(() => {
    if (!signedIn || !isSupabaseConfigured()) return;
    let cancelled = false;
    const supabase = createSupabaseBrowserClient();
    void supabase
      .from("calendar_read_tokens")
      .select("id, label, created_at, last_used_at")
      .order("created_at", { ascending: false })
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err) {
          setError(locale === "th" ? "ยังโหลดรายการ token ไม่ได้ (ตรวจว่าได้รัน migration แล้ว)" : "Could not load tokens yet.");
          return;
        }
        setTokens(data ?? []);
      });
    return () => { cancelled = true; };
  }, [locale, signedIn]);

  if (!signedIn || !isSupabaseConfigured()) return null;

  const handleCreate = async () => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const raw = generateRawToken();
      const hash = await sha256Hex(raw);
      const supabase = createSupabaseBrowserClient();
      const { error: err } = await supabase
        .from("calendar_read_tokens")
        .insert({ token_hash: hash, label: "Protheon" });
      if (err) throw err;
      setCreatedToken(raw);
      await loadTokens();
    } catch {
      setError(locale === "th" ? "สร้าง token ไม่สำเร็จ ลองใหม่อีกครั้ง" : "Could not create token. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: err } = await supabase
        .from("calendar_read_tokens")
        .delete()
        .eq("id", id);
      if (err) throw err;
      setTokens((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError(locale === "th" ? "เพิกถอน token ไม่สำเร็จ" : "Could not revoke token.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!createdToken) return;
    try {
      await navigator.clipboard.writeText(createdToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError(locale === "th" ? "คัดลอกไม่สำเร็จ กรุณาเลือกข้อความเอง" : "Could not copy automatically.");
    }
  };

  return (
    <section className="rounded-2xl border border-white/[0.075] bg-black/10 p-4 sm:p-5">
      <div className="flex gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400/12 text-emerald-200">
          <KeyRound aria-hidden="true" size={19} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-white">
            {locale === "th" ? "เชื่อมกับ Protheon (อ่านอย่างเดียว)" : "Connect Protheon (read-only)"}
          </h3>
          <p className="mt-1 text-xs leading-5 text-[#8f94b1]">
            {locale === "th"
              ? "สร้าง token แบบอ่านอย่างเดียวเพื่อนำไปวางใน Protheon → Settings → Kairotic Day (อ่านได้เฉพาะวัน เวลา และชื่องาน แก้หรือลบไม่ได้)"
              : "Create a read-only token and paste it into Protheon → Settings → Kairotic Day. Only dates, times and titles are shared."}
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleCreate()}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-3.5 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-400/15 disabled:cursor-wait disabled:opacity-55"
          >
            <KeyRound aria-hidden="true" size={15} />
            {locale === "th" ? "สร้าง Read-only token" : "Generate read-only token"}
          </button>

          {createdToken ? (
            <div className="mt-3 rounded-xl border border-emerald-300/20 bg-emerald-950/30 p-3">
              <p className="text-[11px] font-medium text-emerald-200">
                {locale === "th"
                  ? "คัดลอกเก็บไว้ตอนนี้ ระบบจะแสดงค่านี้เพียงครั้งเดียว:"
                  : "Copy this token now — it is shown only once:"}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded-lg bg-black/40 px-2.5 py-1.5 text-[11px] text-white">
                  {createdToken}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-white transition hover:bg-white/15"
                >
                  {copied ? <Check aria-hidden="true" size={14} /> : <Copy aria-hidden="true" size={14} />}
                  {copied ? (locale === "th" ? "คัดลอกแล้ว" : "Copied") : (locale === "th" ? "คัดลอก" : "Copy")}
                </button>
              </div>
            </div>
          ) : null}

          {error ? <p className="mt-2 text-xs text-rose-300">{error}</p> : null}

          {tokens.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {tokens.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#e6e8f4]">{item.label}</p>
                    <p className="text-[11px] text-[#8f94b1]">
                      {new Date(item.created_at).toLocaleDateString(locale === "th" ? "th-TH" : "en-GB")}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleRevoke(item.id)}
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-rose-300/15 bg-rose-400/[0.06] px-2.5 text-[11px] font-semibold text-rose-100 transition hover:bg-rose-400/[0.12] disabled:opacity-50"
                  >
                    <Trash2 aria-hidden="true" size={13} />
                    {locale === "th" ? "เพิกถอน" : "Revoke"}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
