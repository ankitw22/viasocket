"""Adds the "Build the AI agent your product needs." section to both home pages.
usage: patch.py <public dir> <models svg dir>   (edits new-home/index.html, styles.css, main.js, home-b/index.html, homepage.md; adds new-home/assets/models/*.svg)"""
import sys,re,os,shutil
P,G=sys.argv[1:3]
NAME={'claude':'Claude','openai':'OpenAI','gemini':'Gemini','mistral':'Mistral','deepseek':'DeepSeek'}
os.makedirs(P+'/new-home/assets/models',exist_ok=True)
for k in NAME: shutil.copyfile(f'{G}/{k}.svg',f'{P}/new-home/assets/models/{k}.svg')
H='Build the AI agent your product needs.'
L='Choose the model, write its instructions and give it tools. We run it.'
A=[('Support agent','claude','answers order questions','asks before a refund','''<div class="aib-ch"><p class="aib-me">Where is order 981?</p><p class="aib-an">It is four days late. I asked our team to refund the $12 delivery fee.</p><div class="aib-ask"><p><b>Refund $12 to Maya?</b><span>Email to your team</span></p><span class="aib-ok">Approve</span><span class="aib-no">Decline</span></div></div>'''),
('Research agent','gemini','reads websites','writes the report','<div class="aib-dc"><p class="aib-ti">What rivals charge for a team plan</p><ul class="aib-bars">'+''.join(f'<li><span>{n}</span><i style="width:{w}%"></i><b>${p}</b></li>' for n,p,w in [('Northwind',49,84),('Globex',39,67),('Lumen',29,50),('Your plan',25,43)])+'</ul><p class="aib-sm">Read from 3 pricing pages today.</p></div>'),
('Sales agent','openai','prepares every call','remembers each customer','<div class="aib-dc"><p class="aib-ti">Call with Harbor at 3 PM</p><ul class="aib-nt"><li><b>Last time</b><span>They asked for single sign‑on.</span></li><li><b>Since then</b><span>12 new people joined their account.</span></li><li><b>Next step</b><span>Offer the yearly plan.</span></li></ul></div>'),
('Billing agent','mistral','finds late invoices','drafts the reminders','<div class="aib-dc"><p class="aib-ti">Late invoices</p><ul class="aib-inv">'+''.join(f'<li><span>{n}</span><em>{d} days late</em><b>{a}</b></li>' for n,d,a in [('Acme',12,'$2,400'),('Lumen',8,'$960'),('Globex',5,'$1,150')])+'</ul><p class="aib-sm">3 reminders drafted. Nothing is sent yet.</p></div>')]
im=lambda k:f'<img src="/new-home/assets/models/{k}.svg" alt="" width="24" height="24">'
on=lambda i:' on' if i==0 else ''
nl='\n          '
SEN=nl.join(f'<p class="aib-s{on(i)}">A <u>{a[0][0].lower()+a[0][1:]}</u> on <button type="button" data-m="{a[1]}" title="Change the model">{im(a[1])}<span>{NAME[a[1]]}</span></button> that <u>{a[2]}</u> and <u>{a[3]}</u>.</p>' for i,a in enumerate(A))
VIS=nl.join(f'<div class="aib-v{on(i)}"><p class="aib-bar"><b>{a[0]}</b><span class="aib-mo">{im(a[1])}<span>{NAME[a[1]]}</span></span></p>{a[4]}</div>' for i,a in enumerate(A))
TK=''.join(f'<button type="button" data-i="{i}" aria-label="{a[0]}" aria-pressed="{"false" if i else "true"}"><i></i></button>' for i,a in enumerate(A))
def body(href,btn): return f'''<div class="aib-hd"><h2{' class="h2" id="h-aib"' if btn=='btn' else ''}>{H}</h2><p>{L}</p></div>
    <div class="aib" id="aib">
      <div class="aib-l">
        <div class="aib-sen">
          {SEN}
        </div>
        <div class="aib-tk" role="group" aria-label="Example agents">{TK}</div>
      </div>
      <div class="aib-r">
          {VIS}
      </div>
    </div>
    <p class="aib-go"><a class="{btn}" href="{href}">Explore AI agents <span aria-hidden="true">→</span></a></p>'''
