"use client";

import { Check, Copy, Download, Mail, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT_EMAIL, PROJECT_TYPES } from "@/lib/config";
import { useStore } from "@/lib/store";
import { buildMailto, buildSummaryText, describeDesign, downloadText, type EnquiryDetails } from "@/lib/summary";
import { Segmented } from "./controls";
import { useDesign } from "./Summary";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Errors = Partial<Record<"name" | "email" | "location", string>>;

const fieldClass = "h-10 rounded-xl border-black/10 bg-white/70 text-[14px]";

export function EnquiryDialog() {
  const open = useStore((s) => s.enquiryOpen);
  const set = useStore((s) => s.set);
  const design = useDesign();
  const setProjectType = useStore((s) => s.setProjectType);
  const showToast = useStore((s) => s.showToast);

  const [form, setForm] = useState({ name: "", email: "", location: "", requirements: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState<"form" | "ready">("form");
  const [copied, setCopied] = useState(false);

  const x = describeDesign(design);
  const details: EnquiryDetails = { ...form, projectType: design.projectType };

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k as keyof Errors]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Errors = {};
    if (form.name.trim().length < 2) er.name = "Please enter your full name.";
    if (!EMAIL_RE.test(form.email.trim())) er.email = "Please enter a valid email address.";
    if (form.location.trim().length < 2) er.location = "Please tell us where the project is.";
    setErrors(er);
    if (Object.keys(er).length === 0) setStep("ready");
  };

  const summaryText = buildSummaryText(design, details);

  return (
    <Dialog open={open} onOpenChange={(o) => set({ enquiryOpen: o })}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto rounded-[28px] border border-white/60 bg-[#f6f3ee] p-0 shadow-2xl sm:max-w-[520px]">
        <div className="p-6 sm:p-7">
          {step === "form" ? (
            <>
              <DialogHeader className="mb-5 gap-1.5">
                <p className="text-[10.5px] font-medium tracking-[0.16em] text-muted-foreground uppercase">Custom design enquiry</p>
                <DialogTitle className="font-display text-[30px] leading-[1.05] font-normal">Tell us about your project</DialogTitle>
                <DialogDescription className="text-[13.5px] leading-snug">
                  Your {x.sauna} sauna, {x.iceBath} ice bath and {x.space} space are included automatically.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={submit} noValidate className="grid gap-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="enq-name">Full name</Label>
                  <Input id="enq-name" autoComplete="name" value={form.name} onChange={update("name")} aria-invalid={!!errors.name} className={fieldClass} />
                  {errors.name && <p className="text-[12px] text-destructive">{errors.name}</p>}
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="enq-email">Email</Label>
                  <Input id="enq-email" type="email" inputMode="email" autoComplete="email" value={form.email} onChange={update("email")} aria-invalid={!!errors.email} className={fieldClass} />
                  {errors.email && <p className="text-[12px] text-destructive">{errors.email}</p>}
                </div>
                <div className="grid gap-1.5">
                  <Label>Project type</Label>
                  <Segmented label="Project type" options={PROJECT_TYPES} value={design.projectType} onChange={setProjectType} />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="enq-location">Location</Label>
                  <Input id="enq-location" autoComplete="address-level2" placeholder="Town / county" value={form.location} onChange={update("location")} aria-invalid={!!errors.location} className={fieldClass} />
                  {errors.location && <p className="text-[12px] text-destructive">{errors.location}</p>}
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="enq-req">Additional requirements</Label>
                  <Textarea id="enq-req" value={form.requirements} onChange={update("requirements")} placeholder="Anything else we should know?" className="min-h-[84px] resize-none rounded-xl border-black/10 bg-white/70 text-[14px]" />
                </div>
                <Button type="submit" className="mt-1 h-11 rounded-full bg-[#1f2022] text-[14px] font-medium text-[#f6f2ea] hover:bg-[#2d2f32]">
                  Continue
                </Button>
                <p className="text-center text-[11.5px] leading-snug text-muted-foreground">
                  This concept has no backend — nothing is sent from this page. Next you can open a prefilled email to {CONTACT_EMAIL}.
                </p>
              </form>
            </>
          ) : (
            <>
              <DialogHeader className="mb-5 gap-1.5">
                <p className="text-[10.5px] font-medium tracking-[0.16em] text-muted-foreground uppercase">Almost there</p>
                <DialogTitle className="font-display text-[30px] leading-[1.05] font-normal">Your enquiry is ready to send</DialogTitle>
                <DialogDescription className="text-[13.5px] leading-snug">
                  Nothing has been submitted yet. Open the prefilled email, review it and press send from your own mail app.
                </DialogDescription>
              </DialogHeader>
              <div className="mb-5 rounded-2xl bg-white/70 p-4 text-[13px] leading-relaxed ring-1 ring-black/5">
                <p className="font-medium">{details.name}</p>
                <p className="text-muted-foreground">
                  {details.email} · {details.location}
                </p>
                <p className="mt-2">
                  {x.sauna} sauna · {x.iceBath} ice bath · {x.finish} · {x.space}
                </p>
                <p className="text-muted-foreground">{x.context}</p>
              </div>
              <div className="grid gap-2">
                <Button
                  render={<a href={buildMailto(design, details)} />}
                  className="h-11 rounded-full bg-[#1f2022] text-[14px] font-medium text-[#f6f2ea] hover:bg-[#2d2f32]"
                >
                  <Mail className="size-4" />
                  Open prefilled email to Jonathan
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-full border-black/10 bg-white/60 hover:bg-white"
                    onClick={() => {
                      downloadText(summaryText, "arctic-wellness-concept-summary.txt");
                      showToast("Summary downloaded — attach it to your email");
                    }}
                  >
                    <Download className="size-4" />
                    Download summary
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-full border-black/10 bg-white/60 hover:bg-white"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(summaryText);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      } catch {
                        showToast("Copy isn't available in this browser");
                      }
                    }}
                  >
                    {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                    {copied ? "Copied" : "Copy summary"}
                  </Button>
                </div>
                <button
                  type="button"
                  onClick={() => setStep("form")}
                  className="mx-auto mt-1 flex items-center gap-1 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ArrowLeft className="size-3.5" />
                  Edit details
                </button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
