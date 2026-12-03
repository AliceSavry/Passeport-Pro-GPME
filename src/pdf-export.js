// PDF uses the original Word template's cells and labels, with expandable rows.
// All rendering stays on the device; no upload or external service.
async function fichePDFBlob(s){
 const values=wordValues(s), W=595.28,H=841.89,M=36,SCALE=2,bodyWidth=W-2*M;
 const pdf=await PDFLib.PDFDocument.create();pdf.setTitle('Fiche d’analyse SP'+s.id);pdf.setAuthor([state.profile.PrenomCandidat,state.profile.NomCandidat].filter(Boolean).join(' '));
 let canvas,ctx,y,pageNumber=0;
 function font(bold=false,size=8.5){ctx.font=`${bold?'bold ':''}${size}px Arial, sans-serif`;}
 function start(){canvas=document.createElement('canvas');canvas.width=Math.ceil(W*SCALE);canvas.height=Math.ceil(H*SCALE);ctx=canvas.getContext('2d');ctx.scale(SCALE,SCALE);ctx.fillStyle='white';ctx.fillRect(0,0,W,H);ctx.fillStyle='#111';ctx.textBaseline='top';y=M;pageNumber++;}
 async function finish(){font(false,8);ctx.fillStyle='#555';ctx.fillText('SP'+s.id+' · '+pageNumber,M,H-24);const img=await pdf.embedPng(canvas.toDataURL('image/png'));const page=pdf.addPage([W,H]);page.drawImage(img,{x:0,y:0,width:W,height:H});}
 async function next(){await finish();start();}
 function lines(text,width,bold=false,size=8.5){font(bold,size);const result=[];for(const p of String(text).replace(/\r/g,'').split('\n')){let line='';for(const word of p.split(/\s+/).filter(Boolean)){const test=line?line+' '+word:word;if(ctx.measureText(test).width<=width){line=test;continue;}if(line){result.push(line);line='';}if(ctx.measureText(word).width<=width){line=word;continue;}let part='';for(const char of word){if(part&&ctx.measureText(part+char).width>width){result.push(part);part='';}part+=char;}line=part;}result.push(line);}return result;}
 const fill=text=>text.replace(/<([A-Za-z0-9]+)>/g,(_,k)=>values[k]??'');
 function rect(cell,top,height,content){const x=cell.x,w=cell.width;ctx.fillStyle=cell.shade?'#dedede':'white';ctx.fillRect(x,top,w,height);ctx.strokeStyle='#222';ctx.lineWidth=.5;ctx.strokeRect(x,top,w,height);ctx.fillStyle='#111';font(cell.bold);
  if(cell.vertical){ctx.save();ctx.translate(x+w/2,top+height/2);ctx.rotate(-Math.PI/2);const a=lines(cell.text,height-12,true,8);font(true,8);a.forEach((v,i)=>ctx.fillText(v,-ctx.measureText(v).width/2,-a.length*5+i*10));ctx.restore();return;}
  (content||cell.lines).forEach((line,i)=>{const yy=top+3+i*10;if(/^[☐☒]/.test(line)){ctx.strokeStyle='#111';ctx.lineWidth=.65;ctx.strokeRect(x+5,yy+1,7,7);if(line[0]==='☒'){ctx.beginPath();ctx.moveTo(x+6,yy+2);ctx.lineTo(x+11,yy+7);ctx.moveTo(x+11,yy+2);ctx.lineTo(x+6,yy+7);ctx.stroke();}ctx.fillText(line.slice(1).trimStart(),x+16,yy);}else ctx.fillText(line,x+5,yy);});
 }
 async function table(template,ti){
  const total=template.grid.reduce((a,b)=>a+b,0);const widths=template.grid.map(v=>v/total*bodyWidth);
  const rows=template.rows.map((row,ri)=>row.map(c=>{const cell={...c,x:M+widths.slice(0,c.col).reduce((a,b)=>a+b,0),width:widths.slice(c.col,c.col+c.span).reduce((a,b)=>a+b,0),text:fill(c.text),vertical:ti===2&&ri>0&&c.col===0};cell.lines=cell.vertical?[]:lines(cell.text,cell.width-10,cell.bold);return cell;}));
  const heights=rows.map((row,ri)=>Math.max(ti===2&&ri>0?190:16,...row.filter(c=>c.rowspan===1&&!c.vertical).map(c=>c.lines.length*10+6)));
  rows.forEach((row,ri)=>row.filter(c=>c.rowspan>1).forEach(c=>{const need=c.lines.length*10+6,have=heights.slice(ri,ri+c.rowspan).reduce((a,b)=>a+b,0);if(need>have)heights[ri+c.rowspan-1]+=need-have;}));
  for(let r=0;r<rows.length;){let end=r+1;for(let i=r;i<end;i++)for(const c of rows[i])end=Math.max(end,i+c.rowspan);const groupHeight=heights.slice(r,end).reduce((a,b)=>a+b,0);
   if(end===r+1&&groupHeight>H-2*M){
    // Long free-text fields continue on further pages without losing lines.
    let offset=0;const maxLines=Math.max(...rows[r].map(c=>c.lines.length));
    while(offset<maxLines){if(H-M-y<44)await next();const count=Math.max(1,Math.floor((H-M-y-6)/10)),take=Math.min(count,maxLines-offset),height=take*10+6;rows[r].forEach(c=>rect(c,y,height,c.lines.slice(offset,offset+take)));y+=height;offset+=take;if(offset<maxLines)await next();}
   }else{
    if(y+groupHeight>H-M)await next();let top=y;for(let i=r;i<end;i++){for(const c of rows[i])rect(c,top,heights.slice(i,i+c.rowspan).reduce((a,b)=>a+b,0));top+=heights[i];}y+=groupHeight;
   }r=end;
  }
 }
 start();font(true,13);const title='BTS Gestion de la PME - Session '+(values.AnneeSession||'…');ctx.fillText(title,(W-ctx.measureText(title).width)/2,y);y+=20;font(true,11);const subtitle='E4 - Gérer les relations avec les clients et les fournisseurs';ctx.fillText(subtitle,(W-ctx.measureText(subtitle).width)/2,y);y+=24;
 await table(PDF_TEMPLATE[0],0);y+=14;await table(PDF_TEMPLATE[1],1);await next();await table(PDF_TEMPLATE[2],2);await finish();return new Blob([await pdf.save()],{type:'application/pdf'});
}
async function exportFichePDF(s){const button=$('#pdf');if(button)button.disabled=true;toast('Préparation du PDF…');try{download(await fichePDFBlob(s),'Fiche_SP'+s.id+'_'+filename()+'.pdf','application/pdf');toast('Fiche PDF préparée.');}catch(e){toast('Impossible de générer le PDF : '+e.message);}finally{if(button)button.disabled=false;}}
