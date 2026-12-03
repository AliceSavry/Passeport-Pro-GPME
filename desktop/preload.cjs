const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('nativePassport',{
 chooseDirectory:()=>ipcRenderer.invoke('folder:choose'),
 resumeDirectory:()=>ipcRenderer.invoke('folder:resume'),
 remember:id=>ipcRenderer.invoke('folder:remember',id),
 read:(id,name)=>ipcRenderer.invoke('folder:read',id,name),
 write:(id,name,text)=>ipcRenderer.invoke('folder:write',id,name,text),
 saveSynopticPDF:()=>ipcRenderer.invoke('synoptic:pdf')
});