CSS='''.aib-hd { margin-bottom: clamp(40px, 5vw, 60px); text-align: center; }
.aib-hd h2 { max-width: none; margin-inline: auto; text-wrap: balance; }
.aib-hd p { margin: 16px 0 0; font-size: 18px; line-height: 1.5; color: var(--ink-2); text-wrap: balance; }
.aib { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr); overflow: hidden; border: 1px solid var(--line-2); border-radius: var(--aib-r, 0px); background: var(--win); box-shadow: var(--sh-win); color: var(--ink); text-align: left; }
.aib p, .aib ul { margin: 0; padding: 0; list-style: none; }
.aib button { padding: 0; font: inherit; color: inherit; cursor: pointer; }
.aib button:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
.aib-l { display: flex; flex-direction: column; justify-content: space-between; gap: 40px; padding: clamp(28px, 4vw, 56px); }
/* the four sentences, and the four pictures, share one cell each, so the box never changes height */
.aib-sen, .aib-r { display: grid; }
.aib-s, .aib-v { grid-area: 1 / 1; min-width: 0; visibility: hidden; opacity: 0; transition: opacity 0.35s, visibility 0.35s; }
.aib .on { visibility: visible; opacity: 1; }
.aib-s { font-size: var(--aib-f, clamp(31px, 3.75vw, 53px)); font-weight: 600; letter-spacing: -0.036em; line-height: 1.2; color: var(--ink-3); }
.aib-s u { text-decoration: none; color: var(--ink); }
.aib .aib-s button { display: inline-flex; align-items: center; gap: 0.2em; padding: 0 0.22em 0 0.14em; border: 1px solid var(--line-3); border-radius: var(--aib-r2, 0px); background: var(--win-2); color: var(--ink); font-weight: 600; letter-spacing: inherit; line-height: 1.14; }
.aib .aib-s button:hover { border-color: var(--ink); }
.aib img { flex: none; display: block; width: 24px; height: 24px; padding: 3px; border-radius: var(--aib-r3, 0px); background: #fff; }
.aib-s img { width: 0.8em; height: 0.8em; padding: 0.1em; }
.aib-tk { display: flex; gap: 8px; }
.aib-tk button { width: 44px; height: 28px; border: 0; background: none; }
.aib-tk i { display: block; height: 3px; background: var(--line-3); }
.aib-tk button:hover i { background: var(--ink-3); }
.aib-tk [aria-pressed="true"] i { background: var(--ink); }
.aib-r { border-left: 1px solid var(--line-2); background: var(--s2); }
.aib-v { display: flex; flex-direction: column; }
.aib-bar { display: flex; align-items: center; justify-content: space-between; height: 60px; border-bottom: 1px solid var(--line-2); font-size: 15px; }
.aib .aib-bar { padding: 0 28px; }
.aib-bar b { font-weight: 600; }
.aib-mo { display: flex; align-items: center; gap: 9px; color: var(--ink-2); }
.aib-ch, .aib-dc { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 18px; min-height: 372px; padding: 36px 28px; font-size: 17px; line-height: 1.45; }
.aib .aib-me, .aib .aib-an { padding: 11px 16px; border-radius: var(--aib-r2, 0px); }
.aib-me { align-self: flex-end; background: var(--btn-bg); color: var(--btn-ink); }
.aib-an { align-self: flex-start; max-width: 92%; border: 1px solid var(--line-2); background: var(--win); }
.aib-ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 14px; padding: 16px; border: 1px solid var(--line-3); border-radius: var(--aib-r2, 0px); background: var(--win); }
.aib-ask p { flex: 1 1 170px; display: grid; }
.aib-ask b { font-weight: 600; }
.aib-ask p span, .aib-sm { font-size: 15px; color: var(--ink-2); }
.aib-ok, .aib-no { padding: 8px 14px; border: 1px solid var(--line-2); border-radius: var(--aib-r3, 0px); font-size: 14px; font-weight: 500; }
.aib-ok { border-color: var(--btn-bg); background: var(--btn-bg); color: var(--btn-ink); }
.aib-ti { font-size: 21px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.25; }
.aib .aib-bars { display: grid; gap: 14px; margin: 6px 0; }
.aib-bars li { display: grid; grid-template-columns: 92px minmax(0, 1fr) 40px; gap: 12px; align-items: center; font-size: 15px; }
.aib-bars i { height: 22px; border-radius: var(--aib-r3, 0px); background: var(--ink-3); opacity: 0.5; }
.aib-bars li:last-child i { background: var(--ink); opacity: 1; }
.aib-bars b { font-weight: 500; text-align: right; }
.aib-nt li, .aib-inv li { padding: 15px 0; border-top: 1px solid var(--line-2); }
.aib-nt li { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 12px; }
.aib-nt b { font-size: 15px; font-weight: 400; line-height: 1.65; color: var(--ink-2); }
.aib-inv li { display: flex; gap: 16px; align-items: baseline; }
.aib-inv span { flex: 1; font-weight: 500; }
.aib-inv em { font-style: normal; font-size: 15px; color: var(--ink-2); }
.aib-inv b { width: 68px; text-align: right; font-weight: 500; font-variant-numeric: tabular-nums; }
.aib-go { margin: 44px 0 0; text-align: center; }
@media (max-width: 900px) { .aib { grid-template-columns: minmax(0, 1fr); } .aib-r { border-left: 0; border-top: 1px solid var(--line-2); } }
@media (max-width: 600px) { .aib-l { gap: 26px; padding: 26px 20px 18px; } .aib .aib-bar { padding: 0 20px; } .aib-ch, .aib-dc { min-height: 330px; padding: 28px 20px; font-size: 16px; } .aib-ask p { flex-basis: 100%; } .aib-go .btn { width: 100%; justify-content: center; } }
@media (prefers-reduced-motion: reduce) { .aib-s, .aib-v { transition: none; } }
'''
JS='''  // AI agents: the sentence and the picture beside it change together. A click or a tap stops the changing.
  (function () {
    var box = document.getElementById('aib');
    if (!box) return;
    var names = { claude: 'Claude', openai: 'OpenAI', gemini: 'Gemini', mistral: 'Mistral', deepseek: 'DeepSeek' };
    var keys = Object.keys(names), at = 0, stop = false, seen = false;
    var all = function (s) { return [].slice.call(box.querySelectorAll(s)); };
    var lines = all('.aib-s'), pics = all('.aib-v'), ticks = all('.aib-tk button');
    var show = function (n) {
      at = n;
      [lines, pics].forEach(function (l) { l.forEach(function (e, i) { e.classList.toggle('on', i === n); }); });
      ticks.forEach(function (e, i) { e.setAttribute('aria-pressed', i === n); });
    };
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      stop = true;
      if (b.dataset.i) { show(+b.dataset.i); return; }
      var k = keys[(keys.indexOf(b.dataset.m) + 1) % keys.length];
      b.dataset.m = k;
      [b, pics[at].querySelector('.aib-mo')].forEach(function (x) {
        x.querySelector('img').src = '/new-home/assets/models/' + k + '.svg';
        x.querySelector('span').textContent = names[k];
      });
    });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; }, { threshold: 0.3 }).observe(box);
    setInterval(function () { if (!stop && seen && !document.hidden && !box.matches(':hover, :focus-within')) show((at + 1) % lines.length); }, 4500);
  })();
'''
def sub(t,o,n):
    assert t.count(o)==1,(o[:80],t.count(o)); return t.replace(o,n)
