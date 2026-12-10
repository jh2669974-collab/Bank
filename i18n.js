(() => {
  const dictionaries = {
    ja: {
      "Sign out":"ログアウト","Language":"言語","🌐 Language":"🌐 言語","Choose language":"言語を選択","BANK Practice Accounts · No real funds or financial services":"BANK 練習用アカウント · 実際の資金や金融サービスは提供されません","BANK is an independent practice environment. Balances and activity are practice records; no real money is held, transferred, or paid.":"BANKは独立した練習用環境です。残高と取引履歴は練習用記録であり、実際のお金は保管・送金・支払いされません。",
      "WELCOME TO BANK":"BANKへようこそ","Choose your language and region":"言語と地域を選択","Select your country first. The account screens will use its language and regional settings.":"最初に国を選択してください。アカウント画面は選択した地域の言語と設定で表示されます。",
      "United States":"アメリカ合衆国","South Korea":"韓国","Japan":"日本","Thailand":"タイ","European Union":"欧州連合","Mexico":"メキシコ","United Kingdom":"イギリス",
      "WELCOME":"ようこそ","Your BANK account portal":"BANKアカウントポータル","Choose your region, create an account, or sign in.":"地域を選択して、アカウントを作成するかサインインしてください。",
      "Sign in":"サインイン","Create account":"アカウントを作成","Email":"メールアドレス","BANK password":"BANKパスワード","Full name":"氏名","Phone":"電話番号","Date of birth":"生年月日","Home address":"住所","Selected region:":"選択した地域：","Selected region: Japan · JPY":"選択した地域：日本 · JPY","Selected region: Mexico · MXN":"選択した地域：メキシコ · MXN","Selected region: South Korea · KRW":"選択した地域：韓国 · KRW","Selected region: Thailand · THB":"選択した地域：タイ · THB","Japan · JPY":"日本 · JPY","Mexico · MXN":"México · MXN","South Korea · KRW":"韓国 · KRW","Thailand · THB":"タイ · THB","United States · USD":"アメリカ合衆国 · USD","European Union · EUR":"欧州連合 · EUR","United Kingdom · GBP":"イギリス · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"プロフィール写真（JPG、PNG、WebP、最大5 MB）","Create your BANK password":"BANKパスワードを作成","Confirm your BANK password":"BANKパスワードを確認","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"これはBANK専用のサインインパスワードです。メールやGmailのパスワードではありません。8文字以上で設定し、他人に教えないでください。",
      "Create account":"アカウントを作成","Set your BANK password":"BANKパスワードを設定","Choose the password you will use every time you sign in.":"サインイン時に使用するパスワードを設定してください。","New BANK password":"新しいBANKパスワード","Confirm BANK password":"BANKパスワードを確認","Save BANK password":"BANKパスワードを保存",
      "CUSTOMER OVERVIEW":"お客様の概要","Welcome":"ようこそ","BANK account":"BANKアカウント","Customer":"お客様","Change profile photo":"プロフィール写真を変更","Available practice balance":"練習用残高","Practice balance only. No real funds are represented.":"練習用残高のみです。実際の資金を表すものではありません。",
      "Account information":"口座情報","Account holder":"口座名義","Account reference":"口座参照番号","Registered email":"登録メールアドレス","Region":"地域","Account activity":"口座の取引履歴","No activity yet.":"取引履歴はまだありません。",
      "Practice deposit":"練習用入金","Amount":"金額","Record practice deposit":"練習用入金を記録","Practice transfer":"練習用送金","Recipient email":"受取人のメールアドレス","Record practice transfer":"練習用送金を記録","Practice transfers require the same currency.":"練習用送金では同じ通貨を使用してください。",
      "Contact BANK administration":"BANK管理者に連絡","Send a message to the administrator. Your name, account and message date will be attached automatically.":"管理者にメッセージを送信します。氏名、アカウント、送信日時は自動的に添付されます。",
      "Subject":"件名","Message":"メッセージ","Send message":"メッセージを送信","Announcements":"お知らせ",
      "ADMINISTRATION":"管理","BANK administration":"BANK管理","Manage practice accounts and customer communications.":"練習用アカウントとお客様との連絡を管理します。","Admin access":"管理者アクセス",
      "Administrator practice balance":"管理者の練習用残高","Practice deposit amount":"練習用入金額","Add to my practice balance":"自分の練習用残高に追加","Customers":"お客様","Customer messages":"お客様からのメッセージ","Messages are shown with the sender's registered name, email and date/time.":"メッセージには送信者の登録名、メールアドレス、日時が表示されます。",
      "Create a customer account":"お客様アカウントを作成","BANK creates the practice account and emails the customer a regional welcome message with a secure link to set their own BANK password.":"BANKは練習用アカウントを作成し、お客様の地域に合わせた歓迎メールと、BANKパスワード設定用の安全なリンクを送信します。",
      "Customer full name":"お客様の氏名","Customer email":"お客様のメールアドレス","Country / region":"国／地域","Create account and send welcome email":"アカウントを作成して歓迎メールを送信",
      "Credit customer practice balance":"お客様の練習用残高に記録","Amount in customer's currency":"お客様の通貨での金額","Reference (optional)":"参照番号（任意）","Record practice credit":"練習用入金を記録","This updates a practice record only; it does not move money.":"練習用記録のみを更新します。実際のお金は移動しません。",
      "Send customer email":"お客様にメールを送信","Publish announcement":"お知らせを公開","Title":"タイトル","Announcement":"お知らせ","Publish":"公開",
      "Loading customers…":"お客様情報を読み込み中…","Loading messages…":"メッセージを読み込み中…","BANK · Independent practice environment · Not a financial institution":"BANK・独立した練習用環境・金融機関ではありません",
      "Account created.":"アカウントを作成しました。","Practice deposit recorded. No real funds were added.":"練習用入金を記録しました。実際の資金は追加されていません。","Practice transfer recorded. No real funds were moved.":"練習用送金を記録しました。実際のお金は移動していません。","Practice credit recorded. No real funds moved.":"練習用入金を記録しました。実際のお金は移動していません。","Message sent to BANK administration.":"BANK管理者にメッセージを送信しました。","Message marked as read.":"メッセージを既読にしました。","Seen by administration":"管理者が確認済み","Sent":"送信済み","Mark as read":"既読にする","No customer messages.":"お客様からのメッセージはありません。","No customers yet.":"お客様はまだいません。","No announcements.":"お知らせはありません。","Welcome,":"ようこそ、"
    },
    ko: {
      "Sign out":"로그아웃","Language":"언어","🌐 Language":"🌐 언어","Choose language":"언어 선택","BANK Practice Accounts · No real funds or financial services":"BANK 연습용 계정 · 실제 자금이나 금융 서비스는 제공되지 않습니다","BANK is an independent practice environment. Balances and activity are practice records; no real money is held, transferred, or paid.":"BANK는 독립적인 연습용 환경입니다. 잔액과 거래 내역은 연습 기록이며 실제 돈을 보관하거나 송금하거나 지급하지 않습니다.",
      "WELCOME TO BANK":"BANK에 오신 것을 환영합니다","Choose your language and region":"언어 및 지역 선택","Select your country first. The account screens will use its language and regional settings.":"먼저 국가를 선택하세요. 계정 화면은 선택한 지역의 언어 및 설정으로 표시됩니다.",
      "United States":"미국","South Korea":"대한민국","Japan":"일본","Thailand":"태국","European Union":"유럽 연합","Mexico":"멕시코","United Kingdom":"영국",
      "WELCOME":"환영합니다","Your BANK account portal":"BANK 계정 포털","Choose your region, create an account, or sign in.":"지역을 선택하고 계정을 만들거나 로그인하세요.",
      "Sign in":"로그인","Create account":"계정 만들기","Email":"이메일","BANK password":"BANK 비밀번호","Full name":"성명","Phone":"전화번호","Date of birth":"생년월일","Home address":"주소","Selected region:":"선택한 지역:","Selected region: Japan · JPY":"선택한 지역: 일본 · JPY","Selected region: Mexico · MXN":"선택한 지역: 멕시코 · MXN","Selected region: South Korea · KRW":"선택한 지역: 대한민국 · KRW","Selected region: Thailand · THB":"선택한 지역: 태국 · THB","Japan · JPY":"일본 · JPY","Mexico · MXN":"멕시코 · MXN","South Korea · KRW":"대한민국 · KRW","Thailand · THB":"태국 · THB","United States · USD":"미국 · USD","European Union · EUR":"유럽 연합 · EUR","United Kingdom · GBP":"영국 · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"프로필 사진(JPG, PNG 또는 WebP, 최대 5MB)","Create your BANK password":"BANK 비밀번호 만들기","Confirm your BANK password":"BANK 비밀번호 확인","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"이 비밀번호는 BANK 로그인 전용입니다. 이메일 또는 Gmail 비밀번호가 아닙니다. 8자 이상으로 설정하고 안전하게 보관하세요.",
      "Set your BANK password":"BANK 비밀번호 설정","Choose the password you will use every time you sign in.":"로그인할 때마다 사용할 비밀번호를 설정하세요.","New BANK password":"새 BANK 비밀번호","Confirm BANK password":"BANK 비밀번호 확인","Save BANK password":"BANK 비밀번호 저장",
      "CUSTOMER OVERVIEW":"고객 개요","Welcome":"환영합니다","BANK account":"BANK 계정","Customer":"고객","Change profile photo":"프로필 사진 변경","Available practice balance":"연습용 잔액","Practice balance only. No real funds are represented.":"연습용 잔액입니다. 실제 자금을 나타내지 않습니다.",
      "Account information":"계정 정보","Account holder":"계정 소유자","Account reference":"계정 참조 번호","Registered email":"등록된 이메일","Region":"지역","Account activity":"계정 활동","No activity yet.":"아직 활동 내역이 없습니다.",
      "Practice deposit":"연습용 입금","Amount":"금액","Record practice deposit":"연습용 입금 기록","Practice transfer":"연습용 송금","Recipient email":"받는 사람 이메일","Record practice transfer":"연습용 송금 기록","Practice transfers require the same currency.":"연습용 송금은 동일한 통화로만 가능합니다.",
      "Contact BANK administration":"BANK 관리자에게 문의","Send a message to the administrator. Your name, account and message date will be attached automatically.":"관리자에게 메시지를 보냅니다. 이름, 계정 및 날짜가 자동으로 첨부됩니다.",
      "Subject":"제목","Message":"메시지","Send message":"메시지 보내기","Announcements":"공지사항",
      "ADMINISTRATION":"관리","BANK administration":"BANK 관리","Manage practice accounts and customer communications.":"연습용 계정과 고객 문의를 관리합니다.","Admin access":"관리자 권한",
      "Administrator practice balance":"관리자 연습용 잔액","Practice deposit amount":"연습용 입금 금액","Add to my practice balance":"내 연습용 잔액에 추가","Customers":"고객","Customer messages":"고객 메시지","Messages are shown with the sender's registered name, email and date/time.":"메시지에는 발신자의 등록 이름, 이메일 및 날짜/시간이 표시됩니다.",
      "Create a customer account":"고객 계정 만들기","BANK creates the practice account and emails the customer a regional welcome message with a secure link to set their own BANK password.":"BANK는 연습용 계정을 만들고 고객에게 지역별 환영 이메일과 BANK 비밀번호 설정을 위한 보안 링크를 보냅니다.",
      "Customer full name":"고객 성명","Customer email":"고객 이메일","Country / region":"국가 / 지역","Create account and send welcome email":"계정 만들기 및 환영 이메일 보내기",
      "Credit customer practice balance":"고객 연습용 잔액 기록","Amount in customer's currency":"고객 통화 금액","Reference (optional)":"참조(선택 사항)","Record practice credit":"연습용 입금 기록","This updates a practice record only; it does not move money.":"연습 기록만 업데이트하며 실제 돈은 이동하지 않습니다.",
      "Send customer email":"고객 이메일 보내기","Publish announcement":"공지 게시","Title":"제목","Announcement":"공지","Publish":"게시",
      "Loading customers…":"고객 정보를 불러오는 중…","Loading messages…":"메시지를 불러오는 중…","BANK · Independent practice environment · Not a financial institution":"BANK · 독립적인 연습용 환경 · 금융기관이 아닙니다",
      "Practice deposit recorded. No real funds were added.":"연습용 입금이 기록되었습니다. 실제 자금은 추가되지 않았습니다.","Practice transfer recorded. No real funds were moved.":"연습용 송금이 기록되었습니다. 실제 돈은 이동하지 않았습니다.","Practice credit recorded. No real funds moved.":"연습용 입금이 기록되었습니다. 실제 돈은 이동하지 않았습니다.","Message sent to BANK administration.":"BANK 관리자에게 메시지를 보냈습니다.","Message marked as read.":"메시지를 읽음으로 표시했습니다.","Seen by administration":"관리자가 확인함","Sent":"전송됨","Mark as read":"읽음으로 표시","No customer messages.":"고객 메시지가 없습니다.","No customers yet.":"아직 고객이 없습니다.","No announcements.":"공지사항이 없습니다.","Welcome,":"환영합니다,"
    },
    th: {
      "Sign out":"ออกจากระบบ","Language":"ภาษา","🌐 Language":"🌐 ภาษา","Choose language":"เลือกภาษา","BANK Practice Accounts · No real funds or financial services":"บัญชีฝึกใช้งาน BANK · ไม่มีเงินจริงหรือบริการทางการเงิน","BANK is an independent practice environment. Balances and activity are practice records; no real money is held, transferred, or paid.":"BANK เป็นพื้นที่ฝึกใช้งานอิสระ ยอดคงเหลือและรายการต่าง ๆ เป็นข้อมูลฝึกใช้งาน ไม่มีการเก็บ โอน หรือจ่ายเงินจริง",
      "WELCOME TO BANK":"ยินดีต้อนรับสู่ BANK","Choose your language and region":"เลือกภาษาและภูมิภาค","Select your country first. The account screens will use its language and regional settings.":"โปรดเลือกประเทศก่อน หน้าบัญชีจะแสดงตามภาษาและการตั้งค่าของภูมิภาคที่เลือก",
      "United States":"สหรัฐอเมริกา","South Korea":"เกาหลีใต้","Japan":"ญี่ปุ่น","Thailand":"ประเทศไทย","European Union":"สหภาพยุโรป","Mexico":"เม็กซิโก","United Kingdom":"สหราชอาณาจักร",
      "WELCOME":"ยินดีต้อนรับ","Your BANK account portal":"พอร์ทัลบัญชี BANK","Choose your region, create an account, or sign in.":"เลือกภูมิภาค สร้างบัญชี หรือเข้าสู่ระบบ",
      "Sign in":"เข้าสู่ระบบ","Create account":"สร้างบัญชี","Email":"อีเมล","BANK password":"รหัสผ่าน BANK","Full name":"ชื่อ-นามสกุล","Phone":"โทรศัพท์","Date of birth":"วันเกิด","Home address":"ที่อยู่","Selected region:":"ภูมิภาคที่เลือก:","Selected region: Japan · JPY":"ภูมิภาคที่เลือก: ญี่ปุ่น · JPY","Selected region: Mexico · MXN":"ภูมิภาคที่เลือก: เม็กซิโก · MXN","Selected region: South Korea · KRW":"ภูมิภาคที่เลือก: เกาหลีใต้ · KRW","Selected region: Thailand · THB":"ภูมิภาคที่เลือก: ประเทศไทย · THB","Japan · JPY":"ญี่ปุ่น · JPY","Mexico · MXN":"เม็กซิโก · MXN","South Korea · KRW":"เกาหลีใต้ · KRW","Thailand · THB":"ประเทศไทย · THB","United States · USD":"สหรัฐอเมริกา · USD","European Union · EUR":"สหภาพยุโรป · EUR","United Kingdom · GBP":"สหราชอาณาจักร · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"รูปโปรไฟล์ (JPG, PNG หรือ WebP ไม่เกิน 5 MB)","Create your BANK password":"สร้างรหัสผ่าน BANK","Confirm your BANK password":"ยืนยันรหัสผ่าน BANK","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"นี่คือรหัสผ่านสำหรับเข้าสู่ระบบ BANK ไม่ใช่รหัสผ่านอีเมลหรือ Gmail ใช้อย่างน้อย 8 ตัวอักษรและเก็บเป็นความลับ",
      "Set your BANK password":"ตั้งรหัสผ่าน BANK","Choose the password you will use every time you sign in.":"เลือกรหัสผ่านที่คุณจะใช้ทุกครั้งที่เข้าสู่ระบบ","New BANK password":"รหัสผ่าน BANK ใหม่","Confirm BANK password":"ยืนยันรหัสผ่าน BANK","Save BANK password":"บันทึกรหัสผ่าน BANK",
      "CUSTOMER OVERVIEW":"ภาพรวมลูกค้า","Welcome":"ยินดีต้อนรับ","BANK account":"บัญชี BANK","Customer":"ลูกค้า","Change profile photo":"เปลี่ยนรูปโปรไฟล์","Available practice balance":"ยอดคงเหลือสำหรับฝึกใช้งาน","Practice balance only. No real funds are represented.":"ยอดสำหรับฝึกใช้งานเท่านั้น ไม่ใช่เงินจริง",
      "Account information":"ข้อมูลบัญชี","Account holder":"เจ้าของบัญชี","Account reference":"เลขอ้างอิงบัญชี","Registered email":"อีเมลที่ลงทะเบียน","Region":"ภูมิภาค","Account activity":"กิจกรรมบัญชี","No activity yet.":"ยังไม่มีกิจกรรม",
      "Practice deposit":"ฝากเงินฝึกใช้งาน","Amount":"จำนวนเงิน","Record practice deposit":"บันทึกรายการฝากเงินฝึกใช้งาน","Practice transfer":"โอนเงินฝึกใช้งาน","Recipient email":"อีเมลผู้รับ","Record practice transfer":"บันทึกรายการโอนเงินฝึกใช้งาน","Practice transfers require the same currency.":"การโอนเงินฝึกใช้งานต้องใช้สกุลเงินเดียวกัน",
      "Contact BANK administration":"ติดต่อผู้ดูแล BANK","Send a message to the administrator. Your name, account and message date will be attached automatically.":"ส่งข้อความถึงผู้ดูแล ระบบจะแนบชื่อ บัญชี และวันที่ส่งให้อัตโนมัติ",
      "Subject":"หัวข้อ","Message":"ข้อความ","Send message":"ส่งข้อความ","Announcements":"ประกาศ",
      "ADMINISTRATION":"การจัดการ","BANK administration":"การจัดการ BANK","Manage practice accounts and customer communications.":"จัดการบัญชีฝึกใช้งานและการสื่อสารกับลูกค้า","Admin access":"สิทธิ์ผู้ดูแล",
      "Administrator practice balance":"ยอดฝึกใช้งานของผู้ดูแล","Practice deposit amount":"จำนวนเงินฝากฝึกใช้งาน","Add to my practice balance":"เพิ่มในยอดฝึกใช้งานของฉัน","Customers":"ลูกค้า","Customer messages":"ข้อความจากลูกค้า","Messages are shown with the sender's registered name, email and date/time.":"ข้อความจะแสดงชื่อ อีเมล และวันเวลาที่ลงทะเบียนของผู้ส่ง",
      "Create a customer account":"สร้างบัญชีลูกค้า","BANK creates the practice account and emails the customer a regional welcome message with a secure link to set their own BANK password.":"BANK จะสร้างบัญชีฝึกใช้งานและส่งอีเมลต้อนรับตามภูมิภาค พร้อมลิงก์ปลอดภัยสำหรับตั้งรหัสผ่าน BANK",
      "Customer full name":"ชื่อ-นามสกุลลูกค้า","Customer email":"อีเมลลูกค้า","Country / region":"ประเทศ / ภูมิภาค","Create account and send welcome email":"สร้างบัญชีและส่งอีเมลต้อนรับ",
      "Credit customer practice balance":"บันทึกยอดฝึกใช้งานของลูกค้า","Amount in customer's currency":"จำนวนเงินในสกุลเงินของลูกค้า","Reference (optional)":"เลขอ้างอิง (ไม่บังคับ)","Record practice credit":"บันทึกเครดิตฝึกใช้งาน","This updates a practice record only; it does not move money.":"อัปเดตเฉพาะข้อมูลฝึกใช้งาน ไม่มีการเคลื่อนย้ายเงินจริง",
      "Send customer email":"ส่งอีเมลถึงลูกค้า","Publish announcement":"เผยแพร่ประกาศ","Title":"ชื่อเรื่อง","Announcement":"ประกาศ","Publish":"เผยแพร่",
      "Loading customers…":"กำลังโหลดข้อมูลลูกค้า…","Loading messages…":"กำลังโหลดข้อความ…","BANK · Independent practice environment · Not a financial institution":"BANK · พื้นที่ฝึกใช้งานอิสระ · ไม่ใช่สถาบันการเงิน",
      "Practice deposit recorded. No real funds were added.":"บันทึกรายการฝากเงินฝึกใช้งานแล้ว ไม่มีเงินจริงถูกเพิ่ม","Practice transfer recorded. No real funds were moved.":"บันทึกรายการโอนเงินฝึกใช้งานแล้ว ไม่มีเงินจริงถูกโอน","Practice credit recorded. No real funds moved.":"บันทึกเครดิตฝึกใช้งานแล้ว ไม่มีเงินจริงถูกโอน","Message sent to BANK administration.":"ส่งข้อความถึงผู้ดูแล BANK แล้ว","Message marked as read.":"ทำเครื่องหมายว่าอ่านข้อความแล้ว","Seen by administration":"ผู้ดูแลอ่านแล้ว","Sent":"ส่งแล้ว","Mark as read":"ทำเครื่องหมายว่าอ่านแล้ว","No customer messages.":"ไม่มีข้อความจากลูกค้า","No customers yet.":"ยังไม่มีลูกค้า","No announcements.":"ไม่มีประกาศ","Welcome,":"ยินดีต้อนรับ,"
    },
    es: {
      "Sign out":"Cerrar sesión","Language":"Idioma","🌐 Language":"🌐 Idioma","Choose language":"Elegir idioma","BANK Practice Accounts · No real funds or financial services":"Cuentas de práctica BANK · Sin fondos reales ni servicios financieros","BANK is an independent practice environment. Balances and activity are practice records; no real money is held, transferred, or paid.":"BANK es un entorno independiente de práctica. Los saldos y movimientos son registros de práctica; no se guarda, transfiere ni paga dinero real.",
      "WELCOME TO BANK":"TE DAMOS LA BIENVENIDA A BANK","Choose your language and region":"Elige tu idioma y región","Select your country first. The account screens will use its language and regional settings.":"Selecciona primero tu país. Las pantallas de la cuenta usarán el idioma y la configuración regional elegidos.",
      "United States":"Estados Unidos","South Korea":"Corea del Sur","Japan":"Japón","Thailand":"Tailandia","European Union":"Unión Europea","Mexico":"México","United Kingdom":"Reino Unido",
      "WELCOME":"BIENVENIDO","Your BANK account portal":"Portal de cuenta BANK","Choose your region, create an account, or sign in.":"Elige tu región, crea una cuenta o inicia sesión.",
      "Sign in":"Iniciar sesión","Create account":"Crear cuenta","Email":"Correo electrónico","BANK password":"Contraseña de BANK","Full name":"Nombre completo","Phone":"Teléfono","Date of birth":"Fecha de nacimiento","Home address":"Dirección","Selected region:":"Región seleccionada:","Selected region: Japan · JPY":"Región seleccionada: Japón · JPY","Selected region: Mexico · MXN":"Región seleccionada: México · MXN","Selected region: South Korea · KRW":"Región seleccionada: Corea del Sur · KRW","Selected region: Thailand · THB":"Región seleccionada: Tailandia · THB","Japan · JPY":"Japón · JPY","Mexico · MXN":"México · MXN","South Korea · KRW":"Corea del Sur · KRW","Thailand · THB":"Tailandia · THB","United States · USD":"Estados Unidos · USD","European Union · EUR":"Unión Europea · EUR","United Kingdom · GBP":"Reino Unido · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"Foto de perfil (JPG, PNG o WebP; hasta 5 MB)","Create your BANK password":"Crea tu contraseña de BANK","Confirm your BANK password":"Confirma tu contraseña de BANK","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"Esta es tu contraseña personal para iniciar sesión en BANK. No es la contraseña de tu correo ni de Gmail. Usa al menos 8 caracteres y mantenla privada.",
      "Set your BANK password":"Configura tu contraseña de BANK","Choose the password you will use every time you sign in.":"Elige la contraseña que usarás cada vez que inicies sesión.","New BANK password":"Nueva contraseña de BANK","Confirm BANK password":"Confirmar contraseña de BANK","Save BANK password":"Guardar contraseña de BANK",
      "CUSTOMER OVERVIEW":"RESUMEN DEL CLIENTE","Welcome":"Bienvenido","BANK account":"Cuenta BANK","Customer":"Cliente","Change profile photo":"Cambiar foto de perfil","Available practice balance":"Saldo de práctica disponible","Practice balance only. No real funds are represented.":"Solo saldo de práctica. No representa fondos reales.",
      "Account information":"Información de la cuenta","Account holder":"Titular de la cuenta","Account reference":"Referencia de la cuenta","Registered email":"Correo registrado","Region":"Región","Account activity":"Actividad de la cuenta","No activity yet.":"Aún no hay actividad.",
      "Practice deposit":"Depósito de práctica","Amount":"Importe","Record practice deposit":"Registrar depósito de práctica","Practice transfer":"Transferencia de práctica","Recipient email":"Correo del destinatario","Record practice transfer":"Registrar transferencia de práctica","Practice transfers require the same currency.":"Las transferencias de práctica requieren la misma moneda.",
      "Contact BANK administration":"Contactar con la administración de BANK","Send a message to the administrator. Your name, account and message date will be attached automatically.":"Envía un mensaje al administrador. Tu nombre, cuenta y fecha del mensaje se adjuntarán automáticamente.",
      "Subject":"Asunto","Message":"Mensaje","Send message":"Enviar mensaje","Announcements":"Avisos",
      "ADMINISTRATION":"ADMINISTRACIÓN","BANK administration":"Administración de BANK","Manage practice accounts and customer communications.":"Gestiona cuentas de práctica y comunicaciones con clientes.","Admin access":"Acceso de administrador",
      "Administrator practice balance":"Saldo de práctica del administrador","Practice deposit amount":"Importe del depósito de práctica","Add to my practice balance":"Añadir a mi saldo de práctica","Customers":"Clientes","Customer messages":"Mensajes de clientes","Messages are shown with the sender's registered name, email and date/time.":"Los mensajes muestran el nombre registrado, correo y fecha/hora del remitente.",
      "Create a customer account":"Crear una cuenta de cliente","BANK creates the practice account and emails the customer a regional welcome message with a secure link to set their own BANK password.":"BANK crea la cuenta de práctica y envía al cliente un mensaje de bienvenida regional con un enlace seguro para configurar su propia contraseña BANK.",
      "Customer full name":"Nombre completo del cliente","Customer email":"Correo del cliente","Country / region":"País / región","Create account and send welcome email":"Crear cuenta y enviar correo de bienvenida",
      "Credit customer practice balance":"Registrar saldo de práctica del cliente","Amount in customer's currency":"Importe en la moneda del cliente","Reference (optional)":"Referencia (opcional)","Record practice credit":"Registrar crédito de práctica","This updates a practice record only; it does not move money.":"Esto solo actualiza un registro de práctica; no mueve dinero.",
      "Send customer email":"Enviar correo al cliente","Publish announcement":"Publicar aviso","Title":"Título","Announcement":"Aviso","Publish":"Publicar",
      "Loading customers…":"Cargando clientes…","Loading messages…":"Cargando mensajes…","BANK · Independent practice environment · Not a financial institution":"BANK · Entorno independiente de práctica · No es una institución financiera",
      "Practice deposit recorded. No real funds were added.":"Depósito de práctica registrado. No se añadieron fondos reales.","Practice transfer recorded. No real funds were moved.":"Transferencia de práctica registrada. No se movió dinero real.","Practice credit recorded. No real funds moved.":"Crédito de práctica registrado. No se movió dinero real.","Message sent to BANK administration.":"Mensaje enviado a la administración de BANK.","Message marked as read.":"Mensaje marcado como leído.","Seen by administration":"Visto por administración","Sent":"Enviado","Mark as read":"Marcar como leído","No customer messages.":"No hay mensajes de clientes.","No customers yet.":"Todavía no hay clientes.","No announcements.":"No hay avisos.","Welcome,":"Bienvenido,"
    }
  };
  let active = "en";
  const originalText = new WeakMap(), renderedText = new WeakMap();
  const originalAttrs = new WeakMap(), renderedAttrs = new WeakMap();
  const normalize = s => String(s).replace(/\s+/g," ").trim();
  function translateValue(value) {
    const dict = dictionaries[active];
    if (!dict || active === "en") return value;
    const key = normalize(value);
    if (Object.prototype.hasOwnProperty.call(dict,key)) return value.replace(key,dict[key]);
    for (const [en,translated] of Object.entries(dict)) {
      if (en.length > 10 && key.startsWith(en)) return value.replace(en,translated);
    }
    return value;
  }
  function translateTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    const current = node.nodeValue, previous = renderedText.get(node);
    if (!originalText.has(node) || (previous !== undefined && current !== previous)) originalText.set(node,current);
    const source = originalText.get(node), next = active === "en" ? source : translateValue(source);
    if (node.nodeValue !== next) node.nodeValue = next;
    renderedText.set(node,next);
  }
  function translateAttributes(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("input,textarea,select,option,button,[aria-label],[title]").forEach(el => {
      let originals = originalAttrs.get(el); if (!originals) { originals = {}; originalAttrs.set(el,originals); }
      let rendered = renderedAttrs.get(el); if (!rendered) { rendered = {}; renderedAttrs.set(el,rendered); }
      ["placeholder","aria-label","title"].forEach(attr => {
        if (!el.hasAttribute(attr)) return;
        const current = el.getAttribute(attr);
        if (!(attr in originals) || (attr in rendered && current !== rendered[attr])) originals[attr] = current;
        const next = active === "en" ? originals[attr] : translateValue(originals[attr]);
        if (current !== next) el.setAttribute(attr,next);
        rendered[attr] = next;
      });
    });
  }
  function walk(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT), nodes=[];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(translateTextNode); translateAttributes(root);
  }
  function apply(language) {
    active = dictionaries[language] ? language : "en";
    document.documentElement.lang = active;
    document.title = active==="ja"?"BANK | アカウントポータル":active==="ko"?"BANK | 계정 포털":active==="th"?"BANK | พอร์ทัลบัญชี":active==="es"?"BANK | Portal de cuenta":"BANK | Account Portal";
    walk(document.body); document.body.dataset.language = active;
  }
  window.BANK_I18N = {apply};
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type==="characterData") translateTextNode(record.target);
      else record.addedNodes.forEach(n=>{if(n.nodeType===3)translateTextNode(n);else if(n.nodeType===1)walk(n)});
    }
  });
  document.addEventListener("DOMContentLoaded",()=>{observer.observe(document.body,{subtree:true,childList:true,characterData:true})});
})();