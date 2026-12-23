import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Dialog,
  Select,
  Switch,
  TextField,
} from "@jazlah/ui";
import { BffError, useBff } from "@/client";
import { customer } from "@/content/customer";
import type { Locale } from "@/site";
import { message, type Me } from "./session";
import { Otp } from "./Otp";
import { toast } from "@/components/toast";

export function Profile({
  me,
  lang,
  done,
}: {
  me?: Me;
  lang: Locale;
  done?: () => void;
}) {
  const t = customer[lang],
    request = useBff();
  const schema = z.object({
    fullName: z
      .string()
      .trim()
      .min(1, t.required)
      .min(2, t.nameHint)
      .max(60, t.nameHint),
    email: z.union([z.email(t.invalid), z.literal("")]),
    granted: z.boolean(),
  });
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm({
    mode: "onTouched",
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: me?.fullName ?? "",
      email: me?.email ?? "",
      granted: me?.marketingConsent.granted ?? false,
    },
  });
  const submit = handleSubmit(async (values) => {
    try {
      await request("/v1/customer/profile", "patch", {
        body: {
          fullName: values.fullName,
          email: values.email || null,
          preferredLanguage: lang,
        },
      });
      if (dirtyFields.granted)
        await request("/v1/customer/profile/marketing-consent", "put", {
          body: { granted: values.granted },
        });
      reset(values);
      if (done) done();
      else toast({ text: t.saved });
    } catch (e) {
      const field = e instanceof BffError ? e.fields[0] : "";
      setError(
        field === "email" || field === "fullName" || field === "granted"
          ? field
          : "root",
        { message: message(e, t) },
      );
    }
  });
  return (
    <>
      <form
        className="grid gap-s16"
        noValidate
        onSubmit={submit}
      >
        {me && (
          <bdi dir="ltr" className="text-start text-ink">
            {me.phone}
          </bdi>
        )}
        <TextField
          {...register("fullName")}
          autoComplete="name"
          label={t.fullName}
          requiredText={t.required}
          hint={t.nameHint}
          placeholder={t.nameExample}
          error={errors.fullName?.message}
        />
        <TextField
          {...register("email")}
          autoComplete="email"
          type="email"
          dir="ltr"
          label={t.email}
          hint={t.optional}
          placeholder="name@example.com"
          error={errors.email?.message}
        />
        <Switch
          {...register("granted")}
          label={t.offers}
          error={errors.granted?.message}
        />
        {errors.root && <p role="alert">{errors.root.message}</p>}
        <Button type="submit" loading={isSubmitting}>
          {t.save}
        </Button>
      </form>
      {me && <AccountActions me={me} lang={lang} />}
    </>
  );
}

function AccountActions({ me, lang }: { me: Me; lang: Locale }) {
  const t = customer[lang],
    request = useBff();
  const reasons = z.enum([
    "not_using",
    "privacy",
    "bad_experience",
    "other_account",
    "other",
    "",
  ]);
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<{ reason: z.infer<typeof reasons> }>({
    resolver: zodResolver(z.object({ reason: reasons })),
    defaultValues: { reason: "" },
  });
  const [action, setAction] = useState<"deleteAccount" | "verify">();
  const [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  async function finish() {
    setPending(true);
    setError("");
    try {
      const reason = getValues("reason");
      await request("/v1/customer/me", "delete", {
        query: reason ? new URLSearchParams({ reason }) : undefined,
      });
      location.replace("/" + lang + "/login/");
    } catch (e) {
      setPending(false);
      setError(message(e, t));
    }
  }
  return (
    <div className="mt-s24 flex flex-wrap justify-end border-t border-border/40 pt-s20">
      <Button
        className="text-danger underline"
        onClick={() => setAction("deleteAccount")}
      >
        {t.deleteAccount}
      </Button>
      {action && (
        <Dialog
          label={t.deleteAccount}
          close={t.cancel}
          onDismiss={() => {
            reset();
            setAction(undefined);
            setError("");
          }}
        >
          <div className="grid gap-s20">
            <p>{t.warning}</p>
            {action === "verify" ? (
              <Otp t={t} lockedPhone={me.phone} done={() => finish()} />
            ) : (
              <form
                className="grid gap-s16"
                onSubmit={handleSubmit(() => setAction("verify"))}
              >
                <Select
                  {...register("reason")}
                  label={t.reason}
                  placeholder={t.skip}
                  hint={t.optional}
                  error={errors.reason ? t.invalid : undefined}
                >
                  {Object.entries(t.reasons).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </Select>
                <Button type="submit" loading={pending}>
                  {t.forever}
                </Button>
              </form>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        </Dialog>
      )}
    </div>
  );
}