rd=lambda p:open(p,encoding='utf-8',newline='').read()
def wr(p,t): open(p,'w',encoding='utf-8',newline='').write(t)
def bump(t,f):
    m=re.findall(re.escape(f)+r'\?v=(\d+)',t); assert len(m)==1,(f,m); return t.replace(f'{f}?v={m[0]}',f'{f}?v={int(m[0])+1}')
# Version A
p=P+'/new-home/index.html';t=rd(p); assert 'id="ai-agents"' not in t
S=f'''<!-- AI agents: one sentence and one picture, linked to /ai-agents -->
<section class="sec" id="ai-agents" aria-labelledby="h-aib">
  <div class="wrap">
    {body('https://viasocket.com/ai-agents','btn')}
  </div>
</section>

'''
t=sub(t,'<!-- 3 · Sample prompts',S+'<!-- 3 · Sample prompts')
wr(p,bump(bump(t,'styles.css'),'main.js'))
p=P+'/new-home/styles.css';t=rd(p); wr(p,t.rstrip('\n')+'\n\n/* ---------- AI agents: a sentence and a picture that change together ---------- */\n'+CSS)
p=P+'/new-home/main.js';t=rd(p); i=t.rindex('})();'); wr(p,t[:i].rstrip('\n')+'\n\n'+JS+'\n'+t[i:])
# Version B: rounded like the rest of that page
p=P+'/home-b/index.html';t=rd(p); assert 'id="ai-agents"' not in t
S=f'''<section id="ai-agents" class="rv">
    {body('/ai-agents','btn solid')}
</section>

'''
t=sub(t,'<section id="prompts" class="rv">',S+'<section id="prompts" class="rv">')
n=re.search(r'<a href="#prompts"><b>07</b>.*?</a>\n(.*?\n)*?(?=\s*</div>)',t).group(0)
t=sub(t,n,'<a href="#ai-agents"><b>07</b>AI agents</a>\n    '+re.sub(r'<b>0(\d)</b>',lambda m:f'<b>{int(m.group(1))+1:02d}</b>',n))
t=sub(t,'</style>','/* AI agents */\n#ai-agents{--aib-r:16px;--aib-r2:12px;--aib-r3:6px;--aib-f:clamp(28px,2.55vw,38px)}\n'+CSS+'</style>') if t.count('</style>')==1 else t[:(j:=t.index('</style>'))]+'/* AI agents */\n#ai-agents{--aib-r:16px;--aib-r2:12px;--aib-r3:6px;--aib-f:clamp(28px,2.55vw,38px)}\n'+CSS+t[j:]
i=t.rindex('</script>'); wr(p,t[:i].rstrip('\n')+'\n'+JS+t[i:])
# The text version of the home page
p=P+'/homepage.md';t=rd(p)
wr(p,sub(t,'## Security and compliance\n',f'''## AI agents

Build the AI agent your product needs. Choose the model (Claude, OpenAI, Gemini, Mistral, DeepSeek and more), write its instructions and give it tools. viaSocket runs it. More: https://viasocket.com/ai-agents

## Security and compliance
'''))
# The docs row for the new section
p=P+'/../docs/modules/01-homepage.md'
if os.path.exists(p):
    t=rd(p); o='| `#prompts` | Six sample-prompt buttons'
    t=sub(t,o,'| `#ai-agents` | "Build the AI agent your product needs.": four example agents. A sentence (`.aib-s`) names the agent and its model, and the picture beside it (`.aib-v`) shows it at work. Links to `/ai-agents`. Model icons are in `public/new-home/assets/models/` | the pair changes every 4.5 seconds while on screen. It pauses on hover and focus and stops after a click. The model button moves to the next model; the short lines choose the agent. Version B has the same section. Built in this repo on 2026-12-29, so a `viasocket-site` export removes it unless it is added there first |\n'+o)
    wr(p,t)
