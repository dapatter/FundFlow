import { useEffect, useRef, useState } from "react";
import { useSearch } from "wouter";
import { CheckCircle2, Loader2, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiUrl } from "@/lib/api-base";

type Verification = {
  valid: boolean;
  submitted?: boolean;
  name?: string;
  email?: string;
  phone?: string | null;
};

type UploadState = {
  name: string;
  path: string;
  loading: boolean;
  error: string;
};

const emptyUpload: UploadState = { name: "", path: "", loading: false, error: "" };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-2"><Label className="text-slate-200">{label} <span className="text-cyan-400">*</span></Label>{children}</div>;
}

function DocumentUpload({ label, value, onChange }: {
  label: string;
  value: UploadState;
  onChange: (state: UploadState) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);

  async function upload(file?: File) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      onChange({ ...emptyUpload, name: file.name, error: "File exceeds the 20 MB limit." });
      return;
    }
    onChange({ name: file.name, path: "", loading: true, error: "" });
    try {
      const response = await fetch(apiUrl("/api/storage/uploads/request-url"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      if (!response.ok) throw new Error("Unable to prepare secure upload.");
      const { uploadURL, objectPath } = await response.json();
      const uploaded = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploaded.ok) throw new Error("Secure upload failed.");
      onChange({ name: file.name, path: objectPath, loading: false, error: "" });
    } catch (error) {
      onChange({ name: file.name, path: "", loading: false, error: error instanceof Error ? error.message : "Upload failed." });
    }
  }

  return (
    <div className={`border p-4 ${value.path ? "border-emerald-500/50 bg-emerald-950/20" : "border-slate-700 bg-slate-900/60"}`}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="font-medium text-white">{label}</div>
          <div className="text-xs text-slate-400 mt-1">JPG, PNG or PDF · maximum 20 MB</div>
          {value.name && <div className="text-xs text-cyan-300 mt-2">{value.path ? "Uploaded: " : ""}{value.name}</div>}
          {value.error && <div className="text-xs text-red-400 mt-2">{value.error}</div>}
        </div>
        <Button type="button" variant="outline" onClick={() => ref.current?.click()} disabled={value.loading}>
          {value.loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          <span className="ml-2">{value.path ? "Replace" : "Choose"}</span>
        </Button>
      </div>
      <input ref={ref} className="hidden" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => upload(event.target.files?.[0])} />
    </div>
  );
}

