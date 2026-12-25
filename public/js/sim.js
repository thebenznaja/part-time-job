// Game rules. No DOM in here: the host's browser runs step(), every browser runs move().
// Items are short strings ("la0" = dirty shirt) so a whole snapshot fits in one 4 KB message.
const Sim = (() => {
  const JOBS = [
    { id: 'wash', name: 'ร้านซักรีด', tag: 'แยกสี ซัก อบ พับ ห้ามผ้าสีตก', color: '#6fcdbf', iv: 16,
      steps: ['หยิบผ้าจากตะกร้า ใส่เครื่องซักได้ทีละ 2 ชิ้น สีเดียวกันเท่านั้น', 'กดทำงานเพื่อเปิดเครื่อง แล้วย้ายผ้าเปียกไปอบ เอาออกช้าผ้าไหม้', 'วางบนโต๊ะพับ กดทำงานค้างไว้', 'รวมผ้าพับบนโต๊ะให้ครบตามใบสั่ง แล้วส่งที่ช่องรับผ้า'],
      show: [['la0', 'lb0'], ['la1', 'la2'], ['Fa'], ['Fab']],
      maps: [
        { name: 'ซอยสบู่ฟู', vs: '4,0,W 8,0,D 0,3,G 0,5,G', twist: 'พื้นฟองสบู่ลื่นไถล', g: [
          '#abc#WWW#DDD#O#', '#.............#', '#.............#', 'T....~~~~~....G', 'T....~TTT~....G', 'T....~~~~~....G', '#.............#', '#.............#', '##X##TT#TT##O##'] },
        { name: 'เรือซักผ้าข้ามสมุทร', vs: '4,0,W 8,0,W 9,0,D 12,0,D 0,5,G', goal: 0.6, twist: 'เรือโคลง ตัวไหลซ้ายขวา', tilt: 1.7, scene: 'sea', g: [
          '##ab#WW###DD###', '#......T......#', 'c......T......O', '#......T......#', 'T.............T', 'T.............T', '#......T......#', 'G......T......O', '##GG#TT###XX###'] },
        { name: 'ร้านซักสองชั้น', vs: '11,0,G 4,10,W 8,10,W', goal: 0.8, twist: 'ซักชั้นล่าง อบและพับชั้นบน โยนลงมาก็ได้', up: 4, scene: 'loft', g: [
          '##DD#DD##GG#TT#', '#.............#', '#.............#', '#.............#', '#....==.......#', '#....==.......#', 'a.............O', 'b.............#', 'c....TT..TT...O', '#.............#', '##X##WWW##TT###'] },
        { name: 'ขี่มอไซค์ส่งผ้า', vs: '4,0,W 7,0,D 0,2,G', goal: .85, pat: 1.5, twist: 'ขี่มอไซค์ส่งทั่วเมือง 6 จุดส่ง ดูชื่อที่บนใบสั่ง ระวังรถที่แยกกับรถไฟ', shop: [
          '#abc#WW#DD##', '#..........#', 'T..........#', 'T...GG......', '#...........', '#..........#', '#..........#', 'X..........#', '##TT##TT####'] }] },
    { id: 'ware', name: 'คลังพัสดุ', tag: 'แพ็ก ปิดเทป ตีตรา ส่งให้ทันรถ', color: '#ff9a6e', iv: 17,
      steps: ['หยิบกล่อง แล้วเติมของจากชั้นให้ครบตามใบสั่ง', 'วางที่เครื่องปิดเทป กดทำงานค้างไว้', 'ตีตราปลายทางที่แท่นตราสีเดียวกับใบสั่ง', 'ส่งขึ้นรถสีเดียวกัน ประตูรถผลัดกันปิด ดูไฟให้ดี'],
      show: [['K', 'ga'], ['Jab'], ['Zab1'], ['Zab1']],
      maps: [
        { name: 'คลังด่วนสายพาน', vs: '0,2,G 14,5,G 0,3,1 0,5,2 14,4,3', goal: 1.5, twist: 'สายพานวนพาคนและของไหล', g: [
          '#aabbKK##ccdd##', '#.............#', 'T.............G', '#..>>>>>>>v...G', 'T..^.TTT..v...#', '#..^<<<<<<<...#', 'T.............X', '#.............#', '#1#2#3##A#B#C##'] },
        { name: 'กะดึกไฟดับ', vs: '14,4,G 14,6,G 5,0,1 9,0,2 12,0,3', goal: 1.4, twist: 'มืด เห็นแค่รอบตัว', dark: 1, scene: 'night', g: [
          '#abKK##T##cd###', '#.....#.#.....#', '1.............G', '2.....T.T.....G', '3.....T.T.....#', '#.............#', 'T.....#.#.....T', '#.............X', '##A###B####C###'] },
        { name: 'คลังสองชั้น', vs: '0,6,G 14,8,G 0,7,1 0,8,2 0,9,3', goal: 1.3, twist: 'ของอยู่ชั้นบน รถรออยู่ชั้นล่าง โยนลงมาก็ได้', up: 4, scene: 'loft', g: [
          '#aabb#KK#ccdd##', '#.............#', '#.............#', '#.............#', '#........==...#', '#........==...#', 'T.............G', 'T.............G', '#....TTT......#', '#.............X', '#1#2#3##A#B#C##'] },
        { name: 'ไรเดอร์ส่งทั้งเมือง', vs: '3,8,G 0,3,G 0,4,1 0,5,2 0,6,3', goal: 1.35, pat: 1.5, homes: 1, twist: 'แพ็กเสร็จขี่มอไซค์ข้ามเมืองไปส่งตามสี ระวังรถที่แยกกับรถไฟ', shop: [
          '#ab#KK#cd#T#', '#..........#', 'T..........#', 'T...TT......', '#...........', '#..........#', '#..........#', 'X..........#', '#GG#1#2#3###'] }] },
    { id: 'bloom', name: 'ร้านดอกไม้', tag: 'ปลูก รดน้ำ จัดช่อ ไล่นกจอมขโมย', color: '#f58bb0', iv: 17,
      steps: ['หย่อนเมล็ดลงแปลง', 'ถือบัวรดน้ำ หันหาแปลงแล้วกดทำงานค้าง น้ำหมดเติมที่ก๊อก', 'เก็บตอนบานก่อนจะเหี่ยว นกมาเมื่อไรให้วิ่งไล่', 'รวมดอกบนโต๊ะ ห่อที่โต๊ะริบบิ้น แล้วส่ง'],
      show: [['sa', 'sb'], ['c3'], ['fa', 'fb'], ['wabc']],
      maps: [
        { name: 'สวนดาดฟ้า', vs: '9,0,G 12,0,G 6,0,H 0,4,Q', twist: 'นกบินมาจิกบ่อย', crow: 13, scene: 'roof', g: [
          '##abc##H##GG#O#', '#.............#', 'Q..PP..PP..PP.T', '#.............T', '#.............T', 'Q..PP..PP..PP.T', '#.............#', '##X##TTTT##HO##'] },
        { name: 'ตลาดน้ำยามเช้า', vs: '13,0,G 14,3,G 0,1,P 0,7,P', goal: 0.6, twist: 'ข้ามด้วยแพ หรือโยนของข้ามฝั่ง', crow: 24, scene: 'river',
          movers: [{ x: 5, y: 2, w: 2, h: 2, dx: 3, per: 9, ph: 0 }, { x: 5, y: 5, w: 2, h: 2, dx: 3, per: 9, ph: .5 }], g: [
          '#abc#     #GG##', '#...Q     T...O', 'H....     ....#', 'P....     ....T', 'P....     ....T', 'P....     ....O', 'H....     ....#', '#...Q     T...X', '#PPP#     #TT##'] },
        { name: 'เรือนเพาะชำหลังร้าน', vs: '20,0,G 23,0,G 7,0,H 0,3,Q 4,2,P 4,5,P', goal: 0.8, crow: 26, twist: 'ปลูกในเรือนเพาะชำ เดินทะลุประตูไปขายหน้าร้าน', scene: 'shop2', zones: [[0, 11], [19, 30]], doors: 1, spawn: [6, 4.5], g: [
          '#abc##H####%%%%%%%%##GG##TT###', '#.........#%%%%%%%%#.........#', 'Q.PP...PP.(%%%%%%%%)...TT....O', '#.........#%%%%%%%%#.........#', '#.........#%%%%%%%%#.........#', 'Q.PP...PP.[%%%%%%%%]...TT....O', '#.........#%%%%%%%%#.........#', '#.........#%%%%%%%%#.........#', '##X##TTT###%%%%%%%%##X##TT####'] },
        { name: 'ขี่มอไซค์ส่งดอกไม้', vs: '9,0,G 4,0,H 0,3,Q 8,2,P 8,5,P', goal: .8, pat: 1.5, crow: 24, twist: 'ห่อช่อแล้วขี่มอไซค์ส่งทั่วเมือง 6 จุดส่ง ระวังรถที่แยกกับรถไฟ', shop: [
          '#abc#H#GG#T#', '#..........#', 'Q.PP..PP...#', '#...........', '#...........', 'Q.PP..PP...#', '#..........#', 'X..........#', '##TT##TT####'] }] },
    { id: 'fix', name: 'อู่ซ่อมรถ', tag: 'เติมลม เชื่อมเหล็ก ผสมสี', color: '#7d9cf0', iv: 15,
      steps: ['ดูป้ายเหนือรถว่าขาดอะไร', 'ยางต้องเติมลม เหล็กต้องเชื่อม กดทำงานค้างไว้', 'ถือถังสีไปตักอีกสีเพื่อผสม แดง+เหลือง=ส้ม แดง+น้ำเงิน=ม่วง เหลือง+น้ำเงิน=เขียว', 'ใส่ครบแล้วกดทำงานค้างที่รถเพื่อขันน็อตส่งมอบ'],
      show: [['t1', 'po'], ['t0', 'e0'], ['pr', 'py', 'po'], ['e1']],
      maps: [
        { name: 'อู่ลุงสปริง', vs: '13,0,U 10,0,U 0,4,N 0,5,N', goal: 1.9, twist: 'รถเข้าพร้อมกัน 3 ช่อง', g: [
          '#aa#ee#ryb#UU##', '#.............#', 'N.............T', 'N.............T', '#..11..22..33.#', '#..11..22..33.#', '#.............#', '#.............#', '##TT##XX##TT###'] },
        { name: 'อู่ท่าเรือ', vs: '0,4,U 14,4,N', goal: 1.9, twist: 'พื้นเปียกลื่น มีช่องทางลัดใต้พื้น', glide: 1, scene: 'port', g: [
          '#aa##   ##ryb##', '#....   .....T#', 'U.(..   ..)...T', 'U....   ......T', '#.11.......22.#', '#.11.......22.#', 'e....   ......#', 'e..33   ..NN.T#', '#..33   .X...##', '###############'] },
        { name: 'อู่ตึกสองชั้น', vs: '0,7,N 14,8,U', goal: 1.6, twist: 'อะไหล่อยู่ชั้นบน รถจอดชั้นล่าง โยนลงมาก็ได้', up: 3, scene: 'loft', g: [
          '#aa#ee#ryb#TT##', '#.............#', '#.............#', '#.==.......==.#', '#.==.......==.#', 'N.............T', 'N.11..22..33..U', '#.11..22..33..U', '#.............#', '#.............X', '###TT####TT####'] },
        { name: 'อู่กับร้านอะไหล่', vs: '3,0,U 4,0,N', goal: 1.4, twist: 'อะไหล่หมด ต้องทะลุประตูไปหยิบที่ร้านข้างๆ', scene: 'shop2', zones: [[0, 11], [19, 30]], doors: 1, spawn: [6, 4.5], g: [
          '#UU##NN##T#%%%%%%%%#aa##ee##T#', '#.........#%%%%%%%%#.........#', '#.11...22.(%%%%%%%%)....TT...#', '#.11...22.#%%%%%%%%#.........#', '#.........#%%%%%%%%#.........#', '#....33...[%%%%%%%%]....TT...#', 'T....33...#%%%%%%%%#.........#', '#.........#%%%%%%%%#.........#', '##X##TT####%%%%%%%%##r#y#b#X##'] }] }
    ,{ id: 'pet', name: 'อาบน้ำตัดขน', tag: 'อาบ เป่า ตัดขน ผูกโบว์ อย่าให้น้องหนี', color: '#e9a46a', iv: 15,
      steps: ['อุ้มน้องจากตะกร้าไปวางในอ่าง กดทำงานค้างไว้เพื่อฟอกตัว', 'ย้ายไปตู้เป่าขน แห้งแล้วรีบอุ้มออก ช้าไปน้องกระโดดหนี', 'วางบนโต๊ะตัดขน กดทำงานค้างไว้', 'อุ้มไปหยิบโบว์สีตามใบสั่ง แล้วส่งคืนเจ้าของ วางน้องบนพื้นเมื่อไรน้องเดินเที่ยวทันที'],
      show: [['ma0', 'ma1'], ['mb1', 'mb2'], ['mc3'], ['na1']],
      maps: [
        { name: 'ร้านน้องขนฟู', vs: '5,0,B 9,0,B 10,0,D 13,0,D 0,4,G', goal: 1.4, twist: 'วางน้องบนพื้นแล้วน้องเดินหนี', g: [
          '#abc##BBB##DD##', '#.............#', '#.............#', 'T.............G', 'T....TTT......G', 'T.............G', '#.............#', '#.............#', '##X##1#2#3##OO#'] },
        { name: 'สวนหลังฝน', vs: '8,0,B 12,0,B 14,4,D 0,4,G', goal: 1.35, twist: 'น้องที่เดินลุยโคลนต้องอาบใหม่', scene: 'park', g: [
          '#abc##T##BBB###', '#......~......#', 'T.....~~~.....D', 'T..~...~...~..D', '#.~~~.....~~~.#', 'G..~...~...~..T', 'G.....~~~.....T', '#......~......X', '##1#2#3###OO###'] },
        { name: 'คาเฟ่สัตว์เลี้ยงสองชั้น', vs: '3,0,G 4,10,B 8,10,B 9,10,D 12,10,D', goal: 1.2, twist: 'อาบชั้นล่าง ตัดขนผูกโบว์ชั้นบน', up: 4, scene: 'loft', g: [
          '#GG#1#2#3##TT##', '#.............#', '#.............#', '#.............#', '#....==.......#', '#....==.......#', 'a.............O', 'b.............#', 'c....TT..TT...O', '#.............#', '##X##BBB##DD###'] },
        { name: 'ขี่มอไซค์ส่งน้องกลับบ้าน', vs: '4,0,B 7,0,D 0,2,G', goal: 1.2, pat: 1.5, twist: 'อาบเสร็จพาน้องซ้อนมอไซค์ไปส่ง 6 จุดทั่วเมือง ระวังรถที่แยกกับรถไฟ', shop: [
          '#abc#BB#DD##', '#..........#', 'T..........#', 'T...GG......', '#...........', '#..........#', '#..........#', 'X..........#', '##T#1#2#3###'] }] }
    ,{ id: 'pizza', name: 'ร้านพิซซ่า', tag: 'นวดแป้ง ใส่หน้า อบเตาฟืน ส่งร้อนๆ', color: '#f0603f', iv: 16,
      steps: ['หยิบแป้งไปวางที่โต๊ะนวด กดทำงานค้างไว้จนแผ่เป็นแผ่น', 'ถือแป้งไปหยิบหน้าพิซซ่าให้ครบตามใบสั่ง', 'ใส่เตาอบ สุกแล้วรีบหยิบออก ช้าไปไหม้', 'ส่งที่ช่องส่งงาน หรือขี่มอไซค์ไปส่งตามชื่อที่บนใบสั่ง'],
      show: [['d0', 'y'], ['qa', 'qb', 'qc'], ['yab', 'zab'], ['zabc']],
      maps: [
        { name: 'เตาฟืนปากซอย', goal: 1.7, vs: '7,0,V 8,0,V 11,0,G', twist: 'เตาอยู่กลางร้าน เดินอ้อมกันให้ดี', g: [
          '#dd#abc##GG##O#', '#.............#', '#.............#', 'T....TTT......T', 'T....VVV......T', 'T.............T', '#.............#', '#.............#', '##X##TT#TT##O##'] },
        { name: 'พิซซ่าตลาดนัด', goal: 1.6, vs: '11,0,G 14,3,V', twist: 'สายพานวนพาคนและพิซซ่าไหล', scene: 'market', g: [
          '##dd#abc#GG#O##', '#.............#', 'T.............T', '#..>>>>>>>v...#', 'T..^.TTT..v...V', '#..^<<<<<<<...V', 'T.............V', '#.............#', '##X##TT#TT##O##'] },
        { name: 'พิซซ่าสองชั้น', goal: 1.25, vs: '8,0,G 4,10,V 8,10,V', twist: 'ทำหน้าชั้นบน เตาอยู่ชั้นล่าง โยนลงมาก็ได้', up: 4, scene: 'loft', g: [
          '#dd#abc##GG#TT#', '#.............#', '#.............#', '#.............#', '#....==.......#', '#....==.......#', 'V.............O', 'V.............#', 'V....TT..TT...O', '#.............#', '##X##TTT##TT###'] },
        { name: 'พิซซ่าส่งทั่วเมือง', goal: 1.35, vs: '3,0,G 0,4,V', pat: 1.5, twist: 'อบเสร็จขี่มอไซค์ส่ง 6 จุดทั่วเมือง ระวังรถที่แยกกับรถไฟ', shop: [
          '#dd#abc#GG##', '#..........#', 'T..........#', 'T...TT......', '#...........', 'V..........#', 'V..........#', 'X..........#', '##TT##TT####'] }] }
    ,{ id: 'boba', name: 'ชานมไข่มุก', tag: 'ต้มไข่มุก กดชา ซีลฝา เสิร์ฟเย็นๆ', color: '#c98a5a', iv: 14,
      steps: ['หยิบไข่มุกดิบไปต้ม หนึ่งหม้อตักได้ 3 แก้ว ต้มนานไปจะเละ', 'หยิบแก้วไปกดชาตามสีในใบสั่ง', 'ถือแก้วไปตักไข่มุกที่หม้อ หรือหยิบเยลลี่ใส่', 'วางที่เครื่องซีลฝา กดทำงานค้างไว้ แล้วส่ง'],
      show: [['o0', 'o1'], ['C', 'Ca0'], ['Cb1', 'Cc2'], ['Ea1']],
      maps: [
        { name: 'ชานมหน้าโรงเรียน', goal: 1.8, vs: '12,0,S 14,6,G', twist: 'ไข่มุกหนึ่งหม้อแบ่งกันได้ 3 แก้ว', g: [
          '#kk#abc#p#SS#O#', '#.............#', '#.............#', 'T....TTTT.....G', 'T.............G', 'T....TTTT.....j', '#.............#', '#.............#', '##X##TT#TT##O##'] },
        { name: 'ชานมตลาดนัด', goal: 1.8, vs: '7,0,S 14,6,G', twist: 'น้ำแข็งหกเต็มพื้น ลื่นไถล', scene: 'market', g: [
          '#kk#abc##p#SS##', '#.............#', 'T.....~~~.....O', 'T..~~~...~~~..G', '#..~~.TTT.~~..G', 'T..~~~...~~~..O', 'T.....~~~.....#', '#.............#', '##X##jj#TT##T##'] },
        { name: 'ชานมสองคูหา', goal: 1.45, vs: '3,0,S 22,0,G', twist: 'ชงร้านซ้าย เดินทะลุประตูไปซีลและขายร้านขวา', scene: 'shop2', zones: [[0, 11], [19, 30]], doors: 1, spawn: [6, 4.5], g: [
          '#pp#SS#abc#%%%%%%%%#GG##TT#TT#', '#.........#%%%%%%%%#.........#', 'k.TT...TT.(%%%%%%%%)...TT....O', 'k.........#%%%%%%%%#.........#', '#.........#%%%%%%%%#.........#', 'j.TT...TT.[%%%%%%%%]...TT....O', '#.........#%%%%%%%%#.........#', '#.........#%%%%%%%%#.........#', '##X##TTT###%%%%%%%%##X##TT####'] },
        { name: 'ชานมเดลิเวอรี', goal: 1.35, vs: '3,0,S 0,4,G', pat: 1.5, twist: 'ซีลแล้วขี่มอไซค์ส่ง 6 จุดทั่วเมือง ระวังรถที่แยกกับรถไฟ', shop: [
          '#kk#abc#pSS#', '#..........#', 'G..........#', 'G...TT......', '#...........', 'j..........#', 'T..........#', 'X..........#', '##TT##TT####'] }] }
    ,{ id: 'noodle', name: 'ร้านก๋วยเตี๋ยว', tag: 'ลวกเส้น ใส่เครื่อง ตักซุป ล้างชามให้ทัน', color: '#5fb86a', iv: 17,
      steps: ['ใส่เส้นลงหม้อลวก สุกแล้วรีบตัก ช้าไปเส้นอืด', 'ถือชามสะอาดไปตักเส้นที่หม้อ แล้วหยิบเครื่องตามใบสั่ง', 'วางที่หม้อซุป กดทำงานค้างไว้ แล้วเสิร์ฟ', 'ลูกค้ากินเสร็จจะคืนชามเปื้อน เอาไปล้างที่อ่าง ชามมีจำกัด'],
      show: [['Na0', 'Na1'], ['U1', 'Ub1'], ['Ub2', 'Sb2'], ['U0', 'U1']],
      maps: [
        { name: 'ก๋วยเตี๋ยวเจ้าเก่า', goal: 1.2, vs: '4,0,S 8,0,S 14,6,G 4,8,W', twist: 'ชามมีจำกัด ต้องล้างให้ทัน', g: [
          '#abc#SSS#1#2#3#', '#.............#', '#.............#', 'K....TTTT.....G', 'T.............G', 'T....TTTT.....O', 'R.............#', '#.............#', '##X##WW#TT##O##'] },
        { name: 'ก๋วยเตี๋ยวเรือ', goal: .85, vs: '13,0,G 0,1,S 0,7,S', twist: 'ลวกเส้นฝั่งซ้าย ขายฝั่งขวา ข้ามด้วยแพ', scene: 'river',
          movers: [{ x: 5, y: 2, w: 2, h: 2, dx: 3, per: 9, ph: 0 }, { x: 5, y: 5, w: 2, h: 2, dx: 3, per: 9, ph: .5 }], g: [
          '#abc#     #GG##', '#...S     T...O', 'K....     ....#', 'T....     ....1', 'T....     ....2', 'W....     ....3', 'R....     ....O', '#...S     T...X', '#T#X#     #TT##'] },
        { name: 'ก๋วยเตี๋ยวสองชั้น', goal: 1, vs: '8,0,S 4,10,W 0,8,G', twist: 'ลวกเส้นชั้นบน ตักซุปและล้างชามชั้นล่าง', up: 4, scene: 'loft', g: [
          '#abc#SSS##KTT##', '#.............#', '#.............#', '#.............#', '#.==.......==.#', '#.==.......==.#', 'G.............O', 'G.............1', 'T....TT..TT...2', 'O.............3', '##X##WW#R##TT##'] },
        { name: 'ก๋วยเตี๋ยวส่งทั่วเมือง', goal: .95, vs: '4,0,S 0,4,G', pat: 1.5, twist: 'ประคองชามขี่มอไซค์ส่ง 6 จุดทั่วเมือง ระวังรถที่แยกกับรถไฟ', shop: [
          '#abc#SS##K##', '#..........#', 'G..........#', 'G...TT......', '#...........', '1..........#', '2..........#', '3..........#', '#XWW#R##TT##'] }] }
    ,{ id: 'farm', name: 'ฟาร์มส่งครัว', tag: 'ปลูกผัก เลี้ยงสัตว์ ตกปลา ส่งวัตถุดิบเข้าครัว', color: '#7cc04a', iv: 16,
      steps: ['กดทำงานค้างที่แปลงเพื่อพรวนดิน แล้วหยอดเมล็ด หนึ่งเมล็ดเก็บได้ 2 ครั้ง', 'โยกปั๊มน้ำครั้งเดียว รดทุกแปลงที่ปลูกแล้วพร้อมกัน นัดเพื่อนปลูกให้ครบก่อน', 'ให้อาหารไก่และวัวเพื่อเก็บไข่กับนม บางแมพมีบ่อให้ตกปลา', 'ถือลังไปเก็บของให้ครบตามเมนู ล้างที่อ่างล้างผัก แล้วส่งเข้าครัว'],
      show: [['ja', 'jb', 'jc'], ['va', 'vb', 'vc'], ['h0', 've', 'vm', 'vf'], ['Habe', 'Labe']],
      maps: [
        { name: 'ไร่หลังครัว', goal: 1.25, vs: '9,0,G 14,3,W 0,3,N', twist: 'ปั๊มเดียวรดทั้งไร่ ระวังนกมาจิกผักสุก', crow: 24, scene: 'farm', g: [
          '##abc##K##GG#O#', '#.............#', 'f..PP.....PP..T', '#......W......T', 'N.............T', 'N..PP.....PP..T', '#.............#', '##X##TTTT##TO##'] },
        { name: 'ฟาร์มริมคลอง', goal: .6, pat: 1.3, vs: '13,0,G 14,2,F 0,7,W', twist: 'ปลูกฝั่งซ้าย ตกปลาและส่งครัวฝั่งขวา ข้ามด้วยแพ', scene: 'river',
          movers: [{ x: 5, y: 2, w: 2, h: 2, dx: 3, per: 9, ph: 0 }, { x: 5, y: 5, w: 2, h: 2, dx: 3, per: 9, ph: .5 }], g: [
          '#abc#     #GG##', 'K...#     T...O', 'W....     ....#', 'P....     ....F', 'P....     ....F', 'P....     ....T', 'P....     ....O', '#...T     T...X', '#TPP#     #KT##'] },
        { name: 'ไร่ขั้นบันได', goal: .95, vs: '7,0,W 4,10,G 7,10,G 0,9,M', twist: 'ปลูกบนเนิน เลี้ยงวัวและล้างผักด้านล่าง โยนลงมาก็ได้', up: 4, scene: 'terrace', g: [
          '#abc#TT##W#TT##', '#.............#', '#.PP..PP..PP..#', '#.............#', '#....==.......#', '#....==.......#', 'f.............O', 'M.............#', 'M....TT..K....O', '#.............#', '##X##GG##TT####'] },
        { name: 'ส่งผักสดทั่วเมือง', goal: .9, vs: '9,0,G 0,6,N 0,1,W', pat: 1.5, twist: 'เก็บจากไร่แล้วขี่มอไซค์ส่งครัว 6 จุดทั่วเมือง ระวังรถที่แยกกับรถไฟ', shop: [
          '#abc#K#GG#T#', '#..........#', 'f.PP..PP...#', 'N...........', 'N...........', 'W.PP..PP...#', '#..........#', 'X..........#', '##TT##TT####'] }] }
  ];
  // What the kitchen cooks: a tomato, b carrot, c corn, e egg, f fish, m milk. A map only gets dishes it can grow.
  const DISH = { a: 'ซุปมะเขือเทศ', b: 'แครอทย่าง', c: 'ข้าวโพดปิ้ง', e: 'ไข่ดาว', f: 'ปลาเผา', m: 'นมอุ่น', ab: 'สลัดผัก', ac: 'ซัลซาข้าวโพด', bc: 'ผัดผักรวม', ae: 'ไข่เจียวมะเขือเทศ', be: 'ไข่ม้วนแครอท', ce: 'ไข่คนข้าวโพด', am: 'ซุปครีมมะเขือเทศ', bm: 'ซุปครีมแครอท', cm: 'ซุปข้าวโพด', af: 'ต้มยำปลา', bf: 'ปลานึ่งแครอท', cf: 'ทอดมันปลาข้าวโพด',
    abc: 'สลัดชาวไร่', abe: 'ไข่กระทะ', bce: 'ไข่ตุ๋นผักรวม', ace: 'ไข่ยัดไส้', abm: 'สตูผัก', bcm: 'ผักอบครีม', acm: 'พาสต้าครีม', abf: 'ปลาราดซอส', bcf: 'ปลาย่างผักรวม', acf: 'แกงปลา' };
  // The city: every delivery shop (12 x 9) sits on its west side. ':' streets, '%' blocks (drawn by the renderer), six addresses.
  // Cars and trains keep to columns 21-22 and 31-32, which can only be crossed on the three streets.
  const CITY = (() => { const all = ':'.repeat(30), walk = '.........%%........%%.........', bl = '::%%%%%%:%%:%%%%%%:%%:%%%%%%::', put = (r, x, c) => r.slice(0, x) + c + r.slice(x + 1), no = '%'.repeat(30);
    return [put(put(no, 5, '!'), 24, '*'), walk, all, all, bl, put(bl, 14, '@'), all, all, bl, put(bl, 24, '&'), all, all, walk, put(put(no, 5, '$'), 15, '+')]; })();
  const PLACES = [null, { name: 'บ้านแดง', c: '#e8443a' }, { name: 'โรงเรียนฟ้า', c: '#2f7de0' }, { name: 'คลินิกเขียว', c: '#29a85a' }, { name: 'ตลาดเหลือง', c: '#f0a81c' }, { name: 'คอนโดม่วง', c: '#8a4fd8' }, { name: 'คาเฟ่ชมพู', c: '#e8508c' }];
  for (const job of JOBS) for (const m of job.maps) if (m.shop) Object.assign(m, {
    g: CITY.map((r, y) => (m.shop[y - 3] || '%'.repeat(12)) + (m.homes ? r.replace(/[!@$&*+]/g, c => ({ '!': 'A', '@': 'B', $: 'C' }[c] || '%')) : r)),
    vs: m.vs.replace(/,(\d+),/g, (_, y) => `,${+y + 3},`), span: 15, spanH: 10, bike: 1, city: 1, base: 11, spawn: [6, 7.5], scene: 'city',
    cars: [{ x: 21.5, dir: 1, per: 8, ph: 0, h: 14 }, { x: 22.5, dir: -1, per: 8, ph: .45, h: 14 }, { x: 32, dir: 1, per: 17, ph: .3, h: 14, run: 170, hw: 1, hl: 3.6, train: 1 }]
  });
  // vs: stations added to a map in team matches only, as 'x,y,letter'.
  const MODES = [
    { id: 'coop', name: 'ช่วยกันทำกะ', desc: 'ทำเงินรวมให้ถึงเป้าใน 2:30 นาที', time: 150 },
    { id: 'team', name: 'แข่งทีม', desc: 'แดงเจอฟ้า ผลักกันได้ แย่งของได้ มีไอเทมก่อกวนและเครื่องเพิ่ม', time: 150 },
    { id: 'ot', name: 'โอทีไม่รู้จบ', desc: 'ส่งงานเพื่อต่อเวลา พลาดแล้วเวลาหาย อยู่ให้นานที่สุด', time: 80 }
  ];
  // One active skill per character (index = look), one-use items from gift boxes, permanent gear from the shop.
  const SKILLS = [
    { name: 'ปั่นงาน', desc: 'เครื่องและแปลงที่กำลังทำงานคืบหน้าครึ่งทาง งานบนโต๊ะเสร็จทันที', cd: 28 },
    { name: 'เท้าไฟ', desc: 'วิ่งเร็วขึ้นมาก 6 วินาที', cd: 18 },
    { name: 'ป้าขอเวลา', desc: 'ลูกค้าทุกคนใจเย็นขึ้น 18 วินาที และไล่นกได้', cd: 30 },
    { name: 'บีตมือไว', desc: 'ทั้งทีมทำงานเร็ว 2.5 เท่า นาน 8 วินาที', cd: 26 },
    { name: 'ลุงจัดให้', desc: 'ของในมือข้ามไปขั้นถัดไปทันที', cd: 22 },
    { name: 'โชคดีจัง', desc: 'งานชิ้นถัดไปที่ส่งเองได้เงิน 2 เท่า', cd: 25 }
  ];
  const ITEMS = [
    { name: 'นาฬิกา', desc: 'เพิ่มเวลากะ 10 วินาที' }, { name: 'ชานมเย็น', desc: 'ทั้งทีมวิ่งเร็ว 10 วินาที' }, { name: 'นาฬิกาทราย', desc: 'หยุดเวลารอของลูกค้า 14 วินาที' },
    { name: 'เหรียญคู่', desc: 'เงิน 2 เท่าทั้งทีม 15 วินาที' }, { name: 'ตั๋วส่งด่วน', desc: 'ปิดงานที่ใกล้หมดเวลาที่สุดทันที' },
    // foe: only found in team matches
    { name: 'เปลือกกล้วย', desc: 'วางดักไว้ คู่แข่งเหยียบแล้วลื่น ของหลุดมือ', foe: 1 }, { name: 'นวมสปริง', desc: 'ต่อยคู่แข่งที่อยู่ใกล้ให้กระเด็นทุกคน', foe: 1 },
    { name: 'แม่เหล็กจอมฉก', desc: 'ดูดของจากมือคู่แข่งที่ใกล้ที่สุดมาใส่มือเรา', foe: 1 }, { name: 'กาวหนืด', desc: 'ทีมคู่แข่งเดินช้า 6 วินาที', foe: 1 }
  ];
  const GEAR = [
    { name: 'รองเท้าวิ่ง', desc: 'เดินเร็วขึ้น 7% ต่อขั้น', cost: [120, 280, 520] }, { name: 'ถุงมือช่าง', desc: 'ทำงานเร็วขึ้น 20% ต่อขั้น', cost: [120, 280, 520] },
    { name: 'นาฬิกาข้อมือ', desc: 'สกิลกลับมาเร็วขึ้น 12% ต่อขั้น', cost: [140, 320, 600] }, { name: 'กระปุกหมู', desc: 'เงินต่องานเพิ่ม 8% ต่อขั้น', cost: [160, 360, 680] },
    { name: 'กระเป๋าใบโต', desc: 'เริ่มกะพร้อมของสุ่ม 1 ชิ้น', cost: [250] }
  ];
  // 96 stages: 7 mixed chapters x 8 maps, then one chapter each for the pet salon, pizza, bubble tea, noodles and the farm. Even chapters use the stairs, door and motorbike maps; later ones stack more rules and raise the goals.
  const RULES = {
    rush: { name: 'ลูกค้าแน่นร้าน', desc: 'งานเข้าเร็วขึ้น' }, hurry: { name: 'ลูกค้าใจร้อน', desc: 'รอได้สั้นลง' }, big: { name: 'ออเดอร์ใหญ่', desc: 'งานหลายชิ้นตั้งแต่ต้น' },
    wax: { name: 'พื้นเพิ่งขัดเงา', desc: 'ลื่น เบรกยาก' }, strict: { name: 'หัวหน้าดุ', desc: 'ลูกค้าหนีโดนหัก 25 บาท' }, short: { name: 'กะสั้น', desc: 'มีเวลาแค่ 2:05 นาที' }
  };
  const CHAPTERS = ['เริ่มงานวันแรก', 'ขยายสาขา', 'มีลูกค้าประจำ', 'ส่งไกลถึงบ้าน', 'ร้านดังแล้ว', 'เทศกาลลดราคา', 'กะในตำนาน', 'เพื่อนซี้สี่ขา', 'พิซซ่าถึงหน้าบ้าน', 'ชานมแก้วโปรด', 'ก๋วยเตี๋ยวเจ้าดัง', 'จากไร่สู่ครัว'];
  const STAGES = [null]; { const R = Object.keys(RULES);
    for (let c = 0; c < 7; c++) for (let i = 0; i < 8; i++) {
      const job = i % 4, map = c === 6 ? [2, 3, 3, 2, 1, 2, 2, 3][i] : (c % 2) * 2 + (i >> 2), rules = []; for (let k = c * 2 + i; rules.length < [0, 0, 1, 1, 2, 2, 3][c]; k++) { const a = R[k % 6]; if (!rules.includes(a) && !(a === 'rush' && job === 3) && !(a === 'wax' && job === 3 && map === 1)) rules.push(a); }
      STAGES.push({ n: STAGES.length, c, d: [0, .3, 1, 1.5, 2.4, 3, 4][c], job, map, rules });
    }
    for (let c = 7; c < 12; c++) for (let i = 0; i < 8; i++) STAGES.push({ n: STAGES.length, c, d: [.4, .8, 1.2, 1.6, 2, 2.4, 2.8, 3.2][i], job: c - 3, map: i % 4, rules: [[], [], ['rush'], ['hurry'], ['strict', 'rush'], ['short'], ['hurry', 'strict'], ['rush', 'short']][i] }); }
  // Things that happen in the middle of a shift (from chapter 2 and in free play).
  const EVENTS = [{ name: 'ไฟดับ', desc: 'เห็นแค่รอบตัว', t: 10 }, { name: 'ฝนสาด พื้นลื่น', desc: 'เดินระวังหน่อย', t: 12 }, { name: 'ลูกค้า VIP', desc: 'ใบสั่งสีทอง ได้เงิน 2.5 เท่า', t: 4 }, { name: 'ชั่วโมงทอง', desc: 'ทุกงานได้เงิน 1.5 เท่า', t: 15 }];
  // The last stage of each chapter: the owner walks the shop and has to be won over with special orders.
  const isBoss = sg => sg > 0 && sg % 8 === 0;
  // Things to wear and ride. Looks only.
  const HATS = [['ไม่ใส่', 0], ['กรวยปาร์ตี้', 90], ['หมวกช่าง', 120], ['หูแมว', 160], ['มงกุฎดอกไม้', 200], ['งอบชาวนา', 240], ['เป็ดน้อย', 320], ['หมวกใบพัด', 400], ['มงกุฎทอง', 900]];
  const RIDES = [['สีเดียวกับเสื้อ', 0], ['ดำทอง', 150], ['นมชมพู', 150], ['มิ้นต์ครีม', 150], ['ลายวัว', 300], ['สายฟ้า', 450]];
  // Three daily jobs, the same for everyone on that date. k: what is counted.
  const DAILY = [{ k: 'jobs', n: 12, t: 'ส่งงานเอง 12 ชิ้น' }, { k: 'cash', n: 400, t: 'ทำเงินรวม ฿400' }, { k: 'skill', n: 6, t: 'ใช้สกิล 6 ครั้ง' }, { k: 'gift', n: 4, t: 'เก็บกล่องของขวัญ 4 กล่อง' }, { k: 'star3', n: 1, t: 'ได้ 3 ดาว 1 กะ' }, { k: 'team', n: 2, t: 'จบ 2 กะกับเพื่อนหรือบอต' }, { k: 'pass', n: 3, t: 'ผ่าน 3 กะ' }, { k: 'mix', n: 2, t: 'ทำงานให้ครบ 2 อาชีพ' }];
  function daily(date) { let s = 7; for (const c of date) s = (s * 31 + c.charCodeAt(0)) >>> 0; const a = DAILY.map((_, i) => i), out = []; for (let i = 0; i < 3; i++) { s = (s * 1664525 + 1013904223) >>> 0; out.push(a.splice(Math.floor(s / 4294967296 * a.length), 1)[0]); } return out.map(i => DAILY[i]); }
  // Player level from total XP.
  const RANKS = [[1, 'มือใหม่'], [3, 'พนักงานพาร์ตไทม์'], [6, 'พนักงานประจำ'], [10, 'หัวหน้ากะ'], [15, 'ผู้จัดการร้าน'], [20, 'เจ้าของกิจการ']];
  function levelOf(xp) { let lv = 1, need = 200, left = Math.max(0, xp || 0); while (left >= need && lv < 99) { left -= need; lv++; need = 140 + 60 * lv; } return { lv, at: Math.floor(left), need, rank: rankOf(lv) }; }
  const rankOf = lv => RANKS.filter(r => lv >= r[0]).pop()[1];
  const gearOf = g => GEAR.map((e, i) => { const v = Array.isArray(g) ? Math.floor(g[i]) : 0; return v > 0 ? Math.min(v, e.cost.length) : 0; });

  // What each map letter means, per job. Shared letters first.
  const COMMON = { '#': ['wall'], T: ['table'], X: ['bin'], O: ['out'], G: ['work'], '!': ['out', '1'], '@': ['out', '2'], $: ['out', '3'], '&': ['out', '4'], '*': ['out', '5'], '+': ['out', '6'] };
  const LEG = {
    wash: { a: ['src', 'la0'], b: ['src', 'lb0'], c: ['src', 'lc0'], W: ['washer'], D: ['dryer'] },
    ware: { a: ['src', 'ga'], b: ['src', 'gb'], c: ['src', 'gc'], d: ['src', 'gd'], K: ['src', 'K'], 1: ['stamp', '1'], 2: ['stamp', '2'], 3: ['stamp', '3'], A: ['dock', '1'], B: ['dock', '2'], C: ['dock', '3'] },
    bloom: { a: ['src', 'sa'], b: ['src', 'sb'], c: ['src', 'sc'], P: ['plot'], H: ['tap'], Q: ['table', 'can'] },
    pet: { a: ['src', 'ma0'], b: ['src', 'mb0'], c: ['src', 'mc0'], B: ['tub'], D: ['blow'], 1: ['src', 'r1'], 2: ['src', 'r2'], 3: ['src', 'r3'] },
    pizza: { d: ['src', 'd0'], a: ['src', 'qa'], b: ['src', 'qb'], c: ['src', 'qc'], V: ['oven'] },
    boba: { k: ['src', 'C'], p: ['src', 'o0'], j: ['src', 'o2'], a: ['tea', 'a'], b: ['tea', 'b'], c: ['tea', 'c'], S: ['pot'] },
    noodle: { a: ['src', 'Na0'], b: ['src', 'Nb0'], c: ['src', 'Nc0'], 1: ['src', 'G1'], 2: ['src', 'G2'], 3: ['src', 'G3'], S: ['pot'], K: ['rack'], R: ['ret'], W: ['sink'] },
    farm: { a: ['src', 'ja'], b: ['src', 'jb'], c: ['src', 'jc'], f: ['src', 'h0'], K: ['src', 'H'], P: ['bed'], W: ['well'], N: ['nest'], M: ['cow'], F: ['pond'] },
    fix: { a: ['src', 't0'], e: ['src', 'e0'], r: ['src', 'pr'], y: ['src', 'py'], b: ['src', 'pb'], U: ['pump'], N: ['weld'], 1: ['bay', '1'], 2: ['bay', '2'], 3: ['bay', '3'] }
  };
  const BELT = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], v: [0, 1] };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sorted = s => [...s].sort().join('');

  const cache = {};
  function level(j, m, sg, vs) {
    if (sg && STAGES[sg].rules.includes('wax')) { const k = j + '/' + m + 'w', L = level(j, m); return cache[k] ||= { ...L, src: { ...L.src, glide: 1 } }; }
    const key = j + '/' + m + (vs ? 'v' : ''); if (cache[key]) return cache[key];
    const job = JOBS[j]; let src = job.maps[m];
    if (vs) { const g = src.g.map(r => [...r]); for (const a of src.vs.split(' ')) { const [x, y, c] = a.split(','); g[y][x] = c; } src = { ...src, g: g.map(r => r.join('')) }; }
    const W = src.g[0].length, H = src.g.length;
    const L = { job, src, W, H, tiles: [], st: [], at: [], pads: [], to: [], spawns: [] };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = src.g[y][x]; let k = 'floor', b = null, s = -1;
      if (ch === ' ') k = 'void'; else if (ch === '~') k = 'slip';
      else if (BELT[ch] && !LEG[job.id][ch]) { k = 'belt'; b = BELT[ch]; }
      else if ('()[]'.includes(ch)) { k = 'pad'; L.pads.push([x + .5, y + .5, ch]); }
      else if (ch === '=') k = 'stair'; else if (ch === ':') k = 'road'; else if (ch === '%') k = 'solid';
      else if (ch !== '.') {
        const d = LEG[job.id][ch] || COMMON[ch]; k = 'solid';
        const old = d[0] === 'bay' && L.st.findIndex(q => q.k === 'bay' && q.a === d[1]);
        if (d[0] === 'wall') s = -1;
        else if (old !== false && old >= 0) { s = old; const q = L.st[s]; q.w = x - q.x + 1; q.h = y - q.y + 1; }
        else { s = L.st.length; L.st.push({ n: s, k: d[0], a: d[1], x, y, w: 1, h: 1 }); }
      }
      L.tiles.push({ k, b, up: y < (src.up || 0) ? 1 : 0, hid: ch === '%' }); L.at.push(s);
    }
    if (job.id === 'farm') { const has = L.st.map(s => s.k === 'src' && s.a[0] === 'j' ? s.a[1] : { nest: 'e', cow: 'm', pond: 'f' }[s.k]); L.menu = Object.keys(DISH).filter(d => [...d].every(c => has.includes(c))); }
    L.to = L.pads.map(q => L.pads.findIndex(o => o[2] === { '(': ')', ')': '(', '[': ']', ']': '[' }[q[2]]));
    const [cx, cy] = src.spawn || [W / 2, H / 2], open = [];
    L.tiles.forEach((t, i) => { if (t.k === 'floor') { const x = i % W + .5, y = (i / W | 0) + .5; open.push([Math.abs(x - cx) * .8 + Math.abs(y - cy) + (src.up && y < src.up + 2 ? 9 : 0), x, y]); } });
    open.sort((a, b) => a[0] - b[0]);
    for (const o of open) if (L.spawns.length < 4 && L.spawns.every(s => Math.hypot(s[0] - o[1], s[1] - o[2]) > 1.6)) L.spawns.push([o[1], o[2]]);
    return cache[key] = L;
  }
  const tile = (L, x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= L.W || y >= L.H ? null : L.tiles[y * L.W + x]; };
  // Two floors: rows above src.up are upstairs, 'stair' tiles (two rows) join them. Height is only for drawing and throwing.
  const UP = 1.15;
  function height(L, x, y) { const u = L.src.up; if (!u) return 0; const t = tile(L, x, y); return t && t.k === 'stair' ? UP * clamp(1 - (y - u) / 2, 0, 1) : y < u ? UP : 0; }
  // Can you walk between two neighbouring tiles?
  function conn(L, a, b) { if (a === b) return true; const s = L.tiles[a], t = L.tiles[b]; if (!s || !t) return false; if (s.k === 'stair' && t.k === 'stair') return true; if (s.k === 'stair' || t.k === 'stair') { const st = s.k === 'stair' ? a : b, fl = a + b - st, ry = Math.floor(st / L.W); return ry !== Math.floor(fl / L.W) && L.tiles[ry * L.W + fl % L.W].k === 'stair'; } return s.up === t.up; }
  const onBike = (L, p) => { const t = L.src.bike && tile(L, p.x, p.y); return !!t && t.k === 'road'; };
  const idx = (L, x, y) => Math.floor(y) * L.W + Math.floor(x);
  // Cars and trains crossing the streets on city maps: [x, y] at time t. hw, hl = half width and half length that hit, run = distance per lap.
  const car = (c, t) => { const k = ((t / c.per + c.ph) % 1 + 1) % 1, y = -5 - (c.hl || 0) + k * (c.run || 34); return [c.x, c.dir > 0 ? y : c.h - y]; };
  const trainNear = (c, t) => { const [, y] = car(c, t + 2.4), [, z] = car(c, t); return y > -c.hl && z < c.h + c.hl; };   // lights flash and the bell rings
  const solid = (L, x, y) => { const t = tile(L, x, y); return !t || t.k === 'solid'; };
  const stationAt = (L, x, y) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= L.W || y >= L.H) return null; const n = L.at[y * L.W + x]; return n < 0 ? null : L.st[n]; };

  function mover(m, t) {
    const k = clamp(.5 - .85 * Math.cos(2 * Math.PI * (t / m.per + m.ph)), 0, 1);
    return [m.x + (m.dx || 0) * k, m.y + (m.dy || 0) * k];
  }
  function riding(L, x, y, t) {
    return (L.src.movers || []).find(m => { const [a, b] = mover(m, t); return x > a - .2 && x < a + m.w + .2 && y > b - .15 && y < b + m.h + .15; });
  }
  function safe(L, x, y, t) {
    for (const [a, b] of [[0, 0], [.22, 0], [-.22, 0], [0, .22], [0, -.22]]) { const q = tile(L, x + a, y + b); if (q && q.k !== 'void') return true; }
    return !!riding(L, x, y, t);
  }
  // The boss walks a fixed loop through the four start points, so every browser can work out where he is.
  function boss(L, t) {
    if (!L.walk) {
      const ok = (i, u) => ['floor', 'slip'].includes(L.tiles[i]?.k) && L.tiles[i].up === u, S = L.spawns.map(s => idx(L, s[0], s[1])), u = L.tiles[S[0]].up, P = [];
      for (let k = 0, from = S[0]; k < 4; k++) { const to = S[(k + 1) % 4], prev = { [from]: -1 }, Q = [from]; for (const i of Q) { if (i === to) break; for (const [d, x] of [[1, 1], [-1, -1], [L.W, 0], [-L.W, 0]]) { const j = i + d, a = i % L.W + x; if (a >= 0 && a < L.W && ok(j, u) && !(j in prev)) { prev[j] = i; Q.push(j); } } } if (!(to in prev)) continue; const seg = []; for (let i = to; i !== from; i = prev[i]) seg.unshift(i); P.push(...seg); from = to; }
      if (P.at(-1) !== S[0] || !P.length) P.push(...P.slice(0, -1).reverse(), S[0]);
      L.walk = P.map(i => [i % L.W + .5, (i / L.W | 0) + .5]);
    }
    const P = L.walk, k = Math.max(0, t) * 1.3, i = Math.floor(k) % P.length, f = k % 1, a = P[i], b = P[(i + 1) % P.length]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, dx: b[0] - a[0], dy: b[1] - a[1] || (b[0] === a[0] ? 1 : 0) };
  }
  const dockOpen = (d, t, L) => L && L.src.homes ? true : Math.floor(Math.max(0, t) / 11) % 3 !== d - 1;

  // Movement runs on each player's own device, so walking never feels laggy.
  const STUN = .5;                                                 // seconds without control after a shove
  function newBody(x, y) { return { x, y, vx: 0, vy: 0, dx: 0, dy: 1, sx: x, sy: y, dash: 0, cd: 0, dead: 0, pad: 0, dn: 0, stun: 0 }; }
  // k = [count, vx, vy] from the snapshot: a new count means this body was just sent flying. True when it was.
  function jolt(p, k) {
    if (!Array.isArray(k) || p.kn === k[0]) return false; const first = p.kn === undefined; p.kn = k[0]; if (first || p.dead > 0) return false;
    p.vx = clamp(+k[1] || 0, -14, 14); p.vy = clamp(+k[2] || 0, -14, 14); p.dash = 0; p.stun = STUN; return true;
  }
  function move(L, p, inp, dt, t, others, boost = 1) {
    p.cd = Math.max(0, p.cd - dt); p.dash = Math.max(0, p.dash - dt);
    if (p.dead > 0) { p.dead -= dt; if (p.dead <= 0) { p.dead = 0; p.x = p.sx; p.y = p.sy; p.vx = p.vy = 0; p.on = undefined; p.hit = 0; } return; }
    const out = p.stun > 0; p.stun = Math.max(0, p.stun - dt);
    let ix = out ? 0 : inp.x, iy = out ? 0 : inp.y; const m = Math.hypot(ix, iy);
    if (m > 1) { ix /= m; iy /= m; }
    if (m > .2) { const q = Math.hypot(ix, iy); p.dx = ix / q; p.dy = iy / q; }
    const here = tile(L, p.x, p.y) || { k: 'void' };
    const grip = here.k === 'slip' ? 1.7 : here.k === 'road' && !L.src.glide ? 7 : L.src.glide ? 3.2 : p.wet ? 4 : 14;
    const sp = 4.3 * boost * (here.k === 'road' ? 1.7 : 1), a = 1 - Math.exp(-(out ? 4.5 : grip) * dt);
    if (inp.dash && p.cd <= 0 && !out) { p.dn++; p.cd = .75; p.dash = .17; p.vx = p.dx * 10.5; p.vy = p.dy * 10.5; }
    if (p.dash <= 0) { p.vx += (ix * sp - p.vx) * a; p.vy += (iy * sp - p.vy) * a; }
    let ox = 0, oy = 0;
    if (here.b) { ox += here.b[0] * 1.9; oy += here.b[1] * 1.9; }
    if (L.src.tilt) ox += L.src.tilt * Math.sin(t * .8);
    const r = here.k === 'void' && riding(L, p.x, p.y, t);
    if (r) { const u = mover(r, t), v = mover(r, t - dt); p.x += u[0] - v[0]; p.y += u[1] - v[1]; }
    for (const o of others || []) { const ex = p.x - o.x, ey = p.y - o.y, d = Math.hypot(ex, ey); if (d < .6 && d > .001) { ox += ex / d * (.6 - d) * 12; oy += ey / d * (.6 - d) * 12; } }
    p.x += (p.vx + ox) * dt; p.y += (p.vy + oy) * dt;
    const R = .3, own = L.src.up ? p.on ?? idx(L, p.x, p.y) : -1;
    for (let k = 0; k < 2; k++) for (let y = Math.floor(p.y - R); y <= Math.floor(p.y + R); y++) for (let x = Math.floor(p.x - R); x <= Math.floor(p.x + R); x++) {
      if (!solid(L, x + .5, y + .5) && (own < 0 || conn(L, own, y * L.W + x))) continue;
      const nx = clamp(p.x, x, x + 1), ny = clamp(p.y, y, y + 1), ex = p.x - nx, ey = p.y - ny, d = Math.hypot(ex, ey);
      if (d >= R) continue;
      if (d < 1e-4) { const c = [[p.x - x, -1, 0], [x + 1 - p.x, 1, 0], [p.y - y, 0, -1], [y + 1 - p.y, 0, 1]].sort((q, w) => q[0] - w[0])[0]; p.x += c[1] * (c[0] + R); p.y += c[2] * (c[0] + R); }
      else { p.x = nx + ex / d * R; p.y = ny + ey / d * R; }
    }
    if (L.src.up) p.on = idx(L, p.x, p.y);
    if (L.pads.length) {
      const i = L.pads.findIndex(q => Math.hypot(q[0] - p.x, q[1] - p.y) < .42);
      if (i < 0) p.pad = 0; else if (!p.pad) { p.pad = 1; p.x = L.pads[L.to[i]][0]; p.y = L.pads[L.to[i]][1]; p.tele = 1; }
    }
    for (const c of L.src.cars || []) { const [a, b] = car(c, t); if (t > 0 && Math.abs(p.x - a) < (c.hw || .72) && Math.abs(p.y - b) < (c.hl || 1.15)) { p.dead = 1.5; p.hit = 1; p.on = undefined; } }
    if (p.dash <= 0 && !safe(L, p.x, p.y, t)) { p.dead = 1.5; p.fx = p.x; p.fy = p.y; }
  }

  // The station a player is facing.
  function target(L, p) {
    let best = null, bs = 1e9;
    for (let y = Math.floor(p.y) - 1; y <= p.y + 1; y++) for (let x = Math.floor(p.x) - 1; x <= p.x + 1; x++) {
      const s = stationAt(L, x + .5, y + .5); if (!s || L.src.up && !conn(L, idx(L, p.x, p.y), y * L.W + x)) continue;
      const ex = clamp(p.x, x, x + 1) - p.x, ey = clamp(p.y, y, y + 1) - p.y, d = Math.hypot(ex, ey);
      if (d > .72) continue;
      const cx = x + .5 - p.x, cy = y + .5 - p.y, dot = (cx * p.dx + cy * p.dy) / Math.hypot(cx, cy);
      if (dot < .45) continue;
      const sc = d * .7 - dot; if (sc < bs) { bs = sc; best = s; }
    }
    return best;
  }
  function floorNear(items, p, L) {
    let b = null, bd = .95;
    for (const f of items) { const d = Math.hypot(f.x - p.x - p.dx * .35, f.y - p.y - p.dy * .35); if (!f.fly && d < bd && !(L && L.src.up && Math.abs(height(L, f.x, f.y) - height(L, p.x, p.y)) > .7)) { bd = d; b = f; } }
    return b;
  }

  function combine(a, b) {
    if (a[0] === 'F' && b[0] === 'F' || a[0] === 'f' && b[0] === 'f') return a.length + b.length <= 5 ? a[0] + sorted(a.slice(1) + b.slice(1)) : null;
    if (a[0] === 'g' && b[0] === 'K') [a, b] = [b, a];
    if (a[0] === 'K' && b[0] === 'g') return a.length < 3 ? 'K' + sorted(a.slice(1) + b[1]) : null;
    if (a[0] === 'r' && b[0] === 'm') [a, b] = [b, a];
    if (a[0] === 'm' && a[2] === '3' && b[0] === 'r') return 'n' + a[1] + b[1];
    if (a[0] === 'p' && b[0] === 'p') {
      if (a === b) return null;
      return 'p' + ({ ry: 'o', br: 'v', by: 'g' }[sorted(a[1] + b[1])] || 'k');
    }
    if (a[0] === 'q' && b[0] === 'y') [a, b] = [b, a];                      // topping on a pizza base
    if (a[0] === 'y' && b[0] === 'q') return a.length < 4 ? 'y' + sorted(a.slice(1) + b[1]) : null;
    if (a[0] === 'o' && b[0] === 'C') [a, b] = [b, a];                      // pearls (1) or jelly (2) in a cup of tea
    if (a[0] === 'v' && b[0] === 'H') [a, b] = [b, a];                      // produce in a crate
    if (a[0] === 'H' && b[0] === 'v') return a.length < 4 && !a.includes(b[1]) ? 'H' + sorted(a.slice(1) + b[1]) : null;   // no dish needs two of a kind
    if (/^C.0$/.test(a) && (b === 'o1' || b === 'o2')) return a.slice(0, 2) + b[1];
    if (b[0] === 'U') [a, b] = [b, a];                                      // boiled noodles, then one topping, in a bowl
    if (a === 'U1' && /^N.1$/.test(b)) return 'U' + b[1] + '0';
    if (/^U.0$/.test(a) && b[0] === 'G') return a.slice(0, 2) + b[1];
    return null;
  }
  // What holding "work" turns an item into at a station: [result, seconds]
  function process(job, s, c) {
    if (!c) return null;
    if (s.k === 'work') {
      if (job.id === 'wash' && c[0] === 'l' && c[2] === '2') return ['F' + c[1], 1.5];
      if (job.id === 'ware' && c[0] === 'K' && c.length > 1) return ['J' + c.slice(1), 1.4];
      if (job.id === 'bloom' && c[0] === 'f') return ['w' + c.slice(1), 1.4];
      if (job.id === 'pet' && c[0] === 'm' && c[2] === '2') return ['m' + c[1] + '3', 1.7];
      if (job.id === 'pizza' && c === 'd0') return ['y', 1.5];
      if (job.id === 'boba' && /^C.\d$/.test(c)) return ['E' + c.slice(1), 1.2];
      if (job.id === 'farm' && c[0] === 'H' && c.length > 1) return ['L' + c.slice(1), 1.3];
      if (job.id === 'noodle' && /^U.[1-3]$/.test(c)) return ['S' + c.slice(1), 1.2];
    }
    if (s.k === 'stamp' && c[0] === 'J') return ['Z' + c.slice(1) + s.a, .7];
    if (s.k === 'sink' && c === 'U0') return ['U1', 1.6];
    if (s.k === 'tub' && c[0] === 'm' && c[2] === '0') return ['m' + c[1] + '1', 1.8];
    if (s.k === 'pump' && c === 't0') return ['t1', 2];
    if (s.k === 'weld' && c === 'e0') return ['e1', 2.3];
    return null;
  }
  const HOLD = { table: 1, work: 1, tub: 1, stamp: 1, pump: 1, weld: 1, sink: 1 };
  // Machines that run on their own once loaded: ph 0 empty or loading, 1 running, 2 finished (and p counts towards spoiling).
  const AUTO = { washer: 1, dryer: 1, blow: 1, oven: 1, pot: 1, nest: 1, cow: 1 };
  // Farm beds: ph 0 grass, 1 dug, 2 planted and dry, 3 growing, 4 ripe (two pickings), 5 rotten.
  const RIPE = { plot: 3, bed: 4 };
  const isBowl = c => c[0] === 'U' || c[0] === 'S', BOWLS = [3, 3, 4, 5, 6];

  function create(j, m, mode, n, seed, sg = 0) {
    const L = level(j, m, sg, mode === 1), R = Object.fromEntries((sg ? STAGES[sg].rules : []).map(a => [a, 1])), G = { R, j, m, mode, n, L, t: -3.5, left: R.short ? 125 : MODES[mode].time, sc: [0, 0], ord: [], fl: [], ev: [], es: 0, id: 1, next: .5, streak: 0, done: 0, miss: 0, over: 0, seed: seed || 1, P: [], q: null, qT: 14, qn: 0, gf: [], gT: 9, tr: [], B: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], cr: null, crT: L.src.crow || 0, v: null, vT: !sg || STAGES[sg].c && !isBoss(sg) ? 22 : 1e9, z: isBoss(sg) ? [[3, 3, 4, 5, 6][n], 0] : null, bT: 4 };
    G.S = L.st.map(s => ({ s, i: s.a === 'can' ? ['c3'] : [], ph: 0, p: 0, o: 0, w: 1 }));
    const rack = G.S.find(q => q.s.k === 'rack'); if (rack) { G.bowls = BOWLS[n] + (mode === 1 ? 1 : 0); rack.i = Array(G.bowls).fill('U1'); G.back = []; }
    return G;
  }
  const rnd = G => { G.seed = (G.seed * 1664525 + 1013904223) >>> 0; return G.seed / 4294967296; };
  const pick = (G, a) => a[Math.floor(rnd(G) * a.length)];
  const ev = (G, k, x, y, v) => { G.ev.push([++G.es, k, +x.toFixed(1), +y.toFixed(1), v || 0]); if (G.ev.length > 12) G.ev.shift(); };
  const mid = q => [q.s.x + q.s.w / 2, q.s.y + q.s.h / 2];
  const rate = n => [1, 1, .72, .58, .5][n] || 1;
  function targets(n, j, m, sg = 0) { const c = sg ? STAGES[sg].d : 0; return [60 + 25 * c, 150 + 30 * c, 290 + 35 * c].map((v, i) => v * (i && sg && STAGES[sg].c ? 1.15 : 1) * (sg ? STAGES[sg].rules.reduce((q, k) => q * ({ short: .82, big: n === 1 ? .55 : n === 2 ? .7 : .9, wax: .92 }[k] || 1), 1) : 1)).map(v => Math.round(v * (JOBS[j].maps[m].goal || 1) / rate(n) / 10) * 10); }

  function newOrder(G) {
    const id = G.L.job.id, hard = Math.min(1, G.done / 8 + (G.R.big ? .6 : 0)); let need;
    const some = (abc, k) => sorted(Array.from({ length: k }, () => pick(G, abc)).join(''));
    if (id === 'wash') need = 'F' + some('abc', 1 + (rnd(G) < .35 + hard * .3) + (rnd(G) < hard * .35));
    if (id === 'ware') need = 'Z' + some('abcd', 1 + (rnd(G) < .4 + hard * .35)) + pick(G, '123');
    if (id === 'bloom') need = 'w' + some('abc', 1 + (rnd(G) < .5) + (rnd(G) < hard * .5));
    if (id === 'pet') need = 'n' + pick(G, 'abc') + (rnd(G) < .25 - hard * .2 ? '0' : pick(G, '123'));
    if (id === 'pizza') need = 'z' + some('abc', 1 + (rnd(G) < .45 + hard * .3) + (rnd(G) < hard * .4));
    if (id === 'boba') need = 'E' + pick(G, 'abc') + (rnd(G) < .3 - hard * .25 ? '0' : rnd(G) < .6 ? '1' : '2');
    if (id === 'noodle') need = 'S' + pick(G, 'abc') + pick(G, '123');
    if (id === 'farm') { const k = 1 + (rnd(G) < .4 + hard * .3) + (rnd(G) < hard * .35); need = 'L' + pick(G, G.L.menu.filter(d => d.length === k)); }
    if (id === 'fix') {
      const c = ['t1', 'e1', 'p' + pick(G, hard > .2 ? 'rybovg' : 'rybo')].sort(() => rnd(G) - .5);
      need = c.slice(0, 1 + (rnd(G) < .55) + (rnd(G) < hard * .6)).join();
    }
    const tot = Math.round(((id === 'fix' ? 70 : 78) + (G.n === 1 ? 24 : 8) - hard * 14) * (G.R.hurry ? .75 : 1) * (G.L.src.pat || 1));
    return { id: G.id++, need, rem: tot, tot, v: G.L.src.city && !G.L.src.homes ? 1 + Math.floor(rnd(G) * 6) : 0 };   // v: car bay, or address in the city
  }
  const worth = need => need[0] === 'L' ? 18 + 10 * (need.length - 1) : need[0] === 'S' ? 40 : need[0] === 'E' ? need[2] === '0' ? 26 : 34 : need[0] === 'n' ? need[2] === '0' ? 28 : 36 : need.includes(',') || /^[tep]/.test(need) ? 16 + 12 * need.split(',').length : 18 + 10 * need.replace(/[^a-d]/g, '').length;
  const crew = (G, p) => G.B[G.mode === 1 ? p.team : 0];         // timers: [fast work, fast feet, patience frozen, double pay, stuck in glue]
  // Skill of character 4: push the held item one step along.
  function advance(G, c) {
    const id = G.L.job.id;
    if (id === 'wash' && c[0] === 'l' && c !== 'lx') return c[2] === '2' ? 'F' + c[1] : 'l' + c[1] + (+c[2] + 1);
    if (id === 'ware') { if (c[0] === 'K' && c.length > 1) return 'J' + c.slice(1); if (c[0] === 'J') { const o = G.ord.filter(a => a.need.slice(1, -1) === c.slice(1)).sort((a, b) => a.rem - b.rem)[0]; return o ? o.need : null; } }
    if (id === 'bloom') { if (c[0] === 's') return 'f' + c[1]; if (c[0] === 'f') return 'w' + c.slice(1); }
    if (id === 'pet' && c[0] === 'm') { if (c[2] < '3') return 'm' + c[1] + (+c[2] + 1); return G.ord.filter(a => a.need[1] === c[1] && a.need[2] !== '0').sort((a, b) => a.rem - b.rem)[0]?.need || null; }
    if (id === 'pizza') { if (c === 'd0') return 'y'; if (c[0] === 'y' && c.length > 1) return 'z' + c.slice(1); }
    if (id === 'boba') { if (c === 'o0') return 'o1'; if (/^C.\d$/.test(c)) return 'E' + c.slice(1); }
    if (id === 'noodle') { if (/^N.0$/.test(c)) return c.slice(0, 2) + '1'; if (c === 'U0') return 'U1'; if (/^U.[1-3]$/.test(c)) return 'S' + c.slice(1); }
    if (id === 'farm') { if (c[0] === 'j') return 'v' + c[1]; if (c[0] === 'H' && c.length > 1) return 'L' + c.slice(1); }
    if (id === 'fix' && (c === 't0' || c === 'e0')) return c[0] + '1';
    return null;
  }
  function skill(G, p) {
    if (p.cd > 0) return ev(G, 'no', p.x, p.y); const k = p.lk, T = crew(G, p); let ok = true;
    if (k === 0) { ok = false; for (const q of G.S) { if (AUTO[q.s.k] && q.ph === 1 || RIPE[q.s.k] && q.ph === RIPE[q.s.k] - 1) { q.p = Math.min(1, q.p + .5); ok = true; } const r = HOLD[q.s.k] && process(G.L.job, q.s, q.i[0]); if (r) { q.i = [r[0]]; q.p = 0; ok = true; ev(G, 'done', ...mid(q)); } } }
    if (k === 1) p.fast = 6;
    if (k === 2) { ok = G.ord.length > 0; G.ord.forEach(o => { o.rem = Math.min(o.tot, o.rem + 18); }); if (G.cr) { G.cr = null; G.crT = G.L.src.crow; } }
    if (k === 3) T[0] = 8;
    if (k === 4) { const r = p.h && advance(G, p.h); if (r) p.h = r; else ok = false; }
    if (k === 5) p.luck = 1;
    if (!ok) return ev(G, 'no', p.x, p.y); p.cd = p.cm = SKILLS[k].cd * (1 - .12 * p.gr[2]); ev(G, 'skill', p.x, p.y, k);
  }
  const rivals = (G, p) => G.mode === 1 ? G.P.filter(o => o && !o.off && !o.z && o.team !== p.team) : [];
  // Send player p flying along (x, y). With drop, whatever they carry flies out of their hands and lands on the floor for anyone to grab.
  function knock(G, p, x, y, v, drop) {
    if (p.safe > 0 || p.z || p.off) return false; const d = Math.hypot(x, y) || 1; x /= d; y /= d;
    p.kb = [p.kb[0] + 1, +(x * v).toFixed(1), +(y * v).toFixed(1)]; p.daze = STUN; p.safe = 1.8;
    if (drop && p.h) { G.fl.push({ id: G.id++, x: p.x, y: p.y, c: p.h, fly: 1, vx: x * 6, vy: y * 6, d: 3, by: G.P.indexOf(p), loose: 1 }); p.h = null; }
    return true;
  }
  // A dash into somebody is a shove: rivals fly far and drop things, teammates only get a bump.
  function shove(G, p) {
    for (const o of G.P) {
      if (!o || o === p || o.off || o.z) continue; const x = o.x - p.x, y = o.y - p.y, d = Math.hypot(x, y), foe = G.mode === 1 && o.team !== p.team;
      if (d > 1 || (x * p.dx + y * p.dy) < d * .3 || Math.abs(height(G.L, o.x, o.y) - height(G.L, p.x, p.y)) > .7) continue;
      if (knock(G, o, x + p.dx * .5, y + p.dy * .5, foe ? 12 : 6, foe)) { p.sh = 0; ev(G, 'shove', o.x, o.y, foe ? 1 : 0); return; }
    }
  }
  // Sabotage items, team matches only. False = nothing to use it on, so it stays in the pocket.
  function sabotage(G, p, k) {
    const R = rivals(G, p), far = o => Math.hypot(o.x - p.x, o.y - p.y);
    if (k === 5) {
      const at = [[p.x - p.dx * .6, p.y - p.dy * .6], [p.x, p.y]].find(a => { const t = tile(G.L, ...a); return t && !['solid', 'void', 'pad'].includes(t.k); }); if (!at) return false;
      G.tr.push({ id: G.id++, x: at[0], y: at[1], team: p.team, r: 40 }); if (G.tr.length > 6) G.tr.shift(); return true;
    }
    if (k === 6) { const near = R.filter(o => far(o) < 3.2); return near.map(o => knock(G, o, o.x - p.x, o.y - p.y, 13, 1) && ev(G, 'shove', o.x, o.y, 1) === undefined).some(Boolean); }
    if (k === 7) { const o = !p.h && R.filter(o => o.h).sort((a, b) => far(a) - far(b))[0]; if (!o) return false; p.h = o.h; o.h = null; ev(G, 'steal', o.x, o.y); return true; }
    if (!R.length) return false; G.B[1 - p.team][4] = 6; ev(G, 'glue', p.x, p.y, 1 - p.team); return true;
  }
  const loot = G => G.mode === 1 && rnd(G) < .65 ? 5 + Math.floor(rnd(G) * 4) : Math.floor(rnd(G) * 5);
  function use(G, p) {
    if (p.it < 0) return ev(G, 'no', p.x, p.y); const T = crew(G, p), k = p.it;
    if (ITEMS[k].foe && !sabotage(G, p, k)) return ev(G, 'no', p.x, p.y);
    if (k === 4) { const o = [...G.ord].sort((a, b) => a.rem - b.rem)[0]; if (!o) return ev(G, 'no', p.x, p.y); const q = G.S.find(a => a.o === o.id); pay(G, o, p, p.x, p.y); if (q) { q.o = 0; q.i = []; q.p = 0; q.w = 2; } }
    if (k === 0) G.left += 10; if (k === 1) T[1] = 10; if (k === 2) T[2] = 14; if (k === 3) T[3] = 15;
    p.it = -1; ev(G, 'item', p.x, p.y, k);
  }
  function pay(G, o, p, x, y) {
    const tip = Math.round(12 * o.rem / o.tot); G.streak = o.rem / o.tot > .3 ? Math.min(4, G.streak + 1) : 0;
    let v = worth(o.need) + tip + (G.mode === 1 ? 0 : G.streak * 2); v = Math.round(v * (1 + .08 * (p.gr ? p.gr[3] : 0)));
    if (o.vip) v = Math.round(v * (o.vip === 1 ? 2.5 : 1.5)); if (G.v && G.v.k === 3) v = Math.round(v * 1.5);
    if (p.luck || crew(G, p)[3] > 0) { v *= 2; p.luck = 0; ev(G, 'x2', x, y, 2); }
    G.sc[G.mode === 1 ? p.team : 0] += v; G.done++; p.n = (p.n || 0) + 1;
    if (G.q && (G.q.k === 0 || o.rem / o.tot > .5)) { G.q.c++; if (G.q.c >= G.q.n) { G.sc[0] += G.q.v; ev(G, 'quest', x, y, G.q.v); gift(G); G.q = null; G.qT = 12; } }
    if (o.vip === 2 && G.z && G.z[1] < G.z[0]) { G.z[1]++; ev(G, 'heart', x, y); if (G.z[1] === G.z[0]) { G.sc[0] += 50; ev(G, 'bossok', x, y, 50); } }
    if (G.mode === 2) G.left = Math.min(120, G.left + Math.max(6, 17 - G.done * .5));
    G.ord = G.ord.filter(q => q !== o); ev(G, 'cash', x, y, v);
  }

  // Try to put item c into station q. Returns what stays in the hand, or undefined if refused.
  function put(G, q, c, p) {
    const k = q.s.k, job = G.L.job;
    if (HOLD[k]) {
      if (!q.i.length) { if (k !== 'table' && !process(job, q.s, c)) return; q.i = [c]; q.p = 0; return null; }
      const r = combine(c, q.i[0]); if (!r) return; q.i = [r]; q.p = 0; return null;
    }
    if (k === 'src' && c[0] === 'm' && q.s.a[0] === 'm') return c[1] === q.s.a[1] ? null : undefined;      // home to the basket
    if (k === 'src') return combine(c, q.s.a) || (c === q.s.a ? null : undefined);
    if (k === 'bin' && c[0] === 'm') return; if (k === 'bin' && c[0] === 'n') return 'm' + c[1] + '3';          // only the bow comes off
    if (k === 'blow') { if (q.ph || q.i.length || c[0] !== 'm' || c[2] !== '1') return; q.i = [c]; q.ph = 1; q.p = 0; return null; }
    if (k === 'bin' && isBowl(c)) return c.length > 2 ? 'U0' : undefined;                                         // the food goes, the bowl stays
    if (k === 'oven') { if (q.ph || q.i.length || c[0] !== 'y' || c.length < 2) return; q.i = [c]; q.ph = 1; q.p = 0; return null; }
    if (k === 'pot') {
      if (!q.ph && !q.i.length && (c === 'o0' || /^N.0$/.test(c))) { q.i = [c]; q.ph = 1; q.p = 0; return null; }
      const r = q.ph === 2 && combine(c, q.i[0]); if (!r) return; q.i.pop(); if (!q.i.length) q.ph = q.p = 0; return r;   // scoop straight into a cup or bowl
    }
    if (k === 'nest' || k === 'cow') { if (c === 'h0' && !q.ph && !q.i.length) { q.i = [c]; q.ph = 1; q.p = 0; return null; } }
    if (k === 'bed' && c[0] === 'j') { if (q.ph !== 1) return; q.ph = 2; q.p = 0; q.i = [c[1]]; return null; }
    if (k === 'bed' && q.ph === 4 || (k === 'nest' || k === 'cow') && q.ph === 2 || k === 'pond') {               // straight into the crate
      const r = c[0] === 'H' && q.i.length && combine(c, q.i[0]); if (!r) return; q.i.pop(); if (!q.i.length) q.ph = q.p = 0; return r;
    }
    if (k === 'tea') return c === 'C' ? 'C' + q.s.a + '0' : undefined;
    if (k === 'rack') { if (c === 'U1') { q.i.push(c); return null; } const r = q.i.length && combine(c, 'U1'); if (!r) return; q.i.pop(); return r; }
    if (k === 'ret') { if (c !== 'U0') return; q.i.push(c); return null; }
    if (k === 'bin') return c[0] === 'c' ? undefined : null;
    if (k === 'washer' || k === 'dryer') {
      if (q.ph || q.i.length > 1 || c[0] !== 'l' || c[2] !== (k === 'washer' ? '0' : '1')) return;
      q.i.push(c); return null;
    }
    if (k === 'tap') return c[0] === 'c' && c !== 'c3' ? 'c3' : undefined;
    if (k === 'plot') {
      if (c[0] === 's' && !q.ph) { q.ph = 1; q.p = 0; q.i = [c[1]]; return null; }
      if (c[0] === 'f' && q.ph === 3) { const r = combine(c, 'f' + q.i[0]); if (r) { q.ph = 0; q.i = []; return r; } }
      return;
    }
    if (k === 'bay') { const n = q.i.indexOf(c); if (n < 0) return; q.i[n] = '!' + c; const o = G.ord.find(a => a.id === q.o); if (o) o.need = q.i.join(); return null; }
    if (k === 'out' || k === 'dock') {
      if (!p || k === 'dock' && (!dockOpen(+q.s.a, G.t, G.L) || c.slice(-1) !== q.s.a)) return;
      const o = G.ord.filter(a => !(k === 'out' && q.s.a) || a.v === +q.s.a).filter(a => a.need === c || c[0] === 'm' && c[2] === '3' && a.need === 'n' + c[1] + '0').sort((a, b) => a.rem - b.rem)[0]; if (!o) return;
      pay(G, o, p, ...mid(q)); return null;
    }
  }
  function grab(G, p) {
    const s = target(G.L, p), q = s && G.S[s.n], f = !p.h && floorNear(G.fl, p, G.L);
    if (p.h) {
      if (q) { const r = put(G, q, p.h, p); if (r === undefined) ev(G, 'no', p.x, p.y); else { const tap = q.s.k === 'tap'; p.h = r; ev(G, tap ? 'water' : 'put', p.x, p.y); } }
      else { G.fl.push({ id: G.id++, x: p.x + p.dx * .3, y: p.y + p.dy * .3, c: p.h }); p.h = null; ev(G, 'put', p.x, p.y); }
      return;
    }
    let got = null;
    if (q) {
      const k = s.k;
      if (k === 'src') got = s.a;
      else if (HOLD[k] && q.i.length) { got = q.i.pop(); q.p = 0; }
      else if (AUTO[k] && q.ph !== 1 && q.i.length) { got = q.i.pop(); if (!q.i.length) q.ph = q.p = 0; }
      else if ((k === 'bed' && q.ph === 4 || k === 'pond') && q.i.length) { got = q.i.pop(); if (!q.i.length) q.ph = q.p = 0; }
      else if ((k === 'rack' || k === 'ret') && q.i.length) got = q.i.pop();
      else if (k === 'plot' && q.ph > 2) { got = q.ph === 3 ? 'f' + q.i[0] : 'xx'; q.ph = q.p = 0; q.i = []; }
    }
    if (!got && f) { got = f.c; G.fl = G.fl.filter(a => a !== f); }
    if (got) { p.h = got; ev(G, 'ok', p.x, p.y); }
  }
  function work(G, p, dt) {
    const s = target(G.L, p); if (!s) return; const q = G.S[s.n];
    if (HOLD[s.k]) {
      const r = process(G.L.job, s, q.i[0]); if (!r) return;
      q.p += dt / r[1]; if (q.p >= 1) { q.i = [r[0]]; q.p = 0; ev(G, 'done', ...mid(q)); }
    } else if ((s.k === 'washer' || s.k === 'dryer') && !q.ph && q.i.length) { q.ph = 1; q.p = 0; ev(G, 'start', ...mid(q)); }
    else if (s.k === 'plot' && q.ph === 1 && p.h && p.h[0] === 'c' && p.h !== 'c0') {
      q.p += dt / .7; if (q.p >= 1) { q.ph = 2; q.p = 0; p.h = 'c' + (p.h[1] - 1); ev(G, 'water', ...mid(q)); }
    } else if (s.k === 'bed' && (q.ph === 0 || q.ph === 5)) {
      if (q.ph) { q.ph = q.p = 0; q.i = []; } q.p += dt / .8; if (q.p >= 1) { q.ph = 1; q.p = 0; ev(G, 'dig', ...mid(q)); }
    } else if (s.k === 'well') {
      const dry = G.S.filter(b => b.s.k === 'bed' && b.ph === 2); if (!dry.length) return;
      q.p += dt / 1.5; if (q.p >= 1) { q.p = 0; soak(dry); ev(G, 'rain', ...mid(q)); }
    } else if (s.k === 'pond' && !q.i.length) {
      q.p += dt / 2.2; if (q.p >= 1) { q.p = 0; q.i = ['vf']; ev(G, 'fish', ...mid(q)); }
    } else if (s.k === 'bay' && q.o && q.i.length && q.i.every(c => c[0] === '!')) {
      q.p += dt / 1.3; const o = G.ord.find(a => a.id === q.o);
      if (q.p >= 1 && o) { pay(G, o, p, ...mid(q)); q.i = []; q.o = 0; q.p = 0; q.w = 2; }
    }
  }
  const soak = beds => beds.forEach(b => { b.ph = 3; b.p = 0; });
  function lose(G, c, x, y) {
    ev(G, 'splash', x, y);
    if (c[0] !== 'c') return;                                   // watering cans always come back
    const home = G.S.filter(q => q.s.a === 'can'), q = home.find(h => !h.i.length);
    if (q) q.i = ['c0']; else { const b = G.L.spawns[0]; G.fl.push({ id: G.id++, x: b[0], y: b[1], c: 'c0' }); }
  }

  function gift(G) { const a = G.L.tiles.map((t, i) => t.k === 'floor' ? [i % G.L.W + .5, (i / G.L.W | 0) + .5] : 0).filter(Boolean), [x, y] = pick(G, a); G.gf.push({ id: G.id++, x, y, k: loot(G), r: 24 }); ev(G, 'gift', x, y); }
  // players: [{x,y,dx,dy,w,g,t,z,k,u,lk,gr,s}] by slot; g/t/k/u are press counters, s counts dashes, z = fell off
  function step(G, dt, players) {
    G.t += dt;
    players.forEach((u, n) => {
      const p = G.P[n] || (G.P[n] = { h: null, lg: u ? u.g : 0, lt: u ? u.t : 0, team: n % 2, n: 0, lk: 0, gr: gearOf(), cd: 6, cm: 6, it: -1, fast: 0, luck: 0, ls: u && u.k || 0, li: u && u.u || 0, ld: u && u.s || 0, sh: 0, kb: [0, 0, 0], daze: 0, safe: 0 });
      if (!u) { p.off = 1; return; }
      if (p.off) { p.off = 0; p.lg = u.g; p.lt = u.t; p.ls = u.k || 0; p.li = u.u || 0; p.ld = u.s || 0; }
      p.lk = u.lk >= 0 && u.lk < 6 ? Math.floor(u.lk) : 0; if (u.gr !== p.rg) { p.rg = u.gr; p.gr = gearOf(u.gr); if (p.gr[4] && !p.bag && G.t < 0) { p.bag = 1; p.it = loot(G); } }
      p.x = u.x; p.y = u.y; p.dx = u.dx; p.dy = u.dy; p.z = u.z; if (G.t < 0) p.ld = u.s || 0;
    });
    if (G.t < 0 || G.over) { players.forEach((u, n) => { if (u) { const p = G.P[n]; p.lg = u.g; p.lt = u.t; p.ls = u.k || 0; p.li = u.u || 0; } }); return; }
    G.left -= dt; if (G.left <= 0) { G.left = 0; G.over = 1; ev(G, 'over', 0, 0); return; }
    players.forEach((u, n) => {
      const p = G.P[n]; if (!u) return;
      if (u.z) { if (p.h) { lose(G, p.h, p.x, p.y); p.h = null; } p.lg = u.g; p.lt = u.t; return; }
      p.safe = Math.max(0, p.safe - dt); p.sh = Math.max(0, p.sh - dt);
      if ((u.s || 0) !== p.ld) { p.ld = u.s || 0; p.sh = .26; }
      if (p.sh > 0) shove(G, p);
      const b = p.daze <= 0 && G.tr.find(b => b.team !== p.team && Math.hypot(b.x - p.x, b.y - p.y) < .5 && Math.abs(height(G.L, b.x, b.y) - height(G.L, p.x, p.y)) < .7);
      if (b && knock(G, p, p.dx, p.dy, 10, 1)) { G.tr = G.tr.filter(a => a !== b); ev(G, 'slip', p.x, p.y); }
      if (p.daze > 0) { p.daze -= dt; p.lg = u.g; p.lt = u.t; p.ls = u.k || 0; p.li = u.u || 0; return; }      // seeing stars: hands do nothing
      if (u.g !== p.lg) { p.lg = u.g; grab(G, p); }
      if (u.t !== p.lt) { p.lt = u.t; if (p.h) { G.fl.push({ id: G.id++, x: p.x, y: p.y, c: p.h, fly: 1, vx: p.dx * 9, vy: p.dy * 9, d: 0, by: n }); p.h = null; ev(G, 'throw', p.x, p.y); } }
      if ((u.k || 0) !== p.ls) { p.ls = u.k || 0; skill(G, p); }
      if ((u.u || 0) !== p.li) { p.li = u.u || 0; use(G, p); }
      if (u.w) work(G, p, dt * (crew(G, p)[0] > 0 ? 2.5 : 1) * (1 + .2 * p.gr[1]));
    });
    G.P.forEach(p => { p.cd = Math.max(0, p.cd - dt); p.fast = Math.max(0, p.fast - dt); }); G.B.forEach(b => b.forEach((v, i) => { b[i] = Math.max(0, v - dt); }));
    // gift boxes
    const vs = G.mode === 1; if ((G.gT -= dt) <= 0) { G.gT = (vs ? 8 : 17) + rnd(G) * (vs ? 4 : 6); if (G.gf.length < (vs ? 3 : 2)) gift(G); }
    G.tr = G.tr.filter(b => (b.r -= dt) > 0);
    for (const g of [...G.gf]) { g.r -= dt; const p = G.P.find(p => p && !p.off && !p.z && !(p.daze > 0) && p.it < 0 && Math.hypot(p.x - g.x, p.y - g.y) < .65); if (p) { p.it = g.k; ev(G, 'got', g.x, g.y, g.k); } if (p || g.r <= 0) G.gf = G.gf.filter(a => a !== g); }
    // loose and flying items
    for (const f of [...G.fl]) {
      const gone = () => { G.fl = G.fl.filter(a => a !== f); };
      if (f.fly) {
        const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt; f.d += 9 * dt;
        const c = f.loose ? -1 : G.P.findIndex((p, n) => p && !p.off && !p.z && !p.h && !(p.daze > 0) && (n !== f.by || f.d > 3) && Math.hypot(p.x - nx, p.y - ny) < .55);
        if (c >= 0) { G.P[c].h = f.c; gone(); ev(G, 'ok', nx, ny); continue; }
        if (solid(G.L, nx, ny) || G.L.src.up && height(G.L, nx, ny) > height(G.L, f.x, f.y) + .7) {
          const s = stationAt(G.L, nx, ny), r = s && s.k !== 'src' ? put(G, G.S[s.n], f.c, G.P[f.by]) : undefined;
          if (r === null) { gone(); ev(G, 'put', nx, ny); continue; } if (r) f.c = r;
          f.fly = 0;
        } else { f.x = nx; f.y = ny; if (f.d > 6.5) f.fly = 0; }
        if (!f.fly && !safe(G.L, f.x, f.y, G.t)) { gone(); lose(G, f.c, f.x, f.y); }
      } else {
        const t = tile(G.L, f.x, f.y), r = t && t.k === 'void' && riding(G.L, f.x, f.y, G.t);
        let nx = f.x, ny = f.y;
        if (t && t.b) { nx += t.b[0] * 1.9 * dt; ny += t.b[1] * 1.9 * dt; }
        if (r) { const u = mover(r, G.t), v = mover(r, G.t - dt); nx += u[0] - v[0]; ny += u[1] - v[1]; }
        if (f.c[0] === 'm') {                                       // a pet left on the floor goes for a walk
          if ((f.wt = (f.wt || 0) - dt) <= 0) { const a = rnd(G) * 6.283; f.wt = .8 + rnd(G) * 1.6; f.wx = Math.cos(a); f.wy = Math.sin(a); f.a = Math.atan2(f.wx, f.wy); }
          const ax = nx + f.wx * .85 * dt, ay = ny + f.wy * .85 * dt, q = tile(G.L, ax + f.wx * .3, ay + f.wy * .3); if (q && (q.k === 'floor' || q.k === 'slip') && q.up === t.up) { nx = ax; ny = ay; } else f.wt = 0;
          if (t.k === 'slip' && f.c[2] !== '0') { f.c = 'm' + f.c[1] + '0'; ev(G, 'splat', f.x, f.y); }
        }
        if (!solid(G.L, nx, ny)) { f.x = nx; f.y = ny; }
        if (!safe(G.L, f.x, f.y, G.t)) { gone(); lose(G, f.c, f.x, f.y); }
      }
    }
    if (G.fl.length > 26) { const n = G.fl.findIndex(f => f.c[0] !== 'c' && !f.fly); if (n >= 0) G.fl.splice(n, 1); }
    // machines
    for (const q of G.S) {
      const k = q.s.k;
      if (k === 'washer' && q.ph === 1 && (q.p += dt / 7) >= 1) {
        const mix = q.i.some(c => c[1] !== q.i[0][1]); q.i = q.i.map(c => mix ? 'lx' : 'l' + c[1] + '1'); q.ph = 2; q.p = 0; ev(G, mix ? 'bad' : 'ding', ...mid(q));
      }
      if (k === 'dryer') {
        if (q.ph === 1 && (q.p += dt / 6) >= 1) { q.i = q.i.map(c => c === 'lx' ? c : 'l' + c[1] + '2'); q.ph = 2; q.p = 0; ev(G, 'ding', ...mid(q)); }
        else if (q.ph === 2 && q.p < 1 && (q.p += dt / 17) >= 1) { q.i = q.i.map(() => 'lx'); ev(G, 'bad', ...mid(q)); }
      }
      if (k === 'blow') {
        if (q.ph === 1 && (q.p += dt / 5) >= 1) { q.i = ['m' + q.i[0][1] + '2']; q.ph = 2; q.p = 0; ev(G, 'ding', ...mid(q)); }
        else if (q.ph === 2 && (q.p += dt / 13) >= 1) { const [x, y] = mid(q), d = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(d => tile(G.L, x + d[0], y + d[1])?.k === 'floor'); if (d) G.fl.push({ id: G.id++, x: x + d[0], y: y + d[1], c: q.i[0] }); q.i = []; q.ph = q.p = 0; ev(G, 'hop', x, y); }
      }
      if (k === 'oven') {
        if (q.ph === 1 && (q.p += dt / 7) >= 1) { q.i = ['z' + q.i[0].slice(1)]; q.ph = 2; q.p = 0; ev(G, 'ding', ...mid(q)); }
        else if (q.ph === 2 && q.p < 1 && (q.p += dt / 16) >= 1) { q.i = ['zx']; ev(G, 'bad', ...mid(q)); }
      }
      if (k === 'pot') {
        if (q.ph === 1 && (q.p += dt / 6) >= 1) { q.i = q.i[0] === 'o0' ? ['o1', 'o1', 'o1'] : [q.i[0].slice(0, 2) + '1']; q.ph = 2; q.p = 0; ev(G, 'ding', ...mid(q)); }
        else if (q.ph === 2 && q.p < 1 && (q.p += dt / (q.i[0] === 'o1' ? 32 : 16)) >= 1) { q.i = [q.i[0][0] + 'x']; ev(G, 'bad', ...mid(q)); }
      }
      if (k === 'plot') {
        if (q.ph === 2 && (q.p += dt / 8) >= 1) { q.ph = 3; q.p = 0; ev(G, 'ding', ...mid(q)); }
        else if (q.ph === 3 && (q.p += dt / 18) >= 1) { q.ph = 4; q.p = 0; ev(G, 'bad', ...mid(q)); }
      }
      if ((k === 'nest' || k === 'cow') && q.ph === 1 && (q.p += dt / (k === 'cow' ? 8 : 7)) >= 1) { q.i = Array(2).fill(k === 'cow' ? 'vm' : 've'); q.ph = 2; q.p = 0; ev(G, 'ding', ...mid(q)); }
      if (k === 'bed') {
        if (q.ph === 2 && G.v && G.v.k === 1) soak([q]);                                                          // real rain does the watering
        if (q.ph === 3 && (q.p += dt / 9) >= 1) { q.ph = 4; q.p = 0; q.i = Array(2).fill('v' + q.i[0]); ev(G, 'ding', ...mid(q)); }
        else if (q.ph === 4 && (q.p += dt / 28) >= 1) { q.ph = 5; q.p = 0; q.i = []; ev(G, 'bad', ...mid(q)); }
      }
      if (k === 'bay' && !q.o && (q.w -= dt) <= 0) { const o = newOrder(G); o.v = +q.s.a; G.ord.push(o); q.o = o.id; q.i = o.need.split(','); q.p = 0; ev(G, 'order', ...mid(q)); }
    }
    // bowls: whatever is no longer in the shop (served, dropped in the water) comes back dirty a little later
    if (G.back) {
      const n = [...G.S.flatMap(q => q.i), ...G.fl.map(f => f.c), ...G.P.map(p => p.h || '')].filter(isBowl).length; while (n + G.back.length < G.bowls) G.back.push(6);
      G.back = G.back.map(v => v - dt); if (G.back[0] <= 0) { G.back.shift(); const q = G.S.find(q => q.s.k === 'ret'); q.i.push('U0'); ev(G, 'dish', ...mid(q)); }
    }
    // bird
    if (G.L.src.crow) {
      if (G.cr) {
        const q = G.S[G.cr.n], [x, y] = mid(q); G.cr.t += dt;
        if (G.cr.t > .8 && G.P.some(p => p && !p.off && Math.hypot(p.x - x, p.y - y) < 1.35)) { ev(G, 'shoo', x, y); G.cr = null; }
        else if (q.ph !== RIPE[q.s.k] && q.ph !== RIPE[q.s.k] - 1) G.cr = null;
        else if (G.cr.t > 5.5) { q.ph = 0; q.p = 0; q.i = []; G.cr = null; ev(G, 'bad', x, y); }
        if (!G.cr) G.crT = G.L.src.crow * (.8 + rnd(G) * .5);
      } else if ((G.crT -= dt) <= 0) { const a = G.S.filter(q => { const r = RIPE[q.s.k]; return r && (q.ph === r || q.ph === r - 1 && q.p > .4); }); if (a.length) { G.cr = { n: pick(G, a).s.n, t: 0 }; ev(G, 'crow', 0, 0); } else G.crT = 2; }
    }
    // bonus quest: 0 = finish n jobs in time, 1 = finish one while it is still fresh
    if (G.mode !== 1) {
      if (G.q) { if ((G.q.r -= dt) <= 0) { ev(G, 'qfail', 0, 0); G.q = null; G.qT = 10; } }
      else if ((G.qT -= dt) <= 0 && G.left > 40) { const k = G.qn++ % 2; G.q = k ? { k, n: 1, c: 0, r: 40, v: 15 } : { k, n: 1 + Math.min(3, Math.ceil(G.n / 2)), c: 0, r: 50, v: 30 }; ev(G, 'qnew', 0, 0, k); }
    }
    // surprises in the middle of the shift
    if (G.v) { if ((G.v.r -= dt) <= 0) G.v = null; }
    else if ((G.vT -= dt) <= 0 && G.left > 14) {
      const o = [...G.ord].filter(o => !o.vip).sort((a, b) => b.rem - a.rem)[0], k = pick(G, [0, 1, 2, 3].filter(k => !(k === 0 && G.L.src.dark || k === 1 && G.L.src.glide || k === 2 && !o || k === G.lastV)));
      if (k === 2) { o.vip = 1; o.rem = Math.min(o.tot, o.rem + 12); } if (k === 3 && G.ord.length < 4) G.next = Math.min(G.next, 1);
      G.v = { k, r: EVENTS[k].t }; G.lastV = k; G.vT = 20 + rnd(G) * 10; ev(G, 'evt', G.L.W / 2, 1, k);
    }
    if (G.z && G.z[1] < G.z[0] && !G.ord.some(o => o.vip) && (G.bT -= dt) <= 0) { const o = [...G.ord].sort((a, b) => b.rem - a.rem)[0]; if (o) { o.vip = 2; o.rem = o.tot; G.bT = 3; ev(G, 'boss', G.L.W / 2, 1); } }
    // orders
    if (G.L.job.id !== 'fix' && ((G.next -= dt) <= 0 || !G.ord.length && G.next > 2 && (G.next = 2, false))) {
      if (G.ord.length < 5) { G.ord.push(newOrder(G)); ev(G, 'order', 0, 0); }
      G.next = G.L.job.iv * (G.R.rush ? .72 : 1) * rate(G.n) * (1 - Math.min(.25, G.done * .02)) * (G.done + G.ord.length < 2 ? .4 : 1);
    }
    for (const o of [...G.ord]) if ((o.rem -= G.B[0][2] > 0 || G.B[1][2] > 0 ? 0 : dt) <= 0) {
      G.ord = G.ord.filter(a => a !== o); G.miss++; G.streak = 0; ev(G, 'miss', G.L.W / 2, 1); if (o.vip === 2 && G.z) { G.z[1] = Math.max(0, G.z[1] - 1); ev(G, 'bossno', G.L.W / 2, 1); }
      if (G.mode === 0) G.sc[0] = Math.max(0, G.sc[0] - (G.R.strict ? 25 : 10)); if (G.mode === 2) G.left = Math.max(1, G.left - 8);
      const q = G.S.find(a => a.o === o.id); if (q) { q.o = 0; q.i = []; q.p = 0; q.w = 2; }
    }
  }

  const r2 = v => Math.round(v * 100) / 100;
  // The only thing other players (and the renderer) see.
  function snapshot(G) {
    return {
      t: r2(G.t), l: r2(G.left), sc: G.sc, k: G.streak, d: G.done, m: G.miss, x: G.over, e: G.ev,
      h: G.P.map(p => p && p.h || ''), n: G.P.map(p => p ? p.n : 0),
      o: G.ord.map(o => [o.id, o.need, Math.round(o.rem * 10) / 10, Math.round(o.tot), o.v, o.vip || 0]),
      s: G.S.filter(q => q.i.length || q.ph || q.o).map(q => [q.s.n, q.ph, r2(q.p), q.i.join()]),
      f: G.fl.map(f => [f.id, r2(f.x), r2(f.y), f.c, f.fly ? r2(f.d) : -1, ...f.a === undefined ? [] : [r2(f.a)]]),
      q: G.q ? [G.q.k, G.q.n, G.q.c, Math.round(G.q.r), G.q.v] : 0,
      p: G.P.map(p => p ? [Math.round(p.cd * 10) / 10, Math.round(p.cm), p.it, Math.round(p.fast * 10) / 10, p.luck] : 0), b: G.B.map(b => b.map(v => Math.round(v * 10) / 10)), i: G.gf.map(g => [g.id, g.x, g.y]),
      kb: G.P.map(p => p ? p.kb : 0), tr: G.tr.map(b => [b.id, r2(b.x), r2(b.y), b.team]),
      v: G.v ? [G.v.k, Math.ceil(G.v.r)] : 0, z: G.z || 0,
      c: G.cr ? [G.cr.n, r2(G.cr.t)] : 0
    };
  }
  return { DISH, PLACES, AUTO, EVENTS, isBoss, boss, HATS, RIDES, daily, JOBS, MODES, STAGES, RULES, CHAPTERS, levelOf, rankOf, SKILLS, ITEMS, GEAR, gearOf, level, move, newBody, jolt, STUN, target, floorNear, create, step, snapshot, targets, mover, height, conn, car, trainNear, riding: onBike, dockOpen, process, combine, worth, HOLD };
})();
if (typeof module !== 'undefined') module.exports = Sim;
