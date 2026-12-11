"use client";

import { Field, inputClass } from "@/components/app/ui";
import { Button } from "@/components/ui/Button";
import { type FieldErrors, validateClientForm } from "@/lib/validation";
import { useEffect, useState } from "react";

export type ClientFormValues = {
  name: string;
  email: string;
  phone: string;
  city: string;
  gstin: string;
  address: string;
  paymentTerms: string;
};

export function ClientForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<ClientFormValues>;
  submitLabel: string;
  onSubmit: (values: ClientFormValues) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [gstin, setGstin] = useState(initial?.gstin ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [paymentTerms, setPaymentTerms] = useState(initial?.paymentTerms ?? "Net 15");
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    setName(initial?.name ?? "");
    setEmail(initial?.email ?? "");
    setPhone(initial?.phone ?? "");
    setCity(initial?.city ?? "");
    setGstin(initial?.gstin ?? "");
    setAddress(initial?.address ?? "");
    setPaymentTerms(initial?.paymentTerms ?? "Net 15");
    setErrors({});
  }, [initial?.name, initial?.email, initial?.phone, initial?.city, initial?.gstin, initial?.address, initial?.paymentTerms]);

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const values = {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          city: city.trim(),
          gstin: gstin.trim(),
          address: address.trim(),
          paymentTerms: paymentTerms.trim() || "Net 15",
        };
        const nextErrors = validateClientForm(values);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;
        onSubmit(values);
      }}
    >
      <Field label="Name" error={errors.name} hint="Shown on invoices and payment links.">
        <input
          className={inputClass(errors.name)}
          value={name}
          placeholder="Northwind Traders"
          onChange={(event) => {
            setName(event.target.value);
            if (errors.name) setErrors((current) => ({ ...current, name: "" }));
          }}
          aria-invalid={Boolean(errors.name)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" error={errors.email}>
          <input
            className={inputClass(errors.email)}
            type="email"
            value={email}
            placeholder="billing@client.example"
            onChange={(event) => {
              setEmail(event.target.value);
              if (errors.email) setErrors((current) => ({ ...current, email: "" }));
            }}
            aria-invalid={Boolean(errors.email)}
          />
        </Field>
        <Field label="Phone" error={errors.phone}>
          <input
            className={inputClass(errors.phone)}
            value={phone}
            placeholder="+91 98xxx xxxxx"
            onChange={(event) => {
              setPhone(event.target.value);
              if (errors.phone) setErrors((current) => ({ ...current, phone: "" }));
            }}
            aria-invalid={Boolean(errors.phone)}
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="City" error={errors.city}>
          <input
            className={inputClass(errors.city)}
            value={city}
            placeholder="Bengaluru"
            onChange={(event) => setCity(event.target.value)}
          />
        </Field>
        <Field label="GSTIN" error={errors.gstin} hint="15-character GST identification number.">
          <input
            className={inputClass(errors.gstin)}
            value={gstin}
            placeholder="29AABCU9603R1ZM"
            onChange={(event) => {
              setGstin(event.target.value);
              if (errors.gstin) setErrors((current) => ({ ...current, gstin: "" }));
            }}
            aria-invalid={Boolean(errors.gstin)}
          />
        </Field>
      </div>
      <Field label="Billing address" hint="Printed on invoices when provided.">
        <input
          className={inputClass()}
          value={address}
          placeholder="Street, city, PIN"
          onChange={(event) => setAddress(event.target.value)}
        />
      </Field>
      <Field label="Payment terms" hint="Default due-date guidance for this client.">
        <input
          className={inputClass()}
          value={paymentTerms}
          placeholder="Net 15"
          onChange={(event) => setPaymentTerms(event.target.value)}
        />
      </Field>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
