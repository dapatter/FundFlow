import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";

const BANK_DETAILS = {
  bank: "Wise USA Inc. — 30 W. 26th Street, 6th Floor, New York, NY 10010, USA",
  accountName: "Spartan Capital Management Pty Ltd — Client Trust Account",
  swift: "CMFGUS33",
  account: "8312343027",
  routing: "026073150",
};

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-sm font-medium text-gray-300">
        {label}{required && <span className="text-red-400 ml-1">*</span>}
      </Label>
      {children}
    </div>
  );
}

function SectionHeading({ letter, title }: { letter: string; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
        <span className="text-emerald-400 text-sm font-bold">{letter}</span>
      </div>
      <h3 className="text-white font-semibold text-base">{title}</h3>
    </div>
  );
}

type UploadSlot = {
  label: string;
  accept: string;
  hint: string;
};

const UPLOAD_SLOTS: { key: "passport" | "driversLicense" | "bankTransfer"; label: string; hint: string }[] = [
  { key: "passport", label: "Passport", hint: "Photo page of a current passport (JPG, PNG or PDF, max 20 MB)" },
  { key: "driversLicense", label: "Driver's Licence", hint: "Front and back in one file if possible (JPG, PNG or PDF, max 20 MB)" },
  { key: "bankTransfer", label: "Bank Transfer Confirmation", hint: "Screenshot or PDF of your transfer receipt (JPG, PNG or PDF, max 20 MB)" },
];

type UploadState = {
  file: File | null;
  status: "idle" | "uploading" | "done" | "error";
  objectPath: string | null;
  progress: number;
};

const emptyUpload = (): UploadState => ({ file: null, status: "idle", objectPath: null, progress: 0 });

async function uploadFile(file: File): Promise<string> {
  const urlRes = await fetch("/api/storage/uploads/request-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
  });
  if (!urlRes.ok) {
    const err = await urlRes.json().catch(() => ({}));
    throw new Error((err as any).error || "Failed to get upload URL");
  }
  const { uploadURL, objectPath } = await urlRes.json();

  const putRes = await fetch(uploadURL, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!putRes.ok) throw new Error("Upload to storage failed");

  return objectPath as string;
}

