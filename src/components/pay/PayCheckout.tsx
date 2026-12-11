"use client";

import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { formatDate, inr, initialsFrom } from "@/lib/format";
import type { Client, Invoice, Organization } from "@/types/demo";
import {
  Building2,
  Camera,
  CheckCircle2,
  CreditCard,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Timer,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

type PayMethod = "upi" | "card" | "scan" | "netbanking";

const UPI_APPS = [
  { id: "gpay", label: "GPay", tone: "bg-[#4285F4]" },
  { id: "phonepe", label: "PhonePe", tone: "bg-[#5F259F]" },
  { id: "paytm", label: "Paytm", tone: "bg-[#00BAF2]" },
  { id: "bhim", label: "BHIM", tone: "bg-[#0A6ED1]" },
] as const;

const BANKS = [
  { name: "HDFC Bank", code: "HDFC" },
  { name: "ICICI Bank", code: "ICICI" },
  { name: "State Bank of India", code: "SBI" },
  { name: "Axis Bank", code: "AXIS" },
  { name: "Kotak Mahindra", code: "KOTAK" },
  { name: "Yes Bank", code: "YES" },
] as const;

const METHODS: Array<{ id: PayMethod; label: string; hint: string; icon: ReactNode }> = [
  { id: "upi", label: "UPI", hint: "GPay, PhonePe, Paytm & more", icon: <Smartphone className="h-5 w-5" /> },
  { id: "card", label: "Cards", hint: "Visa, Mastercard, RuPay", icon: <CreditCard className="h-5 w-5" /> },
  { id: "scan", label: "Scan QR", hint: "Any UPI app camera scan", icon: <QrCode className="h-5 w-5" /> },
  { id: "netbanking", label: "Netbanking", hint: "All major Indian banks", icon: <Building2 className="h-5 w-5" /> },
];

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

function formatCardNumber(value: string) {
  return onlyDigits(value)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ")
    .trim();
}

function formatExpiry(value: string) {
  const digits = onlyDigits(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function isCardComplete(card: { number: string; name: string; expiry: string; cvv: string }) {
  const number = onlyDigits(card.number);
  const expiry = onlyDigits(card.expiry);
  const cvv = onlyDigits(card.cvv);
  const month = Number(expiry.slice(0, 2));
  return (
    number.length === 16 &&
    card.name.trim().length >= 2 &&
    expiry.length === 4 &&
    month >= 1 &&
    month <= 12 &&
    (cvv.length === 3 || cvv.length === 4)
  );
}

function isUpiComplete(vpa: string) {
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(vpa.trim());
}

function fieldClass(error = false) {
  return cn(
    "h-12 w-full rounded-xl border bg-white px-3.5 text-sm text-ink outline-none transition",
    error
      ? "border-rose-400 focus:border-rose-400 focus:ring-4 focus:ring-rose-100"
      : "border-slate-200 focus:border-teal focus:ring-4 focus:ring-teal/15",
  );
}

/** Display font often lacks ₹ — keep symbol + digits on one baseline. */
function AmountLine({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const digits = Math.round(value).toLocaleString("en-IN");
  return (
    <p
      className={cn(
        "inline-flex items-baseline whitespace-nowrap font-display font-bold leading-none tracking-tight tabular-nums",
        className,
      )}
    >
      <span className="mr-[0.12em] translate-y-[0.04em] text-[0.78em] font-semibold" aria-hidden>
        ₹
      </span>
      <span>{digits}</span>
      <span className="sr-only">{inr(value)}</span>
    </p>
  );
}

function FakeQr({ value }: { value: string }) {
  const cells = useMemo(() => {
    const size = 21;
    const seed = [...value].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    return Array.from({ length: size * size }, (_, index) => {
      const x = index % size;
      const y = Math.floor(index / size);
      const finder =
        (x < 7 && y < 7) || (x > size - 8 && y < 7) || (x < 7 && y > size - 8);
      if (finder) {
        const edge =
          x === 0 ||
          y === 0 ||
          x === 6 ||
          y === 6 ||
          x === size - 1 ||
          y === size - 1 ||
          x === size - 7 ||
          y === size - 7;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        const innerBr = x >= size - 5 && x <= size - 3 && y >= 2 && y <= 4;
        const innerBl = x >= 2 && x <= 4 && y >= size - 5 && y <= size - 3;
        return edge || inner || innerBr || innerBl;
      }
      return ((seed * (index + 3)) % 7) > 2;
    });
  }, [value]);

  return (
    <div
      className="mx-auto grid aspect-square w-full max-w-[150px] gap-px rounded-2xl bg-white p-2.5 shadow-[0_12px_30px_-18px_rgba(15,44,68,0.55)] ring-1 ring-slate-200"
      style={{ gridTemplateColumns: "repeat(21, minmax(0, 1fr))" }}
      aria-hidden
    >
      {cells.map((on, index) => (
        <span key={index} className={cn("rounded-[1px]", on ? "bg-navy" : "bg-white")} />
      ))}
    </div>
  );
}

export function PayCheckout({
  invoice,
  org,
  client,
  amount,
}: {
  invoice: Invoice;
  org: Organization;
  client?: Client;
  amount: number;
}) {
  const [method, setMethod] = useState<PayMethod>("upi");
  const [upiApp, setUpiApp] = useState<(typeof UPI_APPS)[number]["id"]>("gpay");
  const [vpa, setVpa] = useState("");
  const [bank, setBank] = useState<(typeof BANKS)[number]["name"]>(BANKS[0].name);
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [cameraOn, setCameraOn] = useState(false);
  const [submitted, setSubmitted] = useState<{ method: PayMethod; label: string } | null>(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  const cardReady = isCardComplete(card);
  const upiReady = isUpiComplete(vpa);
  const canPay =
    method === "card"
      ? cardReady
      : method === "upi"
        ? upiReady
        : method === "netbanking"
          ? Boolean(bank)
          : cameraOn;

  const payLabel =
    method === "card"
      ? `Pay ${inr(amount)}`
      : method === "upi"
        ? `Pay ${inr(amount)} with UPI`
        : method === "scan"
          ? `Confirm ${inr(amount)}`
          : `Pay ${inr(amount)} via netbanking`;

  async function submit() {
    setError("");
    if (method === "card" && !cardReady) {
      setError("Enter complete card details to continue.");
      return;
    }
    if (method === "upi" && !upiReady) {
      setError("Enter a valid UPI ID (example: name@okhdfcbank).");
      return;
    }
    if (method === "scan" && !cameraOn) {
      setError("Open the camera scanner, then confirm payment.");
      return;
    }

    setPaying(true);
    await new Promise((resolve) => setTimeout(resolve, 900));

    const label =
      method === "card"
        ? `Card ending ${onlyDigits(card.number).slice(-4)}`
        : method === "upi"
          ? `${UPI_APPS.find((app) => app.id === upiApp)?.label ?? "UPI"} · ${vpa.trim()}`
          : method === "scan"
            ? "UPI QR scan"
            : bank;
    setSubmitted({ method, label });
    setPaying(false);
  }

  if (invoice.status === "paid") {
    return (
      <Shell org={org}>
        <CheckoutFrame>
          <OrderPanel invoice={invoice} org={org} client={client} amount={amount} />
          <Panel className="flex items-center">
            <StatusBlock
              tone="success"
              title="Payment already received"
              body="This invoice is marked paid in the merchant ledger. No further action is needed."
            />
          </Panel>
        </CheckoutFrame>
      </Shell>
    );
  }

  if (invoice.status === "draft") {
    return (
      <Shell org={org}>
        <CheckoutFrame>
          <OrderPanel invoice={invoice} org={org} client={client} amount={amount} />
          <Panel className="flex items-center">
            <StatusBlock
              tone="neutral"
              title="Invoice not open for payment"
              body="This draft has not been issued yet. Ask the merchant to mark it as sent."
            />
          </Panel>
        </CheckoutFrame>
      </Shell>
    );
  }

  if (submitted) {
    const reference = `CM-${invoice.number.replace(/\D/g, "")}-${Date.now().toString().slice(-6)}`;
    return (
      <Shell org={org} center>
        <div className="mx-auto w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-white shadow-[0_30px_80px_-40px_rgba(0,0,0,0.7)]">
          <div className="bg-gradient-to-br from-emerald-600 to-teal-deep px-6 py-8 text-center text-white">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/15 ring-1 ring-white/30">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-white/75">Payment successful</p>
            <AmountLine value={amount} className="mt-2 justify-center text-3xl text-white" />
            <p className="mt-2 text-sm text-white/80">{submitted.label}</p>
          </div>
          <div className="space-y-4 px-6 py-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Merchant</span>
                <span className="font-semibold text-navy">{org.name}</span>
              </div>
              <div className="mt-2 flex justify-between gap-3">
                <span className="text-slate-500">Invoice</span>
                <span className="font-semibold text-navy">{invoice.number}</span>
              </div>
              <div className="mt-2 flex justify-between gap-3">
                <span className="text-slate-500">Payment ID</span>
                <span className="font-mono text-xs font-semibold text-navy">{reference}</span>
              </div>
            </div>
            <p className="text-center text-xs leading-relaxed text-slate-500">
              Demo checkout only — the invoice status was left unchanged so you can reuse this link.
            </p>
            <Button className="w-full" variant="outline" onClick={() => setSubmitted(null)}>
              Make another payment
            </Button>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell org={org}>
      <CheckoutFrame>
        <OrderPanel invoice={invoice} org={org} client={client} amount={amount} />

        <Panel className="flex min-h-0 flex-1 flex-col lg:flex-none">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
            <div>
              <h2 className="font-display text-base font-bold text-navy sm:text-lg">Checkout</h2>
              <p className="mt-0.5 text-xs text-slate-500">Choose how you want to pay</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-100 sm:gap-1.5 sm:px-2.5 sm:text-[11px]">
              <Lock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              SSL
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5 sm:py-4">
            <div className="space-y-2" role="radiogroup" aria-label="Payment method">
              {METHODS.map((item) => {
                const active = method === item.id;
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "overflow-hidden rounded-2xl border transition",
                      active
                        ? "border-teal bg-teal/[0.04] shadow-[0_0_0_1px_rgba(31,138,150,0.12)]"
                        : "border-slate-200 bg-white hover:border-slate-300",
                    )}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setMethod(item.id)}
                      className="flex w-full items-center gap-3 px-3.5 py-3 text-left sm:px-4 sm:py-3.5"
                    >
                      <span
                        className={cn(
                          "grid h-10 w-10 shrink-0 place-items-center rounded-xl transition",
                          active ? "bg-teal text-white" : "bg-slate-100 text-slate-500",
                        )}
                      >
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-navy">{item.label}</span>
                        <span className="mt-0.5 block truncate text-xs text-slate-500">{item.hint}</span>
                      </span>
                      <span
                        className={cn(
                          "grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition",
                          active ? "border-teal bg-teal" : "border-slate-300 bg-white",
                        )}
                        aria-hidden
                      >
                        {active ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                      </span>
                    </button>

                    {active && item.id === "upi" ? (
                      <div className="space-y-3 border-t border-teal/15 px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
                        <div>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                            Pay using
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {UPI_APPS.map((app) => (
                              <button
                                key={app.id}
                                type="button"
                                onClick={() => setUpiApp(app.id)}
                                className={cn(
                                  "inline-flex items-center gap-2 rounded-full border bg-white py-1.5 pl-1.5 pr-3 transition",
                                  upiApp === app.id
                                    ? "border-teal ring-2 ring-teal/15"
                                    : "border-slate-200 hover:border-teal/40",
                                )}
                              >
                                <span
                                  className={cn(
                                    "grid h-7 w-7 place-items-center rounded-full text-[9px] font-bold text-white",
                                    app.tone,
                                  )}
                                >
                                  {app.label.slice(0, 2).toUpperCase()}
                                </span>
                                <span className="text-xs font-semibold text-navy">{app.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                        <label className="block space-y-1.5">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                            UPI ID / VPA
                          </span>
                          <input
                            value={vpa}
                            onChange={(event) => setVpa(event.target.value)}
                            placeholder="yourname@okhdfcbank"
                            className={fieldClass()}
                            autoComplete="off"
                          />
                        </label>
                        <p className="rounded-xl bg-white px-3 py-2.5 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200">
                          Approve <span className="font-semibold text-navy">{inr(amount)}</span> in{" "}
                          <span className="font-semibold text-navy">
                            {UPI_APPS.find((app) => app.id === upiApp)?.label}
                          </span>{" "}
                          to complete payment.
                        </p>
                      </div>
                    ) : null}

                    {active && item.id === "card" ? (
                      <div className="space-y-3 border-t border-teal/15 px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
                        <div className="hidden overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b1f33] via-[#12354f] to-[#1f8a96] p-4 text-white shadow-inner lg:block">
                          <div className="flex items-center justify-between text-[11px] text-white/65">
                            <span>Debit / Credit</span>
                            <span className="tracking-[0.16em]">VISA · MC · RuPay</span>
                          </div>
                          <p className="mt-6 font-display text-lg tracking-[0.18em] tabular-nums">
                            {card.number || "•••• •••• •••• ••••"}
                          </p>
                          <div className="mt-4 flex items-end justify-between gap-3 text-xs">
                            <div>
                              <p className="text-white/50">Cardholder</p>
                              <p className="mt-0.5 font-semibold uppercase tracking-wide">
                                {card.name || "YOUR NAME"}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-white/50">Expires</p>
                              <p className="mt-0.5 font-semibold tabular-nums">
                                {card.expiry || "MM/YY"}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <label className="block space-y-1.5">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                              Card number
                            </span>
                            <input
                              value={card.number}
                              onChange={(event) =>
                                setCard((current) => ({
                                  ...current,
                                  number: formatCardNumber(event.target.value),
                                }))
                              }
                              placeholder="ACCT-000035"
                              inputMode="numeric"
                              autoComplete="cc-number"
                              className={cn(fieldClass(), "tabular-nums")}
                            />
                          </label>
                          <label className="block space-y-1.5">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                              Name on card
                            </span>
                            <input
                              value={card.name}
                              onChange={(event) =>
                                setCard((current) => ({
                                  ...current,
                                  name: event.target.value.slice(0, 40),
                                }))
                              }
                              placeholder="Name as on card"
                              autoComplete="cc-name"
                              className={fieldClass()}
                            />
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            <label className="block space-y-1.5">
                              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                Expiry
                              </span>
                              <input
                                value={card.expiry}
                                onChange={(event) =>
                                  setCard((current) => ({
                                    ...current,
                                    expiry: formatExpiry(event.target.value),
                                  }))
                                }
                                placeholder="MM/YY"
                                inputMode="numeric"
                                autoComplete="cc-exp"
                                className={cn(fieldClass(), "tabular-nums")}
                              />
                            </label>
                            <label className="block space-y-1.5">
                              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                CVV
                              </span>
                              <input
                                value={card.cvv}
                                onChange={(event) =>
                                  setCard((current) => ({
                                    ...current,
                                    cvv: onlyDigits(event.target.value).slice(0, 4),
                                  }))
                                }
                                placeholder="•••"
                                inputMode="numeric"
                                autoComplete="cc-csc"
                                type="password"
                                className={cn(fieldClass(), "tabular-nums")}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {active && item.id === "scan" ? (
                      <div className="space-y-3 border-t border-teal/15 px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-4">
                          <FakeQr value={`${org.name}-${invoice.number}-${amount}`} />
                          <p className="mt-3 text-center text-sm font-semibold text-navy">
                            Scan with any UPI app
                          </p>
                          <p className="mt-1 text-center text-xs text-slate-500">
                            GPay · PhonePe · Paytm · BHIM
                          </p>
                        </div>
                        <div className="hidden overflow-hidden rounded-2xl bg-navy text-white md:block">
                          <div className="flex items-center justify-between px-4 py-2.5 text-xs text-white/70">
                            <span className="inline-flex items-center gap-1.5">
                              <Camera className="h-3.5 w-3.5" />
                              Device camera
                            </span>
                            <span className={cameraOn ? "text-teal-soft" : ""}>
                              {cameraOn ? "Scanning…" : "Idle"}
                            </span>
                          </div>
                          <div className="relative mx-4 mb-3 min-h-[120px] overflow-hidden rounded-xl bg-black/45">
                            {cameraOn ? (
                              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_center,rgba(31,138,150,0.35),transparent_55%)]">
                                <div className="h-20 w-20 rounded-2xl border-2 border-teal-soft/80" />
                                <p className="text-xs text-teal-soft">Align QR in frame</p>
                              </div>
                            ) : (
                              <div className="absolute inset-0 grid place-items-center text-center text-sm text-white/70">
                                <div>
                                  <Camera className="mx-auto mb-2 h-7 w-7 opacity-70" />
                                  Camera is off
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="px-4 pb-4">
                            <Button
                              type="button"
                              variant={cameraOn ? "outline" : "primary"}
                              className={cn(
                                "w-full",
                                cameraOn && "border-white/20 bg-white/10 text-white hover:bg-white/15",
                              )}
                              onClick={() => setCameraOn((value) => !value)}
                            >
                              {cameraOn ? "Stop camera" : "Open camera scanner"}
                            </Button>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full md:hidden"
                          onClick={() => setCameraOn((value) => !value)}
                        >
                          {cameraOn ? "Camera on — tap to stop" : "Or pay via camera scan"}
                        </Button>
                      </div>
                    ) : null}

                    {active && item.id === "netbanking" ? (
                      <div className="space-y-3 border-t border-teal/15 px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          Popular banks
                        </p>
                        <div className="grid gap-2">
                          {BANKS.map((bankItem) => (
                            <button
                              key={bankItem.name}
                              type="button"
                              onClick={() => setBank(bankItem.name)}
                              className={cn(
                                "flex items-center gap-3 rounded-xl border bg-white px-3 py-3 text-left transition",
                                bank === bankItem.name
                                  ? "border-teal ring-2 ring-teal/15"
                                  : "border-slate-200 hover:border-teal/40",
                              )}
                            >
                              <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-[10px] font-bold text-navy">
                                {bankItem.code.slice(0, 3)}
                              </span>
                              <span className="text-sm font-semibold text-navy">{bankItem.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {error ? <p className="mt-3 text-sm font-medium text-rose-600">{error}</p> : null}
          </div>

          <div className="shrink-0 border-t border-slate-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-5 sm:pb-4">
            <Button type="button" className="h-12 w-full text-sm font-semibold sm:text-base" disabled={!canPay} loading={paying} onClick={() => void submit()}>
              {paying ? "Processing…" : payLabel}
            </Button>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-slate-500 sm:text-[11px]">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-teal" />
                Secure
              </span>
              <span>No card storage</span>
              <span>Cashmind Pay</span>
            </div>
          </div>
        </Panel>
      </CheckoutFrame>
    </Shell>
  );
}

function CheckoutFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 lg:grid lg:grid-cols-[minmax(260px,0.85fr)_minmax(0,1.25fr)] lg:gap-5">
      {children}
    </div>
  );
}

function OrderPanel({
  invoice,
  org,
  client,
  amount,
}: {
  invoice: Invoice;
  org: Organization;
  client?: Client;
  amount: number;
}) {
  return (
    <aside className="shrink-0 overflow-hidden rounded-[1.35rem] border border-white/10 bg-[#0b1724] text-white shadow-[0_30px_80px_-40px_rgba(0,0,0,0.8)] lg:flex lg:min-h-0 lg:flex-col lg:rounded-3xl">
      {/* Mobile: compact Razorpay-style amount header */}
      <div className="px-4 py-3.5 lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-teal to-teal-deep text-xs font-bold text-white">
            {initialsFrom(org.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{org.name}</p>
            <p className="truncate text-[11px] text-white/50">
              {invoice.number} · {client?.name ?? "Client"}
            </p>
          </div>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold capitalize text-white/80">
            {invoice.status}
          </span>
        </div>
        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-soft">Paying</p>
            <AmountLine value={amount} className="mt-0.5 text-[1.85rem] text-white" />
          </div>
          <p className="pb-0.5 text-right text-[11px] text-white/50">
            Due
            <br />
            <span className="font-medium text-white/80">{formatDate(invoice.dueDate)}</span>
          </p>
        </div>
      </div>

      {/* Desktop: full order panel */}
      <div className="hidden min-h-0 flex-1 flex-col lg:flex">
        <div className="shrink-0 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-teal to-teal-deep text-sm font-bold text-white">
              {initialsFrom(org.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{org.name}</p>
              <p className="text-xs text-white/55">Secure payment request</p>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-soft">Amount payable</p>
            <AmountLine value={amount} className="mt-1.5 text-4xl text-white" />
            <p className="mt-1.5 whitespace-nowrap text-sm text-white/60">
              Invoice <span className="font-semibold text-white">{invoice.number}</span>
              {" · "}
              due {formatDate(invoice.dueDate)}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-white/55">Billed to</span>
              <span className="text-right font-medium">{client?.name ?? "Client"}</span>
            </div>
            <div className="mt-2 flex justify-between gap-3">
              <span className="text-white/55">Status</span>
              <span className="font-medium capitalize">{invoice.status}</span>
            </div>
            <div className="mt-2 flex justify-between gap-3">
              <span className="text-white/55">Issued</span>
              <span className="font-medium">{formatDate(invoice.issueDate)}</span>
            </div>
          </div>

          {invoice.lines?.length ? (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Order summary</p>
              <ul className="space-y-2">
                {invoice.lines.slice(0, 3).map((line) => (
                  <li key={`${line.description}-${line.rate}`} className="flex items-start justify-between gap-3 text-sm">
                    <span className="min-w-0 text-white/75">
                      <span className="block truncate font-medium text-white">{line.description}</span>
                      <span className="text-xs text-white/45">
                        {line.quantity} × {inr(line.rate)}
                      </span>
                    </span>
                    <span className="shrink-0 tabular-nums text-white/90">{inr(line.quantity * line.rate)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="shrink-0 border-t border-white/10 px-5 py-3">
          <div className="flex items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-400/10 px-3 py-2 text-xs text-amber-100">
            <Timer className="h-3.5 w-3.5 shrink-0" />
            Do not share OTPs. Complete payment only on this secure page.
          </div>
        </div>
      </div>
    </aside>
  );
}

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "min-h-0 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_30px_80px_-40px_rgba(0,0,0,0.55)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

function StatusBlock({
  tone,
  title,
  body,
}: {
  tone: "success" | "neutral";
  title: string;
  body: string;
}) {
  return (
    <div
      className={cn(
        "m-5 rounded-2xl border p-5 sm:m-6",
        tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-slate-200 bg-slate-50 text-slate-700",
      )}
    >
      <div className="flex items-start gap-3">
        <CheckCircle2 className={cn("mt-0.5 h-5 w-5 shrink-0", tone === "success" ? "text-emerald-600" : "text-slate-400")} />
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 text-sm opacity-90">{body}</p>
        </div>
      </div>
    </div>
  );
}

function Shell({
  children,
  org,
  center = false,
}: {
  children: ReactNode;
  org: Organization;
  center?: boolean;
}) {
  return (
    <div className="relative flex h-svh flex-col overflow-hidden bg-[#071018] text-ink">
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            "radial-gradient(ellipse 70% 45% at 15% -10%, rgba(31,138,150,0.28), transparent 55%), radial-gradient(ellipse 50% 40% at 90% 10%, rgba(15,44,68,0.55), transparent 50%), linear-gradient(180deg, #0a1520 0%, #071018 48%, #050b11 100%)",
        }}
        aria-hidden
      />
      <div className="relative mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-3 pb-0 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-6 sm:py-4">
        <header className="mb-2 flex shrink-0 items-center justify-between gap-2 sm:mb-3">
          <Logo href="/" light className="scale-90 origin-left sm:scale-100" />
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-medium text-white/70 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-[11px]">
            <Lock className="h-3 w-3 text-teal-soft sm:h-3.5 sm:w-3.5" />
            <span className="sm:hidden">Secure</span>
            <span className="hidden sm:inline">Secure payment link · {org.name}</span>
          </div>
        </header>
        <div className={cn("flex min-h-0 flex-1 flex-col", center && "items-center justify-center")}>{children}</div>
        <footer className="mt-2 hidden shrink-0 flex-wrap items-center justify-between gap-2 text-[11px] text-white/35 sm:mt-3 sm:flex">
          <p>Payments encrypted in transit · Demo gateway UI</p>
          <p>© {new Date().getFullYear()} Cashmind Pay</p>
        </footer>
      </div>
    </div>
  );
}
