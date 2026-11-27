with open('artifacts/ethereal-ai/src/pages/PitchDeck.tsx', 'r') as f:
    content = f.read()

# exact match for slide 12
old_s12 = """<h2 className="text-4xl font-bold text-white mb-12 tracking-tight">The Investment Opportunity: <br/><span className="text-muted-foreground">A$12M bridge. Cornerstone Series A behind it.</span></h2>
          <div className="grid md:grid-cols-2 gap-8 mb-12">
            <div className="bg-black border border-white/10 p-8 shadow-[0_0_20px_rgba(255,255,255,0.02)]">
              <h3 className="font-mono text-white font-bold text-xl mb-4 uppercase tracking-wide">A$12M CURRENT BRIDGE</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Carries Ethereal.AI from pilot to Chair Capital Series A close.</p>
            </div>
            <div className="bg-black border border-accent/20 p-8 shadow-[0_0_30px_rgba(59,130,246,0.1)]">
              <h3 className="font-mono text-white font-bold text-xl mb-4 uppercase tracking-wide">A$112M CHAIR MOU</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Cornerstone commitment provides a defined exit for Bridge investors.</p>
            </div>
          </div>
          <div className="border border-white/10 bg-black p-6 flex gap-6 items-center relative overflow-hidden group">
            <div className="absolute top-0 right-0 h-full w-2 bg-accent" />
            <div className="w-12 h-12 bg-white/5 flex items-center justify-center font-mono font-bold text-xl text-white">?</div>
            <div>
              <h3 className="font-mono text-white font-bold mb-2">THE BRIDGE EXIT (OPTIONALITY)</h3>
              <p className="text-sm text-white leading-relaxed relative z-10">Loan-note repayment at up to 2× OR conversion into up to 50% of Chair Capital's equity, at Chair's discretion.</p>
            </div>
          </div>"""

new_s12 = """<h2 className="text-4xl font-bold text-white mb-12 tracking-tight">The Investment Opportunity: <br/><span className="text-muted-foreground">Institutional AI-Infrastructure Gateway.</span></h2>
          <div className="grid md:grid-cols-2 gap-8 mb-12">
            <div className="bg-black border border-white/10 p-8 shadow-[0_0_20px_rgba(255,255,255,0.02)]">
              <h3 className="font-mono text-white font-bold text-xl mb-4 uppercase tracking-wide">US$15-25M SPV TARGET</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Redeemable cumulative preferred equity with credit-style underwriting.</p>
            </div>
            <div className="bg-black border border-accent/20 p-8 shadow-[0_0_30px_rgba(59,130,246,0.1)]">
              <h3 className="font-mono text-white font-bold text-xl mb-4 uppercase tracking-wide">A$1-2M HOLDCO NOTE</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">Unsecured HoldCo entry point ahead of potential equity rounds.</p>
            </div>
          </div>
          <div className="border border-white/10 bg-black p-6 flex gap-6 items-center relative overflow-hidden group">
            <div className="absolute top-0 right-0 h-full w-2 bg-accent" />
            <div className="w-12 h-12 bg-white/5 flex items-center justify-center font-mono font-bold text-xl text-white">?</div>
            <div>
              <h3 className="font-mono text-white font-bold mb-2">STRUCTURE & SECURITY</h3>
              <p className="text-sm text-white leading-relaxed relative z-10">Share pledge & waterfall structuring. Mandatory redemption at month 36 or refinance/hall sale.</p>
            </div>
          </div>"""

content = content.replace(old_s12, new_s12)

# Also fix the Chair Capital mention on slide 15
content = content.replace("alongside a £2.1B cornerstone investor", "alongside Tier-1 institutional validation")

with open('artifacts/ethereal-ai/src/pages/PitchDeck.tsx', 'w') as f:
    f.write(content)
