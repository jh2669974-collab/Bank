(() => {
  const dictionaries = {
    ja: {
      "Banking":"銀行サービス", "Selected language and region: South Korea · KRW":"選択した言語と地域：韓国 · KRW",
      "Selected language and region: Japan · JPY":"選択した言語と地域：日本 · JPY",
      "Selected language and region: Thailand · THB":"選択した言語と地域：タイ · THB",
      "Selected language and region: United States · USD":"選択した言語と地域：アメリカ合衆国 · USD",
      "Selected language and region: European Union · EUR":"選択した言語と地域：欧州連合 · EUR",
      "Selected language and region: Mexico · MXN":"選択した言語と地域：メキシコ · MXN",
      "Selected language and region: United Kingdom · GBP":"選択した言語と地域：イギリス · GBP",
      "Choose your language":"使用する言語を選択してください",
      "Select the language you want to use on this website.":"このウェブサイトで使用する言語を選択してください。",
      "Forgot password?":"パスワードをお忘れですか？",
      "Sign out":"ログアウト","Copy":"コピー","Copied":"コピーしました","Admin":"管理者","Hold for administrator access":"管理者アクセスするには長押し","Administrator sign-in":"管理者サインイン","Language":"言語","🌐 Language":"🌐 言語","Choose language":"言語を選択","BANK":"BANK","BANK":"BANK",
      "WELCOME TO BANK":"BANKへようこそ","Choose your language and region":"言語と地域を選択","Select your country first. The account screens will use its language and regional settings.":"最初に国を選択してください。アカウント画面は選択した地域の言語と設定で表示されます。",
      "United States":"アメリカ合衆国","South Korea":"韓国","Japan":"日本","Thailand":"タイ","European Union":"欧州連合","Mexico":"メキシコ","United Kingdom":"イギリス",
      "WELCOME":"ようこそ","Your BANK account portal":"BANKアカウントポータル","Choose your region, create an account, or sign in.":"地域を選択して、アカウントを作成するかサインインしてください。",
      "Sign in":"サインイン","Create account":"アカウントを作成","Email":"メールアドレス","BANK password":"BANKパスワード","Full name":"氏名","Phone":"電話番号","Date of birth":"生年月日","Home address":"住所","Selected region:":"選択した地域：","Selected region: Japan · JPY":"選択した地域：日本 · JPY","Selected region: Mexico · MXN":"選択した地域：メキシコ · MXN","Selected region: South Korea · KRW":"選択した地域：韓国 · KRW","Selected region: Thailand · THB":"選択した地域：タイ · THB","Japan · JPY":"日本 · JPY","Mexico · MXN":"México · MXN","South Korea · KRW":"韓国 · KRW","Thailand · THB":"タイ · THB","United States · USD":"アメリカ合衆国 · USD","European Union · EUR":"欧州連合 · EUR","United Kingdom · GBP":"イギリス · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"プロフィール写真（JPG、PNG、WebP、最大5 MB）","Create your BANK password":"BANKパスワードを作成","Confirm your BANK password":"BANKパスワードを確認","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"これはBANK専用のサインインパスワードです。メールやGmailのパスワードではありません。8文字以上で設定し、他人に教えないでください。",
      "Create account":"アカウントを作成","Set your BANK password":"BANKパスワードを設定","Choose the password you will use every time you sign in.":"サインイン時に使用するパスワードを設定してください。","New BANK password":"新しいBANKパスワード","Confirm BANK password":"BANKパスワードを確認","Save BANK password":"BANKパスワードを保存",
      "CUSTOMER OVERVIEW":"お客様の概要","Welcome":"ようこそ","BANK account":"BANKアカウント","Customer":"お客様","Change profile photo":"プロフィール写真を変更","Available balance":"利用可能な残高",
      "Account information":"口座情報","Account holder":"口座名義","Account reference":"口座参照番号","Registered email":"登録メールアドレス","Region":"地域","Account activity":"口座の取引履歴","No activity yet.":"取引履歴はまだありません。",
      "Deposit":"入金","Amount":"金額","Deposit":"入金","Transfer":"振込","Recipient email":"受取人のメールアドレス","Transfer":"振込",
      "Contact BANK administration":"BANK管理者に連絡","Send a message to the administrator. Your name, account and message date will be attached automatically.":"管理者にメッセージを送信します。氏名、アカウント、送信日時は自動的に添付されます。",
      "Subject":"件名","Message":"メッセージ","Send message":"メッセージを送信","Announcements":"お知らせ",
      "ADMINISTRATION":"管理","BANK administration":"BANK管理","Manage BANK accounts and customer communications.":"BANKアカウントとお客様との連絡を管理します。","Admin access":"管理者アクセス",
      "Administrator balance":"管理者の利用可能な残高","Deposit amount":"入金額","Add to my balance":"自分の利用可能な残高に追加","Customers":"お客様","Customer messages":"お客様からのメッセージ","Messages are shown with the sender's registered name, email and date/time.":"メッセージには送信者の登録名、メールアドレス、日時が表示されます。",
      "Create a customer account":"お客様アカウントを作成","BANK creates the customer account and emails a regional welcome message with a secure link to set a BANK password.":"BANKはお客様のアカウントを作成し、BANKパスワード設定用の安全なリンクを含む地域別の歓迎メールを送信します。",
      "Customer full name":"お客様の氏名","Customer email":"お客様のメールアドレス","Country / region":"国／地域","Create account and send welcome email":"アカウントを作成して歓迎メールを送信",
      "Credit customer balance":"お客様の利用可能な残高に記録","Amount in customer's currency":"お客様の通貨での金額","Reference (optional)":"参照番号（任意）","Record credit":"入金","This records an account adjustment; it does not move money.":"これは口座記録の調整であり、資金の移動はありません。",
      "Send customer email":"お客様にメールを送信","Publish announcement":"お知らせを公開","Title":"タイトル","Announcement":"お知らせ","Publish":"公開",
      "Loading customers…":"お客様情報を読み込み中…","Loading messages…":"メッセージを読み込み中…","BANK":"BANK",
      "Account created.":"アカウントを作成しました。","Message sent to BANK administration.":"BANK管理者にメッセージを送信しました。","Message marked as read.":"メッセージを既読にしました。","Seen by administration":"管理者が確認済み","Sent":"送信済み","Mark as read":"既読にする","No customer messages.":"お客様からのメッセージはありません。","No customers yet.":"お客様はまだいません。","No announcements.":"お知らせはありません。","Transfer request ·":"振込リクエスト ·","Recipient bank:":"受取銀行：","Account name:":"口座名義：","Account number:":"口座番号：","PENDING":"保留中","No transfer requests.":"振込リクエストはありません。","Welcome,":"ようこそ、"
    },
    ko: {
      "Choose your customer ID":"고객 ID를 선택하세요", "Tap your customer ID to select it, then continue to your account.":"고객 ID를 눌러 선택한 다음 계속을 눌러 계정으로 이동하세요.",
      "Customer ID":"고객 ID", "Continue":"계속",
      "Banking":"뱅킹", "Selected language and region: South Korea · KRW":"선택한 언어 및 지역: 대한민국 · KRW",
      "Selected language and region: Japan · JPY":"선택한 언어 및 지역: 일본 · JPY",
      "Selected language and region: Thailand · THB":"선택한 언어 및 지역: 태국 · THB",
      "Selected language and region: United States · USD":"선택한 언어 및 지역: 미국 · USD",
      "Selected language and region: European Union · EUR":"선택한 언어 및 지역: 유럽 연합 · EUR",
      "Selected language and region: Mexico · MXN":"선택한 언어 및 지역: 멕시코 · MXN",
      "Selected language and region: United Kingdom · GBP":"선택한 언어 및 지역: 영국 · GBP",
      "Choose your language":"사용할 언어를 선택하세요",
      "Select the language you want to use on this website.":"이 웹사이트에서 사용할 언어를 선택하세요.",
      "Forgot password?":"비밀번호를 잊으셨나요?",
      "Sign out":"로그아웃","Copy":"복사","Copied":"복사됨","Admin":"관리자","Hold for administrator access":"관리자 액세스를 위해 길게 누르세요","Administrator sign-in":"관리자 로그인","Language":"언어","🌐 Language":"🌐 언어","Choose language":"언어 선택","BANK":"BANK","BANK":"BANK",
      "WELCOME TO BANK":"BANK에 오신 것을 환영합니다","Choose your language and region":"언어 및 지역 선택","Select your country first. The account screens will use its language and regional settings.":"먼저 국가를 선택하세요. 계정 화면은 선택한 지역의 언어 및 설정으로 표시됩니다.",
      "United States":"미국","South Korea":"대한민국","Japan":"일본","Thailand":"태국","European Union":"유럽 연합","Mexico":"멕시코","United Kingdom":"영국",
      "WELCOME":"환영합니다","Your BANK account portal":"BANK 계정 포털","Choose your region, create an account, or sign in.":"지역을 선택하고 계정을 만들거나 로그인하세요.",
      "Sign in":"로그인","Create account":"계정 만들기","Email":"이메일","BANK password":"BANK 비밀번호","Full name":"성명","Phone":"전화번호","Date of birth":"생년월일","Home address":"주소","Selected region:":"선택한 지역:","Selected region: Japan · JPY":"선택한 지역: 일본 · JPY","Selected region: Mexico · MXN":"선택한 지역: 멕시코 · MXN","Selected region: South Korea · KRW":"선택한 지역: 대한민국 · KRW","Selected region: Thailand · THB":"선택한 지역: 태국 · THB","Japan · JPY":"일본 · JPY","Mexico · MXN":"멕시코 · MXN","South Korea · KRW":"대한민국 · KRW","Thailand · THB":"태국 · THB","United States · USD":"미국 · USD","European Union · EUR":"유럽 연합 · EUR","United Kingdom · GBP":"영국 · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"프로필 사진(JPG, PNG 또는 WebP, 최대 5MB)","Create your BANK password":"BANK 비밀번호 만들기","Confirm your BANK password":"BANK 비밀번호 확인","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"이 비밀번호는 BANK 로그인 전용입니다. 이메일 또는 Gmail 비밀번호가 아닙니다. 8자 이상으로 설정하고 안전하게 보관하세요.",
      "Set your BANK password":"BANK 비밀번호 설정","Choose the password you will use every time you sign in.":"로그인할 때마다 사용할 비밀번호를 설정하세요.","New BANK password":"새 BANK 비밀번호","Confirm BANK password":"BANK 비밀번호 확인","Save BANK password":"BANK 비밀번호 저장",
      "CUSTOMER OVERVIEW":"고객 개요","Welcome":"환영합니다","BANK account":"BANK 계정","Customer":"고객","Change profile photo":"프로필 사진 변경","Available balance":"사용 가능 잔액",
      "Account information":"계정 정보","Account holder":"계정 소유자","Account reference":"계정 참조 번호","Registered email":"등록된 이메일","Region":"지역","Account activity":"계정 활동","No activity yet.":"아직 활동 내역이 없습니다.","transfer request":"이체 요청","admin credit":"계정 크레딧","Pending international transfer request to":"대기 중인 해외 송금 요청:","recipient currency":"받는 통화","BANK account-record credit":"BANK 계정 크레딧","No published notes.":"게시된 메모가 없습니다.","Delete note":"메모 삭제",
      "Deposit":"입금","Amount":"금액","Deposit":"입금","Transfer":"이체","Recipient email":"받는 사람 이메일","Transfer":"이체",
      "Contact BANK administration":"BANK 관리자에게 문의","Send a message to the administrator. Your name, account and message date will be attached automatically.":"관리자에게 메시지를 보냅니다. 이름, 계정 및 날짜가 자동으로 첨부됩니다.",
      "Subject":"제목","Message":"메시지","Send message":"메시지 보내기","Announcements":"공지사항",
      "ADMINISTRATION":"관리","BANK administration":"BANK 관리","Manage BANK accounts and customer communications.":"BANK 계정과 고객 문의를 관리합니다.","Admin access":"관리자 권한",
      "Administrator balance":"관리자 사용 가능 잔액","Deposit amount":"입금 금액","Add to my balance":"내 사용 가능 잔액에 추가","Customers":"고객","Customer messages":"고객 메시지","Messages are shown with the sender's registered name, email and date/time.":"메시지에는 발신자의 등록 이름, 이메일 및 날짜/시간이 표시됩니다.",
      "Create a customer account":"고객 계정 만들기","BANK creates the customer account and emails a regional welcome message with a secure link to set a BANK password.":"BANK는 고객 계정을 만들고 BANK 비밀번호 설정을 위한 보안 링크가 포함된 지역별 환영 이메일을 보냅니다.",
      "Customer full name":"고객 성명","Customer email":"고객 이메일","Country / region":"국가 / 지역","Create account and send welcome email":"계정 만들기 및 환영 이메일 보내기",
      "Credit customer balance":"고객 사용 가능 잔액 기록","Amount in customer's currency":"고객 통화 금액","Reference (optional)":"참조(선택 사항)","Record credit":"입금","This records an account adjustment; it does not move money.":"이는 계정 기록을 조정하는 것이며 실제 자금은 이동하지 않습니다.",
      "Send customer email":"고객 이메일 보내기","Publish announcement":"공지 게시","Title":"제목","Announcement":"공지","Publish":"게시",
      "Loading customers…":"고객 정보를 불러오는 중…","Loading messages…":"메시지를 불러오는 중…","BANK":"BANK",
      "Message sent to BANK administration.":"BANK 관리자에게 메시지를 보냈습니다.","Message marked as read.":"메시지를 읽음으로 표시했습니다.","Seen by administration":"관리자가 확인함","Sent":"전송됨","Mark as read":"읽음으로 표시","No customer messages.":"고객 메시지가 없습니다.","No customers yet.":"아직 고객이 없습니다.","No announcements.":"공지사항이 없습니다.","Transfer request ·":"이체 요청 ·","Recipient bank:":"받는 은행:","Account name:":"계좌 이름:","Account number:":"계좌 번호:","PENDING":"대기 중","No transfer requests.":"이체 요청이 없습니다.","Welcome,":"환영합니다,"
    },
    th: {
      "Banking":"บริการธนาคาร", "Selected language and region: South Korea · KRW":"ภาษาและภูมิภาคที่เลือก: เกาหลีใต้ · KRW",
      "Selected language and region: Japan · JPY":"ภาษาและภูมิภาคที่เลือก: ญี่ปุ่น · JPY",
      "Selected language and region: Thailand · THB":"ภาษาและภูมิภาคที่เลือก: ประเทศไทย · THB",
      "Selected language and region: United States · USD":"ภาษาและภูมิภาคที่เลือก: สหรัฐอเมริกา · USD",
      "Selected language and region: European Union · EUR":"ภาษาและภูมิภาคที่เลือก: สหภาพยุโรป · EUR",
      "Selected language and region: Mexico · MXN":"ภาษาและภูมิภาคที่เลือก: เม็กซิโก · MXN",
      "Selected language and region: United Kingdom · GBP":"ภาษาและภูมิภาคที่เลือก: สหราชอาณาจักร · GBP",
      "Choose your language":"เลือกภาษาที่คุณต้องการใช้",
      "Select the language you want to use on this website.":"เลือกภาษาที่คุณต้องการใช้บนเว็บไซต์นี้",
      "Forgot password?":"ลืมรหัสผ่านของคุณหรือไม่?",
      "Sign out":"ออกจากระบบ","Copy":"คัดลอก","Copied":"คัดลอกแล้ว","Admin":"ผู้ดูแล","Hold for administrator access":"กดค้างเพื่อเข้าสู่ระบบผู้ดูแล","Administrator sign-in":"เข้าสู่ระบบผู้ดูแล","Language":"ภาษา","🌐 Language":"🌐 ภาษา","Choose language":"เลือกภาษา","BANK":"BANK","BANK":"BANK",
      "WELCOME TO BANK":"ยินดีต้อนรับสู่ BANK","Choose your language and region":"เลือกภาษาและภูมิภาค","Select your country first. The account screens will use its language and regional settings.":"โปรดเลือกประเทศก่อน หน้าบัญชีจะแสดงตามภาษาและการตั้งค่าของภูมิภาคที่เลือก",
      "United States":"สหรัฐอเมริกา","South Korea":"เกาหลีใต้","Japan":"ญี่ปุ่น","Thailand":"ประเทศไทย","European Union":"สหภาพยุโรป","Mexico":"เม็กซิโก","United Kingdom":"สหราชอาณาจักร",
      "WELCOME":"ยินดีต้อนรับ","Your BANK account portal":"พอร์ทัลบัญชี BANK","Choose your region, create an account, or sign in.":"เลือกภูมิภาค สร้างบัญชี หรือเข้าสู่ระบบ",
      "Sign in":"เข้าสู่ระบบ","Create account":"สร้างบัญชี","Email":"อีเมล","BANK password":"รหัสผ่าน BANK","Full name":"ชื่อ-นามสกุล","Phone":"โทรศัพท์","Date of birth":"วันเกิด","Home address":"ที่อยู่","Selected region:":"ภูมิภาคที่เลือก:","Selected region: Japan · JPY":"ภูมิภาคที่เลือก: ญี่ปุ่น · JPY","Selected region: Mexico · MXN":"ภูมิภาคที่เลือก: เม็กซิโก · MXN","Selected region: South Korea · KRW":"ภูมิภาคที่เลือก: เกาหลีใต้ · KRW","Selected region: Thailand · THB":"ภูมิภาคที่เลือก: ประเทศไทย · THB","Japan · JPY":"ญี่ปุ่น · JPY","Mexico · MXN":"เม็กซิโก · MXN","South Korea · KRW":"เกาหลีใต้ · KRW","Thailand · THB":"ประเทศไทย · THB","United States · USD":"สหรัฐอเมริกา · USD","European Union · EUR":"สหภาพยุโรป · EUR","United Kingdom · GBP":"สหราชอาณาจักร · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"รูปโปรไฟล์ (JPG, PNG หรือ WebP ไม่เกิน 5 MB)","Create your BANK password":"สร้างรหัสผ่าน BANK","Confirm your BANK password":"ยืนยันรหัสผ่าน BANK","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"นี่คือรหัสผ่านสำหรับเข้าสู่ระบบ BANK ไม่ใช่รหัสผ่านอีเมลหรือ Gmail ใช้อย่างน้อย 8 ตัวอักษรและเก็บเป็นความลับ",
      "Set your BANK password":"ตั้งรหัสผ่าน BANK","Choose the password you will use every time you sign in.":"เลือกรหัสผ่านที่คุณจะใช้ทุกครั้งที่เข้าสู่ระบบ","New BANK password":"รหัสผ่าน BANK ใหม่","Confirm BANK password":"ยืนยันรหัสผ่าน BANK","Save BANK password":"บันทึกรหัสผ่าน BANK",
      "CUSTOMER OVERVIEW":"ภาพรวมลูกค้า","Welcome":"ยินดีต้อนรับ","BANK account":"บัญชี BANK","Customer":"ลูกค้า","Change profile photo":"เปลี่ยนรูปโปรไฟล์","Available balance":"ยอดเงินคงเหลือ",
      "Account information":"ข้อมูลบัญชี","Account holder":"เจ้าของบัญชี","Account reference":"เลขอ้างอิงบัญชี","Registered email":"อีเมลที่ลงทะเบียน","Region":"ภูมิภาค","Account activity":"กิจกรรมบัญชี","No activity yet.":"ยังไม่มีกิจกรรม",
      "Deposit":"ฝากเงิน","Amount":"จำนวนเงิน","Deposit":"ฝากเงิน","Transfer":"โอนเงิน","Recipient email":"อีเมลผู้รับ","Transfer":"โอนเงิน",
      "Contact BANK administration":"ติดต่อผู้ดูแล BANK","Send a message to the administrator. Your name, account and message date will be attached automatically.":"ส่งข้อความถึงผู้ดูแล ระบบจะแนบชื่อ บัญชี และวันที่ส่งให้อัตโนมัติ",
      "Subject":"หัวข้อ","Message":"ข้อความ","Send message":"ส่งข้อความ","Announcements":"ประกาศ",
      "ADMINISTRATION":"การจัดการ","BANK administration":"การจัดการ BANK","Manage BANK accounts and customer communications.":"จัดการบัญชี BANK และการสื่อสารกับลูกค้า","Admin access":"สิทธิ์ผู้ดูแล",
      "Administrator balance":"ยอดคงเหลือของผู้ดูแล","Deposit amount":"จำนวนเงินฝาก","Add to my balance":"เพิ่มในยอดคงเหลือของฉัน","Customers":"ลูกค้า","Customer messages":"ข้อความจากลูกค้า","Messages are shown with the sender's registered name, email and date/time.":"ข้อความจะแสดงชื่อ อีเมล และวันเวลาที่ลงทะเบียนของผู้ส่ง",
      "Create a customer account":"สร้างบัญชีลูกค้า","BANK creates the customer account and emails a regional welcome message with a secure link to set a BANK password.":"BANK จะสร้างบัญชีลูกค้าและส่งอีเมลต้อนรับตามภูมิภาค พร้อมลิงก์ปลอดภัยสำหรับตั้งรหัสผ่าน BANK",
      "Customer full name":"ชื่อ-นามสกุลลูกค้า","Customer email":"อีเมลลูกค้า","Country / region":"ประเทศ / ภูมิภาค","Create account and send welcome email":"สร้างบัญชีและส่งอีเมลต้อนรับ",
      "Credit customer balance":"เพิ่มยอดคงเหลือให้ลูกค้า","Amount in customer's currency":"จำนวนเงินในสกุลเงินของลูกค้า","Reference (optional)":"เลขอ้างอิง (ไม่บังคับ)","Record credit":"บันทึกเครดิต","This records an account adjustment; it does not move money.":"นี่เป็นการบันทึกการปรับปรุงบัญชีเท่านั้น ไม่มีการเคลื่อนย้ายเงินจริง",
      "Send customer email":"ส่งอีเมลถึงลูกค้า","Publish announcement":"เผยแพร่ประกาศ","Title":"ชื่อเรื่อง","Announcement":"ประกาศ","Publish":"เผยแพร่",
      "Loading customers…":"กำลังโหลดข้อมูลลูกค้า…","Loading messages…":"กำลังโหลดข้อความ…","BANK":"BANK",
      "Message sent to BANK administration.":"ส่งข้อความถึงผู้ดูแล BANK แล้ว","Message marked as read.":"ทำเครื่องหมายว่าอ่านข้อความแล้ว","Seen by administration":"ผู้ดูแลอ่านแล้ว","Sent":"ส่งแล้ว","Mark as read":"ทำเครื่องหมายว่าอ่านแล้ว","No customer messages.":"ไม่มีข้อความจากลูกค้า","No customers yet.":"ยังไม่มีลูกค้า","No announcements.":"ไม่มีประกาศ","Transfer request ·":"คำขอโอน ·","Recipient bank:":"ธนาคารผู้รับ:","Account name:":"ชื่อบัญชี:","Account number:":"เลขที่บัญชี:","PENDING":"รอดำเนินการ","No transfer requests.":"ไม่มีคำขอโอน","Welcome,":"ยินดีต้อนรับ,"
    },
    es: {
      "Banking":"Servicios bancarios", "Selected language and region: South Korea · KRW":"Idioma y región seleccionados: Corea del Sur · KRW",
      "Selected language and region: Japan · JPY":"Idioma y región seleccionados: Japón · JPY",
      "Selected language and region: Thailand · THB":"Idioma y región seleccionados: Tailandia · THB",
      "Selected language and region: United States · USD":"Idioma y región seleccionados: Estados Unidos · USD",
      "Selected language and region: European Union · EUR":"Idioma y región seleccionados: Unión Europea · EUR",
      "Selected language and region: Mexico · MXN":"Idioma y región seleccionados: México · MXN",
      "Selected language and region: United Kingdom · GBP":"Idioma y región seleccionados: Reino Unido · GBP",
      "Choose your language":"Elige el idioma que deseas usar",
      "Select the language you want to use on this website.":"Selecciona el idioma que deseas usar en este sitio web.",
      "Forgot password?":"¿Olvidaste tu contraseña?",
      "Sign out":"Cerrar sesión","Copy":"Copiar","Copied":"Copiado","Admin":"Admin","Hold for administrator access":"Mantén pulsado para acceder como administrador","Administrator sign-in":"Inicio de sesión de administrador","Language":"Idioma","🌐 Language":"🌐 Idioma","Choose language":"Elegir idioma","BANK":"BANK","BANK":"BANK",
      "WELCOME TO BANK":"TE DAMOS LA BIENVENIDA A BANK","Choose your language and region":"Elige tu idioma y región","Select your country first. The account screens will use its language and regional settings.":"Selecciona primero tu país. Las pantallas de la cuenta usarán el idioma y la configuración regional elegidos.",
      "United States":"Estados Unidos","South Korea":"Corea del Sur","Japan":"Japón","Thailand":"Tailandia","European Union":"Unión Europea","Mexico":"México","United Kingdom":"Reino Unido",
      "WELCOME":"BIENVENIDO","Your BANK account portal":"Portal de cuenta BANK","Choose your region, create an account, or sign in.":"Elige tu región, crea una cuenta o inicia sesión.",
      "Sign in":"Iniciar sesión","Create account":"Crear cuenta","Email":"Correo electrónico","BANK password":"Contraseña de BANK","Full name":"Nombre completo","Phone":"Teléfono","Date of birth":"Fecha de nacimiento","Home address":"Dirección","Selected region:":"Región seleccionada:","Selected region: Japan · JPY":"Región seleccionada: Japón · JPY","Selected region: Mexico · MXN":"Región seleccionada: México · MXN","Selected region: South Korea · KRW":"Región seleccionada: Corea del Sur · KRW","Selected region: Thailand · THB":"Región seleccionada: Tailandia · THB","Japan · JPY":"Japón · JPY","Mexico · MXN":"México · MXN","South Korea · KRW":"Corea del Sur · KRW","Thailand · THB":"Tailandia · THB","United States · USD":"Estados Unidos · USD","European Union · EUR":"Unión Europea · EUR","United Kingdom · GBP":"Reino Unido · GBP",
      "Profile photo (JPG, PNG or WebP; up to 5 MB)":"Foto de perfil (JPG, PNG o WebP; hasta 5 MB)","Create your BANK password":"Crea tu contraseña de BANK","Confirm your BANK password":"Confirma tu contraseña de BANK","This is your personal BANK sign-in password. It is not your email or Gmail password. Use at least 8 characters and keep it private.":"Esta es tu contraseña personal para iniciar sesión en BANK. No es la contraseña de tu correo ni de Gmail. Usa al menos 8 caracteres y mantenla privada.",
      "Set your BANK password":"Configura tu contraseña de BANK","Choose the password you will use every time you sign in.":"Elige la contraseña que usarás cada vez que inicies sesión.","New BANK password":"Nueva contraseña de BANK","Confirm BANK password":"Confirmar contraseña de BANK","Save BANK password":"Guardar contraseña de BANK",
      "CUSTOMER OVERVIEW":"RESUMEN DEL CLIENTE","Welcome":"Bienvenido","BANK account":"Cuenta BANK","Customer":"Cliente","Change profile photo":"Cambiar foto de perfil","Available balance":"Saldo disponible",
      "Account information":"Información de la cuenta","Account holder":"Titular de la cuenta","Account reference":"Referencia de la cuenta","Registered email":"Correo registrado","Region":"Región","Account activity":"Actividad de la cuenta","No activity yet.":"Aún no hay actividad.",
      "Deposit":"Depósito","Amount":"Importe","Deposit":"Depósito","Transfer":"Transferencia","Recipient email":"Correo del destinatario","Transfer":"Transferencia",
      "Contact BANK administration":"Contactar con la administración de BANK","Send a message to the administrator. Your name, account and message date will be attached automatically.":"Envía un mensaje al administrador. Tu nombre, cuenta y fecha del mensaje se adjuntarán automáticamente.",
      "Subject":"Asunto","Message":"Mensaje","Send message":"Enviar mensaje","Announcements":"Avisos",
      "ADMINISTRATION":"ADMINISTRACIÓN","BANK administration":"Administración de BANK","Manage BANK accounts and customer communications.":"Gestiona cuentas BANK y comunicaciones con clientes.","Admin access":"Acceso de administrador",
      "Administrator balance":"Saldo del administrador","Deposit amount":"Importe del depósito","Add to my balance":"Añadir a mi saldo","Customers":"Clientes","Customer messages":"Mensajes de clientes","Messages are shown with the sender's registered name, email and date/time.":"Los mensajes muestran el nombre registrado, correo y fecha/hora del remitente.",
      "Create a customer account":"Crear una cuenta de cliente","BANK creates the customer account and emails a regional welcome message with a secure link to set a BANK password.":"BANK crea la cuenta del cliente y envía un mensaje regional de bienvenida con un enlace seguro para configurar una contraseña BANK.",
      "Customer full name":"Nombre completo del cliente","Customer email":"Correo del cliente","Country / region":"País / región","Create account and send welcome email":"Crear cuenta y enviar correo de bienvenida",
      "Credit customer balance":"Acreditar saldo del cliente","Amount in customer's currency":"Importe en la moneda del cliente","Reference (optional)":"Referencia (opcional)","Record credit":"Registrar crédito","This records an account adjustment; it does not move money.":"Esto registra un ajuste en la cuenta; no mueve dinero.",
      "Send customer email":"Enviar correo al cliente","Publish announcement":"Publicar aviso","Title":"Título","Announcement":"Aviso","Publish":"Publicar",
      "Loading customers…":"Cargando clientes…","Loading messages…":"Cargando mensajes…","BANK":"BANK",
      "Message sent to BANK administration.":"Mensaje enviado a la administración de BANK.","Message marked as read.":"Mensaje marcado como leído.","Seen by administration":"Visto por administración","Sent":"Enviado","Mark as read":"Marcar como leído","No customer messages.":"No hay mensajes de clientes.","No customers yet.":"Todavía no hay clientes.","No announcements.":"No hay avisos.","Transfer request ·":"Solicitud de transferencia ·","Recipient bank:":"Banco destinatario:","Account name:":"Nombre de la cuenta:","Account number:":"Número de cuenta:","PENDING":"Pendiente","No transfer requests.":"No hay solicitudes de transferencia.","Welcome,":"Bienvenido,"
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

  Object.assign(dictionaries.ko, {"ACCOUNT SERVICES":"계정 서비스","BANK account services":"BANK 계정 서비스","Manage account records and account operations.":"계정 기록 및 계정 작업 관리","Private access":"비공개 접근","Accounts":"계정","Select an account to view its details, currency, balance, credits, email and private notes.":"계정을 선택하여 세부 정보, 통화, 잔액, 크레딧, 이메일 및 비공개 메모를 확인하세요.","SELECTED ACCOUNT":"선택한 계정","Account details":"계정 세부정보","Adjust account record":"계정 기록 조정","account currency":"계정 통화","Send account email":"계정 이메일 보내기","Send email":"이메일 보내기","Publish a private account note":"비공개 계정 메모 게시","Only the selected account holder can see this note.":"선택한 계정 소유자만 이 메모를 볼 수 있습니다.","Transfer requests":"이체 요청","Select an account to view its transfer requests.":"계정을 선택하여 이체 요청을 확인하세요.","Publish note":"메모 게시","Loading accounts…":"계정을 불러오는 중…","No account notice is available yet":"아직 계정 안내가 없습니다"});
  Object.assign(dictionaries.ja, {"ACCOUNT SERVICES":"アカウントサービス","BANK account services":"BANKアカウントサービス","Manage account records and account operations.":"アカウント記録と各種操作を管理します。","Private access":"専用アクセス","Accounts":"アカウント","Select an account to view its details, currency, balance, credits, email and private notes.":"アカウントを選択して詳細、通貨、残高、入金記録、メール、非公開メモを確認します。","SELECTED ACCOUNT":"選択中のアカウント","Account details":"アカウント詳細","Adjust account record":"アカウント記録を調整","account currency":"アカウント通貨","Send account email":"アカウントメールを送信","Send email":"メールを送信","Publish a private account note":"非公開アカウントメモを公開","Only the selected account holder can see this note.":"選択したアカウント所有者のみこのメモを確認できます。","Transfer requests":"振込依頼","Select an account to view its transfer requests.":"アカウントを選択して振込依頼を確認します。","Publish note":"メモを公開","Loading accounts…":"アカウントを読み込み中…","No account notice is available yet":"アカウントのお知らせはまだありません"});
  Object.assign(dictionaries.th, {"ACCOUNT SERVICES":"บริการบัญชี","BANK account services":"บริการบัญชี BANK","Manage account records and account operations.":"จัดการบันทึกบัญชีและการดำเนินการต่าง ๆ","Private access":"การเข้าถึงส่วนตัว","Accounts":"บัญชี","Select an account to view its details, currency, balance, credits, email and private notes.":"เลือกบัญชีเพื่อดูรายละเอียด สกุลเงิน ยอดคงเหลือ รายการเครดิต อีเมล และบันทึกส่วนตัว","SELECTED ACCOUNT":"บัญชีที่เลือก","Account details":"รายละเอียดบัญชี","Adjust account record":"ปรับปรุงบันทึกบัญชี","account currency":"สกุลเงินของบัญชี","Send account email":"ส่งอีเมลเกี่ยวกับบัญชี","Send email":"ส่งอีเมล","Publish a private account note":"เผยแพร่บันทึกส่วนตัวของบัญชี","Only the selected account holder can see this note.":"เฉพาะเจ้าของบัญชีที่เลือกเท่านั้นที่เห็นบันทึกนี้ได้","Transfer requests":"คำขอโอน","Select an account to view its transfer requests.":"เลือกบัญชีเพื่อดูคำขอโอน","Publish note":"เผยแพร่บันทึก","Loading accounts…":"กำลังโหลดบัญชี…","No account notice is available yet":"ยังไม่มีประกาศเกี่ยวกับบัญชี"});
  Object.assign(dictionaries.es, {"ACCOUNT SERVICES":"SERVICIOS DE CUENTA","BANK account services":"Servicios de cuenta BANK","Manage account records and account operations.":"Gestiona los registros de cuenta y sus operaciones.","Private access":"Acceso privado","Accounts":"Cuentas","Select an account to view its details, currency, balance, credits, email and private notes.":"Selecciona una cuenta para ver sus datos, moneda, saldo, abonos, correo y notas privadas.","SELECTED ACCOUNT":"CUENTA SELECCIONADA","Account details":"Detalles de la cuenta","Adjust account record":"Ajustar registro de cuenta","account currency":"moneda de la cuenta","Send account email":"Enviar correo de la cuenta","Send email":"Enviar correo","Publish a private account note":"Publicar una nota privada de la cuenta","Only the selected account holder can see this note.":"Solo el titular de la cuenta seleccionada puede ver esta nota.","Transfer requests":"Solicitudes de transferencia","Select an account to view its transfer requests.":"Selecciona una cuenta para ver sus solicitudes de transferencia.","Publish note":"Publicar nota","Loading accounts…":"Cargando cuentas…","No account notice is available yet":"Aún no hay ningún aviso de cuenta"});


  const transferLabels = {
    ko: {
      "TRANSFER REQUEST":"이체 요청","International transfer request":"해외 송금 요청","International transfer":"해외 송금","Submit a transfer request with the recipient's bank details.":"받는 사람의 은행 정보를 입력하여 송금 요청을 제출하세요.",
      "Recipient bank name":"받는 은행 이름","Recipient account name":"받는 사람 계좌 이름","Recipient account number":"받는 사람 계좌 번호","Recipient email":"받는 사람 이메일","Recipient currency":"받는 통화","Amount":"금액","Submit transfer request":"송금 요청 제출",
      "Your transfer notice is loading.":"이체 안내를 불러오는 중입니다.","seconds remaining…":"초 남았습니다…","ACCOUNT NOTICE":"계정 안내","Account notice":"계정 안내","Network error":"네트워크 오류","Please try again. Tap OK to return to your dashboard.":"다시 시도해 주세요. 확인을 누르면 대시보드로 돌아갑니다.","OK":"확인",
      "RECENT ACTIVITY":"최근 활동","Account history":"계정 내역","International transfer request":"해외 송금 요청","PENDING":"대기 중","No activity yet.":"아직 활동 내역이 없습니다."
    },
    ja: {
      "TRANSFER REQUEST":"振込依頼","International transfer request":"海外送金依頼","International transfer":"海外送金","Submit a transfer request with the recipient's bank details.":"受取人の銀行情報を入力して送金を依頼してください。",
      "Recipient bank name":"受取銀行名","Recipient account name":"受取口座名義","Recipient account number":"受取口座番号","Recipient email":"受取人のメールアドレス","Recipient currency":"受取通貨","Amount":"金額","Submit transfer request":"送金を依頼",
      "Your transfer notice is loading.":"送金のお知らせを読み込んでいます。","seconds remaining…":"秒残っています…","ACCOUNT NOTICE":"アカウントのお知らせ","Account notice":"アカウントのお知らせ","Network error":"ネットワークエラー","Please try again. Tap OK to return to your dashboard.":"もう一度お試しください。OKを押すとダッシュボードに戻ります。","OK":"OK",
      "RECENT ACTIVITY":"最近のアクティビティ","Account history":"口座履歴","PENDING":"保留中","No activity yet.":"まだ履歴はありません。","transfer request":"振込依頼","admin credit":"口座へのクレジット","Pending international transfer request to":"保留中の海外送金依頼：","recipient currency":"受取通貨","BANK account-record credit":"BANK口座クレジット","No published notes.":"公開済みのメモはありません。","Delete note":"メモを削除"
    },
    th: {
      "TRANSFER REQUEST":"คำขอโอน","International transfer request":"คำขอโอนเงินระหว่างประเทศ","International transfer":"โอนเงินระหว่างประเทศ","Submit a transfer request with the recipient's bank details.":"กรอกรายละเอียดธนาคารของผู้รับเพื่อส่งคำขอโอน",
      "Recipient bank name":"ชื่อธนาคารผู้รับ","Recipient account name":"ชื่อบัญชีผู้รับ","Recipient account number":"เลขที่บัญชีผู้รับ","Recipient email":"อีเมลผู้รับ","Recipient currency":"สกุลเงินปลายทาง","Amount":"จำนวนเงิน","Submit transfer request":"ส่งคำขอโอน",
      "Your transfer notice is loading.":"กำลังโหลดประกาศการโอน","seconds remaining…":"วินาทีที่เหลือ…","ACCOUNT NOTICE":"ประกาศบัญชี","Account notice":"ประกาศบัญชี","Network error":"เครือข่ายขัดข้อง","Please try again. Tap OK to return to your dashboard.":"โปรดลองอีกครั้ง กดตกลงเพื่อกลับไปยังแดชบอร์ด","OK":"ตกลง",
      "RECENT ACTIVITY":"กิจกรรมล่าสุด","Account history":"ประวัติบัญชี","PENDING":"รอดำเนินการ","No activity yet.":"ยังไม่มีกิจกรรม","transfer request":"คำขอโอน","admin credit":"เครดิตบัญชี","Pending international transfer request to":"คำขอโอนระหว่างประเทศที่รอดำเนินการไปยัง","recipient currency":"สกุลเงินปลายทาง","BANK account-record credit":"เครดิตบัญชี BANK","No published notes.":"ยังไม่มีประกาศ","Delete note":"ลบประกาศ"
    },
    es: {
      "TRANSFER REQUEST":"SOLICITUD DE TRANSFERENCIA","International transfer request":"Solicitud de transferencia internacional","International transfer":"Transferencia internacional","Submit a transfer request with the recipient's bank details.":"Introduce los datos bancarios del destinatario para enviar una solicitud de transferencia.",
      "Recipient bank name":"Nombre del banco destinatario","Recipient account name":"Titular de la cuenta destinataria","Recipient account number":"Número de cuenta destinataria","Recipient email":"Correo del destinatario","Recipient currency":"Moneda del destinatario","Amount":"Importe","Submit transfer request":"Enviar solicitud de transferencia",
      "Your transfer notice is loading.":"Cargando el aviso de transferencia.","seconds remaining…":"segundos restantes…","ACCOUNT NOTICE":"AVISO DE CUENTA","Account notice":"Aviso de cuenta","Network error":"Error de red","Please try again. Tap OK to return to your dashboard.":"Inténtalo de nuevo. Pulsa Aceptar para volver al panel.","OK":"Aceptar",
      "RECENT ACTIVITY":"ACTIVIDAD RECIENTE","Account history":"Historial de cuenta","PENDING":"PENDIENTE","No activity yet.":"Todavía no hay actividad.","transfer request":"solicitud de transferencia","admin credit":"abono de cuenta","Pending international transfer request to":"Solicitud de transferencia internacional pendiente a","recipient currency":"moneda del destinatario","BANK account-record credit":"Abono de cuenta BANK","No published notes.":"No hay notas publicadas.","Delete note":"Eliminar nota"
    }
  };
  Object.assign(dictionaries.ko, {"TRUST transfer successful":"TRUST 송금 완료","TRUST transfer not completed":"TRUST 송금 미완료","TRUST transfer sent":"TRUST 송금 보냄","TRUST transfer received":"TRUST 송금 받음"});
  Object.assign(dictionaries.ja, {"TRUST transfer successful":"TRUST振込完了","TRUST transfer not completed":"TRUST振込未完了","TRUST transfer sent":"TRUST振込送信","TRUST transfer received":"TRUST振込受取"});
  Object.assign(dictionaries.th, {"TRUST transfer successful":"โอน TRUST สำเร็จ","TRUST transfer not completed":"โอน TRUST ไม่สำเร็จ","TRUST transfer sent":"ส่ง TRUST แล้ว","TRUST transfer received":"ได้รับ TRUST แล้ว"});
  Object.assign(dictionaries.es, {"TRUST transfer successful":"Transferencia TRUST completada","TRUST transfer not completed":"Transferencia TRUST no completada","TRUST transfer sent":"Transferencia TRUST enviada","TRUST transfer received":"Transferencia TRUST recibida"});
  Object.assign(dictionaries.ko, {"Processing TRUST transfer…":"TRUST 송금 처리 중…"});
  Object.assign(dictionaries.ja, {"Processing TRUST transfer…":"TRUST振込を処理中…"});
  Object.assign(dictionaries.th, {"Processing TRUST transfer…":"กำลังดำเนินการโอน TRUST…"});
  Object.assign(dictionaries.es, {"Processing TRUST transfer…":"Procesando transferencia TRUST…"});
  Object.entries(transferLabels).forEach(([language, labels]) => Object.assign(dictionaries[language], labels));

  Object.assign(dictionaries.ko, {
    "Available balance":"사용 가능 잔액","Account overview":"계정 개요","Account information":"계정 정보","Account holder":"계정 소유자","Account reference":"계정 번호","Registered email":"등록된 이메일","Region":"지역","Account history":"계정 이용 내역","RECENT ACTIVITY":"최근 이용 내역","International transfer request":"해외 송금 요청","International transfer":"해외 송금","Submit a transfer request with the recipient's bank details.":"받는 사람의 은행 정보를 입력해 송금을 요청하세요.","Recipient bank name":"받는 은행 이름","Recipient account name":"받는 사람 계좌 이름","Recipient account number":"받는 사람 계좌 번호","Recipient email":"받는 사람 이메일","Recipient currency":"받는 통화","Amount":"금액","Submit transfer request":"송금 요청","transfer request":"송금 요청","admin credit":"계정 잔액 조정","Account credit recorded":"계정 잔액 조정 기록","PENDING":"대기 중","Pending":"대기 중","No activity yet.":"아직 이용 내역이 없습니다.","Network error":"네트워크 오류","Please try again. Tap OK to return to your dashboard.":"다시 시도해 주세요. 확인을 누르면 계정 화면으로 돌아갑니다.","OK":"확인","Your transfer notice is loading.":"안내를 불러오는 중입니다.","seconds remaining…":"초 남았습니다…","Request saved.":"요청이 저장되었습니다.","Delete":"삭제","Delete history item":"내역 삭제","Delete this history item?":"이 내역을 삭제하시겠습니까?","History item deleted.":"내역을 삭제했습니다.","No transfer requests.":"송금 요청이 없습니다.","recipient currency":"받는 통화","Account details":"계정 정보","Settings":"설정","Transfer":"송금","Deposit":"입금","Sign out":"로그아웃","Log in":"로그인","Password":"비밀번호","Create new account":"새 계정 만들기","Forgot password?":"비밀번호를 잊으셨나요?","Back to login":"로그인으로 돌아가기","Email (needed once on this device)":"이 기기에서 처음 한 번 필요한 이메일"
  });
  Object.assign(dictionaries.ja, {
    "Available balance":"利用可能残高","Account overview":"口座概要","Account information":"口座情報","Account holder":"口座名義","Account reference":"口座番号","Registered email":"登録済みメールアドレス","Region":"地域","Account history":"口座利用履歴","RECENT ACTIVITY":"最近の利用履歴","International transfer request":"海外送金依頼","International transfer":"海外送金","Submit a transfer request with the recipient's bank details.":"受取人の銀行情報を入力して送金を依頼してください。","Recipient bank name":"受取銀行名","Recipient account name":"受取人名義","Recipient account number":"受取口座番号","Recipient email":"受取人のメールアドレス","Recipient currency":"受取通貨","Amount":"金額","Submit transfer request":"送金を依頼","transfer request":"送金依頼","admin credit":"口座残高の調整","Account credit recorded":"口座残高調整の記録","PENDING":"保留中","Pending":"保留中","No activity yet.":"利用履歴はありません。","Network error":"ネットワークエラー","Please try again. Tap OK to return to your dashboard.":"もう一度お試しください。OKを押すと口座画面に戻ります。","OK":"OK","Your transfer notice is loading.":"お知らせを読み込んでいます。","seconds remaining…":"秒残っています…","Request saved.":"依頼を保存しました。","Delete":"削除","Delete history item":"履歴を削除","Delete this history item?":"この履歴を削除しますか？","History item deleted.":"履歴を削除しました。","No transfer requests.":"送金依頼はありません。","recipient currency":"受取通貨","Account details":"口座情報","Settings":"設定","Transfer":"振込","Deposit":"入金","Sign out":"ログアウト","Log in":"ログイン","Password":"パスワード","Create new account":"新しいアカウントを作成","Forgot password?":"パスワードをお忘れですか？","Back to login":"ログインに戻る","Email (needed once on this device)":"この端末で最初に一度だけ必要なメールアドレス"
  });

  Object.assign(dictionaries.ko, {
    "ACCOUNT OVERVIEW":"계정 개요","LIVE SALES":"실시간 계정 안내","Latest account update":"최신 계정 안내","Loading latest update…":"최신 안내를 불러오는 중…","No account update is available at this time.":"현재 표시할 계정 안내가 없습니다.",
    "Account number":"계좌 번호","Settings":"설정","Account information":"계정 정보","Account holder":"계정 소유자","Registered email":"등록된 이메일","Region":"지역",
    "Enter the recipient’s account number, registered name and email.":"받는 사람의 계좌 번호, 등록된 이름 및 이메일을 입력하세요.","Recipient account name":"받는 사람 계좌 이름","Recipient account number":"받는 사람 계좌 번호","Recipient email":"받는 사람 이메일","Recipient currency":"받는 통화","Amount":"금액",
    "HEAD ADMINISTRATOR":"최고 관리자","Administrator access control":"관리자 액세스 관리","View administrator accounts and control their access.":"관리자 계정을 확인하고 액세스를 관리합니다.","ADMINISTRATION CENTER":"관리 센터","Administrator workspace":"관리자 작업 공간","Your customer security code":"고객 보안 코드","Create new code":"새 코드 만들기","Delete customer":"고객 삭제","Adjust balance":"잔액 조정","Post credit":"크레딧 반영","Send account email":"계정 이메일 보내기"
  });
  Object.assign(dictionaries.ja, {
    "ACCOUNT OVERVIEW":"口座概要","LIVE SALES":"最新の口座通知","Latest account update":"最新の口座通知","Loading latest update…":"最新の通知を読み込んでいます…","No account update is available at this time.":"現在、新しい口座通知はありません。",
    "Account number":"口座番号","Settings":"設定","Account information":"口座情報","Account holder":"口座名義","Registered email":"登録済みメールアドレス","Region":"地域",
    "Enter the recipient’s account number, registered name and email.":"受取人の口座番号、登録名、メールアドレスを入力してください。","Recipient account name":"受取人名義","Recipient account number":"受取口座番号","Recipient email":"受取人のメールアドレス","Recipient currency":"受取通貨","Amount":"金額",
    "HEAD ADMINISTRATOR":"ヘッド管理者","Administrator access control":"管理者アクセス管理","View administrator accounts and control their access.":"管理者アカウントを確認し、アクセスを管理します。","ADMINISTRATION CENTER":"管理センター","Administrator workspace":"管理者ワークスペース","Your customer security code":"顧客セキュリティコード","Create new code":"新しいコードを作成","Delete customer":"顧客を削除","Adjust balance":"残高を調整","Post credit":"クレジットを反映","Send account email":"口座メールを送信"
  });
  Object.assign(dictionaries.th, {
    "ACCOUNT OVERVIEW":"ภาพรวมบัญชี","LIVE SALES":"ประกาศบัญชีล่าสุด","Latest account update":"ประกาศบัญชีล่าสุด","Loading latest update…":"กำลังโหลดประกาศล่าสุด…","No account update is available at this time.":"ขณะนี้ไม่มีประกาศบัญชี",
    "Account number":"เลขที่บัญชี","Settings":"การตั้งค่า","Account information":"ข้อมูลบัญชี","Account holder":"เจ้าของบัญชี","Registered email":"อีเมลที่ลงทะเบียน","Region":"ภูมิภาค",
    "Enter the recipient’s account number, registered name and email.":"กรอกเลขที่บัญชี ชื่อที่ลงทะเบียน และอีเมลของผู้รับ","Recipient account name":"ชื่อบัญชีผู้รับ","Recipient account number":"เลขที่บัญชีผู้รับ","Recipient email":"อีเมลผู้รับ","Recipient currency":"สกุลเงินผู้รับ","Amount":"จำนวนเงิน",
    "HEAD ADMINISTRATOR":"ผู้ดูแลหลัก","Administrator access control":"ควบคุมสิทธิ์ผู้ดูแล","View administrator accounts and control their access.":"ดูบัญชีผู้ดูแลและจัดการสิทธิ์การเข้าถึง","ADMINISTRATION CENTER":"ศูนย์ผู้ดูแล","Administrator workspace":"พื้นที่ทำงานผู้ดูแล","Your customer security code":"รหัสความปลอดภัยลูกค้า","Create new code":"สร้างรหัสใหม่","Delete customer":"ลบลูกค้า","Adjust balance":"ปรับยอดคงเหลือ","Post credit":"บันทึกเครดิต","Send account email":"ส่งอีเมลบัญชี"
  });
  Object.assign(dictionaries.es, {
    "ACCOUNT OVERVIEW":"RESUMEN DE CUENTA","LIVE SALES":"ACTUALIZACIONES DE CUENTA","Latest account update":"Última actualización de la cuenta","Loading latest update…":"Cargando la última actualización…","No account update is available at this time.":"No hay actualizaciones de cuenta disponibles en este momento.",
    "Account number":"Número de cuenta","Settings":"Configuración","Account information":"Información de la cuenta","Account holder":"Titular de la cuenta","Registered email":"Correo registrado","Region":"Región",
    "Enter the recipient’s account number, registered name and email.":"Introduce el número de cuenta, el nombre registrado y el correo del destinatario.","Recipient account name":"Titular de la cuenta destinataria","Recipient account number":"Número de cuenta destinataria","Recipient email":"Correo del destinatario","Recipient currency":"Moneda del destinatario","Amount":"Importe",
    "HEAD ADMINISTRATOR":"ADMINISTRADOR PRINCIPAL","Administrator access control":"Control de acceso de administradores","View administrator accounts and control their access.":"Consulta las cuentas de administrador y gestiona sus accesos.","ADMINISTRATION CENTER":"CENTRO DE ADMINISTRACIÓN","Administrator workspace":"Espacio de administración","Your customer security code":"Código de seguridad de clientes","Create new code":"Crear código nuevo","Delete customer":"Eliminar cliente","Adjust balance":"Ajustar saldo","Post credit":"Registrar abono","Send account email":"Enviar correo de cuenta"
  });

  const authTranslations = {
    ko: {
      "If this email belongs to a BANK customer account, a one-time sign-in link has been sent. Open it on this device.":"이 이메일이 BANK 고객 계정에 등록되어 있다면 일회용 로그인 링크가 전송됩니다. 이 기기에서 링크를 여세요.",
      "The secure link could not be sent. Check the registered email and try again later.":"보안 링크를 보낼 수 없습니다. 등록된 이메일을 확인하고 나중에 다시 시도하세요.",
      "Enter your registered email first.":"먼저 등록된 이메일을 입력하세요.", "Sending a secure sign-in link…":"보안 로그인 링크를 보내는 중…",
      "Sending a password reset link…":"비밀번호 재설정 링크를 보내는 중…",
      "If this email belongs to a BANK account, a password reset link has been sent.":"이 이메일이 BANK 계정에 등록되어 있다면 비밀번호 재설정 링크가 전송됩니다.",
      "Link this device securely":"이 기기를 안전하게 연결", "Secure account access":"안전한 계정 액세스",
      "On a new device, enter your registered email once to receive a secure sign-in link. After linking, normal sign-in on this device uses only your BANK password.":"새 기기에서는 등록된 이메일을 한 번 입력해 안전한 로그인 링크를 받으세요. 기기를 연결한 후에는 BANK 비밀번호만으로 로그인할 수 있습니다.",
      "Registered email":"등록된 이메일", "Send secure sign-in link":"안전한 로그인 링크 보내기", "I forgot my BANK password":"BANK 비밀번호를 잊었습니다", "Back to login":"로그인으로 돌아가기",
      "CUSTOMER ACCESS":"고객 로그인", "Customer sign in":"고객 로그인",
      "Sign in to your customer account, or create a new customer account here.":"고객 계정에 로그인하거나 여기에서 새 고객 계정을 만드세요.",
      "Create New Account":"새 고객 계정 만들기", "Customer login":"고객 로그인",
      "Administrator sign in":"관리자 로그인", "ADMINISTRATOR ACCESS":"관리자 액세스",
      "This is the separate administrator area. Customers should use the customer login screen.":"이곳은 별도의 관리자 영역입니다. 고객은 고객 로그인 화면을 이용하세요.",
      "Create administrator account":"관리자 계정 만들기", "Back to sign in":"로그인으로 돌아가기",
      "Your customers and invitation code will be private to your workspace.":"고객과 초대 코드는 작업 공간에서 비공개로 유지됩니다.",
      "Six-digit invitation code":"6자리 초대 코드", "Account invitation code":"계정 초대 코드", "Enter the six-digit invitation code you received.":"받으신 6자리 초대 코드를 입력하세요.",
      "Choose photo":"사진 선택", "Use at least 8 characters.":"8자 이상 입력하세요.",
      "Your BANK password":"BANK 비밀번호", "Confirm your BANK password":"BANK 비밀번호 확인", "Create administrator workspace":"관리자 작업 공간 만들기", "Create password":"비밀번호 만들기", "Confirm password":"비밀번호 확인", "Administrator sign-in. Use your administrator email and password.":"관리자 로그인입니다. 관리자 이메일과 비밀번호를 사용하세요.", "Administrator passwords do not match.":"관리자 비밀번호가 일치하지 않습니다.", "Creating administrator workspace…":"관리자 작업 공간을 만드는 중…"
    },
    ja: {
      "If this email belongs to a BANK customer account, a one-time sign-in link has been sent. Open it on this device.":"このメールアドレスがBANKのお客様アカウントに登録されている場合、ワンタイムサインインリンクが送信されます。この端末でリンクを開いてください。",
      "The secure link could not be sent. Check the registered email and try again later.":"安全なリンクを送信できませんでした。登録済みメールアドレスを確認して、後でもう一度お試しください。",
      "Enter your registered email first.":"先に登録済みメールアドレスを入力してください。", "Sending a secure sign-in link…":"安全なサインインリンクを送信中…",
      "Sending a password reset link…":"パスワードリセットリンクを送信中…",
      "If this email belongs to a BANK account, a password reset link has been sent.":"このメールアドレスがBANKアカウントに登録されている場合、パスワードリセットリンクが送信されます。",
      "Link this device securely":"この端末を安全に連携", "Secure account access":"安全なアカウントアクセス",
      "On a new device, enter your registered email once to receive a secure sign-in link. After linking, normal sign-in on this device uses only your BANK password.":"新しい端末では、登録済みメールアドレスを一度入力して安全なサインインリンクを受け取ってください。連携後、この端末ではBANKパスワードだけでサインインできます。",
      "Registered email":"登録済みメールアドレス", "Send secure sign-in link":"安全なサインインリンクを送信", "I forgot my BANK password":"BANKパスワードを忘れた場合", "Back to login":"ログインに戻る",
      "Choose your customer ID":"お客様IDを選択", "Tap your customer ID to select it, then continue to your account.":"お客様IDをタップして選択し、「続行」を押してアカウントに進んでください。", "Customer ID":"お客様ID", "Continue":"続行",
      "CUSTOMER ACCESS":"お客様ログイン", "Customer sign in":"お客様ログイン",
      "Sign in to your customer account, or create a new customer account here.":"お客様アカウントにサインインするか、ここで新しいお客様アカウントを作成してください。",
      "Create New Account":"新しいお客様アカウントを作成", "Customer login":"お客様ログイン",
      "Administrator sign in":"管理者サインイン", "ADMINISTRATOR ACCESS":"管理者アクセス",
      "This is the separate administrator area. Customers should use the customer login screen.":"ここは管理者専用エリアです。お客様はお客様ログイン画面をご利用ください。",
      "Create administrator account":"管理者アカウントを作成", "Back to sign in":"サインインに戻る",
      "Your customers and invitation code will be private to your workspace.":"お客様と招待コードはこのワークスペース内で非公開になります。",
      "Six-digit invitation code":"6桁の招待コード", "Account invitation code":"アカウント招待コード", "Enter the six-digit invitation code you received.":"受け取った6桁の招待コードを入力してください。",
      "Choose photo":"写真を選択", "Use at least 8 characters.":"8文字以上で入力してください。", "Create administrator workspace":"管理者ワークスペースを作成", "Create password":"パスワードを作成", "Confirm password":"パスワードを確認", "Administrator sign-in. Use your administrator email and password.":"管理者サインインです。管理者用メールアドレスとパスワードを使用してください。", "Administrator passwords do not match.":"管理者パスワードが一致しません。", "Creating administrator workspace…":"管理者ワークスペースを作成しています…"
    },
    th: {
      "If this email belongs to a BANK customer account, a one-time sign-in link has been sent. Open it on this device.":"หากอีเมลนี้ลงทะเบียนกับบัญชีลูกค้า BANK ระบบจะส่งลิงก์เข้าสู่ระบบแบบใช้ครั้งเดียว โปรดเปิดลิงก์บนอุปกรณ์นี้",
      "The secure link could not be sent. Check the registered email and try again later.":"ไม่สามารถส่งลิงก์ที่ปลอดภัยได้ โปรดตรวจสอบอีเมลที่ลงทะเบียนแล้วลองอีกครั้งภายหลัง",
      "Enter your registered email first.":"กรอกอีเมลที่ลงทะเบียนก่อน", "Sending a secure sign-in link…":"กำลังส่งลิงก์เข้าสู่ระบบที่ปลอดภัย…",
      "Sending a password reset link…":"กำลังส่งลิงก์รีเซ็ตรหัสผ่าน…",
      "If this email belongs to a BANK account, a password reset link has been sent.":"หากอีเมลนี้ลงทะเบียนกับบัญชี BANK ระบบจะส่งลิงก์รีเซ็ตรหัสผ่าน",
      "Link this device securely":"เชื่อมโยงอุปกรณ์นี้อย่างปลอดภัย", "Secure account access":"การเข้าถึงบัญชีอย่างปลอดภัย",
      "On a new device, enter your registered email once to receive a secure sign-in link. After linking, normal sign-in on this device uses only your BANK password.":"บนอุปกรณ์ใหม่ ให้กรอกอีเมลที่ลงทะเบียนไว้หนึ่งครั้งเพื่อรับลิงก์เข้าสู่ระบบที่ปลอดภัย หลังจากเชื่อมโยงแล้ว คุณจะเข้าสู่ระบบบนอุปกรณ์นี้ด้วยรหัสผ่าน BANK เท่านั้น",
      "Registered email":"อีเมลที่ลงทะเบียน", "Send secure sign-in link":"ส่งลิงก์เข้าสู่ระบบที่ปลอดภัย", "I forgot my BANK password":"ฉันลืมรหัสผ่าน BANK", "Back to login":"กลับไปเข้าสู่ระบบ",
      "Choose your customer ID":"เลือก ID ลูกค้าของคุณ", "Tap your customer ID to select it, then continue to your account.":"แตะ ID ลูกค้าของคุณเพื่อเลือก จากนั้นกดดำเนินการต่อเพื่อเข้าสู่บัญชี", "Customer ID":"ID ลูกค้า", "Continue":"ดำเนินการต่อ",
      "CUSTOMER ACCESS":"เข้าสู่ระบบลูกค้า", "Customer sign in":"เข้าสู่ระบบลูกค้า",
      "Sign in to your customer account, or create a new customer account here.":"เข้าสู่ระบบบัญชีลูกค้าของคุณ หรือสร้างบัญชีลูกค้าใหม่ที่นี่",
      "Create New Account":"สร้างบัญชีลูกค้าใหม่", "Customer login":"เข้าสู่ระบบลูกค้า",
      "Administrator sign in":"เข้าสู่ระบบผู้ดูแล", "ADMINISTRATOR ACCESS":"สิทธิ์ผู้ดูแล",
      "This is the separate administrator area. Customers should use the customer login screen.":"นี่คือพื้นที่สำหรับผู้ดูแลโดยเฉพาะ ลูกค้าควรใช้หน้าล็อกอินลูกค้า",
      "Create administrator account":"สร้างบัญชีผู้ดูแล", "Back to sign in":"กลับไปเข้าสู่ระบบ",
      "Your customers and invitation code will be private to your workspace.":"ลูกค้าและรหัสเชิญของคุณจะเป็นข้อมูลส่วนตัวในพื้นที่ทำงานนี้",
      "Six-digit invitation code":"รหัสเชิญ 6 หลัก", "Account invitation code":"รหัสเชิญบัญชี", "Enter the six-digit invitation code you received.":"กรอกรหัสเชิญ 6 หลักที่คุณได้รับ",
      "Choose photo":"เลือกรูปภาพ", "Use at least 8 characters.":"กรุณาใช้รหัสผ่านอย่างน้อย 8 ตัวอักษร", "Create administrator workspace":"สร้างพื้นที่ทำงานผู้ดูแล", "Create password":"สร้างรหัสผ่าน", "Confirm password":"ยืนยันรหัสผ่าน", "Administrator sign-in. Use your administrator email and password.":"เข้าสู่ระบบผู้ดูแล โปรดใช้อีเมลและรหัสผ่านผู้ดูแล", "Administrator passwords do not match.":"รหัสผ่านผู้ดูแลไม่ตรงกัน", "Creating administrator workspace…":"กำลังสร้างพื้นที่ทำงานผู้ดูแล…"
    },
    es: {
      "If this email belongs to a BANK customer account, a one-time sign-in link has been sent. Open it on this device.":"Si este correo pertenece a una cuenta de cliente BANK, se enviará un enlace de acceso de un solo uso. Ábrelo en este dispositivo.",
      "The secure link could not be sent. Check the registered email and try again later.":"No se pudo enviar el enlace seguro. Comprueba el correo registrado e inténtalo más tarde.",
      "Enter your registered email first.":"Primero introduce tu correo registrado.", "Sending a secure sign-in link…":"Enviando un enlace seguro de acceso…",
      "Sending a password reset link…":"Enviando un enlace para restablecer la contraseña…",
      "If this email belongs to a BANK account, a password reset link has been sent.":"Si este correo pertenece a una cuenta BANK, se ha enviado un enlace para restablecer la contraseña.",
      "Link this device securely":"Vincular este dispositivo de forma segura", "Secure account access":"Acceso seguro a la cuenta",
      "On a new device, enter your registered email once to receive a secure sign-in link. After linking, normal sign-in on this device uses only your BANK password.":"En un dispositivo nuevo, introduce una vez tu correo registrado para recibir un enlace seguro. Después de vincularlo, iniciarás sesión en este dispositivo solo con tu contraseña BANK.",
      "Registered email":"Correo registrado", "Send secure sign-in link":"Enviar enlace seguro de acceso", "I forgot my BANK password":"Olvidé mi contraseña BANK", "Back to login":"Volver al inicio de sesión",
      "Choose your customer ID":"Elige tu ID de cliente", "Tap your customer ID to select it, then continue to your account.":"Toca tu ID de cliente para seleccionarlo y luego continúa a tu cuenta.", "Customer ID":"ID de cliente", "Continue":"Continuar",
      "CUSTOMER ACCESS":"ACCESO DE CLIENTES", "Customer sign in":"Inicio de sesión de clientes",
      "Sign in to your customer account, or create a new customer account here.":"Inicia sesión en tu cuenta de cliente o crea aquí una nueva cuenta de cliente.",
      "Create New Account":"Crear nueva cuenta de cliente", "Customer login":"Acceso de clientes",
      "Administrator sign in":"Inicio de sesión del administrador", "ADMINISTRATOR ACCESS":"ACCESO DE ADMINISTRADOR",
      "This is the separate administrator area. Customers should use the customer login screen.":"Esta es el área exclusiva para administradores. Los clientes deben usar la pantalla de acceso de clientes.",
      "Create administrator account":"Crear cuenta de administrador", "Back to sign in":"Volver al inicio de sesión",
      "Your customers and invitation code will be private to your workspace.":"Tus clientes y tu código de invitación serán privados en tu espacio de trabajo.",
      "Six-digit invitation code":"Código de invitación de seis dígitos", "Account invitation code":"Código de invitación de cuenta", "Enter the six-digit invitation code you received.":"Introduce el código de invitación de seis dígitos que recibiste.",
      "Choose photo":"Elegir foto", "Use at least 8 characters.":"Usa al menos 8 caracteres.", "Create administrator workspace":"Crear espacio de administración", "Create password":"Crear contraseña", "Confirm password":"Confirmar contraseña", "Administrator sign-in. Use your administrator email and password.":"Inicio de sesión de administrador. Usa tu correo y contraseña de administrador.", "Administrator passwords do not match.":"Las contraseñas de administrador no coinciden.", "Creating administrator workspace…":"Creando el espacio de administración…"
    }
  };
  Object.entries(authTranslations).forEach(([language, entries]) => Object.assign(dictionaries[language], entries));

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
    // The administration workspace is always English, regardless of customer region.
    active = document.body?.classList.contains("admin-mode") ? "en" : (dictionaries[language] ? language : "en");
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