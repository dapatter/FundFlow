with open('artifacts/ethereal-ai/src/pages/PitchDeck.tsx', 'r') as f:
    content = f.read()

content = content.replace("A$12M bridge. Cornerstone Series A behind it.", "Institutional AI-Infrastructure Gateway.")
content = content.replace("A$12M CURRENT BRIDGE", "US$15-25M SPV TARGET")
content = content.replace("Carries Ethereal.AI from pilot to Chair Capital Series A close.", "Redeemable cumulative preferred equity with credit-style underwriting.")
content = content.replace("A$112M CHAIR MOU", "A$1-2M HOLDCO NOTE")
content = content.replace("Cornerstone commitment provides a defined exit for Bridge investors.", "Unsecured HoldCo entry point ahead of potential equity rounds.")
content = content.replace("THE BRIDGE EXIT (OPTIONALITY)", "STRUCTURE & SECURITY")
content = content.replace("Loan-note repayment at up to 2× OR conversion into up to 50% of Chair Capital's equity, at Chair's discretion.", "Share pledge & waterfall structuring. Mandatory redemption at month 36 or refinance/hall sale.")
content = content.replace('£2.1B CHAIR CAPITAL AUM', 'TIER-1 INSTITUTIONAL AUM')
content = content.replace('<span className="text-accent font-bold text-2xl">A$12M</span>\n            <span className="text-white text-lg tracking-widest">TOTAL BRIDGE ROUND</span>', '<span className="text-accent font-bold text-2xl">US$15-25M</span>\n            <span className="text-white text-lg tracking-widest">SPV TARGET</span>')
content = content.replace("within 12–20 weeks of bridge close.", "within 12–20 weeks of close.")
content = content.replace("6–9 months of bridge close;", "6–9 months of close;")
content = content.replace('<span className="text-accent font-bold text-2xl">A$12M</span>\n            <span className="text-white text-lg tracking-widest">TOTAL BRIDGE ROUND</span> ', '<span className="text-accent font-bold text-2xl">US$15-25M</span>\n            <span className="text-white text-lg tracking-widest">SPV TARGET</span> ')
content = content.replace('<span className="text-accent font-bold text-2xl">A$12M</span>', '<span className="text-accent font-bold text-2xl">US$15-25M</span>')
content = content.replace('TOTAL BRIDGE ROUND', 'SPV TARGET')


with open('artifacts/ethereal-ai/src/pages/PitchDeck.tsx', 'w') as f:
    f.write(content)
