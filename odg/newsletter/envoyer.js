// Envoie une campagne déjà relue. usage : node envoyer.js <id campagne> [--test adresse]
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const [id,flag,adr]=process.argv.slice(2);const ETAT=path.join(__dirname,'envois.json');const etat=JSON.parse(fs.readFileSync(ETAT));
const c=etat.campagnes.find(x=>String(x.id)===String(id));if(!c){console.error('campagne inconnue');process.exit(1);}
const call=(p,b)=>execFileSync('curl',['-s','-w','%{http_code}','-X','POST','https://api.brevo.com/v3/emailCampaigns/'+id+p,'-H','Content-Type: application/json','-d',JSON.stringify(b||{})]).toString();
if(flag==='--test'){console.log('test :',call('/sendTest',{emailTo:[adr]}));process.exit(0);}
const r=call('/sendNow');console.log('envoi :',r);
if(r.endsWith('204')){c.envoye=new Date().toISOString();etat.envoyes=[...new Set([...etat.envoyes,...c.episodes])];fs.writeFileSync(ETAT,JSON.stringify(etat,null,1)+'\n');}