function FileUploadRow({
  slot,
  state,
  onChange,
}: {
  slot: (typeof UPLOAD_SLOTS)[number];
  state: UploadState;
  onChange: (next: UploadState) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const file = files[0]!;
    if (file.size > 20 * 1024 * 1024) {
      onChange({ ...state, status: "error", file, objectPath: null, progress: 0 });
      return;
    }
    onChange({ file, status: "uploading", objectPath: null, progress: 10 });
    try {
      const objectPath = await uploadFile(file);
      onChange({ file, status: "done", objectPath, progress: 100 });
    } catch {
      onChange({ file, status: "error", objectPath: null, progress: 0 });
    }
  }

  return (
    <div
      className={`rounded-lg border p-4 transition-colors ${
        state.status === "done"
          ? "border-emerald-500/50 bg-emerald-950/20"
          : state.status === "error"
          ? "border-rose-500/50 bg-rose-950/10"
          : state.status === "uploading"
          ? "border-amber-500/30 bg-amber-950/10"
          : "border-slate-600 bg-slate-800/50"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-white mb-0.5">{slot.label}</p>
          <p className="text-xs text-gray-500">{slot.hint}</p>
          {state.file && (
            <p className="text-xs text-gray-400 mt-1 truncate">{state.file.name}</p>
          )}
          {state.status === "error" && state.file && state.file.size > 20 * 1024 * 1024 && (
            <p className="text-xs text-rose-400 mt-1">File exceeds 20 MB limit</p>
          )}
          {state.status === "error" && !(state.file && state.file.size > 20 * 1024 * 1024) && (
            <p className="text-xs text-rose-400 mt-1">Upload failed — please try again</p>
          )}
        </div>
        <div className="shrink-0 flex items-center gap-2">
          {state.status === "done" && (
            <span className="text-emerald-400 text-xs font-medium">✓ Uploaded</span>
          )}
          {state.status === "uploading" && (
            <span className="text-amber-400 text-xs">Uploading…</span>
          )}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={state.status === "uploading"}
            className="text-xs px-3 py-1.5 rounded border border-slate-500 text-gray-300 hover:border-emerald-500/50 hover:text-emerald-400 disabled:opacity-50 transition-colors"
          >
            {state.status === "done" ? "Replace" : "Choose file"}
          </button>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}

export default function Apply() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    investmentAmountUsd: "",
    applicant1Name: "",
    applicant2Name: "",
    addressStreet: "",
    addressSuburb: "",
    addressCountry: "",
    addressState: "",
    addressPostcode: "",
    tfnAbnApplicant1: "",
    tfnAbnApplicant2: "",
    phone: "",
    email: "",
    declarationAccepted: false,
  });

  const [uploads, setUploads] = useState<{
    passport: UploadState;
    driversLicense: UploadState;
    bankTransfer: UploadState;
  }>({
    passport: emptyUpload(),
    driversLicense: emptyUpload(),
    bankTransfer: emptyUpload(),
  });

  const anyUploading = Object.values(uploads).some((u) => u.status === "uploading");

  const set = (k: keyof typeof form, v: string | boolean) =>
    setForm((f) => ({ ...f, [k]: v }));

  const units = parseInt(form.investmentAmountUsd, 10) || 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (units < 25000) {
      toast({ title: "Minimum investment is USD $25,000", variant: "destructive" });
      return;
    }
    if (!form.declarationAccepted) {
      toast({ title: "Please accept the declaration to proceed", variant: "destructive" });
      return;
    }
    if (anyUploading) {
      toast({ title: "Please wait for uploads to finish", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch("/api/share-application", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          numberOfUnits: units,
          passportPath: uploads.passport.objectPath ?? undefined,
          driversLicensePath: uploads.driversLicense.objectPath ?? undefined,
          bankTransferPath: uploads.bankTransfer.objectPath ?? undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Submission failed");
      setSubmitted(true);
    } catch (err: any) {
      toast({ title: err.message || "Submission failed", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Application Submitted</h1>
            <p className="text-gray-400 text-sm leading-relaxed">
              Thank you, <strong className="text-white">{form.applicant1Name}</strong>. Your application for{" "}
              <strong className="text-emerald-400">USD ${units.toLocaleString()}</strong> has been received.
            </p>
          </div>
          <div className="bg-slate-800 rounded-lg p-4 text-left space-y-2">
            <p className="text-gray-400 text-xs">Next steps:</p>
            <ol className="text-sm text-gray-300 space-y-1 list-decimal list-inside">
              <li>Transfer funds to the bank account shown on the form</li>
              <li>Email your bank remittance slip to <a href="mailto:contact@spartancapital.com.au" className="text-emerald-400">contact@spartancapital.com.au</a></li>
              <li>Darren will be in touch to complete the process</li>
            </ol>
          </div>
          <a href="/" className="inline-block text-sm text-gray-500 hover:text-gray-300 transition-colors">
            ← Return to home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="border-b border-slate-800 bg-slate-900/50">
        <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-400 tracking-widest font-medium uppercase mb-1">Spartan Capital Management</p>
            <h1 className="text-xl font-bold text-white">VTNAM Sports — Share Application Form</h1>
            <p className="text-gray-500 text-xs mt-0.5">Convertible Notes · VTNAM Sports Ltd · Foreign Direct Investment</p>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-xs text-gray-500">AFSL 514394</p>
            <p className="text-xs text-gray-500">ACN 626 331 217</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-3xl mx-auto px-6 py-8 space-y-8">

        {/* Section A — Investment Amount */}
        <div className="bg-slate-900 rounded-xl border border-slate-700 p-6">
          <SectionHeading letter="A" title="Number of Units & Investment Amount" />
          <p className="text-xs text-gray-500 mb-4">Minimum investment: <strong className="text-white">USD $25,000</strong> · $1 USD per unit</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Investment Amount (USD)" required>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                <Input
                  type="number"
                  min={25000}
                  step={1000}
                  placeholder="25000"
                  value={form.investmentAmountUsd}
                  onChange={(e) => set("investmentAmountUsd", e.target.value)}
                  className="pl-7 bg-slate-800 border-slate-600 text-white placeholder-gray-500"
                  required
                />
              </div>
            </Field>
            <Field label="Number of Units (auto-calculated)">
              <Input
                readOnly
                value={units > 0 ? `${units.toLocaleString()} units` : "—"}
                className="bg-slate-700/50 border-slate-600 text-emerald-400 font-semibold cursor-default"
              />
            </Field>
          </div>
        </div>

        {/* Section B — Applicant Names */}
        <div className="bg-slate-900 rounded-xl border border-slate-700 p-6">
          <SectionHeading letter="B" title="Applicant Name(s)" />
          <p className="text-xs text-gray-500 mb-4">Full legal name. Initials not acceptable for first names. Only legal entities can hold Notes.</p>
          <div className="space-y-4">
            <Field label="Applicant 1 — Full Legal Name" required>
              <Input
                placeholder="e.g. Mr John David Smith"
                value={form.applicant1Name}
                onChange={(e) => set("applicant1Name", e.target.value)}
                className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
                required
              />
            </Field>
            <Field label="Applicant 2 — Full Legal Name or Account Designation (if applicable)">
              <Input
                placeholder="e.g. Ms Jane Smith (or leave blank)"
                value={form.applicant2Name}
                onChange={(e) => set("applicant2Name", e.target.value)}
                className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
              />
            </Field>
          </div>
        </div>

        {/* Section C — Address */}
        <div className="bg-slate-900 rounded-xl border border-slate-700 p-6">
          <SectionHeading letter="C" title="Postal Address" />
          <p className="text-xs text-gray-500 mb-4">All correspondence will be mailed to this address. Valid ID must be presented along with a sophisticated investor certificate.</p>
          <div className="space-y-4">
            <Field label="Street / Number" required>
              <Input
                placeholder="e.g. 123 Collins Street"
                value={form.addressStreet}
                onChange={(e) => set("addressStreet", e.target.value)}
                className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
                required
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Suburb / Town" required>
                <Input
                  placeholder="e.g. Melbourne"
                  value={form.addressSuburb}
                  onChange={(e) => set("addressSuburb", e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
                  required
                />
              </Field>
              <Field label="Country" required>
                <Input
                  placeholder="e.g. Australia"
                  value={form.addressCountry}
                  onChange={(e) => set("addressCountry", e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
                  required
                />
              </Field>
              <Field label="State / Province">
                <Input
                  placeholder="e.g. VIC"
                  value={form.addressState}
                  onChange={(e) => set("addressState", e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
                />
              </Field>
              <Field label="Postcode / ZIP" required>
                <Input
                  placeholder="e.g. 3000"
                  value={form.addressPostcode}
                  onChange={(e) => set("addressPostcode", e.target.value)}
                  className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
                  required
                />
              </Field>
            </div>
          </div>
        </div>

        {/* Section D — TFN / ABN */}
        <div className="bg-slate-900 rounded-xl border border-slate-700 p-6">
          <SectionHeading letter="D" title="Tax File Number (TFN), ABN, or Exemption Category" />
          <p className="text-xs text-gray-500 mb-4">For Australian residents. Quotation of TFN/ABN is not compulsory and will not affect your application.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Applicant 1 — TFN / ABN / Exemption">
              <Input
                placeholder="e.g. 123 456 789"
                value={form.tfnAbnApplicant1}
                onChange={(e) => set("tfnAbnApplicant1", e.target.value)}
                className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
              />
            </Field>
            <Field label="Applicant 2 — TFN / ABN / Exemption">
              <Input
                placeholder="e.g. 987 654 321 (if applicable)"
                value={form.tfnAbnApplicant2}
                onChange={(e) => set("tfnAbnApplicant2", e.target.value)}
                className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
              />
            </Field>
          </div>
        </div>

        {/* Section E — Payment */}
        <div className="bg-slate-900 rounded-xl border border-emerald-500/20 p-6">
          <SectionHeading letter="E" title="Payment Instructions" />
          <p className="text-xs text-gray-400 mb-4">
            Please deposit funds directly to the account below and email your bank remittance slip to{" "}
            <a href="mailto:contact@spartancapital.com.au" className="text-emerald-400">contact@spartancapital.com.au</a>.
          </p>
          <div className="bg-slate-800 rounded-lg p-4 space-y-2 text-sm font-mono">
            {[
              ["Bank", BANK_DETAILS.bank],
              ["Account Name", BANK_DETAILS.accountName],
              ["SWIFT Code", BANK_DETAILS.swift],
              ["Account Number", BANK_DETAILS.account],
              ["Routing Number", BANK_DETAILS.routing],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col sm:flex-row sm:gap-4">
                <span className="text-gray-500 w-36 shrink-0 text-xs">{k}</span>
                <span className="text-white text-xs">{v}</span>
              </div>
            ))}
          </div>
          {units >= 25000 && (
            <div className="mt-3 bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-4 py-2 flex items-center justify-between">
              <span className="text-gray-400 text-sm">Total payable (USD)</span>
              <span className="text-emerald-400 font-bold text-lg">${units.toLocaleString()}</span>
            </div>
          )}
        </div>

        {/* Section F & G — Contact */}
        <div className="bg-slate-900 rounded-xl border border-slate-700 p-6">
          <SectionHeading letter="F–G" title="Contact Details" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Phone (daytime / mobile)" required>
              <Input
                type="tel"
                placeholder="e.g. +61 427 534 959"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
                required
              />
            </Field>
            <Field label="Email Address" required>
              <Input
                type="email"
                placeholder="e.g. investor@example.com"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                className="bg-slate-800 border-slate-600 text-white placeholder-gray-500"
                required
              />
            </Field>
          </div>
        </div>

        {/* Section H — Identity Documents */}
        <div className="bg-slate-900 rounded-xl border border-slate-700 p-6">
          <SectionHeading letter="H" title="Identity & Supporting Documents" />
          <p className="text-xs text-gray-500 mb-4">
            Upload your documents now or email them to{" "}
            <a href="mailto:contact@spartancapital.com.au" className="text-amber-400">contact@spartancapital.com.au</a>{" "}
            — required under Australian AML/CTF legislation before your application can be processed.
            Accepted: JPG, PNG, PDF · Max 20 MB per file.
          </p>
          <div className="space-y-3">
            {UPLOAD_SLOTS.map((slot) => (
              <FileUploadRow
                key={slot.key}
                slot={slot}
                state={uploads[slot.key]}
                onChange={(next) => setUploads((u) => ({ ...u, [slot.key]: next }))}
              />
            ))}
          </div>
        </div>

        {/* Section I — Declaration */}
        <div className="bg-slate-900 rounded-xl border border-slate-700 p-6">
          <SectionHeading letter="I" title="Declaration & Signature" />
          <div className="bg-slate-800 rounded-lg p-4 text-xs text-gray-400 leading-relaxed mb-4">
            By submitting this Application Form, I/We declare that this Application is completed and lodged according to the instructions and declare
            that all details and statements made by me/us are complete and accurate. I/We agree to be bound by the Constitution and shareholders
            agreement of VTNAM Sports Ltd (the Company). I/We represent, warrant and undertake to the Company that our subscription for the above
            Notes will not cause the Company or me/us to violate the laws of Australia or any other jurisdiction which may be applicable to this
            subscription for Notes in the Company. I/We confirm that I/We are a Wholesale or Sophisticated Investor as defined under the Corporations
            Act 2001 (Cth).
          </div>
          <div className="flex items-start gap-3">
            <Checkbox
              id="declaration"
              checked={form.declarationAccepted}
              onCheckedChange={(v) => set("declarationAccepted", !!v)}
              className="mt-0.5 border-slate-500 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
            />
            <label htmlFor="declaration" className="text-sm text-gray-300 cursor-pointer leading-relaxed">
              I/We confirm the above declaration and that all information provided is true and accurate.
              I/We acknowledge this is a wholesale/sophisticated investor offer under the Corporations Act 2001 (Cth).
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-col sm:flex-row items-center gap-4 pb-8">
          <Button
            type="submit"
            disabled={loading || anyUploading || !form.declarationAccepted || units < 25000}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-10 py-3 text-base"
          >
            {loading ? "Submitting…" : anyUploading ? "Waiting for uploads…" : "Submit Application"}
          </Button>
          <p className="text-xs text-gray-500">
            Your application is saved securely. Darren Patterson will contact you within 2 business days.
          </p>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 pt-6 pb-4 text-center">
          <p className="text-xs text-gray-600">
            Spartan Capital Management Pty Ltd · AFSL 514394 · ACN 626 331 217 ·{" "}
            <a href="mailto:contact@spartancapital.com.au" className="text-gray-500 hover:text-gray-300">contact@spartancapital.com.au</a>
          </p>
          <p className="text-xs text-gray-700 mt-1">
            2nd Floor, 192 Xô Viết Nghệ Tĩnh, Phường Hòa Cường, Tp. Đà Nẵng, Da Nang 55000, Vietnam ·{" "}
            <a href="https://wa.me/61427534959" target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-gray-300">+61 427 534 959 (WhatsApp)</a>{" "}·{" "}
            <a href="https://zalo.me/840776901763" target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-gray-300">+84 077 690 1763 (Zalo)</a>
          </p>
          <p className="text-xs text-gray-700 mt-1">
            This offer is available to Wholesale/Sophisticated Investors only under the Corporations Act 2001 (Cth). Not financial advice.
          </p>
        </div>
      </form>
    </div>
  );
}
