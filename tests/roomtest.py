import sys, json
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:8790/'
CLIP = "navigator.clipboard.writeText=t=>{window.__clip=t;return Promise.resolve()};"
KS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyO', 'KeyL']
res = []
def ok(name, cond, detail=''):
    res.append(('PASS ' if cond else 'FAIL ') + name + (('  ' + str(detail)) if detail else ''))
    print(res[-1], flush=True)
def stats(pg):
    return pg.evaluate("fetch('/__stats').then(r=>r.json())")
def play(pages, n):
    for i in range(n):
        for pg in pages:
            pg.evaluate("ks=>{for(const k of ks){const v=Math.random()<(k==='KeyA'||k==='KeyD'?.35:.18)?1:0;keys[k]=v;if(v)pend[k]=1}}", KS)
        pages[0].wait_for_timeout(100)
    for pg in pages:
        pg.evaluate("for(const k of Object.keys(keys))keys[k]=0")
with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-features=WebRtcHideLocalIpsWithMdns', '--allow-loopback-in-peer-connection'])
    ctx = b.new_context(viewport={'width': 1000, 'height': 820}); ctx.add_init_script(CLIP)
    errs = []
    def page():
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:150])); pg.goto(BASE); pg.wait_for_timeout(300); return pg
    A = page(); B = page(); st0 = stats(A)
    # 1. 房主建立房間
    A.evaluate("sel[0]=3;G.stage=3;MU={m:8,r:0};lab()"); B.evaluate("sel[0]=4;MU={m:0,r:0};lab()")
    # 雙方各帶一組編招（對戰用的那一組）；再戰會換角，換到的角色也各有一組
    A.evaluate("SV.on=1;SV.pv={3:[14,5,1,3,17,12],2:[19,2,2,2,8,2]}"); B.evaluate("SV.on=1;SV.pv={4:[8,14,4,4,18,4],6:[10,6,6,6,6,10]}")
    A.click('#b4'); A.click('#rh')
    A.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000)
    code = A.inner_text('#rcode')
    ok('房主建立房間並顯示 4 位數代碼', code.isdigit() and len(code) == 4, code)
    A.screenshot(path='room_host.png', clip={'x': 0, 'y': 380, 'width': 1000, 'height': 440})
    # 2. 錯誤代碼
    B.click('#b4'); B.fill('#rc2', '0000' if code != '0000' else '1111'); B.click('#rj')
    B.wait_for_function("document.getElementById('ns').textContent.includes('找不到房間')", timeout=8000)
    ok('輸入不存在的代碼會提示找不到房間', True, B.inner_text('#ns'))
    # 3. 正確代碼加入（用鍵盤 Enter）
    B.fill('#rc2', code); B.press('#rc2', 'Enter')
    A.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000); B.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000)
    ok('房客輸入代碼後雙方自動連上並開戰', True, A.evaluate("[p1.ch.n,p2.ch.n,STG[G.stage].n]"))
    LDS = "[p1.ch.ld?p1.ch.ld.join():'',p2.ch.ld?p2.ch.ld.join():'']"
    lds = [A.evaluate(LDS), B.evaluate(LDS)]
    ok('雙方各帶不同編招，兩邊看到的一致', lds[0] == lds[1] == ['14,5,1,3,17,12', '8,14,4,4,18,4'], lds)
    ok('突變規則以房主為準，雙方一致', A.evaluate("G.mu") == 8 and B.evaluate("G.mu") == 8, [A.evaluate("G.mu"), B.evaluate("G.mu")])
    A.wait_for_timeout(500)
    st = stats(A); d = {'opened': st['opened'] - st0['opened'], 'msgs': st['msgs'] - st0['msgs'], 'rooms': st['rooms']}; st = d
    ok('連上後配對連線全部關閉（不再佔用伺服器）', len(st['rooms']) == 0, st)
    ok('握手只用了少量伺服器訊息', st['msgs'] <= 4, f"開了 {st['opened']} 條配對連線、轉送 {st['msgs']} 則訊息")
    A.wait_for_timeout(2500); play([A, B], 120); A.wait_for_timeout(800)
    ha = A.evaluate("NET.hash"); hb = B.evaluate("NET.hash"); com = [k for k in ha if k in hb]; mm = [k for k in com if ha[k] != hb[k]]
    ok('對戰中兩邊狀態同步', len(com) >= 5 and not mm, f'檢查點 {len(com)} 不一致 {len(mm)}')
    # 3b. 人為讓房客狀態錯開 → 偵測到不同步 → 自動用房主的快照重新同步
    B.evaluate("(()=>{p2.hp-=9;p1.x+=11;for(const k in NET.snaps){const o=JSON.parse(NET.snaps[k]);o.b.hp-=9;o.a.x+=11;NET.snaps[k]=JSON.stringify(o)}})()")
    play([A, B], 80); A.wait_for_timeout(1500)
    rs = B.evaluate("NET.resyncs"); sf = B.evaluate("NET.syncF"); ha = A.evaluate("NET.hash"); hb = B.evaluate("NET.hash")
    com = [k for k in hb if k in ha and int(k) >= sf]; mm = [k for k in com if ha[k] != hb[k]]
    ok('狀態錯開時自動重新同步', rs >= 1 and len(com) >= 2 and not mm and not A.evaluate("NET.desync") and not B.evaluate("NET.desync"), f'重新同步 {rs} 次，之後檢查點 {len(com)} 個、不一致 {len(mm)}')
    # 3c. 對戰中途斷線 → 雙方用同一個房間代碼自動重新連上，接回原本的對戰
    t0 = A.evaluate("NET.tick")
    B.evaluate("(()=>{const pc=PC;PC=null;try{pc.close()}catch(e){}netDrop()})()")
    A.wait_for_function("NET.reconn>=1", timeout=25000); B.wait_for_function("NET.reconn>=1", timeout=25000)
    play([A, B], 60); A.wait_for_timeout(1500)
    ha = A.evaluate("NET.hash"); hb = B.evaluate("NET.hash"); com = [k for k in ha if k in hb and int(k) > t0]; mm = [k for k in com if ha[k] != hb[k]]
    ok('對戰中斷線後自動重新連上並接續同一場', A.evaluate("G.mode===4&&NET.on&&!NET.rc") and B.evaluate("G.mode===4&&NET.on&&!NET.rc") and A.evaluate("NET.tick") > t0 + 20 and len(com) >= 2 and not mm, f'斷線前 {t0} 幀，接回後檢查點 {len(com)} 不一致 {len(mm)}')
    # 4. 打完再戰（走資料通道，不需要伺服器）
    # 隨機亂按常常打到時間到，一局最多三回合；CI 機器慢時要多等一點
    for i in range(3600):
        if A.evaluate("G.phase") == 'over' and B.evaluate("G.phase") == 'over': break
        for pg in (A, B): pg.evaluate("ks=>{for(const k of ks){const v=Math.random()<.4?1:0;keys[k]=v;if(v)pend[k]=1}}", KS)
        A.wait_for_timeout(100)
    for pg in (A, B): pg.evaluate("for(const k of Object.keys(keys))keys[k]=0")
    A.wait_for_timeout(500)
    ok('雙方打到結算畫面', A.evaluate("G.phase") == 'over' and B.evaluate("G.phase") == 'over', A.evaluate("[G.phase,G.round,p1.wins,p2.wins]"))
    # 再戰前換角：房客往右換兩個、房主往左換一個
    c0 = A.evaluate("NET.c[0]"); c1 = A.evaluate("NET.c[1]")
    B.keyboard.press('ArrowRight'); B.keyboard.press('ArrowRight'); A.keyboard.press('ArrowLeft')
    B.keyboard.press('Enter'); A.wait_for_timeout(600); A.keyboard.press('Enter')
    A.wait_for_function("NET.m===2&&G.phase!=='over'", timeout=10000); B.wait_for_function("NET.m===2&&G.phase!=='over'", timeout=10000)
    ok('整局打完後可直接再戰', True, A.evaluate("[NET.m,G.phase]"))
    n = A.evaluate("CH.length"); want = [(c0 - 1) % n, (c1 + 2) % n]
    got = [A.evaluate("[chi(p1.ch),chi(p2.ch)]"), B.evaluate("[chi(p1.ch),chi(p2.ch)]")]
    ok('再戰前可以換角色，雙方看到的一致', got[0] == want and got[1] == want, f'{[c0, c1]} -> {got[0]}')
    lds = [A.evaluate(LDS), B.evaluate(LDS)]
    ok('再戰後編招仍在，換了角色就用那個角色的編招', lds[0] == lds[1] == ['19,2,2,2,8,2', '10,6,6,6,6,10'], lds)
    play([A, B], 40); A.wait_for_timeout(1500); ha = A.evaluate("NET.hash"); hb = B.evaluate("NET.hash"); com = [k for k in ha if k in hb]; mm = [k for k in com if ha[k] != hb[k]]
    ok('再戰的對局兩邊狀態同步', len(com) >= 2 and not mm, f'檢查點 {len(com)} 不一致 {len(mm)}')
    A.evaluate("SV.on=0;svPut()"); B.evaluate("SV.on=0;svPut()")
    A.keyboard.press('Escape'); B.wait_for_timeout(3500)
    ok('一方離開後雙方回到選單', A.evaluate("G.phase") == 'menu' and B.evaluate("G.phase") == 'menu')
    B.close() # 用完就關：每個分頁都一直在畫選單，留著會拖慢後面的測試
    # 5. 邀請連結
    A.click('#b4'); A.click('#rh'); A.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000)
    code2 = A.inner_text('#rcode'); A.click('#rl'); A.wait_for_timeout(150); link = A.evaluate("window.__clip")
    ok('複製邀請連結格式正確', link == BASE + '#r=' + code2, link)
    C = ctx.new_page(); C.on('pageerror', lambda e: errs.append(str(e)[:150])); C.goto(link)
    A.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000); C.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000)
    ok('對手打開邀請連結就自動加入並連上', True, C.evaluate("location.hash===''"))
    A.keyboard.press('Escape'); C.wait_for_timeout(3500); C.close()
    # 5b. 遊戲已開著時在同一分頁貼上邀請連結
    A.click('#b4'); A.click('#rh'); A.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000); cx = A.inner_text('#rcode')
    X = page(); X.goto(BASE + '#r=' + cx)
    A.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000); X.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000)
    ok('遊戲已開著時貼上邀請連結也會自動加入', True)
    A.keyboard.press('Escape'); X.wait_for_timeout(3500); X.close()
    # 5c. 「對手關掉配對連線」的通知比房主自己的「已連上」先到，不能當成對手離開（把房主的連線狀態延後 1.5 秒，固定重現這個時間差）
    Y1 = page(); Y2 = page()
    Y1.evaluate("""()=>{const P=RTCPeerConnection.prototype,d=Object.getOwnPropertyDescriptor(P,'connectionState');
      Object.defineProperty(P,'connectionState',{configurable:true,get(){const s=d.get.call(this);if(s!=='connected')return s;this._t=this._t||performance.now();return performance.now()-this._t<1500?'connecting':s}})}""")
    Y1.click('#b4'); Y1.check('#wopen'); Y1.click('#rh'); Y1.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000); cy = Y1.inner_text('#rcode')
    Y2.click('#b4'); Y2.fill('#rc2', cy); Y2.click('#rj'); Y2.wait_for_timeout(9000)
    ok('通知順序顛倒時不會誤判成對手離開', all(q.evaluate("NET.on&&!!NET.room&&G.mode===4&&G.phase!=='menu'") for q in (Y1, Y2)), [Y1.inner_text('#ns'), Y2.inner_text('#ns')])
    Y1.close(); Y2.close()
    # 6. 房間已滿 / 房主離開 / 對手離開後房間保留
    A.click('#b4'); A.click('#rh'); A.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000); code3 = A.inner_text('#rcode')
    # 先擋住 A 處理對手加入，模擬握手進行中有第三人加入
    D = page(); D.click('#b4'); D.evaluate(f"()=>{{(async()=>{{window._w=await wsOpen('{code3}','guest')}})()}}"); D.wait_for_timeout(600)
    E = page(); E.click('#b4'); E.fill('#rc2', code3); E.click('#rj')
    E.wait_for_function("document.getElementById('ns').textContent.includes('已經有對手')", timeout=8000)
    ok('房間已有人時第三人會被擋下', True, E.inner_text('#ns'))
    D.evaluate("window._w.close()"); A.wait_for_timeout(800); D.close()
    ok('對手離開後房主的房間保留並繼續等待', '仍然開著' in A.inner_text('#ns'), A.inner_text('#ns'))
    E.fill('#rc2', code3); E.click('#rj')
    A.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000); E.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000)
    ok('同一個房間之後仍可讓新對手加入', True)
    A.keyboard.press('Escape'); E.wait_for_timeout(3500); E.close()
    A.click('#b4'); A.click('#rh'); A.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000); code4 = A.inner_text('#rcode')
    F = page(); F.click('#b4'); F.evaluate(f"()=>{{window._fm=[];(async()=>{{const w=await wsOpen('{code4}','guest');for(;;){{const m=await wsNext(w);window._fm.push(m.t);if(m.t==='closed')break}}}})()}}"); F.wait_for_timeout(500)
    A.click('#nx'); F.wait_for_timeout(800)
    ok('房主取消時對手收到離開通知', 'left' in F.evaluate("window._fm"), F.evaluate("window._fm"))
    A.close(); F.close()
    # 7. 代碼衝突：同代碼第二個房主會被拒，房主自動換代碼
    G2 = page(); G2.click('#b4'); G2.click('#rh'); G2.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000); c5 = G2.inner_text('#rcode')
    H = page(); H.click('#b4')
    H.evaluate(f"(()=>{{let n=0;const R=Math.random;Math.random=()=>{{n++;return n===1?({c5}-1000)/9000+1e-9:R()}}}})()")
    H.click('#rh'); H.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000); c6 = H.inner_text('#rcode')
    ok('代碼撞到已存在的房間時自動換一個', c6 != c5 and len(c6) == 4, f'{c5} -> {c6}')
    # 8. 輸入框只收數字
    H.fill('#rc2', ''); H.type('#rc2', 'a1b2c3d4e5'); ok('代碼欄只能輸入 4 位數字', H.input_value('#rc2') == '1234', H.input_value('#rc2'))
    H.fill('#rc2', '12'); H.click('#rj'); ok('代碼不足 4 位會提示', '4 位數' in H.inner_text('#ns'), H.inner_text('#ns'))
    G2.close(); H.close()
    # 9. 手動流程仍可用
    M1 = page(); M2 = page(); M1.click('#b4'); M1.click('#manual summary'); M1.click('#nh')
    M1.wait_for_function("document.getElementById('mine').value.length>100", timeout=10000); M1.click('#ncl'); M1.wait_for_timeout(150); ml = M1.evaluate("window.__clip")
    M2 = ctx.new_page(); M2.on('pageerror', lambda e: errs.append(str(e)[:150])); M2.goto(ml); M2.wait_for_function("document.getElementById('mine').value.length>100", timeout=10000)
    M1.fill('#theirs', M2.input_value('#mine'))
    M1.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000); M2.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000)
    ok('手動交換代碼的備援方式仍然可用', True)
    M1.close(); M2.close()
    # 10. 觀戰：房主開放觀戰，第三人用代碼觀戰，畫面狀態和對戰雙方一致；對戰中新的對手會被擋下
    W1 = page(); W2 = page(); W3 = page(); W4 = page()
    W1.evaluate("sel[0]=7;G.stage=4;SV.on=1;SV.pv={7:[9,7,16,7,7,11]};lab()"); W2.evaluate("sel[0]=11;SV.on=0;lab()")
    W1.click('#b4'); W1.check('#wopen'); W1.click('#rh'); W1.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000); wc = W1.inner_text('#rcode')
    ok('開放觀戰的房間會顯示「複製觀戰連結」', W1.is_visible('#rwl'))
    W2.click('#b4'); W2.fill('#rc2', wc); W2.click('#rj')
    W1.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000); W2.wait_for_function("G.mode===4&&G.phase!=='menu'", timeout=15000)
    W4.click('#b4'); W4.fill('#rc2', wc); W4.click('#rj'); W4.wait_for_function("document.getElementById('ns').textContent.includes('已經有對手')", timeout=8000)
    ok('對戰進行中新的對手會被擋下', True, W4.inner_text('#ns'))
    W1.click('#rwl') if W1.is_visible('#rwl') else None
    W3.goto(BASE + '#w=' + wc); W3.wait_for_function("NET.watch&&G.mode===4&&G.phase!=='menu'", timeout=20000)
    ok('觀戰者用連結就能進入觀戰畫面', True, W3.evaluate("[p1.ch.n,p2.ch.n]"))
    lds = [W1.evaluate(LDS), W2.evaluate(LDS), W3.evaluate(LDS)]
    ok('觀戰者看到的編招和雙方一致（只有一方有編招也可以）', lds[0] == lds[1] == lds[2] == ['9,7,16,7,7,11', ''], lds)
    play([W1, W2], 80); W1.wait_for_timeout(2500)
    ha = W1.evaluate("NET.hash"); hw = W3.evaluate("NET.watch?NET.watch.h:{}"); com = [k for k in hw if k in ha]; mm = [k for k in com if ha[k] != hw[k]]
    ok('觀戰畫面和對戰雙方完全一致', len(com) >= 3 and not mm, f'檢查點 {len(com)} 不一致 {len(mm)}')
    W3.keyboard.press('Escape'); W3.wait_for_timeout(500)
    ok('觀戰者按 Esc 離開，不影響對戰', W3.evaluate("G.phase==='menu'&&!NET.watch") and W1.evaluate("NET.on&&G.mode===4"))
    W1.evaluate("SV.on=0;svPut()"); W1.keyboard.press('Escape'); W2.wait_for_timeout(3500)
    for q in (W1, W2, W3, W4): q.close()
    # 11. 2 對 2 連線：房主勾選，雙方各自選隊友；對戰中換人、觀戰都和雙方一致
    T1 = page(); T2 = page(); T3 = page()
    T1.evaluate("sel[0]=0;G.stage=2;lab()"); T2.evaluate("sel[0]=5;lab()")
    T1.click('#b4'); T1.check('#ntag'); T1.select_option('#nmate', '9'); T1.check('#wopen'); T1.click('#rh')
    T1.wait_for_function("document.getElementById('rcode').textContent.length===4", timeout=8000); tc = T1.inner_text('#rcode')
    T2.click('#b4'); T2.select_option('#nmate', '14'); T2.fill('#rc2', tc); T2.click('#rj')
    T1.wait_for_function("G.mode===4&&G.phase!=='menu'&&!!G.tag", timeout=15000); T2.wait_for_function("G.mode===4&&G.phase!=='menu'&&!!G.tag", timeout=15000)
    tm = [T1.evaluate("G.tag.tm"), T2.evaluate("G.tag.tm")]
    ok('2 對 2 連線：房主勾選後雙方都進入換人戰，隊伍一致', tm[0] == tm[1] == [[0, 9], [5, 14]], tm)
    T3.goto(BASE + '#w=' + tc); T3.wait_for_function("NET.watch&&G.mode===4&&G.phase!=='menu'", timeout=20000)
    ok('2 對 2 連線：觀戰者也看到換人戰', T3.evaluate("G.tag?G.tag.tm:null") == [[0, 9], [5, 14]], T3.evaluate("G.tag?G.tag.tm:null"))
    T1.wait_for_function("G.phase==='fight'", timeout=15000); T1.wait_for_timeout(1500)
    # 房主按 投技＋輕腳 換人
    T1.evaluate("for(const k of ['KeyL','KeyJ']){keys[k]=1;pend[k]=1}"); T1.wait_for_timeout(250); T1.evaluate("for(const k of Object.keys(keys))keys[k]=0"); T1.wait_for_timeout(800)
    sw = [T1.evaluate("CH.indexOf(p1.ch)"), T2.evaluate("CH.indexOf(p1.ch)")]
    ok('2 對 2 連線：換人後雙方畫面一致', sw[0] == sw[1] == 9, sw)
    play([T1, T2], 100); T1.wait_for_timeout(2500)
    ha = T1.evaluate("NET.hash"); hb = T2.evaluate("NET.hash"); hw = T3.evaluate("NET.watch?NET.watch.h:{}")
    com = [k for k in ha if k in hb]; mm = [k for k in com if ha[k] != hb[k]]; cw = [k for k in hw if k in ha]; mw = [k for k in cw if ha[k] != hw[k]]
    ok('2 對 2 連線：雙方與觀戰者狀態同步', len(com) >= 5 and not mm and len(cw) >= 3 and not mw and not T2.evaluate("NET.resyncs"), f'對戰檢查點 {len(com)} 不一致 {len(mm)}、觀戰檢查點 {len(cw)} 不一致 {len(mw)}')
    T1.keyboard.press('Escape'); T2.wait_for_timeout(3500)
    print('\n'.join(res)); print('頁面錯誤:', errs or '無')
    print('RESULT', 'PASS' if all(r.startswith('PASS') for r in res) and not errs else 'FAIL')
    b.close()
