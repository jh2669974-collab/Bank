import {getAuthenticatedUser} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

const messages = {
  US:{subject:'Welcome to BANK',heading:'Welcome to BANK',body:'Your BANK account has been created. You can now sign in using the BANK password you chose.'},
  KR:{subject:'BANK에 오신 것을 환영합니다',heading:'BANK에 오신 것을 환영합니다',body:'BANK 계정이 생성되었습니다. 설정한 BANK 비밀번호로 로그인할 수 있습니다.'},
  JP:{subject:'BANKへようこそ',heading:'BANKへようこそ',body:'BANKアカウントが作成されました。設定したBANKパスワードでサインインできます。'},
  TH:{subject:'ยินดีต้อนรับสู่ BANK',heading:'ยินดีต้อนรับสู่ BANK',body:'สร้างบัญชี BANK ของคุณแล้ว คุณสามารถเข้าสู่ระบบด้วยรหัสผ่าน BANK ที่ตั้งไว้'},
  MX:{subject:'Te damos la bienvenida a BANK',heading:'Te damos la bienvenida a BANK',body:'Tu cuenta BANK ha sido creada. Ya puedes iniciar sesión con la contraseña BANK que elegiste.'},
  EU:{subject:'Welcome to BANK',heading:'Welcome to BANK',body:'Your BANK account has been created. You can now sign in using the BANK password you chose.'},
  GB:{subject:'Welcome to BANK',heading:'Welcome to BANK',body:'Your BANK account has been created. You can now sign in using the BANK password you chose.'}
};

export default async request => {
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try {
    const env=process.env;
    const {user,client}=await getAuthenticatedUser(request,env);
    const {data:profile,error}=await client.from('bank_profiles').select('country,full_name').eq('id',user.id).maybeSingle();
    if(error) throw error;
    const msg=messages[profile?.country]||messages.US;
    await sendBankEmail(env,{to:user.email,subject:msg.subject,heading:msg.heading,paragraphs:[(profile?.full_name?profile.full_name+', ':'')+msg.body],region:profile?.country||'US'});
    return Response.json({message:'Welcome email sent.'});
  } catch(error) {
    return Response.json({error:error.message||'Welcome email could not be sent.'},{status:400});
  }
};
