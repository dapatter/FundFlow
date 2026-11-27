import re

with open('artifacts/ethereal-ai/src/pages/Home.tsx', 'r') as f:
    content = f.read()

# Replace plain background in hero with radial gradient background
content = content.replace(
    '''<section className="pt-24 pb-20 md:pt-32 md:pb-28 px-4 relative overflow-hidden">
          <div className="absolute inset-0 z-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />''',
    '''<section className="pt-24 pb-20 md:pt-32 md:pb-28 px-4 relative overflow-hidden">
          <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.15)_0%,transparent_60%)]" />
          <div className="absolute inset-0 z-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)', backgroundSize: '32px 32px' }} />'''
)

# Replace plain background in gateway
content = content.replace(
    '''<div className="absolute inset-0 z-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />''',
    '''<div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.15)_0%,transparent_60%)]" />
        <div className="absolute inset-0 z-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)', backgroundSize: '32px 32px' }} />'''
)

# Gateway box
content = content.replace(
    '''<div className="max-w-xl w-full border border-white/10 bg-card p-8 md:p-12 shadow-2xl relative z-10">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-muted to-accent" />
          <div className="flex justify-center mb-8">
            <Anchor className="w-10 h-10 text-muted-foreground" />
          </div>''',
    '''<div className="max-w-xl w-full border border-accent/20 bg-black/60 backdrop-blur-md p-8 md:p-12 shadow-[0_0_50px_rgba(59,130,246,0.1)] relative z-10">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-accent to-blue-400" />
          <div className="flex justify-center mb-8">
            <div className="w-16 h-16 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center shadow-[0_0_20px_rgba(59,130,246,0.2)]">
              <Anchor className="w-8 h-8 text-accent" />
            </div>
          </div>'''
)

# Hero Title
content = content.replace(
    '''<h1 className="text-4xl md:text-5xl lg:text-6xl font-serif text-white leading-[1.1] mb-8 max-w-4xl">
              Institutional AI-Infrastructure<br className="hidden md:block" /> Investment Gateway
            </h1>''',
    '''<h1 className="text-4xl md:text-5xl lg:text-6xl font-serif text-white leading-[1.1] mb-8 max-w-4xl">
              Institutional AI-Infrastructure<br className="hidden md:block" /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-blue-300">Investment Gateway</span>
            </h1>'''
)

# Primary Button
content = content.replace(
    '''<Button
                onClick={() => document.getElementById('data-room')?.scrollIntoView({ behavior: 'smooth' })}
                className="h-12 px-8 font-mono text-sm uppercase tracking-widest rounded-none bg-white text-black hover:bg-white/90 w-full sm:w-auto"
              >
                Access Data Room
              </Button>''',
    '''<Button
                onClick={() => document.getElementById('data-room')?.scrollIntoView({ behavior: 'smooth' })}
                className="h-12 px-8 font-mono text-sm uppercase tracking-widest rounded-none bg-white text-black hover:bg-white/90 w-full sm:w-auto shadow-[0_0_20px_rgba(255,255,255,0.3)] transition-all hover:shadow-[0_0_30px_rgba(255,255,255,0.5)]"
              >
                Access Data Room
              </Button>'''
)

# Primary opportunity box
content = content.replace(
    '''<div className="border border-white/10 bg-background p-8 md:p-10 relative group hover:border-accent/40 transition-colors">
                <div className="absolute top-0 left-0 right-0 h-1 bg-accent/80" />''',
    '''<div className="border border-accent/30 bg-black/40 backdrop-blur-sm p-8 md:p-10 relative group hover:border-accent/60 transition-colors shadow-[0_0_30px_rgba(59,130,246,0.05)] hover:shadow-[0_0_40px_rgba(59,130,246,0.1)]">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-accent to-cyan-400" />'''
)


# Secondary opportunity box
content = content.replace(
    '''<div className="border border-white/10 bg-black p-8 md:p-10 group hover:border-white/30 transition-colors">''',
    '''<div className="border border-white/10 bg-black/40 backdrop-blur-sm p-8 md:p-10 group hover:border-white/30 transition-colors shadow-[0_0_20px_rgba(255,255,255,0.02)]">'''
)


# Waterfall adjustments
content = content.replace(
    '''<div className="border border-accent/40 bg-accent/5 p-4 relative z-10 shadow-[0_0_15px_rgba(59,130,246,0.05)]">''',
    '''<div className="border border-accent/40 bg-accent/10 p-4 relative z-10 shadow-[0_0_20px_rgba(59,130,246,0.15)]">'''
)


# Waterfall Arrows
content = content.replace(
    '''<ArrowDown className="absolute top-2 w-4 h-4 text-white/50 bg-background" />''',
    '''<ArrowDown className="absolute top-2 w-4 h-4 text-white/50 bg-[#060a14]" />'''
)
content = content.replace(
    '''<ArrowDown className="absolute top-2 w-4 h-4 text-accent bg-background" />''',
    '''<ArrowDown className="absolute top-2 w-4 h-4 text-accent bg-[#060a14]" />'''
)


with open('artifacts/ethereal-ai/src/pages/Home.tsx', 'w') as f:
    f.write(content)

