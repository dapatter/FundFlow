import re

with open('artifacts/ethereal-ai/src/pages/PitchDeck.tsx', 'r') as f:
    content = f.read()

content = content.replace(
    'BRIDGE TO SERIES A', 
    'PRIVATE MARKET OFFERING'
)

content = content.replace(
    '''<div className="text-white font-bold text-lg">Bridge A$12M</div>''',
    '''<div className="text-white font-bold text-lg">US$15-25M</div>'''
)

content = content.replace(
    '''<div className="text-muted-foreground mb-2 text-xs font-bold tracking-widest">ROUND</div>''',
    '''<div className="text-muted-foreground mb-2 text-xs font-bold tracking-widest">SPV TARGET</div>'''
)

content = content.replace(
    '''<div className="text-white font-bold text-lg">Chair Capital · A$112M MoU</div>''',
    '''<div className="text-white font-bold text-lg">Preferred Equity</div>'''
)

content = content.replace(
    '''<div className="text-muted-foreground mb-2 text-xs font-bold tracking-widest">CORNERSTONE</div>''',
    '''<div className="text-muted-foreground mb-2 text-xs font-bold tracking-widest">INSTRUMENT</div>'''
)

content = content.replace(
    '''<p className="text-sm text-muted-foreground">UK first; Chair Capital ring-fences A$57M</p>''',
    '''<p className="text-sm text-muted-foreground">UK first; International expansion</p>'''
)

content = content.replace(
    '''<h3 className="font-mono text-white font-bold text-xl mb-3">A$112M CHAIR CAPITAL MOU</h3>''',
    '''<h3 className="font-mono text-white font-bold text-xl mb-3">INSTITUTIONAL VALIDATION</h3>'''
)

content = content.replace(
    '''<p className="text-sm text-muted-foreground leading-relaxed">Completed comprehensive diligence. VCM (Validation Capital Model) clears their 25% IRR hurdle at our 29.9% base case.</p>''',
    '''<p className="text-sm text-muted-foreground leading-relaxed">Underwritten on contract duration and structural facility economics.</p>'''
)

content = content.replace(
    '''Chair Capital's institutional DCF base case, validated to a 29.9% IRR, above the firm's 25% institutional hurdle.''',
    '''Asset-backed DCF model structured on 36-month terms, high switching costs, and cumulative agency adoption.'''
)

content = content.replace(
    '''<div className="text-5xl font-mono font-bold text-accent mb-3 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]">29.9%</div>
              <div className="text-sm font-mono text-muted-foreground uppercase tracking-widest font-bold">Base Case IRR</div>''',
    '''<div className="text-5xl font-mono font-bold text-accent mb-3 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]">~80%</div>
              <div className="text-sm font-mono text-muted-foreground uppercase tracking-widest font-bold">Target LVR</div>'''
)

content = content.replace(
    '''<h2 className="text-4xl font-bold text-white mb-12 tracking-tight">The Investment Opportunity: <br/><span className="text-muted-foreground">A$12M bridge. Cornerstone Series A behind it.</span></h2>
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
          </div>''',
    '''<h2 className="text-4xl font-bold text-white mb-12 tracking-tight">The Investment Opportunity: <br/><span className="text-muted-foreground">Institutional AI-Infrastructure Gateway.</span></h2>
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
          </div>'''
)

content = content.replace(
    '''<span className="text-accent font-bold text-2xl">A$12M</span> / BRIDGE TARGET''',
    '''<span className="text-accent font-bold text-2xl">US$15-25M</span> / SPV TARGET'''
)

with open('artifacts/ethereal-ai/src/pages/PitchDeck.tsx', 'w') as f:
    f.write(content)
