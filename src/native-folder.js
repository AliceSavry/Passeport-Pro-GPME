function nativeDirectory(info){
 if(!info)return null;
 const api=window.nativePassport;
 const read=name=>api.read(info.id,name);
 return {
  id:info.id,name:info.name,kind:'directory',
  queryPermission:async()=> 'granted',
  requestPermission:async()=> 'granted',
  async getFileHandle(name,options={}){
   if(!['passeport.json','passeport.precedent.json'].includes(name))throw Error('Fichier non autorisé.');
   if(!options.create&&!await read(name))throw new DOMException('Fichier absent','NotFoundError');
   return {
    async getFile(){
     const f=await read(name);
     if(!f)throw new DOMException('Fichier absent','NotFoundError');
     return {lastModified:f.lastModified,size:f.size,text:async()=>f.text};
    },
    async createWritable(){
     let text;
     return {async write(data){text=data;},async close(){await api.write(info.id,name,text);}};
    }
   };
  }
 };
}
if(window.nativePassport){
 window.showDirectoryPicker=async()=>{
  const info=await window.nativePassport.chooseDirectory();
  if(!info)throw new DOMException('Choix annulé','AbortError');
  return nativeDirectory(info);
 };
}
