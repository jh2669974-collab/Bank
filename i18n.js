(() => {
  const dictionaries = {
    ja: {
      "Forgot password?":"パスワードをお忘れですか？",
      "Sign out":"ログアウト","Copy":"コピー","Copied":"コピーしました","Admin":"管理者","Hold for administrator access":"管理者アクセスするには長押し","Administrator sign-in":"管理者サインイン","Language":"言語","🌐 Language":"🌐 言語","Choose language":"言語を選択","BANK · FAST":"BANK · FAST","BANK · FAST":"BANK · FAST",
      "WELCOME TO BANK":"BANKへようこそ","Choose your language and region":"言語と地域を選択","Select your country first. The account screens will use its language and regional settings.":"最初に国を選択してください。アカウント画面は選択した地域の言語と設定で表示されます。",
      "United States":"アメリカ合衆国","South Korea":"韓国","Japan":"日本","Thailand":"タイ","European Union":"欧州連合","Mexico":"メキシコ","United Kingdom":"イギリス",
      "WELCOME":"ようこそ","Your BANK account portal":"BANKアカウントポータル","Choose your region, create an account, or sign in.":"地域を選択して、アカウントを作成するかサインインしてください。",
      "Sign in":"サインイン","Create account":"アカウントを作成","Email":"メールアドレス","BANK password":"BANKパスワード","Full name":"氏名","Phone":"電話番号","Date of birth":"生年月日","Home address":"住所","Selected region:":"選択した地域：","Selected region: Japan · JPY":"選択した地域：日本 · JPY","Selected region: Mexico · MXN":"選択した地域：メキシコ · MXN","Selected region: South Korea · KRW":"選択した地域：韓国 · KRW","Selected region: Thailand · THB":"選択した地域：タイ · THB","Japan · JPY":"日本 · JPY","Mexico · MXN":"México · MXN","South Korea · KRW":"韓国 · KRW","Thailand · THB":"タイ · THB","United States · USD":"アメリカ合衆国 · USD","European Union · EUR":"欧州連合 · EUR","United Kingdom · GBP":"イギリス · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"プロフィール写真（JPG、PNG、WebP、最大5 MB）","Create your BANK password":"BANKパスワードを作成","Confirm your BANK password":"BANKパスワードを確認","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"これはBANK専用のサインインパスワードです。メールやGmailのパスワードではありません。8文字以上で設定し、他人に教えないでください。",
      "Create account":"アカウントを作成","Set your BANK password":"BANKパスワードを設定","Choose the password you will use every time you sign in.":"サインイン時に使用するパスワードを設定してください。","New BANK password":"新しいBANKパスワード","Confirm BANK password":"BANKパスワードを確認","Save BANK password":"BANKパスワードを保存",
      "CUSTOMER OVERVIEW":"お客様の概要","Welcome":"ようこそ","BANK account":"BANKアカウント","Customer":"お客様","Change profile photo":"プロフィール写真を変更","Available balance":"利用可能な残高","FAST":"FAST",
      "Account information":"口座情報","Account holder":"口座名義","Account reference":"口座参照番号","Registered email":"登録メールアドレス","Region":"地域","Account activity":"口座の取引履歴","No activity yet.":"取引履歴はまだありません。",
      "Deposit":"入金","Amount":"金額","Deposit":"入金","Transfer":"振込","Recipient email":"受取人のメールアドレス","Transfer":"振込","Transfers require the same currency. These are internal account records; no real funds move.":"振込は同じ通貨でのみ可能です。これは内部口座記録であり、実際の資金は移動しません。",
      "Contact BANK administration":"BANK管理者に連絡","Send a message to the administrator. Your name, account and message date will be attached automatically.":"管理者にメッセージを送信します。氏名、アカウント、送信日時は自動的に添付されます。",
      "Subject":"件名","Message":"メッセージ","Send message":"メッセージを送信","Announcements":"お知らせ",
      "ADMINISTRATION":"管理","BANK administration":"BANK管理","Manage BANK accounts and customer communications.":"BANKアカウントとお客様との連絡を管理します。","Admin access":"管理者アクセス",
      "Administrator balance":"管理者の利用可能な残高","Deposit amount":"入金額","Add to my balance":"自分の利用可能な残高に追加","Customers":"お客様","Customer messages":"お客様からのメッセージ","Messages are shown with the sender's registered name, email and date/time.":"メッセージには送信者の登録名、メールアドレス、日時が表示されます。",
      "Create a customer account":"お客様アカウントを作成","BANK creates the customer account and emails a regional welcome message with a secure link to set a BANK password.":"BANKはお客様のアカウントを作成し、BANKパスワード設定用の安全なリンクを含む地域別の歓迎メールを送信します。",
      "Customer full name":"お客様の氏名","Customer email":"お客様のメールアドレス","Country / region":"国／地域","Create account and send welcome email":"アカウントを作成して歓迎メールを送信",
      "Credit customer balance":"お客様の利用可能な残高に記録","Amount in customer's currency":"お客様の通貨での金額","Reference (optional)":"参照番号（任意）","Record credit":"入金","This records an account adjustment; it does not move money.":"これは口座記録の調整であり、資金の移動はありません。",
      "Send customer email":"お客様にメールを送信","Publish announcement":"お知らせを公開","Title":"タイトル","Announcement":"お知らせ","Publish":"公開",
      "Loading customers…":"お客様情報を読み込み中…","Loading messages…":"メッセージを読み込み中…","BANK · FAST":"BANK · FAST",
      "Account created.":"アカウントを作成しました。","Practice deposit recorded. No real funds were added.":"FAST","Practice transfer recorded. No real funds were moved.":"FAST","Practice credit recorded. No real funds moved.":"FAST","Message sent to BANK administration.":"BANK管理者にメッセージを送信しました。","Message marked as read.":"メッセージを既読にしました。","Seen by administration":"管理者が確認済み","Sent":"送信済み","Mark as read":"既読にする","No customer messages.":"お客様からのメッセージはありません。","No customers yet.":"お客様はまだいません。","No announcements.":"お知らせはありません。","Transfer request ·":"振込リクエスト ·","Recipient bank:":"受取銀行：","Account name:":"口座名義：","Account number:":"口座番号：","PENDING":"保留中","No transfer requests.":"振込リクエストはありません。","Welcome,":"ようこそ、"
    },
    ko: {
      "Forgot password?":"비밀번호를 잊으셨나요?",
      "Sign out":"로그아웃","Copy":"복사","Copied":"복사됨","Admin":"관리자","Hold for administrator access":"관리자 액세스를 위해 길게 누르세요","Administrator sign-in":"관리자 로그인","Language":"언어","🌐 Language":"🌐 언어","Choose language":"언어 선택","BANK · FAST":"BANK · FAST","BANK · FAST":"BANK · FAST",
      "WELCOME TO BANK":"BANK에 오신 것을 환영합니다","Choose your language and region":"언어 및 지역 선택","Select your country first. The account screens will use its language and regional settings.":"먼저 국가를 선택하세요. 계정 화면은 선택한 지역의 언어 및 설정으로 표시됩니다.",
      "United States":"미국","South Korea":"대한민국","Japan":"일본","Thailand":"태국","European Union":"유럽 연합","Mexico":"멕시코","United Kingdom":"영국",
      "WELCOME":"환영합니다","Your BANK account portal":"BANK 계정 포털","Choose your region, create an account, or sign in.":"지역을 선택하고 계정을 만들거나 로그인하세요.",
      "Sign in":"로그인","Create account":"계정 만들기","Email":"이메일","BANK password":"BANK 비밀번호","Full name":"성명","Phone":"전화번호","Date of birth":"생년월일","Home address":"주소","Selected region:":"선택한 지역:","Selected region: Japan · JPY":"선택한 지역: 일본 · JPY","Selected region: Mexico · MXN":"선택한 지역: 멕시코 · MXN","Selected region: South Korea · KRW":"선택한 지역: 대한민국 · KRW","Selected region: Thailand · THB":"선택한 지역: 태국 · THB","Japan · JPY":"일본 · JPY","Mexico · MXN":"멕시코 · MXN","South Korea · KRW":"대한민국 · KRW","Thailand · THB":"태국 · THB","United States · USD":"미국 · USD","European Union · EUR":"유럽 연합 · EUR","United Kingdom · GBP":"영국 · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"프로필 사진(JPG, PNG 또는 WebP, 최대 5MB)","Create your BANK password":"BANK 비밀번호 만들기","Confirm your BANK password":"BANK 비밀번호 확인","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"이 비밀번호는 BANK 로그인 전용입니다. 이메일 또는 Gmail 비밀번호가 아닙니다. 8자 이상으로 설정하고 안전하게 보관하세요.",
      "Set your BANK password":"BANK 비밀번호 설정","Choose the password you will use every time you sign in.":"로그인할 때마다 사용할 비밀번호를 설정하세요.","New BANK password":"새 BANK 비밀번호","Confirm BANK password":"BANK 비밀번호 확인","Save BANK password":"BANK 비밀번호 저장",
      "CUSTOMER OVERVIEW":"고객 개요","Welcome":"환영합니다","BANK account":"BANK 계정","Customer":"고객","Change profile photo":"프로필 사진 변경","Available balance":"사용 가능 잔액","FAST":"FAST",
      "Account information":"계정 정보","Account holder":"계정 소유자","Account reference":"계정 참조 번호","Registered email":"등록된 이메일","Region":"지역","Account activity":"계정 활동","No activity yet.":"아직 활동 내역이 없습니다.",
      "Deposit":"입금","Amount":"금액","Deposit":"입금","Transfer":"이체","Recipient email":"받는 사람 이메일","Transfer":"이체","Transfers require the same currency. These are internal account records; no real funds move.":"이체는 동일한 통화로만 가능합니다. 이는 내부 계정 기록이며 실제 자금은 이동하지 않습니다.",
      "Contact BANK administration":"BANK 관리자에게 문의","Send a message to the administrator. Your name, account and message date will be attached automatically.":"관리자에게 메시지를 보냅니다. 이름, 계정 및 날짜가 자동으로 첨부됩니다.",
      "Subject":"제목","Message":"메시지","Send message":"메시지 보내기","Announcements":"공지사항",
      "ADMINISTRATION":"관리","BANK administration":"BANK 관리","Manage BANK accounts and customer communications.":"BANK 계정과 고객 문의를 관리합니다.","Admin access":"관리자 권한",
      "Administrator balance":"관리자 사용 가능 잔액","Deposit amount":"입금 금액","Add to my balance":"내 사용 가능 잔액에 추가","Customers":"고객","Customer messages":"고객 메시지","Messages are shown with the sender's registered name, email and date/time.":"메시지에는 발신자의 등록 이름, 이메일 및 날짜/시간이 표시됩니다.",
      "Create a customer account":"고객 계정 만들기","BANK creates the customer account and emails a regional welcome message with a secure link to set a BANK password.":"BANK는 고객 계정을 만들고 BANK 비밀번호 설정을 위한 보안 링크가 포함된 지역별 환영 이메일을 보냅니다.",
      "Customer full name":"고객 성명","Customer email":"고객 이메일","Country / region":"국가 / 지역","Create account and send welcome email":"계정 만들기 및 환영 이메일 보내기",
      "Credit customer balance":"고객 사용 가능 잔액 기록","Amount in customer's currency":"고객 통화 금액","Reference (optional)":"참조(선택 사항)","Record credit":"입금","This records an account adjustment; it does not move money.":"이는 계정 기록을 조정하는 것이며 실제 자금은 이동하지 않습니다.",
      "Send customer email":"고객 이메일 보내기","Publish announcement":"공지 게시","Title":"제목","Announcement":"공지","Publish":"게시",
      "Loading customers…":"고객 정보를 불러오는 중…","Loading messages…":"메시지를 불러오는 중…","BANK · FAST":"BANK · FAST",
      "Practice deposit recorded. No real funds were added.":"FAST","Practice transfer recorded. No real funds were moved.":"FAST","Practice credit recorded. No real funds moved.":"FAST","Message sent to BANK administration.":"BANK 관리자에게 메시지를 보냈습니다.","Message marked as read.":"메시지를 읽음으로 표시했습니다.","Seen by administration":"관리자가 확인함","Sent":"전송됨","Mark as read":"읽음으로 표시","No customer messages.":"고객 메시지가 없습니다.","No customers yet.":"아직 고객이 없습니다.","No announcements.":"공지사항이 없습니다.","Transfer request ·":"이체 요청 ·","Recipient bank:":"받는 은행:","Account name:":"계좌 이름:","Account number:":"계좌 번호:","PENDING":"대기 중","No transfer requests.":"이체 요청이 없습니다.","Welcome,":"환영합니다,"
    },
    th: {
      "Forgot password?":"ลืมรหัสผ่านของคุณหรือไม่?",
      "Sign out":"ออกจากระบบ","Copy":"คัดลอก","Copied":"คัดลอกแล้ว","Admin":"ผู้ดูแล","Hold for administrator access":"กดค้างเพื่อเข้าสู่ระบบผู้ดูแล","Administrator sign-in":"เข้าสู่ระบบผู้ดูแล","Language":"ภาษา","🌐 Language":"🌐 ภาษา","Choose language":"เลือกภาษา","BANK · FAST":"BANK · FAST","BANK · FAST":"BANK · FAST",
      "WELCOME TO BANK":"ยินดีต้อนรับสู่ BANK","Choose your language and region":"เลือกภาษาและภูมิภาค","Select your country first. The account screens will use its language and regional settings.":"โปรดเลือกประเทศก่อน หน้าบัญชีจะแสดงตามภาษาและการตั้งค่าของภูมิภาคที่เลือก",
      "United States":"สหรัฐอเมริกา","South Korea":"เกาหลีใต้","Japan":"ญี่ปุ่น","Thailand":"ประเทศไทย","European Union":"สหภาพยุโรป","Mexico":"เม็กซิโก","United Kingdom":"สหราชอาณาจักร",
      "WELCOME":"ยินดีต้อนรับ","Your BANK account portal":"พอร์ทัลบัญชี BANK","Choose your region, create an account, or sign in.":"เลือกภูมิภาค สร้างบัญชี หรือเข้าสู่ระบบ",
      "Sign in":"เข้าสู่ระบบ","Create account":"สร้างบัญชี","Email":"อีเมล","BANK password":"รหัสผ่าน BANK","Full name":"ชื่อ-นามสกุล","Phone":"โทรศัพท์","Date of birth":"วันเกิด","Home address":"ที่อยู่","Selected region:":"ภูมิภาคที่เลือก:","Selected region: Japan · JPY":"ภูมิภาคที่เลือก: ญี่ปุ่น · JPY","Selected region: Mexico · MXN":"ภูมิภาคที่เลือก: เม็กซิโก · MXN","Selected region: South Korea · KRW":"ภูมิภาคที่เลือก: เกาหลีใต้ · KRW","Selected region: Thailand · THB":"ภูมิภาคที่เลือก: ประเทศไทย · THB","Japan · JPY":"ญี่ปุ่น · JPY","Mexico · MXN":"เม็กซิโก · MXN","South Korea · KRW":"เกาหลีใต้ · KRW","Thailand · THB":"ประเทศไทย · THB","United States · USD":"สหรัฐอเมริกา · USD","European Union · EUR":"สหภาพยุโรป · EUR","United Kingdom · GBP":"สหราชอาณาจักร · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"รูปโปรไฟล์ (JPG, PNG หรือ WebP ไม่เกิน 5 MB)","Create your BANK password":"สร้างรหัสผ่าน BANK","Confirm your BANK password":"ยืนยันรหัสผ่าน BANK","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"นี่คือรหัสผ่านสำหรับเข้าสู่ระบบ BANK ไม่ใช่รหัสผ่านอีเมลหรือ Gmail ใช้อย่างน้อย 8 ตัวอักษรและเก็บเป็นความลับ",
      "Set your BANK password":"ตั้งรหัสผ่าน BANK","Choose the password you will use every time you sign in.":"เลือกรหัสผ่านที่คุณจะใช้ทุกครั้งที่เข้าสู่ระบบ","New BANK password":"รหัสผ่าน BANK ใหม่","Confirm BANK password":"ยืนยันรหัสผ่าน BANK","Save BANK password":"บันทึกรหัสผ่าน BANK",
      "CUSTOMER OVERVIEW":"ภาพรวมลูกค้า","Welcome":"ยินดีต้อนรับ","BANK account":"บัญชี BANK","Customer":"ลูกค้า","Change profile photo":"เปลี่ยนรูปโปรไฟล์","Available balance":"ยอดเงินคงเหลือ","FAST":"FAST",
      "Account information":"ข้อมูลบัญชี","Account holder":"เจ้าของบัญชี","Account reference":"เลขอ้างอิงบัญชี","Registered email":"อีเมลที่ลงทะเบียน","Region":"ภูมิภาค","Account activity":"กิจกรรมบัญชี","No activity yet.":"ยังไม่มีกิจกรรม",
      "Deposit":"ฝากเงิน","Amount":"จำนวนเงิน","Deposit":"ฝากเงิน","Transfer":"โอนเงิน","Recipient email":"อีเมลผู้รับ","Transfer":"โอนเงิน","Transfers require the same currency. These are internal account records; no real funds move.":"การโอนต้องใช้สกุลเงินเดียวกัน รายการนี้เป็นบันทึกภายใน ไม่มีการเคลื่อนย้ายเงินจริง",
      "Contact BANK administration":"ติดต่อผู้ดูแล BANK","Send a message to the administrator. Your name, account and message date will be attached automatically.":"ส่งข้อความถึงผู้ดูแล ระบบจะแนบชื่อ บัญชี และวันที่ส่งให้อัตโนมัติ",
      "Subject":"หัวข้อ","Message":"ข้อความ","Send message":"ส่งข้อความ","Announcements":"ประกาศ",
      "ADMINISTRATION":"การจัดการ","BANK administration":"การจัดการ BANK","Manage BANK accounts and customer communications.":"จัดการบัญชี BANK และการสื่อสารกับลูกค้า","Admin access":"สิทธิ์ผู้ดูแล",
      "Administrator balance":"ยอดคงเหลือของผู้ดูแล","Deposit amount":"จำนวนเงินฝาก","Add to my balance":"เพิ่มในยอดคงเหลือของฉัน","Customers":"ลูกค้า","Customer messages":"ข้อความจากลูกค้า","Messages are shown with the sender's registered name, email and date/time.":"ข้อความจะแสดงชื่อ อีเมล และวันเวลาที่ลงทะเบียนของผู้ส่ง",
      "Create a customer account":"สร้างบัญชีลูกค้า","BANK creates the customer account and emails a regional welcome message with a secure link to set a BANK password.":"BANK จะสร้างบัญชีลูกค้าและส่งอีเมลต้อนรับตามภูมิภาค พร้อมลิงก์ปลอดภัยสำหรับตั้งรหัสผ่าน BANK",
      "Customer full name":"ชื่อ-นามสกุลลูกค้า","Customer email":"อีเมลลูกค้า","Country / region":"ประเทศ / ภูมิภาค","Create account and send welcome email":"สร้างบัญชีและส่งอีเมลต้อนรับ",
      "Credit customer balance":"เพิ่มยอดคงเหลือให้ลูกค้า","Amount in customer's currency":"จำนวนเงินในสกุลเงินของลูกค้า","Reference (optional)":"เลขอ้างอิง (ไม่บังคับ)","Record credit":"บันทึกเครดิต","This records an account adjustment; it does not move money.":"นี่เป็นการบันทึกการปรับปรุงบัญชีเท่านั้น ไม่มีการเคลื่อนย้ายเงินจริง",
      "Send customer email":"ส่งอีเมลถึงลูกค้า","Publish announcement":"เผยแพร่ประกาศ","Title":"ชื่อเรื่อง","Announcement":"ประกาศ","Publish":"เผยแพร่",
      "Loading customers…":"กำลังโหลดข้อมูลลูกค้า…","Loading messages…":"กำลังโหลดข้อความ…","BANK · FAST":"BANK · FAST",
      "Practice deposit recorded. No real funds were added.":"FAST","Practice transfer recorded. No real funds were moved.":"FAST","Practice credit recorded. No real funds moved.":"FAST","Message sent to BANK administration.":"ส่งข้อความถึงผู้ดูแล BANK แล้ว","Message marked as read.":"ทำเครื่องหมายว่าอ่านข้อความแล้ว","Seen by administration":"ผู้ดูแลอ่านแล้ว","Sent":"ส่งแล้ว","Mark as read":"ทำเครื่องหมายว่าอ่านแล้ว","No customer messages.":"ไม่มีข้อความจากลูกค้า","No customers yet.":"ยังไม่มีลูกค้า","No announcements.":"ไม่มีประกาศ","Transfer request ·":"คำขอโอน ·","Recipient bank:":"ธนาคารผู้รับ:","Account name:":"ชื่อบัญชี:","Account number:":"เลขที่บัญชี:","PENDING":"รอดำเนินการ","No transfer requests.":"ไม่มีคำขอโอน","Welcome,":"ยินดีต้อนรับ,"
    },
    es: {
      "Forgot password?":"¿Olvidaste tu contraseña?",
      "Sign out":"Cerrar sesión","Copy":"Copiar","Copied":"Copiado","Admin":"Admin","Hold for administrator access":"Mantén pulsado para acceder como administrador","Administrator sign-in":"Inicio de sesión de administrador","Language":"Idioma","🌐 Language":"🌐 Idioma","Choose language":"Elegir idioma","BANK · FAST":"BANK · FAST","BANK · FAST":"BANK · FAST",
      "WELCOME TO BANK":"TE DAMOS LA BIENVENIDA A BANK","Choose your language and region":"Elige tu idioma y región","Select your country first. The account screens will use its language and regional settings.":"Selecciona primero tu país. Las pantallas de la cuenta usarán el idioma y la configuración regional elegidos.",
      "United States":"Estados Unidos","South Korea":"Corea del Sur","Japan":"Japón","Thailand":"Tailandia","European Union":"Unión Europea","Mexico":"México","United Kingdom":"Reino Unido",
      "WELCOME":"BIENVENIDO","Your BANK account portal":"Portal de cuenta BANK","Choose your region, create an account, or sign in.":"Elige tu región, crea una cuenta o inicia sesión.",
      "Sign in":"Iniciar sesión","Create account":"Crear cuenta","Email":"Correo electrónico","BANK password":"Contraseña de BANK","Full name":"Nombre completo","Phone":"Teléfono","Date of birth":"Fecha de nacimiento","Home address":"Dirección","Selected region:":"Región seleccionada:","Selected region: Japan · JPY":"Región seleccionada: Japón · JPY","Selected region: Mexico · MXN":"Región seleccionada: México · MXN","Selected region: South Korea · KRW":"Región seleccionada: Corea del Sur · KRW","Selected region: Thailand · THB":"Región seleccionada: Tailandia · THB","Japan · JPY":"Japón · JPY","Mexico · MXN":"México · MXN","South Korea · KRW":"Corea del Sur · KRW","Thailand · THB":"Tailandia · THB","United States · USD":"Estados Unidos · USD","European Union · EUR":"Unión Europea · EUR","United Kingdom · GBP":"Reino Unido · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"Foto de perfil (JPG, PNG o WebP; hasta 5 MB)","Create your BANK password":"Crea tu contraseña de BANK","Confirm your BANK password":"Confirma tu contraseña de BANK","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"Esta es tu contraseña personal para iniciar sesión en BANK. No es la contraseña de tu correo ni de Gmail. Usa al menos 8 caracteres y mantenla privada.",
      "Set your BANK password":"Configura tu contraseña de BANK","Choose the password you will use every time you sign in.":"Elige la contraseña que usarás cada vez que inicies sesión.","New BANK password":"Nueva contraseña de BANK","Confirm BANK password":"Confirmar contraseña de BANK","Save BANK password":"Guardar contraseña de BANK",
      "CUSTOMER OVERVIEW":"RESUMEN DEL CLIENTE","Welcome":"Bienvenido","BANK account":"Cuenta BANK","Customer":"Cliente","Change profile photo":"Cambiar foto de perfil","Available balance":"Saldo disponible","FAST":"FAST",
      "Account information":"Información de la cuenta","Account holder":"Titular de la cuenta","Account reference":"Referencia de la cuenta","Registered email":"Correo registrado","Region":"Región","Account activity":"Actividad de la cuenta","No activity yet.":"Aún no hay actividad.",
      "Deposit":"Depósito","Amount":"Importe","Deposit":"Depósito","Transfer":"Transferencia","Recipient email":"Correo del destinatario","Transfer":"Transferencia","Transfers require the same currency. These are internal account records; no real funds move.":"Las transferencias requieren la misma moneda. Son registros internos de cuenta; no se mueve dinero real.",
      "Contact BANK administration":"Contactar con la administración de BANK","Send a message to the administrator. Your name, account and message date will be attached automatically.":"Envía un mensaje al administrador. Tu nombre, cuenta y fecha del mensaje se adjuntarán automáticamente.",
      "Subject":"Asunto","Message":"Mensaje","Send message":"Enviar mensaje","Announcements":"Avisos",
      "ADMINISTRATION":"ADMINISTRACIÓN","BANK administration":"Administración de BANK","Manage BANK accounts and customer communications.":"Gestiona cuentas BANK y comunicaciones con clientes.","Admin access":"Acceso de administrador",
      "Administrator balance":"Saldo del administrador","Deposit amount":"Importe del depósito","Add to my balance":"Añadir a mi saldo","Customers":"Clientes","Customer messages":"Mensajes de clientes","Messages are shown with the sender's registered name, email and date/time.":"Los mensajes muestran el nombre registrado, correo y fecha/hora del remitente.",
      "Create a customer account":"Crear una cuenta de cliente","BANK creates the customer account and emails a regional welcome message with a secure link to set a BANK password.":"BANK crea la cuenta del cliente y envía un mensaje regional de bienvenida con un enlace seguro para configurar una contraseña BANK.",
      "Customer full name":"Nombre completo del cliente","Customer email":"Correo del cliente","Country / region":"País / región","Create account and send welcome email":"Crear cuenta y enviar correo de bienvenida",
      "Credit customer balance":"Acreditar saldo del cliente","Amount in customer's currency":"Importe en la moneda del cliente","Reference (optional)":"Referencia (opcional)","Record credit":"Registrar crédito","This records an account adjustment; it does not move money.":"Esto registra un ajuste en la cuenta; no mueve dinero.",
      "Send customer email":"Enviar correo al cliente","Publish announcement":"Publicar aviso","Title":"Título","Announcement":"Aviso","Publish":"Publicar",
      "Loading customers…":"Cargando clientes…","Loading messages…":"Cargando mensajes…","BANK · FAST":"BANK · FAST",
      "Practice deposit recorded. No real funds were added.":"FAST","Practice transfer recorded. No real funds were moved.":"FAST","Practice credit recorded. No real funds moved.":"FAST","Message sent to BANK administration.":"Mensaje enviado a la administración de BANK.","Message marked as read.":"Mensaje marcado como leído.","Seen by administration":"Visto por administración","Sent":"Enviado","Mark as read":"Marcar como leído","No customer messages.":"No hay mensajes de clientes.","No customers yet.":"Todavía no hay clientes.","No announcements.":"No hay avisos.","Transfer request ·":"Solicitud de transferencia ·","Recipient bank:":"Banco destinatario:","Account name:":"Nombre de la cuenta:","Account number:":"Número de cuenta:","PENDING":"Pendiente","No transfer requests.":"No hay solicitudes de transferencia.","Welcome,":"Bienvenido,"
    }
  };

  Object.assign(dictionaries.ko, {
    "Welcome back":"다시 오신 것을 환영합니다","Welcome back. Enter your password to log in, or create a new account.":"다시 오셨군요. 로그인하려면 비밀번호를 입력하거나 새 계정을 만드세요.","Selected language and region:":"선택한 언어 및 지역:","Your transfer notice is loading.":"이체 안내를 불러오는 중입니다.","Please wait 15 seconds…":"15초 동안 기다려 주세요…","No administrator note is available":"관리자 안내가 없습니다","Please try again later.":"나중에 다시 시도해 주세요.","Enter your password to log in.":"로그인하려면 비밀번호를 입력하세요.","Log in":"로그인","Create new account":"새 계정 만들기","Password":"비밀번호","Email (needed once on this device)":"이 기기에서 처음 한 번 필요한 이메일","Back to login":"로그인으로 돌아가기","Your transfer notice is loading. Please wait 15 seconds…":"이체 안내를 불러오는 중입니다. 15초 동안 기다려 주세요…","Network or internet issue":"네트워크 또는 인터넷 문제","No administrator note is available yet. Please try again later.":"아직 관리자 안내가 없습니다. 나중에 다시 시도해 주세요.","Transfer request submitted successfully.":"이체 요청이 성공적으로 제출되었습니다."
  });
  Object.assign(dictionaries.ja, {
    "Welcome back":"おかえりなさい","Welcome back. Enter your password to log in, or create a new account.":"おかえりなさい。ログインするにはパスワードを入力するか、新しいアカウントを作成してください。","Selected language and region:":"選択した言語と地域：","Your transfer notice is loading.":"振込のお知らせを読み込んでいます。","Please wait 15 seconds…":"15秒お待ちください…","No administrator note is available":"管理者からのお知らせはありません","Please try again later.":"後でもう一度お試しください。","Enter your password to log in.":"ログインするにはパスワードを入力してください。","Log in":"ログイン","Create new account":"新しいアカウントを作成","Password":"パスワード","Email (needed once on this device)":"この端末で最初に一度だけ必要なメールアドレス","Back to login":"ログインに戻る","Your transfer notice is loading. Please wait 15 seconds…":"振込のお知らせを読み込んでいます。15秒お待ちください…","Network or internet issue":"ネットワークまたはインターネットの問題","No administrator note is available yet. Please try again later.":"管理者からのお知らせはまだありません。後でもう一度お試しください。","Transfer request submitted successfully.":"振込依頼が正常に送信されました。"
  });
  Object.assign(dictionaries.th, {
    "Welcome back":"ยินดีต้อนรับกลับ","Welcome back. Enter your password to log in, or create a new account.":"ยินดีต้อนรับกลับ ป้อนรหัสผ่านเพื่อเข้าสู่ระบบหรือสร้างบัญชีใหม่","Selected language and region:":"ภาษาและภูมิภาคที่เลือก:","Your transfer notice is loading.":"กำลังโหลดประกาศการโอน","Please wait 15 seconds…":"โปรดรอ 15 วินาที…","No administrator note is available":"ยังไม่มีประกาศจากผู้ดูแล","Please try again later.":"โปรดลองอีกครั้งภายหลัง","Enter your password to log in.":"ป้อนรหัสผ่านเพื่อเข้าสู่ระบบ","Log in":"เข้าสู่ระบบ","Create new account":"สร้างบัญชีใหม่","Password":"รหัสผ่าน","Email (needed once on this device)":"อีเมลที่ต้องใช้ครั้งแรกบนอุปกรณ์นี้","Back to login":"กลับไปเข้าสู่ระบบ","Your transfer notice is loading. Please wait 15 seconds…":"กำลังโหลดประกาศการโอน โปรดรอ 15 วินาที…","Network or internet issue":"ปัญหาเครือข่ายหรืออินเทอร์เน็ต","No administrator note is available yet. Please try again later.":"ยังไม่มีประกาศจากผู้ดูแล โปรดลองอีกครั้งภายหลัง","Transfer request submitted successfully.":"ส่งคำขอโอนเรียบร้อยแล้ว"
  });
  Object.assign(dictionaries.es, {
    "Welcome back":"Te damos la bienvenida","Welcome back. Enter your password to log in, or create a new account.":"Te damos la bienvenida. Introduce tu contraseña para iniciar sesión o crea una cuenta nueva.","Selected language and region:":"Idioma y región seleccionados:","Your transfer notice is loading.":"Se está cargando el aviso de transferencia.","Please wait 15 seconds…":"Espera 15 segundos…","No administrator note is available":"No hay ninguna nota del administrador disponible","Please try again later.":"Inténtalo de nuevo más tarde.","Enter your password to log in.":"Introduce tu contraseña para iniciar sesión.","Log in":"Iniciar sesión","Create new account":"Crear una cuenta nueva","Password":"Contraseña","Email (needed once on this device)":"Correo necesario una vez en este dispositivo","Back to login":"Volver al inicio de sesión","Your transfer notice is loading. Please wait 15 seconds…":"Se está cargando el aviso de transferencia. Espera 15 segundos…","Network or internet issue":"Problema de red o de Internet","No administrator note is available yet. Please try again later.":"Aún no hay ninguna nota del administrador. Inténtalo de nuevo más tarde.","Transfer request submitted successfully.":"La solicitud de transferencia se envió correctamente."
  });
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