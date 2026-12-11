import {getAuthenticatedUser} from './lib/auth.mjs';
import {sendBankEmail} from './lib/email-brand.mjs';

const messages={
  US:{subject:'BANK transfer request received',heading:'Your BANK transfer request was received',lines:(name,amount,currency,bank,last4,ref)=>['Hello '+name+',','Your transfer request has been saved in your BANK account history.','Amount: '+amount+' '+currency,'Recipient bank: '+bank,'Recipient account ending: '+last4,'Reference: '+ref,'Status: PENDING. This is an account-record request only. No real funds were sent.']},
  EU:{subject:'BANK transfer request received',heading:'Your BANK transfer request was received',lines:(name,amount,currency,bank,last4,ref)=>['Hello '+name+',','Your transfer request has been saved in your BANK account history.','Amount: '+amount+' '+currency,'Recipient bank: '+bank,'Recipient account ending: '+last4,'Reference: '+ref,'Status: PENDING. This is an account-record request only. No real funds were sent.']},
  GB:{subject:'BANK transfer request received',heading:'Your BANK transfer request was received',lines:(name,amount,currency,bank,last4,ref)=>['Hello '+name+',','Your transfer request has been saved in your BANK account history.','Amount: '+amount+' '+currency,'Recipient bank: '+bank,'Recipient account ending: '+last4,'Reference: '+ref,'Status: PENDING. This is an account-record request only. No real funds were sent.']},
  KR:{subject:'BANK 이체 요청 접수',heading:'BANK 이체 요청이 접수되었습니다',lines:(name,amount,currency,bank,last4,ref)=>[name+'님, 안녕하세요.','이체 요청이 BANK 계정 기록에 저장되었습니다.','금액: '+amount+' '+currency,'받는 은행: '+bank,'받는 계좌 끝자리: '+last4,'참조 번호: '+ref,'상태: 대기 중. 계정 기록 요청일 뿐이며 실제 자금은 이체되지 않았습니다.']},
  JP:{subject:'BANK振込依頼を受け付けました',heading:'BANK振込依頼を受け付けました',lines:(name,amount,currency,bank,last4,ref)=>[name+'様','振込依頼はBANKアカウント記録に保存されました。','金額：'+amount+' '+currency,'受取銀行：'+bank,'受取口座末尾：'+last4,'照会番号：'+ref,'状態：保留中。これは口座記録上の依頼であり、実際の資金は送金されていません。']},
  TH:{subject:'ได้รับคำขอโอน BANK แล้ว',heading:'ได้รับคำขอโอน BANK ของคุณแล้ว',lines:(name,amount,currency,bank,last4,ref)=>['สวัสดีคุณ'+name,'บันทึกคำขอโอนของคุณไว้ในประวัติบัญชี BANK แล้ว','จำนวนเงิน: '+amount+' '+currency,'ธนาคารผู้รับ: '+bank,'เลขท้ายบัญชีผู้รับ: '+last4,'เลขอ้างอิง: '+ref,'สถานะ: รอดำเนินการ นี่เป็นเพียงคำขอในบันทึกบัญชี ไม่มีการโอนเงินจริง']},
  MX:{subject:'Solicitud de transferencia BANK recibida',heading:'Recibimos tu solicitud de transferencia BANK',lines:(name,amount,currency,bank,last4,ref)=>['Hola '+name+',','Tu solicitud de transferencia se guardó en el historial de tu cuenta BANK.','Importe: '+amount+' '+currency,'Banco destinatario: '+bank,'Cuenta destinataria terminada en: '+last4,'Referencia: '+ref,'Estado: PENDIENTE. Es una solicitud de registro de cuenta. No se enviaron fondos reales.']}
};

export default async request=>{
  if(request.method!=='POST') return Response.json({error:'Method not allowed.'},{status:405});
  try{
    const {client,user}=await getAuthenticatedUser(request,process.env);
    const body=await request.json();
    const requestId=String(body.request_id||'');
    if(!/^[0-9a-f-]{36}$/i.test(requestId)) throw new Error('Transfer request reference is invalid.');
    const {data:transfer,error}=await client.from('bank_transfer_requests').select('id,sender_user_id,recipient_bank_name,recipient_account_number,amount,currency,status').eq('id',requestId).eq('sender_user_id',user.id).maybeSingle();
    if(error||!transfer) throw new Error('Your transfer request could not be found.');
    const {data:profile,error:profileError}=await client.from('bank_profiles').select('full_name,country').eq('id',user.id).maybeSingle();
    if(profileError) throw profileError;
    const country=String(profile?.country||'US').toUpperCase();
    const locale=({KR:'ko-KR',JP:'ja-JP',TH:'th-TH',MX:'es-MX',GB:'en-GB',EU:'en-IE'})[country]||'en-US';
    const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(Number(transfer.amount));
    const ref='TR-'+requestId.replaceAll('-','').slice(0,12).toUpperCase();
    const last4=String(transfer.recipient_account_number||'').slice(-4).padStart(4,'•');
    const template=messages[country]||messages.US;
    await sendBankEmail(process.env,{to:user.email,subject:template.subject,heading:template.heading,paragraphs:template.lines(profile?.full_name||'Customer',fmt,transfer.currency,transfer.recipient_bank_name,last4,ref),region:country});
    return Response.json({message:'Transfer request confirmation email sent.',reference:ref});
  }catch(error){
    return Response.json({error:error.message||'Transfer request email could not be sent.'},{status:400});
  }
};
