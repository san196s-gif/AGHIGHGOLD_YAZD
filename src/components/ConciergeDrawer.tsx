import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { GoldRateSetting, LocaleCode, Product } from '../types/jewelry';
import type { Dictionary } from '../lib/i18n';

interface ConciergeDrawerProps {
  locale: LocaleCode;
  dict: Dictionary;
  products: Product[];
  goldRate: GoldRateSetting;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export function ConciergeDrawer({
  locale,
  dict,
  products,
  goldRate,
}: ConciergeDrawerProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text:
        locale === 'fa'
          ? 'خوش آمدید. می‌توانید درباره عیار، وزن، سنگ‌ها یا قیمت محصولات کاتالوگ فعلی بپرسید.'
          : locale === 'ar'
          ? 'أهلاً بك. يمكنك السؤال عن العيار والوزن والأحجار والأسعار حسب الكتالوج الحالي.'
          : locale === 'de'
          ? 'Willkommen. Fragen Sie mich zu Feingehalt, Gewicht, Edelsteinen oder Preisen im aktuellen Katalog.'
          : 'Welcome to AGHIGH. Ask about any piece, purity, gemstone, sizing, or transparent reference pricing from our live catalog.',
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    setError(null);
    const nextHistory = [...messages, { role: 'user' as const, text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setBusy(true);

    try {
      const compactCatalog = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        weightGrams: p.weightGrams,
        defaultPurity: p.defaultPurity,
        defaultColor: p.defaultColor,
        defaultFinish: p.defaultFinish,
        defaultGemstone: p.defaultGemstone,
        stock: p.stock,
        manufacturingFeeUsd: p.manufacturingFeeUsd,
        designFeeUsd: p.designFeeUsd,
        gemstonePriceUsd: p.gemstonePriceUsd,
        dimensions: p.dimensions,
      }));

      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          locale,
          catalog: compactCatalog,
          goldRate: {
            usdPerGram24k: goldRate.usdPerGram24k,
            sourceLabel: goldRate.sourceLabel,
            updatedAt: goldRate.updatedAt,
            taxRatePercent: goldRate.taxRatePercent,
          },
          history: nextHistory.slice(-6),
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.reply || 'No response received.' },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach concierge service.');
    } finally {
      setBusy(false);
    }
  };

  const sideClass = dict.dir === 'rtl' ? 'left-5' : 'right-5';

  return (
    <div className={`fixed bottom-5 ${sideClass} z-40`}>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-lg bg-[#131317] text-[#F5EFE6] border border-[#C9A96E]/55 hover:border-[#C9A96E] hover:bg-[#1B1B21] transition-colors shadow-2xl whitespace-nowrap"
        >
          <MessageSquare className="w-4 h-4 text-[#C9A96E]" />
          <span className="text-sm font-medium">{dict.assistant.open}</span>
        </button>
      )}

      {open && (
        <div
          dir={dict.dir}
          className="w-[340px] sm:w-[390px] h-[500px] bg-[#111116] border border-[#C9A96E]/40 rounded-lg shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-[#131317] border-b border-[#F5EFE6]/10">
            <div>
              <h3 className="font-serif-display text-xl text-[#F5EFE6] leading-tight">
                {dict.assistant.title}
              </h3>
              <p className="text-[11px] text-[#A69F95]">{dict.assistant.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close concierge"
              className="p-1.5 text-[#A69F95] hover:text-[#F5EFE6] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-lg text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#C9A96E] text-[#0A0A0C] font-medium'
                      : 'bg-[#1B1B21] text-[#F5EFE6] border border-[#F5EFE6]/10'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {busy && <div className="text-xs text-[#A69F95] font-mono">Consulting catalog...</div>}
            {error && (
              <div className="p-2.5 rounded bg-[#261414] border border-[#9E2A2B]/50 text-xs text-[#E58D8D]">
                {error}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3 bg-[#131317] border-t border-[#F5EFE6]/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={dict.assistant.placeholder}
              className="flex-1 bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6] placeholder:text-[#A69F95]/70 focus:border-[#C9A96E] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="p-2 rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] disabled:opacity-40 transition-colors shrink-0"
              aria-label={dict.assistant.send}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