export default function Kyc() {
  const token = new URLSearchParams(useSearch()).get("token") ?? "";
  const [verification, setVerification] = useState<Verification | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [passport, setPassport] = useState(emptyUpload);
  const [licence, setLicence] = useState(emptyUpload);
  const [form, setForm] = useState({
    applicant1Name: "",
    applicant2Name: "",
    addressStreet: "",
    addressCity: "",
    addressCountry: "",
    addressState: "",
    addressPostcode: "",
    tfnAbnApplicant1: "",
    tfnAbnApplicant2: "",
    declarationAccepted: false,
  });

  useEffect(() => {
    fetch(apiUrl(`/api/ethereal/kyc/verify?token=${encodeURIComponent(token)}`))
      .then((response) => response.json())
      .then((result: Verification) => {
        setVerification(result);
        setSubmitted(!!result.submitted);
        if (result.name) setForm((current) => ({ ...current, applicant1Name: result.name! }));
      })
      .catch(() => setVerification({ valid: false }));
  }, [token]);

  const set = (key: keyof typeof form, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!passport.path && !licence.path) {
      setError("Upload at least one current identity document.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(apiUrl("/api/ethereal/kyc/submit"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          ...form,
          passportPath: passport.path || null,
          driversLicensePath: licence.path || null,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Submission failed.");
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!verification) return <div className="min-h-screen bg-[#070b12] grid place-items-center"><Loader2 className="w-8 h-8 text-cyan-400 animate-spin" /></div>;

  if (!verification.valid) {
    return <main className="min-h-screen bg-[#070b12] text-white grid place-items-center p-6"><div className="max-w-lg border border-red-500/30 bg-red-950/10 p-8 text-center"><h1 className="text-2xl font-semibold">Invalid or expired link</h1><p className="text-slate-400 mt-3">Please contact Spartan Capital for a new AML/KYC invitation.</p></div></main>;
  }

  if (submitted) {
    return <main className="min-h-screen bg-[#070b12] text-white grid place-items-center p-6"><div className="max-w-xl border border-emerald-500/30 bg-emerald-950/10 p-10 text-center"><CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" /><h1 className="text-3xl font-semibold mt-5">AML/KYC submitted</h1><p className="text-slate-300 mt-4 leading-7">Spartan Capital will review your information and identity documents. Your secure data-room link will be emailed after compliance approval.</p></div></main>;
  }

  const inputClass = "bg-slate-950 border-slate-700 text-white";
  return (
    <main className="min-h-screen bg-[#070b12] text-white py-12 px-4">
      <form onSubmit={submit} className="max-w-4xl mx-auto space-y-6">
        <header className="border border-cyan-500/20 bg-slate-950 p-7">
          <div className="flex items-center gap-3 text-cyan-400 text-xs font-mono uppercase tracking-[0.2em]"><ShieldCheck className="w-5 h-5" /> Secure investor verification</div>
          <h1 className="text-3xl md:text-4xl font-semibold mt-4">Ethereal.AI AML/KYC Form</h1>
          <p className="text-slate-400 mt-3 max-w-2xl leading-7">Complete the form and upload your identity documents. This information is collected for Australian AML/CTF compliance and reviewed securely by Spartan Capital Management.</p>
        </header>

        <section className="border border-slate-800 bg-slate-950 p-6">
          <h2 className="text-lg font-semibold mb-5">B — Applicant Name(s)</h2>
          <div className="grid md:grid-cols-2 gap-5">
            <Field label="Applicant 1 — Full Legal Name"><Input required value={form.applicant1Name} onChange={(e) => set("applicant1Name", e.target.value)} className={inputClass} /></Field>
            <div className="space-y-2"><Label className="text-slate-200">Applicant 2 — Full Legal Name (if applicable)</Label><Input value={form.applicant2Name} onChange={(e) => set("applicant2Name", e.target.value)} className={inputClass} /></div>
          </div>
        </section>

        <section className="border border-slate-800 bg-slate-950 p-6">
          <h2 className="text-lg font-semibold mb-5">C — Registered Address</h2>
          <div className="grid md:grid-cols-2 gap-5">
            <Field label="Residential address"><Input required value={form.addressStreet} onChange={(e) => set("addressStreet", e.target.value)} className={inputClass} /></Field>
            <Field label="Suburb / City"><Input required value={form.addressCity} onChange={(e) => set("addressCity", e.target.value)} className={inputClass} /></Field>
            <Field label="Country"><Input required value={form.addressCountry} onChange={(e) => set("addressCountry", e.target.value)} className={inputClass} /></Field>
            <div className="space-y-2"><Label className="text-slate-200">State / Province</Label><Input value={form.addressState} onChange={(e) => set("addressState", e.target.value)} className={inputClass} /></div>
            <Field label="Postcode"><Input required value={form.addressPostcode} onChange={(e) => set("addressPostcode", e.target.value)} className={inputClass} /></Field>
          </div>
        </section>

        <section className="border border-slate-800 bg-slate-950 p-6">
          <h2 className="text-lg font-semibold mb-5">D — Tax File Number / ABN / Exemption</h2>
          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-2"><Label className="text-slate-200">Applicant 1 — TFN / ABN / Exemption</Label><Input value={form.tfnAbnApplicant1} onChange={(e) => set("tfnAbnApplicant1", e.target.value)} className={inputClass} /></div>
            <div className="space-y-2"><Label className="text-slate-200">Applicant 2 — TFN / ABN / Exemption</Label><Input value={form.tfnAbnApplicant2} onChange={(e) => set("tfnAbnApplicant2", e.target.value)} className={inputClass} /></div>
          </div>
        </section>

        <section className="border border-slate-800 bg-slate-950 p-6">
          <h2 className="text-lg font-semibold mb-5">F–G — Contact Details</h2>
          <div className="grid md:grid-cols-2 gap-5">
            <div><Label className="text-slate-200">Phone (daytime / mobile)</Label><Input readOnly value={verification.phone || ""} className={`${inputClass} mt-2 opacity-80`} /></div>
            <div><Label className="text-slate-200">Email Address</Label><Input readOnly value={verification.email || ""} className={`${inputClass} mt-2 opacity-80`} /></div>
          </div>
        </section>

        <section className="border border-slate-800 bg-slate-950 p-6">
          <h2 className="text-lg font-semibold">H — Identity & Supporting Documents</h2>
          <p className="text-sm text-slate-400 mt-2 mb-5">Required under Australian AML/CTF legislation before your application can be processed. Upload at least one current government-issued identity document.</p>
          <div className="space-y-3">
            <DocumentUpload label="Passport photo page" value={passport} onChange={setPassport} />
            <DocumentUpload label="Driver's licence (front and back)" value={licence} onChange={setLicence} />
          </div>
        </section>

        <section className="border border-slate-800 bg-slate-950 p-6">
          <h2 className="text-lg font-semibold mb-5">I — Declaration & Signature</h2>
          <label className="flex items-start gap-3 text-sm text-slate-300 leading-6">
            <Checkbox required checked={form.declarationAccepted} onCheckedChange={(value) => set("declarationAccepted", value === true)} />
            I/We confirm that all information provided is true, complete and accurate, and authorise Spartan Capital Management to verify this information for Australian AML/CTF compliance.
          </label>
        </section>

        {error && <div className="border border-red-500/30 bg-red-950/20 p-4 text-red-300">{error}</div>}
        <Button type="submit" disabled={submitting || passport.loading || licence.loading || !form.declarationAccepted} className="w-full md:w-auto px-8">
          {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Submit AML/KYC
        </Button>
      </form>
    </main>
  );
}