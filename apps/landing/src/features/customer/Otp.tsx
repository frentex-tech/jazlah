"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, OtpField, PhoneField, Sheet } from "@jazlah/ui";
import { useBff, BffError } from "@/client";
import { message } from "./session";
import { digits, normalizePhone } from "./navigation";
import type { Copy } from "@/content/customer";

export function Otp({
  t,
  lockedPhone,
  done,
}: {
  t: Copy;
  lockedPhone?: string;
  done: (complete: boolean) => void;
}) {
  const request = useBff();
  const [phone, setPhone] = useState(""),
    [dev, setDev] = useState(""),
    [copied, setCopied] = useState(false);
  const [resending, setResending] = useState(false);
  const [seconds, setSeconds] = useState(0),
    [blocked, setBlocked] = useState(0);
  const schema = z.object({
    value: phone
      ? z
          .string()
          .trim()
          .min(1, t.required)
          .transform(digits)
          .pipe(z.string().regex(/^\d{6}$/, t.wrong))
      : z
          .string()
          .trim()
          .min(1, t.required)
          .transform(normalizePhone)
          .pipe(z.string().min(1, t.invalidPhone)),
  });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm({
    mode: "onTouched",
    resolver: zodResolver(schema),
    defaultValues: { value: lockedPhone ?? "" },
  });
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((s) => Math.max(0, s - 1));
      setBlocked((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  async function send(number: string) {
    const data = await request("/v1/public/auth/otp/request", "post", {
      body: { phone: number },
    });
    setPhone(number);
    reset({ value: "" });
    setSeconds(data.resendAfterSeconds || 60);
    setDev(data.devCode ?? "");
    setCopied(false);
  }
  function fail(e: unknown) {
    if (e instanceof BffError && e.status === 429)
      setBlocked(Number(e.retryAfter) || 60);
    else setError("value", { message: message(e, t) });
  }
  const submit = handleSubmit(async ({ value }) => {
    try {
      if (blocked || resending) return;
      if (!phone) return await send(value);
      const result = await request("/v1/public/auth/otp/verify", "post", {
        body: { phone, code: value },
      });
      done(!!result.profileComplete);
    } catch (e) {
      fail(e);
    }
  });
  const field = {
    ...register("value"),
    requiredText: t.required,
    error: blocked
      ? t.wait.replace("X", String(blocked))
      : errors.value?.message,
    disabled: isSubmitting,
  };
  return (
    <>
      <form className="grid gap-s20" onSubmit={submit} noValidate>
        {phone ? (
          <OtpField
            key="otp"
            {...field}
            label={t.otp}
            placeholder="000000"
            hint={"\u2066" + phone + "\u2069"}
          />
        ) : (
          <PhoneField
            key="phone"
            {...field}
            readOnly={!!lockedPhone}
            label={t.phone}
            placeholder="05XXXXXXXX"
            hint={t.phoneHint}
          />
        )}
        <Button
          type="submit"
          loading={isSubmitting}
          disabled={!!blocked || resending}
        >
          {phone ? t.verify : t.send}
        </Button>
        {phone && (
          <div className="flex flex-wrap items-center justify-between gap-s8 text-web-sm">
            <Button
              className="font-medium text-ink underline"
              disabled={!!(seconds || blocked || isSubmitting)}
              onClick={handleSubmitResend}
            >
              {t.resend}
              {seconds ? " (" + seconds + ")" : ""}
            </Button>
            {!lockedPhone && (
              <Button
                className="text-ink underline"
                disabled={isSubmitting || resending}
                onClick={() => {
                  reset({ value: phone });
                  setPhone("");
                }}
              >
                {t.number}
              </Button>
            )}
          </div>
        )}
      </form>
      {dev && (
        <Sheet label={t.dev} close={t.cancel} onDismiss={() => setDev("")}>
          <div className="grid gap-s16 text-center">
            <strong
              dir="ltr"
              className="rounded-card bg-surface-muted p-s16 text-web-3xl tracking-widest text-ink"
            >
              {dev}
            </strong>
            <Button
              onClick={() => {
                setValue("value", dev);
                setDev("");
              }}
            >
              {t.use}
            </Button>
            <Button
              className="text-ink underline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(dev);
                  setCopied(true);
                } catch {
                  setError("value", { message: t.error });
                }
              }}
            >
              {copied ? t.copied : t.copy}
            </Button>
          </div>
        </Sheet>
      )}
    </>
  );
  async function handleSubmitResend() {
    setResending(true);
    setSeconds(60);
    try {
      await send(phone);
    } catch (e) {
      setSeconds(0);
      fail(e);
    } finally {
      setResending(false);
    }
  }
}
