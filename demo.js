// The live demos. Sample apps only: nothing here looks at the visitor's PC.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = ms => new Promise(r => setTimeout(r, ms));

  // Squarified treemap: rows that keep plates close to square.
  function squarify(items, x, y, w, h, out) {
    items = items.slice(); let left = items.reduce((t,i) => t+i.s, 0);
    while (items.length) {
      const short = Math.min(w,h), scale = w*h/left;
      let row = [], sum = 0, worst = Infinity;
      while (items.length) {
        const s = sum + items[0].s, thick = s*scale/short;
        const bad = Math.max(...[...row, items[0]].map(i => { const l = i.s*scale/thick; return Math.max(l/thick, thick/l); }));
        if (row.length && bad > worst) break;
        row.push(items.shift()); sum = s; worst = bad;
      }
      const thick = sum*scale/short; let p = 0;
      row.forEach(i => {
        const l = i.s/sum*short;
        out[i.n] = w >= h ? [x, y+p, thick, l] : [x+p, y, l, thick]; p += l;
      });
      if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
      left -= sum;
    }
  }

  // Plates are kept and moved, so a change of size can glide.
  function board(map, tag, draw) {
    const plates = {};
    const add = (id, name, kind) => {
      const e = document.createElement(tag);
      e.className = 'p chamfer ' + kind;
      if (tag === 'button') e.type = 'button';
      e.innerHTML = '<b class="steel"></b><i></i>';
      e.firstChild.textContent = name;
      map.append(e);
      // Width of the name per pixel of font size, measured, so labels fit in any font.
      const probe = document.createElement('span'); probe.className = 'steel';
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:100px';
      document.body.append(probe);
      const wide = s => { probe.textContent = s; return probe.offsetWidth/100; };
      e.wide = wide(name); e.word = Math.max(...name.split(' ').map(wide)); probe.remove();
      return plates[id] = e;
    };
    const place = (id, [x,y,w,h], text) => {
      const e = plates[id], g = 1.5, pw = Math.max(0,w-2*g), ph = Math.max(0,h-2*g);
      const wide = fs => pw >= e.wide*fs+25, narrow = fs => pw >= e.word*fs+21;
      // Large plates get large names, small ones break the name over two lines, the smallest stay blank.
      const fs = wide(21) && ph > 64 ? 21 : 15, one = wide(fs) && ph > fs*2.2+12, two = !one && narrow(fs) && ph > fs*3.4+14;
      const s = e.style; s.left = x+g+'px'; s.top = y+g+'px'; s.width = pw+'px'; s.height = ph+'px';
      s.setProperty('--fs', fs+'px'); s.setProperty('--cut', Math.min(16,pw/4,ph/4)+'px');
      e.classList.toggle('mute', !one && !two); e.classList.toggle('two', two);
      e.lastChild.textContent = text;
    };
    let w0 = 0;
    new ResizeObserver(() => {
      if (!map.clientWidth || map.clientWidth === w0) return; w0 = map.clientWidth;
      map.classList.add('still'); draw(); map.offsetWidth; map.classList.remove('still');
    }).observe(map);
    return {plates, add, place};
  }

  function count(el, from, to, show) {
    if (calm.matches) { el.textContent = show(to); return; }
    const t0 = performance.now();
    const step = t => { const f = Math.min(1,Math.max(0,(t-t0)/350)); el.textContent = show(from+(to-from)*f); if (f < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  const svg = (map, cls, w, h, inner) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg','svg');
    e.setAttribute('class',cls); e.setAttribute('width',w); e.setAttribute('height',h); e.setAttribute('viewBox',`0 0 ${w} ${h}`);
    e.innerHTML = inner; map.append(e); return e;
  };

  const teller = root => {
    const q = c => root.querySelector('.'+c), btn = q('go');
    return (st, sub, bt, bs, mode) => {
      q('st').textContent = st; q('sub').textContent = sub; q('bt').textContent = bt; q('bs').textContent = bs; btn.dataset.mode = mode;
    };
  };

  const demos = {
    // Ram-Ming: hit the idle apps, and their memory gets packed.
    ram(root) {
      const map = root.querySelector('.map'), btn = root.querySelector('.go'), num = root.querySelector('.num'), say = teller(root);
      const START = () => ({
        win:2200, packed:370, free:870,
        apps:[
          {n:'Web browser',s:1600,k:'use'},{n:'Photo editor',s:910,k:'idle'},{n:'Team chat',s:620,k:'idle'},
          {n:'Game launcher',s:480,k:'idle'},{n:'Music',s:340,k:'use'},{n:'Mail',s:260,k:'cool'},
          {n:'Notes',s:190,k:'idle'},{n:'Cloud sync',s:160,k:'idle'}]
      });
      let m = START();
      const size = mb => mb >= 1000 ? (mb/1000).toFixed(1)+' GB' : Math.round(mb)+' MB', gb = mb => (mb/1000).toFixed(1);
      const {plates, add, place} = board(map, 'div', draw);
      add('win','Windows & shared','win'); add('packed','Packed','packed');
      m.apps.forEach(a => add(a.n, a.n, a.k)); add('free','FREE','free');

      function draw() {
        const W = map.clientWidth, H = map.clientHeight, tall = W < 520;
        const apps = m.apps.reduce((t,a) => t+a.s, 0), total = m.win+m.packed+apps+m.free;
        const long = tall ? H : W, box = {}; let at = 0;
        const strip = v => { const l = v/total*long, r = tall ? [0,at,W,l] : [at,0,l,H]; at += l; return r; };
        box.win = strip(m.win); box.packed = strip(m.packed);
        squarify([...m.apps].sort((a,b) => b.s-a.s), ...strip(apps), box);
        box.free = strip(m.free);
        const value = {win:m.win, packed:m.packed, free:m.free}; m.apps.forEach(a => value[a.n] = a.s);
        for (const id in box) place(id, box[id], size(value[id]));
      }

      async function ram(app) {
        const e = plates[app.n];
        const x = e.offsetLeft, y = e.offsetTop + e.offsetHeight*.55, tilt = 3;
        const ship = svg(map, 'ship', 202, 38, '<path fill="#FF5A26" opacity=".6" d="M0 20 120 10v18z"/><path fill="#F2F5F7" d="M116 3 168 0l12 12 22 10-26 14h-52z"/>');
        await ship.animate(
          [{transform:`translate(-210px,${y+14}px) rotate(${-tilt}deg)`},{transform:`translate(${x-176}px,${y-19}px) rotate(0deg)`}],
          {duration:430, easing:'cubic-bezier(.5,0,.9,.6)', fill:'forwards'}).finished;

        let rays = '';
        for (let i = 0; i < 12; i++) rays += `<path d="M34 0h${14+(i%3)*8}" transform="translate(80 80) rotate(${i*30+8})"/>`;
        const spark = svg(map, 'spark', 160, 160, `<g stroke="#F2F5F7" stroke-width="4" stroke-linecap="round">${rays}</g>`);
        spark.animate([{transform:`translate(${x-60}px,${y-80}px) scale(.35)`,opacity:1},{transform:`translate(${x-60}px,${y-80}px) scale(1.15)`,opacity:0}],
          {duration:420, easing:'ease-out', fill:'forwards'}).finished.then(() => spark.remove());
        e.classList.add('hit');
        ship.animate([{opacity:1},{opacity:0}], {duration:260, fill:'forwards'}).finished.then(() => ship.remove());
        await e.animate([{transform:'none'},{transform:'translateX(10px)'},{transform:'none'}], {duration:200, easing:'ease-out'}).finished;
        squash(app); draw(); setTimeout(() => e.classList.remove('hit'), 450);
        await pause(230);
      }

      // A packed app keeps a tenth. The rest is split between packed memory and free RAM.
      function squash(app) {
        const gone = app.s*.9, before = m.free;
        app.s -= gone; m.packed += gone/2; m.free += gone/2;
        count(num, before, m.free, gb);
      }

      btn.addEventListener('click', async () => {
        if (btn.dataset.mode === 'reset') {
          const f = m.free; m = START();
          m.apps.forEach(a => plates[a.n].classList.remove('hit'));
          draw(); count(num, f, m.free, gb);
          say('RAM is tight','5 idle apps hold 2.4 GB','Ram it','Hit 5 idle apps now','go');
          return;
        }
        const targets = m.apps.filter(a => a.k === 'idle').sort((a,b) => b.s-a.s);
        if (calm.matches) targets.forEach(squash), draw();
        else {
          btn.disabled = true; root.querySelector('.bt').textContent = 'Ramming'; root.querySelector('.bs').textContent = 'Hold on';
          for (const t of targets) await ram(t);
          btn.disabled = false; btn.focus({preventScroll:true});
        }
        say('Enough room','5 idle apps packed, all still open','Start again','Let them idle once more','reset');
      });
    },

    // Sys-Torming: choose an app, press Priority, and the others in the background make way.
    watt(root) {
      const map = root.querySelector('.map'), btn = root.querySelector('.go'), num = root.querySelector('.num'), say = teller(root);
      const REST = 26; // screen, board, disks and what the charger loses
      const apps = [
        {n:'Racing game',w:31,free:1},{n:'Video export',w:22},{n:'Web browser',w:9.5},{n:'Game launcher',w:4.2},
        {n:'Windows',w:3,free:1,lock:1},{n:'Voice chat',w:1.8,free:1},{n:'Cloud sync',w:1.5}];
      let pick = apps[0], on = false;
      const held = a => on && a !== pick && !a.free;
      const now = a => !on ? a.w : a === pick ? a.w*1.4 : held(a) ? a.w*.4 : a.w;
      const all = () => REST + apps.reduce((t,a) => t+now(a), 0), whole = w => String(Math.round(w));
      const size = w => (w < 10 ? w.toFixed(1) : Math.round(w)) + ' W';
      const {plates, add, place} = board(map, 'button', draw);

      // One hue, from steel to volt, as in the app: more watts, brighter.
      function heat(w) {
        const t = Math.min(1, Math.sqrt(w/25)), c = [[57,255],[67,196],[77,0]].map(([a,b]) => Math.round(a+(b-a)*t));
        const l = c.map(v => { v /= 255; return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4; });
        return [`rgb(${c})`, .2126*l[0]+.7152*l[1]+.0722*l[2] > .19 ? '#0B0F13' : '#F2F5F7'];
      }

      function draw() {
        const box = {};
        squarify(apps.map(a => ({n:a.n, s:now(a)})).sort((a,b) => b.s-a.s), 0, 0, map.clientWidth, map.clientHeight, box);
        apps.forEach(a => {
          const e = plates[a.n], [back, ink] = heat(now(a));
          place(a.n, box[a.n], size(now(a)));
          e.style.setProperty('--heat', back); e.style.color = ink;
          e.classList.toggle('pick', a === pick); e.classList.toggle('held', held(a));
          e.setAttribute('aria-label', `${a.n}, ${size(now(a))}${held(a) ? ', makes way' : ''}`);
          if (!a.lock) e.setAttribute('aria-pressed', a === pick);
        });
      }

      function tell() {
        const n = apps.filter(held).length;
        if (on) say(pick.n + ' goes first', `${n} apps in the background make way`, 'Let go', `${n} apps make way for ${pick.n}`, 'reset');
        else say('Every app takes what it wants', 'Choose an app on the map', 'Priority', 'For ' + pick.n, 'go');
      }

      // The cloud drifts over the chosen app, and lightning strikes it.
      async function strike(e) {
        const x = Math.max(70, Math.min(map.clientWidth-70, e.offsetLeft + e.offsetWidth/2)), y = Math.max(0, e.offsetTop + e.offsetHeight/2 - 100);
        const storm = svg(map, 'storm', 176, 200, '<path fill="#0D1115" d="M0 66V42L22 22h30L70 0h42l20 20 28 8 16 18v20z"/><path class="bolt" opacity="0" fill="#0D1115" d="M86 76 42 134h36L62 194l76-78H98l24-40z"/>');
        const at = `translate(${x-88}px,${y}px)`;
        await storm.animate([{transform:`translate(-190px,${y}px)`},{transform:at}], {duration:480, easing:'cubic-bezier(.2,.7,.3,1)', fill:'forwards'}).finished;
        storm.querySelector('.bolt').animate([{opacity:0},{opacity:1},{opacity:.2},{opacity:1},{opacity:0}], {duration:420, fill:'forwards'});
        e.classList.add('hit'); await pause(200);
        storm.animate([{opacity:1},{opacity:1},{opacity:0}], {duration:650, fill:'forwards'}).finished.then(() => storm.remove());
        setTimeout(() => e.classList.remove('hit'), 330);
      }

      const go = v => { const before = all(); on = v; draw(); count(num, before, all(), whole); };

      apps.forEach(a => {
        const e = add(a.n, a.n, 'heat');
        if (a.lock) { e.disabled = true; return; }
        e.addEventListener('click', () => { if (btn.disabled || a === pick) return; const before = all(); on = false; pick = a; draw(); count(num, before, all(), whole); tell(); });
      });
      btn.addEventListener('click', async () => {
        if (!on && !calm.matches) {
          btn.disabled = true; await strike(plates[pick.n]); btn.disabled = false; btn.focus({preventScroll:true});
        }
        go(!on); tell();
      });
      draw();
    },

    // Rec-Koning: choose lanes, press Record, and only those turn red.
    rec(root) {
      const box = root.querySelector('.lanes'), btn = root.querySelector('.go'), num = root.querySelector('.num'), say = teller(root);
      const BAR = 3, STEP = 5, bump = (t,f,p) => Math.pow(Math.abs(Math.sin(t*f)), p);
      const apps = [
        {n:'Music', d:'Playing', on:true, f:t => .25 + .5*bump(t,2.1,6) + .2*bump(t,5.3,3)},
        {n:'Racing game', d:'Lap 3 of 5', f:t => .35 + .4*bump(t,.9,1)*bump(t,7,1) + .15*bump(t,.31,2)},
        {n:'Voice chat', d:'Friends', on:true, f:t => Math.sin(t*.8) > -.2 ? .15 + .7*bump(t,5.3,1)*bump(t,1.7,1) : 0},
        {n:'Notifications', d:'Now and then', f:t => t%6 > 5.2 ? .8*bump(t,9,1) : 0}];
      const colour = getComputedStyle(root).getPropertyValue('--main').trim() || '#FF4053';
      let live = false, tick = 0, since = 0, shown = false;

      apps.forEach(a => {
        const e = a.e = document.createElement('button');
        e.type = 'button'; e.className = 'lane chamfer';
        e.innerHTML = '<span><b class="steel"></b><span></span></span><canvas aria-hidden="true"></canvas>';
        e.querySelector('b').textContent = a.n; e.querySelector('span span').textContent = a.d;
        a.c = e.querySelector('canvas'); a.past = [];
        for (let i = 160; i > 0; i--) a.past.push([a.f(50 - i*.1), 0]);
        e.addEventListener('click', () => { a.on = !a.on; tell(); draw(); });
        box.append(e);
      });
      const chosen = () => apps.filter(a => a.on), names = () => chosen().map(a => a.n).join(', ');
      const files = n => n === 1 ? '1 file' : n + ' files';

      function draw() {
        apps.forEach(a => {
          const c = a.c, k = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, g = c.getContext('2d');
          if (!w) return;
          if (c.width !== Math.round(w*k) || c.height !== Math.round(h*k)) { c.width = Math.round(w*k); c.height = Math.round(h*k); }
          g.setTransform(k,0,0,k,0,0); g.clearRect(0,0,w,h);
          for (let i = a.past.length-1, x = w-BAR; i >= 0 && x >= 0; i--, x -= STEP) {
            const [v, red] = a.past[i], tall = Math.max(2, v*(h-22));
            g.fillStyle = red ? colour : a.on ? '#9AA8B5' : '#5A6875';
            g.fillRect(x, (h-tall)/2, BAR, tall);
          }
        });
      }

      function tell(saved) {
        apps.forEach(a => { a.e.setAttribute('aria-pressed', !!a.on); a.e.disabled = live; });
        box.classList.toggle('live', live);
        const n = chosen().length;
        btn.disabled = !n;
        if (live) say('Recording', 'Only: ' + names(), 'Stop', 'And save ' + files(n), 'go');
        else if (saved) say('Saved', names() + ': ' + files(n) + ', the rest stayed out', 'Record', n + (n === 1 ? ' app, ' : ' apps, ') + files(n), 'go');
        else say('Ready', n ? 'Will record only: ' + names() : 'Choose a lane first', 'Record', n ? n + (n === 1 ? ' app, ' : ' apps, ') + files(n) : 'Nothing chosen', 'go');
      }

      btn.addEventListener('click', () => {
        live = !live; since = tick;
        if (live) num.textContent = '00:00';
        // Without motion the lanes stand still, so the chosen ones turn red at once.
        if (calm.matches) { apps.forEach(a => a.past.forEach(p => p[1] = live && a.on ? 1 : 0)); draw(); }
        tell(!live);
      });

      new IntersectionObserver(l => { shown = l[l.length-1].isIntersecting; if (shown) draw(); }).observe(box);
      new ResizeObserver(draw).observe(box);
      setInterval(() => {
        if (calm.matches || document.hidden || !shown) return;
        const t = 50 + ++tick*.1;
        apps.forEach(a => { a.past.push([a.f(t), live && a.on ? 1 : 0]); if (a.past.length > 400) a.past.shift(); });
        if (live) { const s = Math.floor((tick-since)/10); num.textContent = String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0'); }
        draw();
      }, 100);
      tell(); draw();
    },

    // Cap-Turing: choose screens and apps, press Record, and only those turn purple.
    cap(root) {
      const box = root.querySelector('.lanes'), btn = root.querySelector('.go'), num = root.querySelector('.num'), say = teller(root);
      const BAR = 3, STEP = 5, bump = (t,f,p) => Math.pow(Math.abs(Math.sin(t*f)), p);
      const apps = [
        {n:'Screen 1', d:'1920 × 1080', on:true, f:t => .2 + .35*bump(t,1.4,2)},
        {n:'Screen 2', d:'1280 × 1024', f:t => .15 + .25*bump(t,.7,1)},
        {n:'Music', d:'Playing', on:true, f:t => .25 + .5*bump(t,2.1,6) + .2*bump(t,5.3,3)},
        {n:'Racing game', d:'Lap 3 of 5', f:t => .35 + .4*bump(t,.9,1)*bump(t,7,1) + .15*bump(t,.31,2)},
        {n:'Voice chat', d:'Friends', f:t => Math.sin(t*.8) > -.2 ? .15 + .7*bump(t,5.3,1)*bump(t,1.7,1) : 0}];
      const colour = getComputedStyle(root).getPropertyValue('--main').trim() || '#C56BFF';
      let live = false, tick = 0, since = 0, shown = false;

      apps.forEach(a => {
        const e = a.e = document.createElement('button');
        e.type = 'button'; e.className = 'lane chamfer';
        e.innerHTML = '<span><b class="steel"></b><span></span></span><canvas aria-hidden="true"></canvas>';
        e.querySelector('b').textContent = a.n; e.querySelector('span span').textContent = a.d;
        a.c = e.querySelector('canvas'); a.past = [];
        for (let i = 160; i > 0; i--) a.past.push([a.f(50 - i*.1), 0]);
        e.addEventListener('click', () => { a.on = !a.on; tell(); draw(); });
        box.append(e);
      });
      const chosen = () => apps.filter(a => a.on), names = () => chosen().map(a => a.n).join(', ');

      function draw() {
        apps.forEach(a => {
          const c = a.c, k = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, g = c.getContext('2d');
          if (!w) return;
          if (c.width !== Math.round(w*k) || c.height !== Math.round(h*k)) { c.width = Math.round(w*k); c.height = Math.round(h*k); }
          g.setTransform(k,0,0,k,0,0); g.clearRect(0,0,w,h);
          for (let i = a.past.length-1, x = w-BAR; i >= 0 && x >= 0; i--, x -= STEP) {
            const [v, red] = a.past[i], tall = Math.max(2, v*(h-22));
            g.fillStyle = red ? colour : a.on ? '#9AA8B5' : '#5A6875';
            g.fillRect(x, (h-tall)/2, BAR, tall);
          }
        });
      }

      function tell(saved) {
        apps.forEach(a => { a.e.setAttribute('aria-pressed', !!a.on); a.e.disabled = live; });
        box.classList.toggle('live', live);
        const n = chosen().length;
        btn.disabled = !n;
        if (live) say('Recording', 'Only: ' + names(), 'Stop', 'And save the film', 'go');
        else if (saved) say('Saved', names() + ': one film, the rest stayed out', 'Record', n ? n + ' chosen, one film' : 'Nothing chosen', 'go');
        else say('Ready', n ? 'Will record only: ' + names() : 'Choose a screen or an app first', 'Record', n ? n + ' chosen, one film' : 'Nothing chosen', 'go');
      }

      btn.addEventListener('click', () => {
        live = !live; since = tick;
        if (live) num.textContent = '00:00';
        if (calm.matches) { apps.forEach(a => a.past.forEach(p => p[1] = live && a.on ? 1 : 0)); draw(); }
        tell(!live);
      });

      new IntersectionObserver(l => { shown = l[l.length-1].isIntersecting; if (shown) draw(); }).observe(box);
      new ResizeObserver(draw).observe(box);
      setInterval(() => {
        if (calm.matches || document.hidden || !shown) return;
        const t = 50 + ++tick*.1;
        apps.forEach(a => { a.past.push([a.f(t), live && a.on ? 1 : 0]); if (a.past.length > 400) a.past.shift(); });
        if (live) { const s = Math.floor((tick-since)/10); num.textContent = String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0'); }
        draw();
      }, 100);
      tell(); draw();
    }
  };

  document.querySelectorAll('[data-demo]').forEach(r => demos[r.dataset.demo](r));

  // The switch between the demos on the first page.
  document.querySelectorAll('.swap').forEach(bar => {
    const tabs = [...bar.children];
    const show = t => tabs.forEach(b => {
      const me = b === t; b.setAttribute('aria-selected', me); b.tabIndex = me ? 0 : -1;
      document.getElementById(b.getAttribute('aria-controls')).hidden = !me;
    });
    tabs.forEach((b,i) => {
      b.addEventListener('click', () => show(b));
      b.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault(); const t = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length-1)) % tabs.length]; show(t); t.focus();
      });
    });
  });
})();
