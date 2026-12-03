const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
process.chdir(path.join(__dirname,'..'));
const read=n=>fs.readFileSync('src/'+n,'utf8');
const logic=['vendor/pdf-library.js','pdf-template.js','pdf-export.js','choices.js','app.js','exports.js','native-folder.js','folder.js','help.js'].map(read).join('').replace(/<\/script/gi,'<\\/script');
let html=read('shell.html').replace('/*DATA*/',()=>read('data.js')+read('synoptic-data.js')).replace('/*APP*/',()=>logic);
const uri='data:image/svg+xml;base64,'+fs.readFileSync('docs/assets/logo.svg').toString('base64');
html=html.replace('</head>','<link rel="icon" href="'+uri+'"></head>').replace('<header><div>','<header><div style="display:flex;align-items:center;gap:16px"><img alt="" width="64" height="64" src="'+uri+'"><div>').replace('</p></div><span class="tag">','</p></div></div><span class="tag">');
fs.mkdirSync('docs/app',{recursive:true});fs.writeFileSync('docs/app/Passeport_GRCF.html',html);
// The HTML parser normalizes CRLF before checking the inline script hash.
const desktopSource=html.replace(/\r\n?/g,'\n');
const script=desktopSource.split('<script>')[1].split('</script>')[0];
const hash=crypto.createHash('sha256').update(script).digest('base64');
const csp=`default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'`;
fs.writeFileSync('desktop/index.html',desktopSource.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'">'));
console.log('Web and desktop applications built.');
