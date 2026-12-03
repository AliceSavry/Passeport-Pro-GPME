const {app,BrowserWindow,dialog,ipcMain,Menu}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {randomUUID}=require('node:crypto');
let win;
const folders=new Map();
const page=pathToFileURL(path.join(__dirname,'index.html')).href;
const allowed=new Set(['passeport.json','passeport.precedent.json']);
const settings=()=>path.join(app.getPath('userData'),'dossier.json');
function trusted(event){if(event.sender!==win.webContents||event.senderFrame.url!==page)throw Error('Fenêtre non autorisée.');}
function directory(folder){
 const id=randomUUID();
 folders.set(id,folder);
 return {id,name:path.basename(folder)};
}
async function restore(){
 try{
  const {path: saved}=JSON.parse(await fs.readFile(settings(),'utf8'));
  if(typeof saved==='string'&&(await fs.stat(saved)).isDirectory())return directory(await fs.realpath(saved));
 }catch{}
 return null;
}
async function file(id,name){
 const folder=folders.get(id);
 if(!folder||!allowed.has(name))throw Error('Dossier ou fichier non autorisé.');
 const p=path.join(folder,name);
 try{if((await fs.lstat(p)).isSymbolicLink())throw Error('Les liens symboliques ne sont pas pris en charge.');}
 catch(e){if(e.code!=='ENOENT')throw e;}
 return p;
}
function handlers(){
 ipcMain.handle('folder:choose',async e=>{
  trusted(e);
  const r=await dialog.showOpenDialog(win,{title:'Choisir le dossier de votre passeport',properties:['openDirectory','createDirectory']});
  return r.canceled?null:directory(await fs.realpath(r.filePaths[0]));
 });
 ipcMain.handle('folder:resume',async e=>{trusted(e);return restore();});
 ipcMain.handle('folder:remember',async(e,id)=>{
  trusted(e);
  if(!folders.has(id))throw Error('Dossier non autorisé.');
  await fs.writeFile(settings(),JSON.stringify({path:folders.get(id)}));
 });
 ipcMain.handle('folder:read',async(e,id,name)=>{
  trusted(e);
  const p=await file(id,name);
  try{
   const st=await fs.stat(p);
   if(st.size>20000000)throw Error('Fichier trop volumineux.');
   return {text:await fs.readFile(p,'utf8'),lastModified:st.mtimeMs,size:st.size};
  }catch(err){if(err.code==='ENOENT')return null;throw err;}
 });
 ipcMain.handle('folder:write',async(e,id,name,text)=>{
  trusted(e);
  if(typeof text!=='string'||Buffer.byteLength(text)>20000000)throw Error('Sauvegarde invalide ou trop volumineuse.');
  JSON.parse(text);
  const p=await file(id,name),tmp=p+'.'+randomUUID()+'.tmp';
  await fs.writeFile(tmp,text,{encoding:'utf8',flag:'wx'});
  try{await fs.rename(tmp,p);}
  finally{await fs.unlink(tmp).catch(()=>{});}
  return true;
 });
 ipcMain.handle('synoptic:pdf',async e=>{
  trusted(e);
  const pdf=await win.webContents.printToPDF({preferCSSPageSize:true,printBackground:true});
  const result=await dialog.showSaveDialog(win,{title:'Enregistrer le tableau synoptique',defaultPath:path.join(app.getPath('downloads'),'Tableau-synoptique-GRCF.pdf'),filters:[{name:'PDF',extensions:['pdf']}]});
  if(result.canceled)return false;
  await fs.writeFile(result.filePath,pdf);
  return true;
 });
}
function create(){win=new BrowserWindow({width:1280,height:900,minWidth:760,minHeight:600,title:'Passeport GRCF',icon:path.join(__dirname,'assets/logo.png'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',(e,url)=>{if(url!==page)e.preventDefault();});win.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));win.webContents.session.on('will-download',(_e,item)=>{item.setSaveDialogOptions({title:'Enregistrer votre document',defaultPath:path.join(app.getPath('downloads'),path.basename(item.getFilename()))});});
 win.loadFile(path.join(__dirname,'index.html'));win.on('closed',()=>{win=null;});
}
if(!app.requestSingleInstanceLock()){app.quit();}else{
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
 app.whenReady().then(()=>{handlers();Menu.setApplicationMenu(Menu.buildFromTemplate([...(process.platform==='darwin'?[{label:'Passeport GRCF',submenu:[{role:'about'},{type:'separator'},{role:'quit'}]}]:[]),{label:'Édition',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},{label:'Affichage',submenu:[{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}]},{label:'Fenêtre',submenu:[{role:'minimize'},{role:'close'}]}]));create();app.on('activate',()=>{if(!win)create();});});
 app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
}
